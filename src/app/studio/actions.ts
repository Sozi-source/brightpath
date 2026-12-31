"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient, getServerDbClient } from "@/lib/supabase/admin";
import {
  getWorkspaceSections,
  getSectionStarterContent,
} from "@/lib/studio/templates";
import { refineDraftToKnecTemplate, type DraftSectionInput } from "@/lib/studio/drafts/draftRefiner";
import { buildCompleteBusinessPlan } from "@/lib/studio/business-plan/businessPlanBuilder";
import { buildResearchDocument } from "@/lib/studio/research/researchBuilder";
import { RESEARCH_TOPIC_CATALOGUE, buildResearchSpecsFromBlueprint, findBestResearchBlueprint } from "@/lib/studio/research/researchTopics";
import {
  draftBusinessPlanSections,
  reviewWholeBusinessPlan,
  respondToBusinessPlanCorrectionChat,
  researchBusinessPlan,
  isBusinessPlanProviderConfigured,
  resolveAvailableBusinessPlanProvider,
  type BusinessPlanAIProvider,
  type BusinessPlanCorrectionChatMessage,
  type BusinessPlanResearch,
} from "@/lib/studio/business-plan/businessPlanGeneration";
import {
  narrowDownTopic,
  polishAndAlignSection,
  type WorkspaceContext,
  type TopicNarrowingResult,
} from "@/lib/studio/drafts/aiEngine";
import {
  retrieveWorkspaceLibraryEvidence,
  shouldAttachLibraryEvidence,
} from "@/lib/studio/research/researchLibraryRetrieval";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { assessWorkspaceUniqueness, saveWorkspaceUniqueness } from "@/lib/studio/drafts/projectUniquenessServer";
import type { WorkspaceType, WorkspaceLevel } from "@/types/database";
import { resolveBusinessPlanModel } from "@/lib/studio/business-plan/businessPlanTypes";
import type { BusinessPlanSpecs } from "@/lib/studio/business-plan/businessPlanTypes";
import { hasStudioAccess } from "@/lib/studio/quotas/access";
import { hasPaidWorkspaceAccess } from "@/lib/billing/paystack";
import { consumeSandboxBuildQuota } from "@/lib/studio/quotas/buildQuota";
import { isSectionBulkGenerated } from "@/lib/studio/drafts/sectionOrigin";
import { consumeStudioPolishQuota } from "@/lib/studio/quotas/polishQuota";
import { getActiveStudentPass } from "@/lib/billing/studentPass";
import { NUTRITION_VENTURES } from "@/lib/studio/catalog/nutritionVentures";
import {
  correctConsultancyLocationClaims,
  getConsultancyLocationRationaleCorrection,
  getBusinessModelConflictFindings,
  validateBusinessPlanModelSpecs,
} from "@/lib/studio/business-plan/businessPlanProfiles";
import { queueApprovedBusinessPlanListing } from "@/lib/studio/drafts/marketplaceListing";

function getBusinessPlanAIProvider(formData: FormData): BusinessPlanAIProvider {
  const value = formData.get("aiProvider")?.toString();
  if (value && value !== "gemini" && value !== "groq") {
    throw new Error("Choose Gemini or Groq as the AI provider.");
  }
  const preferred: BusinessPlanAIProvider = value === "gemini" || value === "groq"
    ? value
    : isBusinessPlanProviderConfigured("gemini") && !isBusinessPlanProviderConfigured("groq")
    ? "gemini"
    : "groq";
  if (isBusinessPlanProviderConfigured(preferred)) return preferred;
  const alternate: BusinessPlanAIProvider = preferred === "gemini" ? "groq" : "gemini";
  if (isBusinessPlanProviderConfigured(alternate)) return alternate;
  return preferred;
}

function formatBusinessPlanLocationLabel(
  townOrMarket?: string | null,
  county?: string | null
): string {
  const cleanTown =
    townOrMarket && !townOrMarket.includes("{{") ? townOrMarket.trim() : "";
  const cleanCounty =
    county && !county.includes("{{") ? county.trim() : "";
  if (cleanTown && cleanCounty) return `${cleanTown}, ${cleanCounty}`;
  if (cleanTown) return cleanTown;
  if (cleanCounty) return `${cleanCounty} County`;
  return "";
}

type AdminDbClient = ReturnType<typeof createAdminClient>;

async function temporarilyUnlockWorkspaceForEdit(
  adminDb: AdminDbClient,
  workspaceId: string,
  currentFinalStatus: string | null | undefined
) {
  if (currentFinalStatus === "pending_review" || currentFinalStatus === "approved") {
    await adminDb
      .from("project_workspaces")
      .update({ final_project_status: "not_submitted" })
      .eq("id", workspaceId);
  }
}

export async function unlockStudioWithClassCode(formData: FormData): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Please sign in first." };
  }

  const classCode = formData.get("classCode")?.toString().trim() || "";
  if (!classCode) {
    return { error: "Please enter the Class Access Code provided by your trainer." };
  }

  const db = getServerDbClient(supabase);
  const { data: inst } = await db
    .from("institutions")
    .select("id, name, code")
    .ilike("code", classCode)
    .limit(1)
    .maybeSingle();

  if (!inst) {
    return { error: "Invalid Class Access Code. Please verify the code with your trainer." };
  }

  const { error: updateErr } = await db
    .from("profiles")
    .update({
      institution_id: inst.id,
      institution: inst.name,
    })
    .eq("id", user.id);

  if (updateErr) {
    return { error: updateErr.message || "Could not unlock Studio access." };
  }

  revalidatePath("/studio");
  revalidatePath("/learn");
  return { success: true };
}

export async function createWorkspace(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const db = getServerDbClient(supabase);

  const workspaceType = formData.get("workspaceType")?.toString() as WorkspaceType;
  const level = formData.get("level")?.toString() as WorkspaceLevel;
  const course = formData.get("course")?.toString().trim();
  const admissionNumber = formData.get("admissionNumber")?.toString().trim();
  const initialTitle = formData.get("title")?.toString().trim() || null;
  const initialProblem = formData.get("problemArea")?.toString().trim() || null;
  const privacyConsent = formData.get("privacyConsent")?.toString();

  if (!workspaceType || !level || !course) {
    throw new Error("Please fill in all required academic details.");
  }

  if (privacyConsent !== "on") {
    throw new Error("You must agree to the privacy and personal data notice to continue.");
  }

  // Automatically resolve student's existing institution or default institution + default supervisor
  const [{ data: existingProfile }, { data: defaultInst }, { data: defaultSupervisor }] =
    await Promise.all([
      db.from("profiles").select("role, institution_id, full_name").eq("id", user.id).maybeSingle(),
      db.from("institutions").select("id").limit(1).maybeSingle(),
      db
        .from("profiles")
        .select("id")
        .in("role", ["supervisor", "admin"])
        .limit(1)
        .maybeSingle(),
    ]);

  if (!hasStudioAccess(existingProfile)) {
    throw new Error("Project Studio is restricted to enrolled class students. Enter your trainer's Class Access Code first.");
  }

  const isAdminMaster = existingProfile?.role === "admin";
  if (!isAdminMaster && !admissionNumber) {
    throw new Error("Student admission / registration number is required by your TVET College.");
  }

  const institutionId = isAdminMaster ? null : (existingProfile?.institution_id || defaultInst?.id || null);
  const supervisorId = isAdminMaster ? null : (defaultSupervisor?.id || null);

  // 1. Update student profile with academic registration info (skip for Admin Studio masters)
  if (!isAdminMaster) {
    const { error: profileErr } = await db
      .from("profiles")
      .update({
        admission_number: admissionNumber,
        institution_id: institutionId,
        course,
        level,
      })
      .eq("id", user.id);

    if (profileErr) throw new Error(profileErr.message);
  }

  const ventureId = formData.get("ventureId")?.toString().trim();
  const researchTopicId = formData.get("researchTopicId")?.toString().trim();
  const rawTownOrMarket = formData.get("townOrMarket")?.toString().trim() || "";
  const rawCounty = formData.get("county")?.toString().trim() || "";
  const townOrMarket = isAdminMaster ? (rawTownOrMarket || "{{TARGET_TOWN}}") : (rawTownOrMarket || "Juja");
  const county = isAdminMaster ? (rawCounty || "{{TARGET_COUNTY}}") : (rawCounty || "Kiambu");
  const customBusinessName = formData.get("businessName")?.toString().trim();

  let businessPlanSpecs: Partial<BusinessPlanSpecs> | null = isAdminMaster
    ? { isAdminMaster: true }
    : null;
  let finalTitle = initialTitle;
  let finalProblem = initialProblem;

  if (ventureId) {
    const venture = NUTRITION_VENTURES.find((v) => v.id === ventureId);
    if (venture) {
      finalTitle = customBusinessName || (venture.defaultSpecs.businessName as string) || venture.title;
      finalProblem = venture.summary;
      businessPlanSpecs = {
        ...venture.defaultSpecs,
        businessName: finalTitle,
        townOrMarket,
        county,
        candidateName: isAdminMaster ? "{{CANDIDATE_NAME}}" : (existingProfile?.full_name || user.email || "Candidate"),
        admissionNumber: isAdminMaster ? "{{ADMISSION_NUMBER}}" : admissionNumber,
        institutionName: isAdminMaster ? "{{INSTITUTION_NAME}}" : undefined,
        supervisorName: isAdminMaster ? "{{SUPERVISOR_NAME}}" : undefined,
        course,
        level,
        isAdminMaster,
      };
    }
  }

  const researchBlueprint =
    workspaceType === "research_secondary"
      ? RESEARCH_TOPIC_CATALOGUE.find((t) => t.id === researchTopicId) ||
        (finalTitle ? RESEARCH_TOPIC_CATALOGUE.find((t) => t.title.toLowerCase() === finalTitle?.toLowerCase()) : undefined)
      : undefined;

  if (researchBlueprint) {
    finalTitle = finalTitle || researchBlueprint.title;
    finalProblem = finalProblem || researchBlueprint.problemContext;
  }

  const activeStudentPass = isAdminMaster ? null : await getActiveStudentPass(user.id);
  const effectiveSpecs =
    activeStudentPass?.active && !isAdminMaster
      ? {
          ...(businessPlanSpecs || {}),
          production_pass_reference: activeStudentPass.reference,
          production_pass_activated_at: activeStudentPass.activatedAt || new Date().toISOString(),
          production_pass_request: {
            pass_days: activeStudentPass.days,
            status: "approved",
          },
        }
      : businessPlanSpecs;

  // 2. Insert new project workspace
  const { data: workspace, error: wsErr } = await db
    .from("project_workspaces")
    .insert({
      student_id: user.id,
      supervisor_id: supervisorId,
      institution_id: institutionId,
      workspace_type: workspaceType,
      // New workspaces begin in Sandbox unless the student holds an active Production pass.
      workspace_mode: activeStudentPass?.active ? "production" : "sandbox",
      access_plan: activeStudentPass?.active ? "production_pass" : "sandbox_free",
      access_expires_at: activeStudentPass?.active ? activeStudentPass.expiresAt : null,
      level,
      course,
      title: finalTitle,
      problem_area: finalProblem,
      business_plan_specs: effectiveSpecs,
      status: workspaceType === "business_plan" ? "approved" : (finalTitle ? "proposal_pending" : "ideation"),
    })
    .select("id")
    .single();

  if (wsErr || !workspace) {
    throw new Error(wsErr?.message || "Failed to initialize project workspace.");
  }

  // 3. Populate workspace sections
  const resolvedModel = workspaceType === "business_plan" ? resolveBusinessPlanModel(businessPlanSpecs as BusinessPlanSpecs | null) : undefined;
  const sectionDefs = getWorkspaceSections(workspaceType, level, resolvedModel);

  const prebuiltResearchMap = new Map<string, string>();
  if (workspaceType === "research_secondary" && researchBlueprint) {
    const specs = buildResearchSpecsFromBlueprint(researchBlueprint, {
      level,
      seed: `${workspace.id}|${researchBlueprint.id}`,
      identity: { mode: "master" },
      kind: "full",
    });
    for (const sec of buildResearchDocument(specs, "full")) {
      prebuiltResearchMap.set(sec.section_key, sec.content);
    }
  }

  const sectionsPayload = sectionDefs.map((def, idx) => {
    const starterText =
      prebuiltResearchMap.get(def.key) ??
      getSectionStarterContent(workspaceType, level, def.key, resolvedModel);

    return {
      workspace_id: workspace.id,
      section_key: def.key,
      phase: def.phase,
      position: idx + 1,
      current_text: starterText,
      status: starterText ? ("draft" as const) : ("empty" as const),
    };
  });

  const { data: insertedSections, error: sectionsErr } = await db
    .from("workspace_sections")
    .insert(sectionsPayload)
    .select("id, section_key");

  if (sectionsErr) {
    throw new Error("Failed to initialize workspace section checklist: " + sectionsErr.message);
  }

  if (prebuiltResearchMap.size > 0 && insertedSections && insertedSections.length > 0) {
    const versionRows = insertedSections
      .filter((sec) => prebuiltResearchMap.has(sec.section_key))
      .map((sec) => ({
        section_id: sec.id,
        text: prebuiltResearchMap.get(sec.section_key) || "",
        source: "ai_generated_draft" as const,
        ai_chars_accepted: 0,
      }));
    if (versionRows.length > 0) {
      await createAdminClient().from("section_versions").insert(versionRows);
    }
  }

  revalidatePath("/studio");
  revalidatePath("/supervisor");
  if (workspaceType === "business_plan" || finalTitle || initialTitle) {
    redirect(`/studio/${workspace.id}`);
  }
  redirect(`/studio/${workspace.id}/problem`);
}

export async function updateWorkspaceTopic(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);

  const workspaceId = formData.get("workspaceId")?.toString();
  const title = formData.get("title")?.toString().trim();
  const problemArea = formData.get("problemArea")?.toString().trim();

  if (!workspaceId) throw new Error("Missing workspace ID.");
  if (!title) throw new Error("Please enter a project title.");

  const { data: existingWs } = await db
    .from("project_workspaces")
    .select("id, student_id, status, final_project_status, workspace_type")
    .eq("id", workspaceId)
    .single();

  if (!existingWs || existingWs.student_id !== user.id) {
    throw new Error("Unauthorized.");
  }
  if (existingWs.final_project_status === "pending_review" || existingWs.final_project_status === "approved") {
    throw new Error("Project topic details are locked during or after final review.");
  }
  if (existingWs.status === "approved" || existingWs.status === "submitted") {
    throw new Error("This topic has been approved. Continue with the approved Topic Brief and research workflow.");
  }

  const nextStatus =
    existingWs.status === "ideation" ? "proposal_pending" : existingWs.status;

  const { error } = await db
    .from("project_workspaces")
    .update({
      title,
      problem_area: problemArea || null,
      status: nextStatus,
    })
    .eq("id", workspaceId)
    .eq("student_id", user.id);

  if (error) {
    throw new Error(error.message || "Failed to save project topic.");
  }

  if (existingWs.status === "ideation") {
    await db.from("project_log_entries").insert({
      workspace_id: workspaceId,
      activity: `Submitted project topic for supervisor approval: "${title}".`,
      auto_generated: true,
      student_signed_at: new Date().toISOString(),
    });
  }

  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath(`/studio/${workspaceId}/problem`);
  revalidatePath("/supervisor");
  redirect(`/studio/${workspaceId}`);
}

export async function updateWorkspaceTrackAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);
  const workspaceId = formData.get("workspaceId")?.toString();
  const newType = formData.get("workspaceType")?.toString() as WorkspaceType;

  if (!workspaceId || !newType) throw new Error("Missing workspace ID or track type.");

  const { data: ws } = await db
    .from("project_workspaces")
    .select("id, student_id, level, status")
    .eq("id", workspaceId)
    .single();

  if (!ws || ws.student_id !== user.id) throw new Error("Unauthorized.");

  // Update track
  const { error: wsErr } = await db
    .from("project_workspaces")
    .update({ workspace_type: newType })
    .eq("id", workspaceId);

  if (wsErr) throw new Error(wsErr.message);

  // If in ideation/proposal_pending, update workspace sections to the new track's template
  if (ws.status === "ideation" || ws.status === "proposal_pending") {
    await db.from("workspace_sections").delete().eq("workspace_id", workspaceId);

    const sectionDefs = getWorkspaceSections(newType, ws.level);
    const sectionsPayload = sectionDefs.map((def, idx) => ({
      workspace_id: workspaceId,
      section_key: def.key,
      phase: def.phase,
      position: idx + 1,
      current_text: getSectionStarterContent(newType, ws.level, def.key),
      status: "empty" as const,
    }));

    await db.from("workspace_sections").insert(sectionsPayload);
  }

  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath(`/studio/${workspaceId}/problem`);
  revalidatePath("/studio");
}

export async function submitProposalForApproval(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);

  const workspaceId = formData.get("workspaceId")?.toString();
  if (!workspaceId) throw new Error("Missing workspace ID.");

  const { data: ws } = await db
    .from("project_workspaces")
    .select("id, student_id, title")
    .eq("id", workspaceId)
    .single();

  if (!ws || ws.student_id !== user.id) {
    throw new Error("Unauthorized.");
  }

  if (!ws.title || ws.title.trim().length < 5) {
    throw new Error("Please formulate your Project Title first before submitting for topic approval.");
  }

  const { error } = await db
    .from("project_workspaces")
    .update({ status: "proposal_pending" })
    .eq("id", workspaceId)
    .eq("student_id", user.id);

  if (error) throw new Error(error.message);

  await db.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: "Submitted project topic for supervisor approval.",
    auto_generated: true,
    student_signed_at: new Date().toISOString(),
  });

  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath("/supervisor");
}

export async function submitChaptersForReview(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);

  const workspaceId = formData.get("workspaceId")?.toString();
  if (!workspaceId) throw new Error("Missing workspace ID.");

  const { data: ws } = await db
    .from("project_workspaces")
    .select("id, student_id, status, final_project_status, workspace_type")
    .eq("id", workspaceId)
    .single();

  if (!ws || ws.student_id !== user.id) {
    throw new Error("Unauthorized.");
  }

  if (ws.workspace_type !== "business_plan" && ws.status !== "approved" && ws.status !== "submitted") {
    throw new Error("Your project topic must be approved by your supervisor first.");
  }
  if (ws.final_project_status === "pending_review" || ws.final_project_status === "approved") {
    throw new Error("Your project is locked during or after final supervisor approval.");
  }

  const { error } = await db
    .from("project_workspaces")
    .update({
      status: "submitted",
      submitted_at: new Date().toISOString(),
    })
    .eq("id", workspaceId)
    .eq("student_id", user.id);

  if (error) throw new Error(error.message);

  await db.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: "Submitted drafted chapters for supervisor review.",
    auto_generated: true,
    student_signed_at: new Date().toISOString(),
  });

  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath(`/supervisor/${workspaceId}`);
  revalidatePath("/supervisor");
}

export async function submitCompletedProjectForFinalReview(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspaceId = formData.get("workspaceId")?.toString();
  if (!workspaceId) throw new Error("Missing workspace ID.");
  const db = getServerDbClient(supabase);
  const { data: workspace } = await db.from("project_workspaces")
    .select("id, student_id, workspace_type, level, status, final_project_status, business_plan_specs")
    .eq("id", workspaceId).maybeSingle();
  if (!workspace || workspace.student_id !== user.id) throw new Error("This project is not yours.");
  if (!["not_submitted", "changes_requested"].includes(workspace.final_project_status)) {
    throw new Error("This project is already in or past final review.");
  }
  const { count: unresolvedCommentCount, error: commentsError } = await db.from("section_review_threads")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .in("status", ["open", "answered"]);
  if (commentsError) throw new Error(commentsError.message || "Could not verify section comments.");
  if ((unresolvedCommentCount || 0) > 0) throw new Error("Ask your supervisor to resolve every section comment before final submission.");

  let priceKes: number | null = null;
  if (workspace.workspace_type === "business_plan" || workspace.workspace_type === "research_secondary") {
    // Under Option A: Standard institutional pricing (Diploma: KES 2,500, Craft/Certificate: KES 1,500)
    const rawPrice = formData.get("priceKes")?.toString().trim() || "";
    const parsed = Number(rawPrice);
    if (rawPrice && Number.isFinite(parsed) && parsed >= 0 && parsed <= 1_000_000) {
      priceKes = parsed;
    } else {
      priceKes = workspace.level === "craft" ? 1500 : 2500;
    }
  }

  const planSpecs = workspace.business_plan_specs as BusinessPlanSpecs | null;
  const businessModel = workspace.workspace_type === "business_plan" ? resolveBusinessPlanModel(planSpecs) : undefined;
  const definitions = getWorkspaceSections(workspace.workspace_type, workspace.level, businessModel);
  const { data: sections, error: sectionsError } = await db.from("workspace_sections")
    .select("section_key, current_text").eq("workspace_id", workspaceId);
  if (sectionsError) throw new Error(sectionsError.message || "Could not verify project sections.");
  const contentByKey = new Map((sections || []).map((section) => [section.section_key, section.current_text || ""]));
  if (workspace.workspace_type === "business_plan" && planSpecs) {
    const conflicts = getBusinessModelConflictFindings(planSpecs, (sections || []).map((section) => ({
      key: section.section_key,
      content: section.current_text || "",
    })));
    if (conflicts.length) throw new Error(`Resolve the business-model mismatch in ${conflicts.map((item) => item.sectionKey).join(", ")} before final submission.`);
  }
  const incomplete = definitions.filter((definition) => {
    const words = (contentByKey.get(definition.key) || "").trim().split(/\s+/).filter(Boolean).length;
    return words < (definition.minWords || 30);
  });
  if (incomplete.length) throw new Error(`Complete every section before final review. ${incomplete.length} section(s) need more content.`);

  const { error } = await db.from("project_workspaces").update({
    status: "submitted",
    final_project_status: "pending_review",
    final_project_submitted_at: new Date().toISOString(),
    final_project_approved_at: null,
    marketplace_price_kes: priceKes,
  }).eq("id", workspaceId).eq("student_id", user.id);
  if (error) throw new Error(error.message || "Could not submit the project for final review.");

  await db.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: "Submitted the completed project for final supervisor approval.",
    auto_generated: true,
    student_signed_at: new Date().toISOString(),
  });
  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath(`/supervisor/${workspaceId}`);
  revalidatePath("/supervisor");
}

export async function saveSectionText(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);

  const workspaceId = formData.get("workspaceId")?.toString();
  const sectionKey = formData.get("sectionKey")?.toString();
  const text = formData.get("text")?.toString() ?? "";

  if (!workspaceId || !sectionKey) throw new Error("Missing workspace or section key.");

  // Fetch profile role, section, and workspace
  const [{ data: profile }, { data: section }, { data: workspace }, activeStudentPass] = await Promise.all([
    db.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    db
      .from("workspace_sections")
      .select("id, phase, current_text, status")
      .eq("workspace_id", workspaceId)
      .eq("section_key", sectionKey)
      .single(),
    db
      .from("project_workspaces")
      .select("status, student_id, final_project_status, workspace_type, level, business_plan_specs, access_plan, access_expires_at")
      .eq("id", workspaceId)
      .single(),
    getActiveStudentPass(user.id),
  ]);

  if (!section) throw new Error("Section not found.");

  const isAdminUser = profile?.role === "admin";
  if (!workspace || (workspace.student_id !== user.id && !isAdminUser)) {
    throw new Error("Unauthorized.");
  }

  const wsMeta = workspace.business_plan_specs as {
    export_unlocked?: boolean;
    isUploadedDraft?: boolean;
    isAdminMaster?: boolean;
  } | null;
  const isUploadedDraft = wsMeta?.isUploadedDraft === true;
  const isWorkspaceUnlocked = isAdminUser || hasPaidWorkspaceAccess(workspace) || activeStudentPass.active;

  if (
    workspace.workspace_type !== "business_plan" &&
    !isAdminUser &&
    !isUploadedDraft &&
    (workspace.final_project_status === "pending_review" || workspace.final_project_status === "approved")
  ) {
    throw new Error("Project sections are locked during or after final review.");
  }
  if (!isWorkspaceUnlocked && Boolean(section.current_text?.trim())) {
    const resolvedModel =
      workspace.workspace_type === "business_plan"
        ? resolveBusinessPlanModel(workspace.business_plan_specs as Partial<BusinessPlanSpecs> | null)
        : undefined;
    const starterTemplate = getSectionStarterContent(
      workspace.workspace_type,
      workspace.level,
      sectionKey,
      resolvedModel
    );
    const isBulk = await isSectionBulkGenerated({
      id: section.id,
      current_text: section.current_text,
      starterTemplate,
    });
    if (isBulk) {
      throw new Error("Unlock Production to edit AI-generated draft sections.");
    }
  }

  // Enforce KNEC Rule 6: project chapters locked before proposal approval
  if (
    !isAdminUser &&
    section.phase === "project" &&
    workspace.status !== "approved" &&
    workspace.status !== "submitted"
  ) {
    throw new Error(
      "Project chapters remain locked until proposal approval by your supervisor."
    );
  }

  const nextStatus =
    text.trim().length > 0
      ? section.status === "empty"
        ? "draft"
        : section.status
      : "empty";

  const adminDb = createAdminClient();
  const prevFinalStatus = workspace.final_project_status;
  const wasLocked = prevFinalStatus === "pending_review" || prevFinalStatus === "approved";
  if (wasLocked) {
    await temporarilyUnlockWorkspaceForEdit(adminDb, workspaceId, prevFinalStatus);
  }

  const writeClient = isAdminUser || wasLocked ? adminDb : db;
  const { error: updErr } = await writeClient
    .from("workspace_sections")
    .update({
      current_text: text,
      status: nextStatus,
    })
    .eq("id", section.id);

  if (updErr) throw new Error(updErr.message);

  // Insert immutable section_version audit record
  await writeClient.from("section_versions").insert({
    section_id: section.id,
    text,
    source: "student_typed",
    ai_chars_accepted: 0,
  });

  if (wasLocked) {
    await adminDb
      .from("project_workspaces")
      .update({ final_project_status: prevFinalStatus })
      .eq("id", workspaceId);
  }

  if (
    prevFinalStatus === "pending_review" ||
    prevFinalStatus === "approved" ||
    isAdminUser ||
    isUploadedDraft
  ) {
    try {
      await queueApprovedBusinessPlanListing(workspaceId, {
        autoPublish: isAdminUser || isUploadedDraft || prevFinalStatus === "approved",
        allowDraftLength: isAdminUser || isUploadedDraft,
      });
    } catch {
      // Non-blocking snapshot refresh
    }
  }

  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath(`/studio/${workspaceId}/write/${sectionKey}`);
  revalidatePath(`/supervisor/${workspaceId}`);
  revalidatePath("/projects");
  revalidatePath("/admin");
}

export async function correctBusinessPlanLocationClaimsAction(workspaceId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!workspaceId) throw new Error("Missing workspace ID.");

  const db = getServerDbClient(supabase);
  const { data: workspace, error: workspaceError } = await db.from("project_workspaces")
    .select("student_id, status, final_project_status, business_plan_specs")
    .eq("id", workspaceId).maybeSingle();
  if (workspaceError || !workspace || workspace.student_id !== user.id) throw new Error("This project is not yours.");
  if (workspace.status !== "approved" && workspace.status !== "submitted") {
    throw new Error("The supervisor must approve the topic before correcting project chapters.");
  }

  const specs = workspace.business_plan_specs as BusinessPlanSpecs | null;
  if (!specs || resolveBusinessPlanModel(specs) !== "consultancy") {
    throw new Error("This correction applies only to nutrition consultancy plans.");
  }
  const locationCorrection = getConsultancyLocationRationaleCorrection(specs);
  if (locationCorrection) specs.locationRationale = locationCorrection;

  const { data: sections, error: sectionsError } = await db.from("workspace_sections")
    .select("id, section_key, current_text").eq("workspace_id", workspaceId);
  if (sectionsError) throw new Error(sectionsError.message || "Could not load the plan sections.");

  const corrected = (sections || []).flatMap((section) => {
    const currentText = section.current_text || "";
    const nextText = correctConsultancyLocationClaims(currentText, specs);
    return nextText !== currentText ? [{ ...section, nextText }] : [];
  });
  for (const section of corrected) {
    const { error } = await db.from("workspace_sections").update({ current_text: section.nextText })
      .eq("id", section.id).eq("workspace_id", workspaceId);
    if (error) throw new Error(error.message || `Could not correct ${section.section_key}.`);
    await db.from("section_versions").insert({
      section_id: section.id,
      text: section.nextText,
      source: "student_typed",
      ai_chars_accepted: 0,
    });
  }

  const { error: specsError } = await db.from("project_workspaces")
    .update({ business_plan_specs: specs }).eq("id", workspaceId).eq("student_id", user.id);
  if (specsError) throw new Error(specsError.message || "Could not save the corrected location details.");
  await db.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: `Corrected unsupported location-proximity claims in ${corrected.length} business plan section(s).`,
    auto_generated: true,
    student_signed_at: new Date().toISOString(),
  });

  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath(`/supervisor/${workspaceId}`);
  revalidatePath("/supervisor");
  return { correctedSections: corrected.map((section) => section.section_key), correctedRationale: Boolean(locationCorrection) };
}

export async function aiNarrowTopicAction(formData: FormData): Promise<TopicNarrowingResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);

  const workspaceId = formData.get("workspaceId")?.toString();
  const studentInput = formData.get("studentInput")?.toString()?.trim() || "";

  if (!workspaceId) throw new Error("Missing workspace ID.");
  if (!studentInput) throw new Error("Please enter your problem idea or nutritional topic.");

  const { data: workspace } = await db
    .from("project_workspaces")
    .select("workspace_type, level, course, title, problem_area")
    .eq("id", workspaceId)
    .single();

  if (!workspace) throw new Error("Workspace not found.");

  const context: WorkspaceContext = {
    title: workspace.title,
    course: workspace.course,
    level: workspace.level,
    problemArea: workspace.problem_area,
    workspaceType: workspace.workspace_type,
  };

  const result = await narrowDownTopic(studentInput, context);

  // Log to ai_events audit trail
  await db.from("ai_events").insert({
    workspace_id: workspaceId,
    user_id: user.id,
    kind: "topic_suggestions",
    student_input: studentInput,
    response: result as unknown as Record<string, unknown>,
    suggestions_total: result.options.length,
    model: process.env.GEMINI_API_KEY ? "gemini-2.0-flash" : "tvet-academic-engine-v1",
  });

  return result;
}

export async function polishBusinessPlanSectionAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspaceId = formData.get("workspaceId")?.toString();
  const sectionKey = formData.get("sectionKey")?.toString();
  const draftText = formData.get("draftText")?.toString() || "";
  if (!workspaceId || !sectionKey) throw new Error("Missing workspace or section.");
  if (draftText.length > 30_000) throw new Error("This draft is too long to polish at once.");
  if (!draftText.trim()) throw new Error("Write a draft before asking for a polish.");

  const db = getServerDbClient(supabase);
  const [{ data: profile }, { data: workspace }, { data: wsSection }, activeStudentPass] = await Promise.all([
    db.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    db
      .from("project_workspaces")
      .select("id, student_id, workspace_type, level, course, title, problem_area, status, business_plan_specs, access_plan, access_expires_at")
      .eq("id", workspaceId)
      .single(),
    db
      .from("workspace_sections")
      .select("id, current_text")
      .eq("workspace_id", workspaceId)
      .eq("section_key", sectionKey)
      .maybeSingle(),
    getActiveStudentPass(user.id),
  ]);
  if (!workspace || (workspace.student_id !== user.id && profile?.role !== "admin")) {
    throw new Error("Unauthorized.");
  }
  if (workspace.workspace_type !== "business_plan") {
    throw new Error("This writing polish is for business plan sections.");
  }
  if (workspace.status !== "approved" && workspace.status !== "submitted") {
    throw new Error("The business plan must be approved before drafting chapters.");
  }

  const resolvedModel = resolveBusinessPlanModel(
    workspace.business_plan_specs as Partial<BusinessPlanSpecs> | null
  );
  const section = getWorkspaceSections("business_plan", workspace.level, resolvedModel).find(
    (item) => item.key === sectionKey
  );
  if (!section) throw new Error("Section is not part of the business plan template.");

  const hasUnlockedWorkspace =
    profile?.role === "admin" || hasPaidWorkspaceAccess(workspace) || activeStudentPass.active;
  if (!hasUnlockedWorkspace && wsSection?.current_text?.trim()) {
    const isBulk = await isSectionBulkGenerated({
      id: wsSection.id,
      current_text: wsSection.current_text,
      starterTemplate: section.starterTemplate,
    });
    if (isBulk) {
      throw new Error("Unlock Production to polish AI-generated sections.");
    }
  }

  const quotaWorkspace = activeStudentPass.active && !hasPaidWorkspaceAccess(workspace)
    ? {
        id: workspace.id,
        access_plan: "production_pass",
        access_expires_at: activeStudentPass.expiresAt,
        business_plan_specs: {
          ...((workspace.business_plan_specs as Record<string, unknown>) || {}),
          production_pass_reference: activeStudentPass.reference,
          production_pass_activated_at: activeStudentPass.activatedAt,
          production_pass_request: { pass_days: activeStudentPass.days },
        },
      }
    : workspace;

  const quotaResult = await consumeStudioPolishQuota({
    userId: user.id,
    workspace: quotaWorkspace,
    role: profile?.role,
  });
  if (!quotaResult.allowed) {
    throw new Error(
      quotaResult.status.tier === "sandbox"
        ? "You have used all 5 free Sandbox AI Polishes. Unlock Production or refer a classmate (+15 polishes) to continue."
        : `AI Polish limit (${quotaResult.status.limit}) reached for your ${quotaResult.status.tierLabel}.`
    );
  }

  const context: WorkspaceContext = {
    title: workspace.title,
    problemArea: workspace.problem_area,
    course: workspace.course,
    level: workspace.level,
    workspaceType: "business_plan",
  };
  const result = await polishAndAlignSection({
    draftText,
    sectionKey,
    sectionTitle: section.title,
    guidance: section.guidance,
    minWords: section.minWords || 30,
    context,
  });

  await db.from("ai_events").insert({
    workspace_id: workspaceId,
    user_id: user.id,
    kind: "language_suggestion",
    student_input: draftText,
    response: result as unknown as Record<string, unknown>,
    suggestions_total: result.polishedText === draftText ? 0 : 1,
    model: process.env.GEMINI_API_KEY
      ? process.env.GEMINI_MODEL || "gemini-2.0-flash"
      : process.env.OPENAI_API_KEY
      ? "gpt-4o-mini"
      : "unavailable",
  });

  return {
    ...result,
    quotaRemaining: quotaResult.status.remaining,
    quotaTierLabel: quotaResult.status.tierLabel,
  };
}

export async function polishResearchSectionAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspaceId = formData.get("workspaceId")?.toString();
  const sectionKey = formData.get("sectionKey")?.toString();
  const draftText = formData.get("draftText")?.toString() || "";
  if (!workspaceId || !sectionKey) throw new Error("Missing workspace or section.");
  if (draftText.length > 30_000) throw new Error("This draft is too long to polish at once.");
  if (!draftText.trim()) throw new Error("Write a draft before asking for a polish.");

  const db = getServerDbClient(supabase);
  const [{ data: profile }, { data: workspace }, { data: wsSection }, activeStudentPass] = await Promise.all([
    db.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    db
      .from("project_workspaces")
      .select("id, student_id, supervisor_id, workspace_type, level, course, title, problem_area, status, business_plan_specs, access_plan, access_expires_at")
      .eq("id", workspaceId)
      .single(),
    db
      .from("workspace_sections")
      .select("id, current_text")
      .eq("workspace_id", workspaceId)
      .eq("section_key", sectionKey)
      .maybeSingle(),
    getActiveStudentPass(user.id),
  ]);
  if (!workspace || (workspace.student_id !== user.id && profile?.role !== "admin")) {
    throw new Error("Unauthorized.");
  }
  if (workspace.workspace_type !== "research_secondary" && workspace.workspace_type !== "trade_fabrication") {
    throw new Error("This writing polish is for research and project sections.");
  }
  if (workspace.status !== "approved" && workspace.status !== "submitted") {
    throw new Error("The project topic must be approved before polishing sections.");
  }

  const section = getWorkspaceSections(workspace.workspace_type, workspace.level).find(
    (item) => item.key === sectionKey
  );
  if (!section) throw new Error("Section is not part of this project template.");

  const hasUnlockedWorkspace =
    profile?.role === "admin" || hasPaidWorkspaceAccess(workspace) || activeStudentPass.active;
  if (!hasUnlockedWorkspace && wsSection?.current_text?.trim()) {
    const isBulk = await isSectionBulkGenerated({
      id: wsSection.id,
      current_text: wsSection.current_text,
      starterTemplate: section.starterTemplate,
    });
    if (isBulk) {
      throw new Error("Unlock Production to polish AI-generated sections.");
    }
  }

  const quotaWorkspace = activeStudentPass.active && !hasPaidWorkspaceAccess(workspace)
    ? {
        id: workspace.id,
        access_plan: "production_pass",
        access_expires_at: activeStudentPass.expiresAt,
        business_plan_specs: {
          ...((workspace.business_plan_specs as Record<string, unknown>) || {}),
          production_pass_reference: activeStudentPass.reference,
          production_pass_activated_at: activeStudentPass.activatedAt,
          production_pass_request: { pass_days: activeStudentPass.days },
        },
      }
    : workspace;

  const quotaResult = await consumeStudioPolishQuota({
    userId: user.id,
    workspace: quotaWorkspace,
    role: profile?.role,
  });
  if (!quotaResult.allowed) {
    throw new Error(
      quotaResult.status.tier === "sandbox"
        ? "You have used all 5 free Sandbox AI Polishes. Unlock Production or refer a classmate (+15 polishes) to continue."
        : `AI Polish limit (${quotaResult.status.limit}) reached for your ${quotaResult.status.tierLabel}.`
    );
  }

  const context: WorkspaceContext = {
    title: workspace.title,
    problemArea: workspace.problem_area,
    course: workspace.course,
    level: workspace.level,
    workspaceType: workspace.workspace_type,
  };

  let libraryEvidence = [] as Awaited<ReturnType<typeof retrieveWorkspaceLibraryEvidence>>["items"];
  if (shouldAttachLibraryEvidence(sectionKey, workspace.workspace_type)) {
    const admin = createAdminClient();
    const retrievalQuery = [section.title, workspace.title, workspace.problem_area, draftText.slice(0, 450)]
      .filter(Boolean)
      .join(" ");
    const hasGemini = isBusinessPlanProviderConfigured("gemini");
    const hasGroq = isBusinessPlanProviderConfigured("groq");
    const retrieved = await retrieveWorkspaceLibraryEvidence({
      admin,
      workspaceId,
      query: retrievalQuery,
      limit: hasGroq ? 4 : hasGemini ? 8 : 5,
      charBudget: hasGroq ? 5_200 : 14_000,
      includePendingWorkspace: false,
    });
    libraryEvidence = retrieved.items;
  }

  const result = await polishAndAlignSection({
    draftText,
    sectionKey,
    sectionTitle: section.title,
    guidance: section.guidance,
    minWords: section.minWords || 30,
    context,
    libraryEvidence,
  });

  await db.from("ai_events").insert({
    workspace_id: workspaceId,
    user_id: user.id,
    kind: "language_suggestion",
    student_input: draftText,
    response: result as unknown as Record<string, unknown>,
    suggestions_total: result.polishedText === draftText ? 0 : 1,
    model: process.env.GROQ_API_KEY
      ? process.env.GROQ_TEXT_MODEL || "openai/gpt-oss-20b"
      : process.env.GEMINI_API_KEY
        ? process.env.GEMINI_MODEL || "gemini-2.5-flash"
        : "deterministic",
  });

  return {
    ...result,
    quotaRemaining: quotaResult.status.remaining,
    quotaTierLabel: quotaResult.status.tierLabel,
  };
}

export async function deleteDraftWorkspace(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);
  const workspaceId = formData.get("workspaceId")?.toString()?.trim();
  const redirectAfter = formData.get("redirectAfter")?.toString() === "true";

  if (!workspaceId) {
    throw new Error("Missing workspace ID.");
  }

  const { data: ws } = await db
    .from("project_workspaces")
    .select("id, student_id, status")
    .eq("id", workspaceId)
    .single();

  if (!ws || ws.student_id !== user.id) {
    throw new Error("Unauthorized to delete this workspace.");
  }

  // Clean up any associated marketplace project entry
  await db.from("projects").delete().eq("file_path", `workspace-export:${workspaceId}`);

  const { error } = await db
    .from("project_workspaces")
    .delete()
    .eq("id", workspaceId)
    .eq("student_id", user.id);

  if (error) {
    throw new Error(error.message || "Failed to delete draft project.");
  }

  revalidatePath("/studio");
  revalidatePath("/supervisor");

  if (redirectAfter) {
    redirect("/studio");
  }
}

export async function saveBusinessPlanDetailsAction(formData: FormData): Promise<
  | {
      success: true;
      businessName: string;
      preservedSectionsCount: number;
      chapterKeys: string[];
      researchSources: BusinessPlanResearch["sources"];
    }
  | { success: false; error: string }
  | { error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);

  const workspaceId = formData.get("workspaceId")?.toString();
  const rawSpecs = formData.get("specs")?.toString();
  const replaceExisting = formData.get("replaceExisting") === "true";
  const aiProvider = getBusinessPlanAIProvider(formData);

  if (!workspaceId) throw new Error("Missing workspace ID.");
  if (!rawSpecs) throw new Error("Missing business plan specifications.");

  let specs: BusinessPlanSpecs;
  try {
    specs = JSON.parse(rawSpecs) as BusinessPlanSpecs;
  } catch {
    throw new Error("Invalid business plan specifications payload.");
  }
  specs.businessModel = resolveBusinessPlanModel(specs);
  const isInstitutionalPlan = specs.isInstitutional === true;
  const modelIssues = validateBusinessPlanModelSpecs(specs);
  if (modelIssues.length) throw new Error(modelIssues.join(" "));

  // 1. Fetch profile & workspace and ensure ownership or admin access.
  const [{ data: profile }, { data: ws }] = await Promise.all([
    db
      .from("profiles")
      .select("role, full_name, admission_number, institutions(name)")
      .eq("id", user.id)
      .maybeSingle(),
    db
      .from("project_workspaces")
      .select("id, student_id, supervisor_id, institution_id, workspace_type, level, course, status, final_project_status, business_plan_specs")
      .eq("id", workspaceId)
      .single(),
  ]);

  const isAdminUser = profile?.role === "admin";
  if (!ws || (ws.student_id !== user.id && !isAdminUser)) {
    throw new Error("Unauthorized.");
  }

  const priorMeta = ws.business_plan_specs as {
    isUploadedDraft?: boolean;
    isAdminMaster?: boolean;
    sourceFileName?: string;
    research?: BusinessPlanResearch;
  } | null;
  const isUploadedDraft = Boolean(priorMeta?.isUploadedDraft || specs.isUploadedDraft);
  const isAdminMaster = Boolean(isAdminUser || priorMeta?.isAdminMaster || specs.isAdminMaster);

  if (
    !isAdminUser &&
    !isUploadedDraft &&
    (ws.final_project_status === "pending_review" || ws.final_project_status === "approved")
  ) {
    throw new Error("Business plan details are locked during or after final review.");
  }

  if (ws.workspace_type !== "business_plan") {
    throw new Error("This workspace is not configured as a TVET Business Plan.");
  }
  if (ws.workspace_type !== "business_plan" && ws.status !== "approved" && ws.status !== "submitted") {
    throw new Error("Your business plan topic must be approved before you build the full draft.");
  }

  if (rawSpecs.length > 100_000) {
    throw new Error("Business plan details are too large to save.");
  }

  // Resolve profile defaults before validation so required values can be supplied
  // automatically when they are already present on the student's profile.
  const { data: supervisor } = ws.supervisor_id
    ? await db
        .from("profiles")
        .select("full_name")
        .eq("id", ws.supervisor_id)
        .maybeSingle()
    : { data: null };

  const profileInstitution = profile?.institutions as
    | { name?: string }
    | { name?: string }[]
    | null;
  const profileInstitutionName = Array.isArray(profileInstitution)
    ? profileInstitution[0]?.name
    : profileInstitution?.name;
  const { data: workspaceInstitution } = !profileInstitutionName && ws.institution_id
    ? await db.from("institutions").select("name").eq("id", ws.institution_id).maybeSingle()
    : { data: null };

  if (isAdminMaster && !isInstitutionalPlan) {
    specs.candidateName = "{{CANDIDATE_NAME}}";
    specs.admissionNumber = "{{ADMISSION_NUMBER}}";
    specs.institutionName = "{{INSTITUTION_NAME}}";
    specs.supervisorName = "{{SUPERVISOR_NAME}}";
    if (!specs.county?.trim()) specs.county = "{{TARGET_COUNTY}}";
    if (!specs.townOrMarket?.trim()) specs.townOrMarket = "{{TARGET_TOWN}}";
    if (!specs.streetOrBuilding?.trim()) specs.streetOrBuilding = "{{STREET_ADDRESS}}";
    if (!specs.postalAddress?.trim()) specs.postalAddress = "{{POSTAL_ADDRESS}}";
    if (!specs.phone?.trim()) specs.phone = "{{PHONE_NUMBER}}";
    if (!specs.email?.trim()) specs.email = "{{EMAIL_ADDRESS}}";
  } else {
    if (!specs.candidateName && profile?.full_name) {
      specs.candidateName = profile.full_name;
    }
    if (!specs.admissionNumber && profile?.admission_number) {
      specs.admissionNumber = profile.admission_number;
    }
    if (!specs.institutionName) {
      const institutionName = profileInstitutionName || workspaceInstitution?.name;
      if (institutionName) specs.institutionName = institutionName;
    }
    if (!specs.supervisorName && supervisor?.full_name) {
      specs.supervisorName = supervisor.full_name;
    }
  }
  if (!specs.course) {
    specs.course = ws.course;
  }

  const requiredText: Array<keyof BusinessPlanSpecs> = isInstitutionalPlan
    ? ["businessName", "industrySector", "institutionName", "course", "county", "townOrMarket", "primaryProduct"]
    : isAdminMaster
    ? ["businessName", "industrySector", "course", "primaryProduct"]
    : ["businessName", "industrySector", "candidateName", "admissionNumber", "institutionName", "course", "county", "townOrMarket", "primaryProduct"];
  const requiredFieldLabels: Partial<Record<keyof BusinessPlanSpecs, string>> = {
    businessName: "Business name",
    industrySector: "Industry sector",
    candidateName: "Candidate name",
    admissionNumber: "Admission number",
    institutionName: "Training institution",
    course: "Course",
    county: "County",
    townOrMarket: "Town or market",
    primaryProduct: "Primary product",
  };
  for (const field of requiredText) {
    if (typeof specs[field] !== "string" || !String(specs[field]).trim()) {
      return { error: `${requiredFieldLabels[field] ?? "This field"} is required.` };
    }
  }

  if (
    !["Sole Proprietorship", "Partnership", "Private Limited Company"].includes(
      specs.formOfOwnership
    )
  ) {
    throw new Error("Choose a valid form of ownership.");
  }

  const numericFields: Array<keyof BusinessPlanSpecs> = [
    "unitSellingPrice",
    "unitCostOfProduction",
    "monthlyProductionUnitsYear1",
    "annualGrowthRateYear2",
    "annualGrowthRateYear3",
    "projectedMarketSharePercentage",
    "monthlyRent",
    "preOperationalCosts",
    "workingCapitalBuffer",
    "ownerEquityAmount",
    "loanAmount",
    "loanInterestRateAnnual",
    "loanTenureMonths",
  ];
  for (const field of numericFields) {
    const value = specs[field];
    const lowerBound = field === "annualGrowthRateYear2" || field === "annualGrowthRateYear3" ? -1 : 0;
    const upperBound = field === "loanInterestRateAnnual" || field === "projectedMarketSharePercentage" ? 100 : 1_000_000_000;
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < lowerBound ||
      value > upperBound
    ) {
      throw new Error(`Enter a valid value for ${field}.`);
    }
  }

  const lists = [specs.competitors, specs.machinery, specs.rawMaterials, specs.staffing];
  if (lists.some((items) => !Array.isArray(items) || items.length > 100)) {
    throw new Error("Review the competitor, equipment, materials, and staffing lists.");
  }
  const isText = (value: unknown) => typeof value === "string" && value.length <= 2_000;
  const isAmount = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000_000;
  if (
    !specs.competitors.every((item) => item && isText(item.name) && isText(item.location) && isText(item.priceLevel) && isText(item.strengths) && isText(item.weaknesses)) ||
    !specs.machinery.every((item) => item && isText(item.item) && isText(item.supplier) && Number.isInteger(item.quantity) && item.quantity >= 0 && isAmount(item.unitCost)) ||
    !specs.rawMaterials.every((item) => item && isText(item.material) && isText(item.monthlyQuantity) && isText(item.supplier) && isAmount(item.monthlyCost)) ||
    !specs.staffing.every((item) => item && isText(item.position) && isText(item.duties) && isText(item.qualifications) && Number.isInteger(item.count) && item.count >= 0 && isAmount(item.monthlySalary))
  ) {
    throw new Error("Check the values in your competitor, equipment, material, and staffing lists.");
  }
  if (
    !specs.monthlyOverheads ||
    ![specs.monthlyOverheads.rent, specs.monthlyOverheads.electricity, specs.monthlyOverheads.water,
      specs.monthlyOverheads.transport, specs.monthlyOverheads.marketing, specs.monthlyOverheads.stationeryMisc]
      .every(isAmount)
  ) {
    throw new Error("Enter valid monthly overhead amounts.");
  }

  const priorSpecs = ws.business_plan_specs as BusinessPlanSpecs | null;
  const priorResearch = priorSpecs?.research;
  const canReuseResearch = Boolean(
    priorResearch?.summary &&
    resolveBusinessPlanModel(priorSpecs) === specs.businessModel &&
    priorSpecs?.businessName === specs.businessName &&
    priorSpecs?.industrySector === specs.industrySector &&
    priorSpecs?.primaryProduct === specs.primaryProduct &&
    priorSpecs?.county === specs.county &&
    priorSpecs?.townOrMarket === specs.townOrMarket
  );
  let research: BusinessPlanResearch;
  if (canReuseResearch) {
    research = priorResearch as BusinessPlanResearch;
  } else {
    try {
      research = await researchBusinessPlan(specs, aiProvider);
    } catch {
      research = {
        summary: `Market research for ${specs.businessName} in ${specs.industrySector} (${specs.county}).`,
        sources: [],
        searchedAt: new Date().toISOString(),
      };
    }
  }
  const sectionDefinitions = getWorkspaceSections("business_plan", ws.level, specs.businessModel);
  const { data: existingSections, error: existingSectionsError } = await db
    .from("workspace_sections")
    .select("section_key, current_text")
    .eq("workspace_id", workspaceId);
  if (existingSectionsError) {
    return { error: "Could not check the saved sections. Retry the build." };
  }
  const existingByKey = new Map(
    (existingSections || []).map((section) => [section.section_key, section.current_text || ""])
  );
  const pendingDefinitions = replaceExisting ? sectionDefinitions : sectionDefinitions.filter((definition) => {
    const currentText = existingByKey.get(definition.key) || "";
    const starterText = getSectionStarterContent("business_plan", ws.level, definition.key, specs.businessModel);
    return !currentText.trim() || (starterText !== "" && currentText === starterText);
  });
  const chapterKeys = [...new Set(
    pendingDefinitions.map((definition) => definition.chapter || definition.phase)
  )];

  // Research is stored with the candidate's details so claims can be checked later.
  const savedSpecs: BusinessPlanSpecs = {
    ...specs,
    research,
    ...(isUploadedDraft ? { isUploadedDraft: true } : {}),
    ...(isAdminMaster ? { isAdminMaster: true } : {}),
    ...(priorMeta?.sourceFileName || specs.sourceFileName
      ? { sourceFileName: priorMeta?.sourceFileName || specs.sourceFileName }
      : {}),
  };
  const locationLabel = formatBusinessPlanLocationLabel(specs.townOrMarket, specs.county);
  const fullTitle = locationLabel
    ? `Business Plan for ${specs.businessName} in ${locationLabel}`
    : `Business Plan for ${specs.businessName}`;
  const executiveProfile = [
    `Business: ${specs.businessName}`,
    `Ownership: ${specs.formOfOwnership}`,
    ...(locationLabel ? [`Location: ${locationLabel}`] : []),
    `Product or service: ${specs.primaryProduct}`,
    `Sector: ${specs.industrySector}`,
  ].join("\n");

  const writeDb = isAdminUser ? createAdminClient() : db;
  const { error: saveError } = await writeDb
    .from("project_workspaces")
    .update({
      title: fullTitle,
      problem_area: executiveProfile,
      business_plan_specs: savedSpecs,
    })
    .eq("id", workspaceId);
  if (saveError) throw new Error(saveError.message || "Could not save business plan details.");

  const preservedSectionsCount = sectionDefinitions.length - pendingDefinitions.length;

  // 6. Project log entry
  await db.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: `Prepared sourced research for the business plan "${specs.businessName}".`,
    auto_generated: true,
    student_signed_at: new Date().toISOString(),
  });

  // The active workspace is refreshed by the client after all chapter actions
  // complete. Invalidating it here would render Server Components in the
  // middle of the build and can fail after this details save has committed.
  // revalidatePath is intentionally omitted here. The client calls router.refresh()
  // after all chapters are saved. Calling it here triggers an RSC re-render
  // mid-build which can fail while the workspace title is still being written.

  return {
    success: true,
    businessName: specs.businessName,
    preservedSectionsCount: replaceExisting ? 0 : preservedSectionsCount,
    chapterKeys,
    researchSources: research.sources,
  };
}

export async function buildBusinessPlanChapterAction(formData: FormData): Promise<{
  success: true;
  generatedSections: number;
  preservedSections: number;
  factReviewWarning?: string;
}> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspaceId = formData.get("workspaceId")?.toString();
  const chapterKey = formData.get("chapterKey")?.toString();
  const replaceExisting = formData.get("replaceExisting") === "true";
  const aiProvider = getBusinessPlanAIProvider(formData);
  if (!workspaceId || !chapterKey) throw new Error("Missing workspace or chapter.");

  const db = getServerDbClient(supabase);
  const [{ data: profile }, { data: workspace }] = await Promise.all([
    db.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    db
      .from("project_workspaces")
      .select("id, student_id, workspace_type, level, status, final_project_status, business_plan_specs")
      .eq("id", workspaceId)
      .single(),
  ]);
  const isAdminUser = profile?.role === "admin";
  if (!workspace || (workspace.student_id !== user.id && !isAdminUser)) throw new Error("Unauthorized.");
  if (workspace.workspace_type !== "business_plan") throw new Error("This is not a business plan workspace.");
  if (workspace.status !== "approved" && workspace.status !== "submitted") {
    throw new Error("Your business plan topic must be approved before drafting chapters.");
  }
  if (!isAdminUser && !hasPaidWorkspaceAccess(workspace)) {
    const quota = await consumeSandboxBuildQuota(workspaceId, user.id, "chapter");
    if (!quota.allowed) {
      throw new Error(`Sandbox limit reached: ${quota.quota} chapter builds per day. Activate a Production Pass to keep building today.`);
    }
  }
  const chapterMeta = workspace.business_plan_specs as { isUploadedDraft?: boolean; isAdminMaster?: boolean } | null;
  const isUploadedOrAdmin = isAdminUser || chapterMeta?.isUploadedDraft === true;
  if (
    !isUploadedOrAdmin &&
    (workspace.final_project_status === "pending_review" || workspace.final_project_status === "approved")
  ) {
    throw new Error("Business plan chapters are locked during or after final review.");
  }

  const specs = workspace.business_plan_specs as BusinessPlanSpecs | null;
  const research = specs?.research;
  if (!specs || !research?.summary || !Array.isArray(research.sources)) {
    throw new Error("Save business plan details before drafting the chapters.");
  }

  const allDefinitions = getWorkspaceSections("business_plan", workspace.level, resolveBusinessPlanModel(specs)).filter(
    (definition) => !(
      specs.isInstitutional === true &&
      ["prelim.declaration", "prelim.dedication", "prelim.acknowledgements"].includes(definition.key)
    )
  );
  const definitions = allDefinitions.filter(
    (definition) => (definition.chapter || definition.phase) === chapterKey
  );
  if (definitions.length === 0) throw new Error("Business plan chapter not found.");

  const { data: rows } = await db
    .from("workspace_sections")
    .select("section_key, current_text")
    .eq("workspace_id", workspaceId);
  const existingByKey = new Map((rows || []).map((row) => [row.section_key, row.current_text || ""]));
  const resolvedModel = resolveBusinessPlanModel(specs);
  const pending = replaceExisting ? definitions : definitions.filter((definition) => {
    const currentText = existingByKey.get(definition.key) || "";
    const starterText = getSectionStarterContent("business_plan", workspace.level, definition.key, resolvedModel);
    return !currentText.trim() || (starterText !== "" && currentText === starterText);
  });
  if (pending.length === 0) {
    return { success: true, generatedSections: 0, preservedSections: definitions.length };
  }

  const scriptedSections = new Map(
    buildCompleteBusinessPlan(specs).map((section) => [section.section_key, section.content])
  );
  let aiCorrections = new Map<string, string>();
  let factReviewWarning: string | undefined;
  let activeProvider: BusinessPlanAIProvider = aiProvider;
  let fallbackProvider: BusinessPlanAIProvider | null = null;
  let providerAvailable = false;
  try {
    const resolved = resolveAvailableBusinessPlanProvider(aiProvider);
    activeProvider = resolved.primary;
    fallbackProvider = resolved.fallback;
    providerAvailable = true;
  } catch {
    factReviewWarning = "AI provider unavailable; built deterministic draft from enterprise specifications.";
  }

  if (providerAvailable) {
    try {
      aiCorrections = await draftBusinessPlanSections(
        specs,
        pending,
        research as BusinessPlanResearch,
        scriptedSections,
        activeProvider
      );
    } catch (error) {
      if (fallbackProvider) {
        console.warn(`${activeProvider} build failed, falling back to ${fallbackProvider}:`, error);
        try {
          aiCorrections = await draftBusinessPlanSections(
            specs,
            pending,
            research as BusinessPlanResearch,
            scriptedSections,
            fallbackProvider
          );
        } catch {
          factReviewWarning = "AI provider encountered an error; completed remaining sections with the deterministic builder.";
        }
      } else {
        factReviewWarning = "AI provider encountered an error; completed remaining sections with the deterministic builder.";
      }
    }
  }

  for (const definition of pending) {
    if (!aiCorrections.has(definition.key) && scriptedSections.has(definition.key)) {
      aiCorrections.set(definition.key, scriptedSections.get(definition.key)!);
      if (!factReviewWarning) {
        factReviewWarning = "Some sections used the deterministic enterprise template.";
      }
    }
  }
  const draftSections = pending.map((definition) => ({
    section_key: definition.key,
    position: allDefinitions.findIndex((item) => item.key === definition.key) + 1,
    current_text:
      aiCorrections.get(definition.key) ||
      scriptedSections.get(definition.key) ||
      `### ${definition.title}\n\n[Add verified information for this section.]`,
    starter_text: getSectionStarterContent("business_plan", workspace.level, definition.key, resolvedModel),
  }));
  const modelConflicts = getBusinessModelConflictFindings(
    specs,
    draftSections.map((section) => ({ key: section.section_key, content: section.current_text }))
  );
  if (modelConflicts.length) {
    throw new Error(`Generated text conflicts with the selected business model in ${modelConflicts.map((item) => item.sectionKey).join(", ")}. Review the model-specific template before saving.`);
  }

  const adminDb = createAdminClient();
  const prevChapterFinalStatus = workspace.final_project_status;
  const chapterWasLocked =
    prevChapterFinalStatus === "pending_review" || prevChapterFinalStatus === "approved";
  if (chapterWasLocked) {
    await temporarilyUnlockWorkspaceForEdit(adminDb, workspaceId, prevChapterFinalStatus);
  }
  const chapterWriteDb = isAdminUser || chapterWasLocked ? adminDb : db;

  let generatedSections = 0;
  let preservedSections = 0;
  if (replaceExisting) {
    for (const section of draftSections) {
      const { data: savedSection, error: saveSectionError } = await chapterWriteDb
        .from("workspace_sections")
        .upsert(
          {
            workspace_id: workspaceId,
            section_key: section.section_key,
            phase: "project",
            position: section.position,
            current_text: section.current_text,
            status: "draft",
          },
          { onConflict: "workspace_id,section_key" }
        )
        .select("id")
        .single();
      if (saveSectionError || !savedSection) {
        throw new Error(saveSectionError?.message || "Could not save the rebuilt chapter.");
      }
      const { error: versionError } = await chapterWriteDb.from("section_versions").insert({
        section_id: savedSection.id,
        text: section.current_text,
        source: "ai_generated_draft",
        ai_chars_accepted: 0,
      });
      if (versionError) throw new Error(versionError.message || "Could not save the rebuilt chapter version.");
      generatedSections += 1;
    }
  } else {
    const { data: generationStats, error: generationError } = await db.rpc(
      "fill_empty_business_plan_sections",
      {
        p_workspace_id: workspaceId,
        p_user_id: workspace.student_id,
        p_sections: draftSections,
      }
    );
    if (generationError) throw new Error(generationError.message || "Could not save this chapter.");
    const stats = Array.isArray(generationStats) ? generationStats[0] : null;
    generatedSections = Number(stats?.generated_sections) || 0;
    preservedSections = Number(stats?.preserved_sections) || 0;
  }

  if (chapterWasLocked) {
    await adminDb
      .from("project_workspaces")
      .update({ final_project_status: prevChapterFinalStatus })
      .eq("id", workspaceId);
  }

  await db.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: `Drafted ${generatedSections} business plan sections for ${chapterKey}.`,
    auto_generated: true,
    student_signed_at: new Date().toISOString(),
  });
  // Do not invalidate the active Server Component route after each chapter.
  // The client builds chapters sequentially; rendering the full page between
  // commits can fail after a successful save and make the client report a
  // misleading RSC error. The builder refreshes the page once the run ends.

  return { success: true, generatedSections, preservedSections, factReviewWarning };
}

// ---------------------------------------------------------------------------
// buildCompleteBusinessPlanAction
// ---------------------------------------------------------------------------
// A single Server Action request that runs the entire build pipeline:
//   research → save specs → generate all chapters → revalidate once.
//
// Design principles:
//   • Never throws — all failures are returned as { success: false, error }.
//   • revalidatePath is called exactly once, at the very end, after every
//     write has committed. This prevents RSC re-renders mid-build (React #441).
//   • Research failures fall back to a stub so chapter generation still runs.
//   • Chapter failures do NOT abort the run; the client is told how many
//     chapters succeeded so it can retry the rest.
// ---------------------------------------------------------------------------

export type BuildCompleteBusinessPlanResult =
  | {
      success: true;
      businessName: string;
      totalSections: number;
      preservedSections: number;
      researchSources: BusinessPlanResearch["sources"];
      factReviewWarning: boolean;
      chaptersBuilt: number;
      chaptersTotal: number;
    }
  | { success: false; error: string };

export async function buildCompleteBusinessPlanAction(
  formData: FormData
): Promise<BuildCompleteBusinessPlanResult> {
  try {
    return await runCompleteBusinessPlanBuild(formData);
  } catch (error) {
    // Return operational failures as serializable data and keep details in
    // server logs. Database writes completed before a failure remain saved.
    console.error("Business plan build failed unexpectedly", error);
    return {
      success: false,
      error: "The build could not finish. Saved sections are preserved; retry to resume.",
    };
  }
}

async function runCompleteBusinessPlanBuild(
  formData: FormData
): Promise<BuildCompleteBusinessPlanResult> {
  // ── Auth ──────────────────────────────────────────────────────────────────
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    // redirect() throws an internal Next.js error — use a returned error here
    // so the client can show an inline message instead of crashing.
    return { success: false, error: "Your session has expired. Please sign in again." };
  }

  const db = getServerDbClient(supabase);

  // ── Parse inputs ──────────────────────────────────────────────────────────
  const workspaceId = formData.get("workspaceId")?.toString();
  const rawSpecs = formData.get("specs")?.toString();
  const replaceExisting = formData.get("replaceExisting") === "true";

  let aiProvider: BusinessPlanAIProvider = "groq";
  try {
    aiProvider = getBusinessPlanAIProvider(formData);
  } catch {
    return { success: false, error: "Choose Gemini or Groq as the AI provider." };
  }

  if (!workspaceId) return { success: false, error: "Missing workspace ID." };
  if (!rawSpecs) return { success: false, error: "Missing business plan specifications." };
  if (rawSpecs.length > 100_000)
    return { success: false, error: "Business plan details are too large to save." };

  let specs: BusinessPlanSpecs;
  try {
    specs = JSON.parse(rawSpecs) as BusinessPlanSpecs;
  } catch {
    return { success: false, error: "Invalid business plan specifications payload." };
  }
  specs.businessModel = resolveBusinessPlanModel(specs);
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) {
    return { success: false, error: "Invalid business plan specifications payload." };
  }
  specs.businessModel = resolveBusinessPlanModel(specs);
  const isInstitutionalPlan = specs.isInstitutional === true;
  const modelIssues = validateBusinessPlanModelSpecs(specs);
  if (modelIssues.length) return { success: false, error: modelIssues.join(" ") };

  // ── Workspace ownership & status ──────────────────────────────────────────
  const [{ data: profile }, { data: ws }] = await Promise.all([
    db
      .from("profiles")
      .select("role, full_name, admission_number, institutions(name)")
      .eq("id", user.id)
      .maybeSingle(),
    db
      .from("project_workspaces")
      .select(
        "id, student_id, supervisor_id, institution_id, workspace_type, workspace_mode, access_plan, access_expires_at, level, course, status, final_project_status, business_plan_specs"
      )
      .eq("id", workspaceId)
      .single(),
  ]);

  const isAdminUser = profile?.role === "admin";
  if (!ws || (ws.student_id !== user.id && !isAdminUser)) {
    return { success: false, error: "Unauthorized." };
  }
  if (ws.workspace_type !== "business_plan") {
    return { success: false, error: "This workspace is not configured as a TVET Business Plan." };
  }
  if (ws.workspace_type !== "business_plan" && ws.status !== "approved" && ws.status !== "submitted") {
    return {
      success: false,
      error:
        "Your business plan topic must be approved by your supervisor before you can build the full draft.",
    };
  }

  // ── Profile defaults ───────────────────────────────────────────────────────
  const { data: supervisor } = ws.supervisor_id
    ? await db.from("profiles").select("full_name").eq("id", ws.supervisor_id).maybeSingle()
    : { data: null };

  const profileInstitution = profile?.institutions as
    | { name?: string }
    | { name?: string }[]
    | null;
  const profileInstitutionName = Array.isArray(profileInstitution)
    ? profileInstitution[0]?.name
    : profileInstitution?.name;
  const { data: workspaceInstitution } =
    !profileInstitutionName && ws.institution_id
      ? await db.from("institutions").select("name").eq("id", ws.institution_id).maybeSingle()
      : { data: null };

  const priorSpecsRaw = ws.business_plan_specs as (BusinessPlanSpecs & {
    isUploadedDraft?: boolean;
    isAdminMaster?: boolean;
    sourceFileName?: string;
  }) | null;
  const isUploadedDraft = Boolean(priorSpecsRaw?.isUploadedDraft || specs.isUploadedDraft);
  const isAdminMaster = Boolean(isAdminUser || priorSpecsRaw?.isAdminMaster || specs.isAdminMaster);

  if (!isAdminMaster && !isUploadedDraft && !isInstitutionalPlan) {
    const researchNotes = specs.independentResearchNotes?.trim() || "";
    const sourceLines = (specs.independentSources || "")
      .split(/\r?\n|,/)
      .map((value) => value.trim())
      .filter(Boolean);
    if (researchNotes.length < 240 || sourceLines.length < 1) {
      return {
        success: false,
        error: "Add at least 240 characters of independent local research and one source URL before building.",
      };
    }
  }

  if (!isAdminUser && !hasPaidWorkspaceAccess(ws)) {
    const quota = await consumeSandboxBuildQuota(workspaceId, user.id, "full");
    if (!quota.allowed) {
      return {
        success: false,
        error: `Sandbox preview limit reached: ${quota.quota} business-plan preview per student. Activate a Production Pass to continue building.`,
      };
    }
  }

  if (isAdminMaster && !isInstitutionalPlan) {
    specs.candidateName = "{{CANDIDATE_NAME}}";
    specs.admissionNumber = "{{ADMISSION_NUMBER}}";
    specs.institutionName = "{{INSTITUTION_NAME}}";
    specs.supervisorName = "{{SUPERVISOR_NAME}}";
    if (!specs.county?.trim()) specs.county = "{{TARGET_COUNTY}}";
    if (!specs.townOrMarket?.trim()) specs.townOrMarket = "{{TARGET_TOWN}}";
    if (!specs.streetOrBuilding?.trim()) specs.streetOrBuilding = "{{STREET_ADDRESS}}";
    if (!specs.postalAddress?.trim()) specs.postalAddress = "{{POSTAL_ADDRESS}}";
    if (!specs.phone?.trim()) specs.phone = "{{PHONE_NUMBER}}";
    if (!specs.email?.trim()) specs.email = "{{EMAIL_ADDRESS}}";
  } else {
    if (!specs.candidateName && profile?.full_name) specs.candidateName = profile.full_name;
    if (!specs.admissionNumber && profile?.admission_number)
      specs.admissionNumber = profile.admission_number;
    if (!specs.institutionName) {
      const name = profileInstitutionName || workspaceInstitution?.name;
      if (name) specs.institutionName = name;
    }
    if (!specs.supervisorName && supervisor?.full_name) specs.supervisorName = supervisor.full_name;
  }
  if (!specs.course) specs.course = ws.course;

  // ── Validation ────────────────────────────────────────────────────────────
  const requiredText: Array<keyof BusinessPlanSpecs> = isInstitutionalPlan
    ? ["businessName", "industrySector", "institutionName", "course", "county", "townOrMarket", "primaryProduct"]
    : isAdminMaster
    ? ["businessName", "industrySector", "course", "primaryProduct"]
    : ["businessName", "industrySector", "candidateName", "admissionNumber", "institutionName", "course", "county", "townOrMarket", "primaryProduct"];
  const requiredFieldLabels: Partial<Record<keyof BusinessPlanSpecs, string>> = {
    businessName: "Business name",
    industrySector: "Industry sector",
    candidateName: "Candidate name",
    admissionNumber: "Admission number",
    institutionName: "Training institution",
    course: "Course",
    county: "County",
    townOrMarket: "Town or market",
    primaryProduct: "Primary product",
  };
  for (const field of requiredText) {
    if (typeof specs[field] !== "string" || !String(specs[field]).trim()) {
      return {
        success: false,
        error: `${requiredFieldLabels[field] ?? "This field"} is required.`,
      };
    }
  }
  if (
    !["Sole Proprietorship", "Partnership", "Private Limited Company"].includes(
      specs.formOfOwnership
    )
  ) {
    return { success: false, error: "Choose a valid form of ownership." };
  }

  const numericFields: Array<keyof BusinessPlanSpecs> = [
    "unitSellingPrice",
    "unitCostOfProduction",
    "monthlyProductionUnitsYear1",
    "annualGrowthRateYear2",
    "annualGrowthRateYear3",
    "projectedMarketSharePercentage",
    "monthlyRent",
    "preOperationalCosts",
    "workingCapitalBuffer",
    "ownerEquityAmount",
    "loanAmount",
    "loanInterestRateAnnual",
    "loanTenureMonths",
  ];
  for (const field of numericFields) {
    const value = specs[field];
    const lowerBound = field === "annualGrowthRateYear2" || field === "annualGrowthRateYear3" ? -1 : 0;
    const upperBound = field === "loanInterestRateAnnual" || field === "projectedMarketSharePercentage" ? 100 : 1_000_000_000;
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < lowerBound ||
      value > upperBound
    ) {
      return { success: false, error: `Enter a valid value for ${field}.` };
    }
  }

  const lists = [specs.competitors, specs.machinery, specs.rawMaterials, specs.staffing];
  if (lists.some((items) => !Array.isArray(items) || items.length > 100)) {
    return { success: false, error: "Review the competitor, equipment, materials, and staffing lists." };
  }
  const isText = (value: unknown) => typeof value === "string" && value.length <= 2_000;
  const isAmount = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000_000;
  if (
    !specs.competitors.every((item) => item && isText(item.name) && isText(item.location) && isText(item.priceLevel) && isText(item.strengths) && isText(item.weaknesses)) ||
    !specs.machinery.every((item) => item && isText(item.item) && isText(item.supplier) && Number.isInteger(item.quantity) && item.quantity >= 0 && isAmount(item.unitCost)) ||
    !specs.rawMaterials.every((item) => item && isText(item.material) && isText(item.monthlyQuantity) && isText(item.supplier) && isAmount(item.monthlyCost)) ||
    !specs.staffing.every((item) => item && isText(item.position) && isText(item.duties) && isText(item.qualifications) && Number.isInteger(item.count) && item.count >= 0 && isAmount(item.monthlySalary))
  ) {
    return { success: false, error: "Check the values in your competitor, equipment, material, and staffing lists." };
  }
  if (
    !specs.monthlyOverheads ||
    ![
      specs.monthlyOverheads.rent,
      specs.monthlyOverheads.electricity,
      specs.monthlyOverheads.water,
      specs.monthlyOverheads.transport,
      specs.monthlyOverheads.marketing,
      specs.monthlyOverheads.stationeryMisc,
    ].every(isAmount)
  ) {
    return { success: false, error: "Enter valid monthly overhead amounts." };
  }

  // ── 1. Persist specs & commit deterministic bulk draft IMMEDIATELY ───────
  // Save user inputs and deterministic sections BEFORE any external AI/research
  // network call so built work always persists in the DB even if connectivity drops.
  const priorSpecs = ws.business_plan_specs as BusinessPlanSpecs | null;
  const priorResearch = priorSpecs?.research;
  const canReuseResearch = Boolean(
    priorResearch?.summary &&
      Array.isArray(priorResearch.sources) &&
      resolveBusinessPlanModel(priorSpecs) === specs.businessModel &&
      priorSpecs?.businessName === specs.businessName &&
      priorSpecs?.industrySector === specs.industrySector &&
      priorSpecs?.primaryProduct === specs.primaryProduct &&
      priorSpecs?.county === specs.county &&
      priorSpecs?.townOrMarket === specs.townOrMarket
  );

  const locationLabel = formatBusinessPlanLocationLabel(specs.townOrMarket, specs.county);
  const stubResearch: BusinessPlanResearch = canReuseResearch
    ? (priorResearch as BusinessPlanResearch)
    : {
        summary: `Market research for ${specs.businessName} in ${specs.industrySector} (${locationLabel || "Kenya"}).`,
        sources: [],
        searchedAt: new Date().toISOString(),
      };

  // ── Determine pending chapters ────────────────────────────────────────────
  const sectionDefinitions = getWorkspaceSections("business_plan", ws.level, specs.businessModel).filter(
    (definition) => !(
      isInstitutionalPlan &&
      ["prelim.declaration", "prelim.dedication", "prelim.acknowledgements"].includes(definition.key)
    )
  );
  const adminDb = createAdminClient();
  const prevFinalStatus = ws.final_project_status;
  const wasLocked = prevFinalStatus === "pending_review" || prevFinalStatus === "approved";
  const shouldAutoPublish =
    !isInstitutionalPlan &&
    !specs.adminOnly &&
    (isAdminMaster || isUploadedDraft || prevFinalStatus === "approved");
  const writeDb = isAdminUser || wasLocked ? adminDb : db;

  const { data: existingSections, error: existingSectionsError } = await writeDb
    .from("workspace_sections")
    .select("section_key, current_text")
    .eq("workspace_id", workspaceId);
  if (existingSectionsError) {
    return { success: false, error: "Could not check the saved sections. Retry the build." };
  }
  if (wasLocked) {
    await temporarilyUnlockWorkspaceForEdit(adminDb, workspaceId, prevFinalStatus);
  }
  if (isInstitutionalPlan && replaceExisting) {
    const { error: obsoletePreliminariesError } = await writeDb
      .from("workspace_sections")
      .delete()
      .eq("workspace_id", workspaceId)
      .in("section_key", ["prelim.declaration", "prelim.dedication", "prelim.acknowledgements"]);
    if (obsoletePreliminariesError) {
      return { success: false, error: "Could not remove obsolete preliminary pages. Retry the rebuild." };
    }
  }
  const existingByKey = new Map(
    (existingSections || []).map((s) => [s.section_key, s.current_text || ""])
  );
  const hasUserDedication = Boolean(specs.dedicationText?.trim());
  const hasUserAcknowledgements = Boolean(specs.acknowledgementsText?.trim());
  const pendingDefinitions = replaceExisting
    ? sectionDefinitions
    : sectionDefinitions.filter((def) => {
        if (def.key === "prelim.dedication" && hasUserDedication) return true;
        if (def.key === "prelim.acknowledgements" && hasUserAcknowledgements) return true;
        const currentText = existingByKey.get(def.key) || "";
        const starterText = getSectionStarterContent("business_plan", ws.level, def.key, specs.businessModel);
        return !currentText.trim() || (starterText !== "" && currentText === starterText);
      });
  const chapterKeys = [
    ...new Set(pendingDefinitions.map((def) => def.chapter || def.phase)),
  ] as string[];

  // ── Save specs immediately (with prior/stub research) ─────────────────────
  const priorExportMeta = priorSpecs as (BusinessPlanSpecs & {
    export_unlocked?: boolean;
    unlocked_at?: string;
    paystack_reference?: string;
    unlock_paystack_reference?: string;
    unlock_amount_kes?: number;
    till_unlock_request?: Record<string, unknown>;
    isUploadedDraft?: boolean;
    isAdminMaster?: boolean;
    sourceFileName?: string;
  }) | null;
  const savedSpecs: BusinessPlanSpecs & {
    export_unlocked?: boolean;
    unlocked_at?: string;
    paystack_reference?: string;
    unlock_paystack_reference?: string;
    unlock_amount_kes?: number;
    till_unlock_request?: Record<string, unknown>;
  } = {
    ...specs,
    research: stubResearch,
    ...(isUploadedDraft ? { isUploadedDraft: true } : {}),
    ...(isAdminMaster ? { isAdminMaster: true } : {}),
    ...(priorExportMeta?.sourceFileName || specs.sourceFileName
      ? { sourceFileName: priorExportMeta?.sourceFileName || specs.sourceFileName }
      : {}),
    ...(priorExportMeta?.export_unlocked
      ? {
          export_unlocked: true,
          unlocked_at: priorExportMeta.unlocked_at,
          ...(priorExportMeta.paystack_reference
            ? { paystack_reference: priorExportMeta.paystack_reference }
            : {}),
          ...(priorExportMeta.unlock_paystack_reference
            ? { unlock_paystack_reference: priorExportMeta.unlock_paystack_reference }
            : {}),
          ...(priorExportMeta.unlock_amount_kes
            ? { unlock_amount_kes: priorExportMeta.unlock_amount_kes }
            : {}),
        }
      : {}),
    ...(priorExportMeta?.till_unlock_request
      ? { till_unlock_request: priorExportMeta.till_unlock_request }
      : {}),
  };
  const fullTitle = locationLabel
    ? `Business Plan for ${specs.businessName} in ${locationLabel}`
    : `Business Plan for ${specs.businessName}`;
  const executiveProfile = [
    `Business: ${specs.businessName}`,
    `Ownership: ${specs.formOfOwnership}`,
    ...(locationLabel ? [`Location: ${locationLabel}`] : []),
    `Product or service: ${specs.primaryProduct}`,
    `Sector: ${specs.industrySector}`,
  ].join("\n");

  const { error: saveError } = await writeDb
    .from("project_workspaces")
    .update({
      title: fullTitle,
      problem_area: executiveProfile,
      business_plan_specs: savedSpecs,
    })
    .eq("id", workspaceId);
  if (saveError) {
    return {
      success: false,
      error: saveError.message || "Could not save business plan details.",
    };
  }

  const preservedSectionsCount = sectionDefinitions.length - pendingDefinitions.length;
  let totalGeneratedSections = 0;
  let totalPreservedSections = preservedSectionsCount;
  let factReviewWarning = false;
  let chaptersBuilt = 0;

  let activeProvider: BusinessPlanAIProvider = aiProvider;
  let fallbackProvider: BusinessPlanAIProvider | null = null;
  let providerAvailable = false;
  try {
    const resolved = resolveAvailableBusinessPlanProvider(aiProvider);
    activeProvider = resolved.primary;
    fallbackProvider = resolved.fallback;
    providerAvailable = true;
  } catch {
    factReviewWarning = true;
  }

  const scriptedSections = new Map(
    buildCompleteBusinessPlan(savedSpecs).map((s) => [s.section_key, s.content])
  );

  const baselineSections = pendingDefinitions.map((def) => ({
    section_key: def.key,
    position: sectionDefinitions.findIndex((item) => item.key === def.key) + 1,
    current_text:
      scriptedSections.get(def.key) ||
      `### ${def.title}\n\n[Add verified information for this section.]`,
    starter_text: getSectionStarterContent("business_plan", ws.level, def.key, specs.businessModel),
  }));

  const baselineConflicts = getBusinessModelConflictFindings(
    specs,
    baselineSections.map((section) => ({ key: section.section_key, content: section.current_text }))
  );
  if (baselineConflicts.length) {
    return {
      success: false,
      error: `Generated text conflicts with the selected business model in ${baselineConflicts.map((item) => item.sectionKey).join(", ")}. Review the model-specific template before saving.`,
    };
  }

  if (baselineSections.length > 0) {
    if (replaceExisting) {
      for (const section of baselineSections) {
        const { data: savedSection, error: saveSectionError } = await writeDb
          .from("workspace_sections")
          .upsert(
            {
              workspace_id: workspaceId,
              section_key: section.section_key,
              phase: "project",
              position: section.position,
              current_text: section.current_text,
              status: "draft",
            },
            { onConflict: "workspace_id,section_key" }
          )
          .select("id")
          .single();
        if (saveSectionError || !savedSection) {
          factReviewWarning = true;
          continue;
        }
        const { error: versionError } = await writeDb.from("section_versions").insert({
          section_id: savedSection.id,
          text: section.current_text,
          source: "ai_generated_draft",
          ai_chars_accepted: 0,
        });
        if (versionError) factReviewWarning = true;
        totalGeneratedSections += 1;
      }
    } else {
      const { data: generationStats, error: generationError } = await writeDb.rpc(
        "fill_empty_business_plan_sections",
        {
          p_workspace_id: workspaceId,
          p_user_id: ws.student_id,
          p_sections: baselineSections,
        }
      );
      if (generationError) {
        for (const section of baselineSections) {
          const previousText = existingByKey.get(section.section_key);
          const sectionValues = {
            workspace_id: workspaceId,
            section_key: section.section_key,
            phase: "project",
            position: section.position,
            current_text: section.current_text,
            status: "draft",
          };
          const saveResult = previousText === undefined
            ? await db.from("workspace_sections").insert(sectionValues).select("id").maybeSingle()
            : await db
                .from("workspace_sections")
                .update(sectionValues)
                .eq("workspace_id", workspaceId)
                .eq("section_key", section.section_key)
                .eq("current_text", previousText)
                .select("id")
                .maybeSingle();
          const savedSection = saveResult.data;
          if (!savedSection) {
            factReviewWarning = true;
            continue;
          }
          const { error: versionError } = await db.from("section_versions").insert({
            section_id: savedSection.id,
            text: section.current_text,
            source: "ai_generated_draft",
            ai_chars_accepted: 0,
          });
          if (versionError) factReviewWarning = true;
          totalGeneratedSections += 1;
        }
        factReviewWarning = true;
      } else {
        const stats = Array.isArray(generationStats) ? generationStats[0] : null;
        totalGeneratedSections += Number(stats?.generated_sections) || 0;
        totalPreservedSections += Number(stats?.preserved_sections) || 0;
      }
    }
  }

  // ── 1b. Live Research (after deterministic draft is safely persisted) ─────
  let research: BusinessPlanResearch = stubResearch;
  if (!canReuseResearch && providerAvailable) {
    try {
      research = await researchBusinessPlan(specs, activeProvider);
      savedSpecs.research = research;
      await db
        .from("project_workspaces")
        .update({ business_plan_specs: savedSpecs })
        .eq("id", workspaceId);
    } catch {
      factReviewWarning = true;
    }
  } else if (!canReuseResearch) {
    factReviewWarning = true;
  }

  // ── 2. Bounded AI refinement pass across pending chapters ─────────────────
  const aiBuildDeadline = Date.now() + 24_000;
  let aiProviderExhausted = false;

  for (const chapterKey of chapterKeys) {
    const definitions = sectionDefinitions.filter(
      (def) => (def.chapter || def.phase) === chapterKey
    );
    const pending = replaceExisting
      ? definitions
      : definitions.filter((def) => {
          const currentText = existingByKey.get(def.key) || "";
          const starterText = getSectionStarterContent("business_plan", ws.level, def.key, specs.businessModel);
          return !currentText.trim() || (starterText !== "" && currentText === starterText);
        });

    if (pending.length === 0) {
      chaptersBuilt += 1;
      continue;
    }

    if (!providerAvailable || aiProviderExhausted || Date.now() >= aiBuildDeadline) {
      factReviewWarning = true;
      chaptersBuilt += 1;
      continue;
    }

    let aiCorrections = new Map<string, string>();
    try {
      aiCorrections = await draftBusinessPlanSections(
        savedSpecs,
        pending,
        research,
        scriptedSections,
        activeProvider
      );
    } catch (error) {
      if (fallbackProvider && Date.now() < aiBuildDeadline) {
        console.warn(`${activeProvider} build failed, falling back to ${fallbackProvider}:`, error);
        try {
          aiCorrections = await draftBusinessPlanSections(
            savedSpecs,
            pending,
            research,
            scriptedSections,
            fallbackProvider
          );
          activeProvider = fallbackProvider;
          fallbackProvider = null;
        } catch {
          factReviewWarning = true;
          aiProviderExhausted = true;
        }
      } else {
        factReviewWarning = true;
        aiProviderExhausted = true;
      }
    }

    for (const def of pending) {
      const baselineText =
        scriptedSections.get(def.key) ||
        `### ${def.title}\n\n[Add verified information for this section.]`;
      const refinedText = aiCorrections.get(def.key);
      if (!refinedText || refinedText === baselineText) {
        if (!aiCorrections.has(def.key)) factReviewWarning = true;
        continue;
      }
      if (getBusinessModelConflictFindings(specs, [{ key: def.key, content: refinedText }]).length) {
        continue;
      }
      const { data: updatedSection } = await writeDb
        .from("workspace_sections")
        .update({ current_text: refinedText, status: "draft" })
        .eq("workspace_id", workspaceId)
        .eq("section_key", def.key)
        .eq("current_text", baselineText)
        .select("id")
        .maybeSingle();
      if (updatedSection) {
        await writeDb.from("section_versions").insert({
          section_id: updatedSection.id,
          text: refinedText,
          source: "ai_generated_draft",
          ai_chars_accepted: 0,
        });
      }
    }
    chaptersBuilt += 1;
  }

  // ── Auto-submit / auto-publish completed business plan ─────────────────────
  if (!isInstitutionalPlan && !specs.adminOnly) {
    const nextFinalStatus = shouldAutoPublish
      ? "approved"
      : prevFinalStatus === "approved"
      ? "approved"
      : "pending_review";
    await adminDb
      .from("project_workspaces")
      .update({
        status: "approved",
        final_project_status: nextFinalStatus,
        ...(nextFinalStatus === "approved"
          ? { final_project_approved_at: new Date().toISOString() }
          : { final_project_submitted_at: new Date().toISOString() }),
      })
      .eq("id", workspaceId);

    try {
      await queueApprovedBusinessPlanListing(workspaceId, {
        autoPublish: shouldAutoPublish,
        allowDraftLength: isUploadedDraft || isAdminMaster,
      });
    } catch (queueError) {
      console.warn("Could not auto-queue business plan for marketplace review:", queueError);
    }
  } else if (wasLocked) {
    await adminDb
      .from("project_workspaces")
      .update({ final_project_status: prevFinalStatus })
      .eq("id", workspaceId);
  }

  // ── Audit log ─────────────────────────────────────────────────────────────
  const { error: auditLogError } = await writeDb.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: shouldAutoPublish
      ? `Built ${totalGeneratedSections} business plan sections across ${chaptersBuilt} chapters for "${specs.businessName}" and published to Marketplace.`
      : `Built ${totalGeneratedSections} business plan sections across ${chaptersBuilt} chapters for "${specs.businessName}" and submitted to Admin Review.`,
    auto_generated: true,
    student_signed_at: new Date().toISOString(),
  });
  if (auditLogError) factReviewWarning = true;

  // ── Single revalidation at the end ────────────────────────────────────────
  // Called once, after every DB write has committed. This is the only safe
  // point: calling revalidatePath earlier triggers RSC re-renders mid-build.
  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath("/admin");
  revalidatePath("/supervisor");
  revalidatePath("/projects");

  return {
    success: true,
    businessName: specs.businessName,
    totalSections: totalGeneratedSections,
    preservedSections: totalPreservedSections,
    researchSources: research.sources,
    factReviewWarning,
    chaptersBuilt,
    chaptersTotal: chapterKeys.length,
  };
}


async function getBusinessPlanCorrectionActor(workspaceId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in to use the correction chat.");
  const db = getServerDbClient(supabase);
  const [{ data: profile }, { data: workspace }] = await Promise.all([
    db.from("profiles").select("role").eq("id", user.id).single(),
    db.from("project_workspaces")
      .select("id, student_id, supervisor_id, status, final_project_status, workspace_type, level, business_plan_specs, access_plan, access_expires_at")
      .eq("id", workspaceId).maybeSingle(),
  ]);
  if (!workspace || workspace.workspace_type !== "business_plan") throw new Error("Business plan not found.");
  const role = profile?.role;
  const isAllowed = role === "admin" ||
    (role === "supervisor" && workspace.supervisor_id === user.id) ||
    (role === "student" && workspace.student_id === user.id);
  if (!isAllowed) throw new Error("You do not have access to this business plan.");
  if (
    role === "student" &&
    !hasPaidWorkspaceAccess(workspace)
  ) {
    throw new Error("Pay the one-time production document fee to view and edit raw section manuscripts.");
  }
  if (workspace.status === "closed") {
    throw new Error("This project is closed.");
  }
  if (workspace.status !== "approved" && workspace.status !== "submitted") {
    throw new Error("The topic must be approved before correcting project chapters.");
  }
  return { db, user, workspace };
}

export async function chatAboutBusinessPlanFindingAction(formData: FormData): Promise<
  | { success: true; reply: string; proposedText: string; baseText: string; baseUpdatedAt: string }
  | { success: false; error: string }
> {
  try {
  const workspaceId = formData.get("workspaceId")?.toString() || "";
  const sectionKey = formData.get("sectionKey")?.toString() || "";
  const issue = formData.get("issue")?.toString().trim() || "";
  const recommendation = formData.get("recommendation")?.toString().trim() || "";
  const providerValue = formData.get("provider")?.toString();
  const provider: BusinessPlanAIProvider = providerValue === "gemini" ? "gemini" : "groq";
  if (providerValue !== "gemini" && providerValue !== "groq") throw new Error("Choose Gemini or Groq.");
  if (!workspaceId || !sectionKey || !issue || !recommendation || issue.length > 1500 || recommendation.length > 1500) {
    throw new Error("The review finding is incomplete or too long.");
  }
  if (sectionKey.startsWith("ch5.")) throw new Error("AI correction chat is disabled for financial statements and calculated totals.");

  let messages: BusinessPlanCorrectionChatMessage[];
  try {
    const value = JSON.parse(formData.get("messages")?.toString() || "[]");
    if (!Array.isArray(value) || value.length > 10 || value.some((item) =>
      !item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string" || item.content.length > 2000
    )) throw new Error();
    messages = value as BusinessPlanCorrectionChatMessage[];
  } catch {
    throw new Error("The chat history is invalid. Start a new correction chat.");
  }
  if (!messages.length || messages[messages.length - 1].role !== "user") throw new Error("Enter a correction question first.");

  const { db, workspace } = await getBusinessPlanCorrectionActor(workspaceId);
  const specs = workspace.business_plan_specs as BusinessPlanSpecs | null;
  if (!specs) throw new Error("Business plan details are missing.");
  const definitions = getWorkspaceSections("business_plan", workspace.level, resolveBusinessPlanModel(specs));
  const definition = definitions.find((item) => item.key === sectionKey);
  if (!definition) throw new Error("Choose a valid business-plan section.");
  const { data: section } = await db.from("workspace_sections")
    .select("id, current_text, updated_at").eq("workspace_id", workspaceId).eq("section_key", sectionKey).maybeSingle();
  if (!section) throw new Error("The section could not be found.");

  const currentProposal = formData.get("currentProposal")?.toString().slice(0, 30000) || "";
  const result = await respondToBusinessPlanCorrectionChat({
    provider,
    specs,
    sectionKey,
    sectionTitle: definition.title,
    sectionText: section.current_text || "",
    issue,
    recommendation,
    messages,
    currentProposal,
  });
  return {
    success: true,
    ...result,
    baseText: section.current_text || "",
    baseUpdatedAt: section.updated_at,
  };
  } catch (error) {
    console.error("Business plan correction chat failed", error);
    const message = error instanceof Error ? error.message : "The correction chat could not respond.";
    const safeMessage = message
      .replace(/(?:AIza[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z_-]{20,})/g, "[redacted]")
      .slice(0, 500);
    return { success: false, error: safeMessage };
  }
}

export async function applyBusinessPlanCorrectionProposalAction(formData: FormData) {
  const workspaceId = formData.get("workspaceId")?.toString() || "";
  const sectionKey = formData.get("sectionKey")?.toString() || "";
  const proposedText = formData.get("proposedText")?.toString() || "";
  const baseText = formData.get("baseText")?.toString() || "";
  const baseUpdatedAt = formData.get("baseUpdatedAt")?.toString() || "";
  if (!workspaceId || !sectionKey || !proposedText.trim() || proposedText.length > 30000 || !baseUpdatedAt) {
    throw new Error("The correction proposal is invalid.");
  }
  if (sectionKey.startsWith("ch5.")) throw new Error("AI correction cannot edit financial calculations.");
  const { db, user, workspace } = await getBusinessPlanCorrectionActor(workspaceId);
  const specs = workspace.business_plan_specs as BusinessPlanSpecs | null;
  if (!specs) throw new Error("Business plan details are missing.");
  if (getBusinessModelConflictFindings(specs, [{ key: sectionKey, content: proposedText }]).length) {
    throw new Error("This proposal conflicts with the selected business model. Refine it before applying.");
  }
  const { data: section } = await db.from("workspace_sections")
    .select("id, current_text, status, updated_at").eq("workspace_id", workspaceId).eq("section_key", sectionKey).maybeSingle();
  if (!section) throw new Error("The section could not be found.");
  if (section.updated_at !== baseUpdatedAt || section.current_text !== baseText) {
    throw new Error("This section changed after the proposal was prepared. Refresh the review and request a new proposal.");
  }
  if (proposedText === section.current_text) throw new Error("The proposal does not change this section.");

  const { error } = await db.from("workspace_sections").update({
    current_text: proposedText,
    status: section.status === "empty" ? "draft" : section.status,
  }).eq("id", section.id).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message || "Could not apply the correction.");
  const { error: versionError } = await db.from("section_versions").insert({
    section_id: section.id,
    text: proposedText,
    source: "ai_generated_draft",
    ai_chars_accepted: proposedText.length,
  });
  if (versionError) throw new Error(versionError.message || "The correction was saved, but version history could not be updated.");
  await db.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: `Applied an AI-assisted correction to ${sectionKey} after review.`,
    auto_generated: true,
    student_signed_at: workspace.student_id === user.id ? new Date().toISOString() : null,
    supervisor_signed_at: workspace.supervisor_id === user.id ? new Date().toISOString() : null,
  });
  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath(`/supervisor/${workspaceId}`);
  revalidatePath(`/studio/${workspaceId}/write/${encodeURIComponent(sectionKey)}`);
  return { success: true };
}

export async function reviewBusinessPlanDocumentAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspaceId = formData.get("workspaceId")?.toString();
  const aiProvider = getBusinessPlanAIProvider(formData);
  if (!workspaceId) throw new Error("Missing workspace ID.");

  const db = getServerDbClient(supabase);
  const { data: workspace } = await db
    .from("project_workspaces")
    .select("id, student_id, workspace_type, level, business_plan_specs")
    .eq("id", workspaceId)
    .single();
  if (!workspace || workspace.student_id !== user.id) throw new Error("Unauthorized.");
  if (workspace.workspace_type !== "business_plan") throw new Error("This is not a business plan workspace.");

  const specs = workspace.business_plan_specs as BusinessPlanSpecs | null;
  const research = specs?.research;
  if (!specs || !research?.summary || !Array.isArray(research.sources)) {
    throw new Error("Build the business plan before reviewing the full document.");
  }

  const { data: rows, error: rowsError } = await db
    .from("workspace_sections")
    .select("section_key, current_text")
    .eq("workspace_id", workspaceId);
  if (rowsError) throw new Error(rowsError.message || "Could not load the business plan sections.");

  const contentByKey = new Map((rows || []).map((row) => [row.section_key, row.current_text || ""]));
  const sections = getWorkspaceSections("business_plan", workspace.level, resolveBusinessPlanModel(specs))
    .map((definition) => ({
      key: definition.key,
      title: definition.title,
      guidance: definition.guidance,
      content: contentByKey.get(definition.key) || "",
    }))
    .filter((section) => section.content.trim());
  if (sections.length === 0) throw new Error("No generated sections are available to review.");

  const result = await reviewWholeBusinessPlan(
    specs,
    sections,
    research as BusinessPlanResearch,
    aiProvider
  );
  return {
    success: true as const,
    ...result,
    researchSources: research.sources,
  };
}

export async function createAndBuildResearchWorkspace(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const db = getServerDbClient(supabase);
  const { data: existingProfile } = await db
    .from("profiles")
    .select("role, institution_id, full_name, admission_number, institutions(name)")
    .eq("id", user.id)
    .maybeSingle();

  if (!hasStudioAccess(existingProfile)) {
    throw new Error("Project Studio is restricted to enrolled class students. Enter your trainer's Class Access Code first.");
  }

  const isAdminMaster = existingProfile?.role === "admin";
  const level = (formData.get("level")?.toString() === "craft" ? "craft" : "diploma") as WorkspaceLevel;
  const topicId = formData.get("topicId")?.toString().trim() || RESEARCH_TOPIC_CATALOGUE[0].id;
  const kind = (formData.get("kind")?.toString() === "proposal" ? "proposal" : "full") as "proposal" | "full";
  const customTitle = formData.get("customTitle")?.toString().trim();
  const dedicationText = formData.get("dedicationText")?.toString().trim();
  const acknowledgementsText = formData.get("acknowledgementsText")?.toString().trim();
  const researchNotes = formData.get("researchNotes")?.toString().trim() || "";
  const localContext = formData.get("localContext")?.toString().trim() || "";
  const evidenceGap = formData.get("evidenceGap")?.toString().trim() || "";
  const independentSources = formData.get("independentSources")?.toString().trim() || "";
  const sourceLines = independentSources.split(/\r?\n|,/).map((value) => value.trim()).filter(Boolean);

  if (!isAdminMaster && (researchNotes.length < 240 || sourceLines.length < 1)) {
    throw new Error("Add at least 240 characters of independent research notes and one source before submitting the topic.");
  }

  const blueprint = RESEARCH_TOPIC_CATALOGUE.find((t) => t.id === topicId) || RESEARCH_TOPIC_CATALOGUE[0];
  const finalTitle = customTitle || blueprint.title;
  const institutionId = isAdminMaster ? null : (existingProfile?.institution_id || null);

  const { data: workspace, error: wsErr } = await db
    .from("project_workspaces")
    .insert({
      student_id: user.id,
      supervisor_id: null,
      institution_id: institutionId,
      workspace_type: "research_secondary",
      level,
      course: blueprint.course,
      title: finalTitle,
      problem_area: blueprint.problemContext,
      student_evidence: {
        researchNotes: researchNotes || null,
        localContext: localContext || null,
        evidenceGap: evidenceGap || null,
        sources: sourceLines,
      },
      business_plan_specs: {
        ...(isAdminMaster ? { isAdminMaster: true } : {}),
        researchSetup: {
          topicId,
          kind,
          dedicationText: dedicationText || null,
          acknowledgementsText: acknowledgementsText || null,
        },
      },
      status: isAdminMaster ? "approved" : "proposal_pending",
    })
    .select("id")
    .single();

  if (wsErr || !workspace) {
    throw new Error(wsErr?.message || "Failed to create research workspace.");
  }

  if (!isAdminMaster) {
    revalidatePath("/studio");
    redirect(`/studio/${workspace.id}/problem`);
  }

  const specs = buildResearchSpecsFromBlueprint(blueprint, {
    level,
    seed: `${workspace.id}|${blueprint.id}`,
    identity: { mode: "master" },
    kind,
    studentEvidence: { researchNotes, localContext, evidenceGap, sources: sourceLines },
  });
  specs.title = finalTitle;
  if (dedicationText) specs.dedicationText = dedicationText;
  if (acknowledgementsText) specs.acknowledgementsText = acknowledgementsText;

  const generated = buildResearchDocument(specs, kind);
  const rows = generated.map((sec, idx) => ({
    workspace_id: workspace.id,
    section_key: sec.section_key,
    phase: "project",
    position: idx + 1,
    current_text: sec.content,
    status: "draft",
  }));

  const { error: secErr } = await db
    .from("workspace_sections")
    .upsert(rows, { onConflict: "workspace_id,section_key" });

  if (secErr) {
    throw new Error(secErr.message || "Failed to save research sections.");
  }

  try {
    const uniquenessDb = createAdminClient();
    const assessment = await assessWorkspaceUniqueness(uniquenessDb, {
      id: workspace.id,
      workspaceType: "research_secondary",
      level,
      course: blueprint.course,
      title: finalTitle,
      problemArea: blueprint.problemContext,
      studentEvidence: { researchNotes, localContext, evidenceGap, sources: sourceLines },
      specs: { researchSetup: { topicId, kind } },
      manuscript: generated.map((section) => section.content).join("\n\n"),
    });
    await saveWorkspaceUniqueness(uniquenessDb, workspace.id, assessment);
  } catch (uniquenessError) {
    console.warn("Research uniqueness review could not be saved:", uniquenessError);
  }

  if (isAdminMaster) {
    const adminDb = createAdminClient();
    await adminDb
      .from("project_workspaces")
      .update({
        status: "approved",
        final_project_status: "approved",
        final_project_approved_at: new Date().toISOString(),
      })
      .eq("id", workspace.id);
    try {
      await queueApprovedBusinessPlanListing(workspace.id, {
        autoPublish: true,
        allowDraftLength: true,
      });
    } catch (pubErr) {
      console.warn("Could not publish admin research workspace:", pubErr);
    }
    revalidatePath("/projects");
    revalidatePath("/admin");
  }

  revalidatePath("/studio");
  redirect(`/studio/${workspace.id}`);
}

export async function buildCompleteResearchProjectAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspaceId = formData.get("workspaceId")?.toString();
  const kind = (formData.get("kind")?.toString() === "proposal" ? "proposal" : "full") as "proposal" | "full";
  const topicId = formData.get("topicId")?.toString().trim();
  const dedicationText = formData.get("dedicationText")?.toString().trim();
  const acknowledgementsText = formData.get("acknowledgementsText")?.toString().trim();
  const confirmReplace = formData.get("confirmReplace")?.toString() === "true";
  if (!workspaceId) return { error: "Missing workspace ID." };

  const db = getServerDbClient(supabase);
  const [{ data: profile }, { data: workspace }] = await Promise.all([
    db.from("profiles").select("role, full_name, admission_number, institution_id, institutions(name)").eq("id", user.id).maybeSingle(),
    db.from("project_workspaces").select("id, student_id, workspace_type, workspace_mode, access_plan, access_expires_at, level, course, title, problem_area, status, final_project_status, business_plan_specs, student_evidence").eq("id", workspaceId).maybeSingle(),
  ]);

  const isAdmin = profile?.role === "admin";
  if (!workspace || (workspace.student_id !== user.id && !isAdmin)) {
    return { error: "Workspace not found or unauthorized." };
  }
  if (workspace.workspace_type !== "research_secondary") {
    return { error: "Research builder is only available for secondary-data research workspaces." };
  }
  if (!isAdmin && workspace.status !== "approved" && workspace.status !== "submitted") {
    return { error: "Your topic must be approved before research can be built." };
  }
  if (!isAdmin && !hasPaidWorkspaceAccess(workspace)) {
    const quota = await consumeSandboxBuildQuota(workspaceId, user.id, "research");
    if (!quota.allowed) {
      return { error: `Sandbox preview limit reached: ${quota.quota} research preview per student. Activate a Production Pass to continue building.` };
    }
  }

  const wsMeta = workspace.business_plan_specs as {
    isUploadedDraft?: boolean;
    isAdminMaster?: boolean;
  } | null;
  const isUploadedDraft = wsMeta?.isUploadedDraft === true;
  const isAdminMaster = isAdmin || wsMeta?.isAdminMaster === true;
  const shouldAutoPublish =
    isAdminMaster || isUploadedDraft || workspace.final_project_status === "approved";

  const blueprint =
    (topicId ? RESEARCH_TOPIC_CATALOGUE.find((t) => t.id === topicId) : undefined) ||
    findBestResearchBlueprint(workspace.title);

  const specs = buildResearchSpecsFromBlueprint(blueprint, {
    level: workspace.level,
    seed: `${workspace.id}|${blueprint.id}`,
    identity: { mode: "master" },
    kind,
    studentEvidence: (workspace.student_evidence || {}) as {
      researchNotes?: string;
      localContext?: string;
      evidenceGap?: string;
      sources?: string[];
    },
  });
  if (workspace.title) specs.title = workspace.title;
  if (workspace.problem_area) specs.problemContext = workspace.problem_area;
  if (dedicationText) specs.dedicationText = dedicationText;
  if (acknowledgementsText) specs.acknowledgementsText = acknowledgementsText;

  const generated = buildResearchDocument(specs, kind);
  const adminDb = createAdminClient();
  const writeDb = isAdmin || shouldAutoPublish ? adminDb : db;
  const { data: existingRows } = await writeDb
    .from("workspace_sections")
    .select("section_key, current_text")
    .eq("workspace_id", workspaceId);

  const existingByKey = new Map((existingRows || []).map((r) => [r.section_key, r.current_text || ""]));
  const rowsToUpsert = generated
    .map((item, i) => ({ item, position: i + 1 }))
    .filter(({ item }) => {
      if (confirmReplace) return true;
      if (item.section_key === "prelim.dedication" && dedicationText) return true;
      if (item.section_key === "prelim.acknowledgements" && acknowledgementsText) return true;
      const prev = existingByKey.get(item.section_key) || "";
      return !prev.trim();
    })
    .map(({ item, position }) => ({
      workspace_id: workspaceId,
      section_key: item.section_key,
      phase: "project",
      position,
      current_text: item.content,
      status: "draft",
    }));

  const prevFinalStatus = workspace.final_project_status;
  const wasLocked = prevFinalStatus === "pending_review" || prevFinalStatus === "approved";
  if (rowsToUpsert.length > 0) {
    if (wasLocked) {
      await temporarilyUnlockWorkspaceForEdit(adminDb, workspaceId, prevFinalStatus);
    }
    const { error: upsertErr } = await adminDb
      .from("workspace_sections")
      .upsert(rowsToUpsert, { onConflict: "workspace_id,section_key" });
    if (upsertErr) {
      return { error: upsertErr.message || "Could not save research project sections." };
    }
  }

  try {
    const uniquenessDb = createAdminClient();
    const assessment = await assessWorkspaceUniqueness(uniquenessDb, {
      id: workspaceId,
      workspaceType: "research_secondary",
      level: workspace.level,
      course: workspace.course,
      title: workspace.title,
      problemArea: workspace.problem_area,
      studentEvidence: workspace.student_evidence,
      specs: workspace.business_plan_specs,
      manuscript: generated.map((section) => section.content).join("\n\n"),
    });
    await saveWorkspaceUniqueness(uniquenessDb, workspaceId, assessment);
  } catch (uniquenessError) {
    console.warn("Research uniqueness review could not be saved:", uniquenessError);
  }

  if (shouldAutoPublish) {
    await adminDb
      .from("project_workspaces")
      .update({
        status: "approved",
        final_project_status: "approved",
        final_project_approved_at: new Date().toISOString(),
      })
      .eq("id", workspaceId);
    try {
      await queueApprovedBusinessPlanListing(workspaceId, {
        autoPublish: true,
        allowDraftLength: isUploadedDraft || isAdminMaster,
      });
    } catch (pubErr) {
      console.warn("Could not auto-publish research workspace:", pubErr);
    }
  } else if (wasLocked) {
    await adminDb
      .from("project_workspaces")
      .update({ final_project_status: prevFinalStatus })
      .eq("id", workspaceId);
  }

  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath("/projects");
  revalidatePath("/admin");
  return { success: true as const, sectionsCount: generated.length, kind };
}

export async function rebuildUploadedWorkspaceAction(formData: FormData): Promise<
  | {
      success: true;
      sectionsCount: number;
      aiRefinedCount: number;
      marketplaceProjectId?: string;
      warnings: string[];
    }
  | { success: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session has expired. Please sign in again." };

  const workspaceId = formData.get("workspaceId")?.toString();
  if (!workspaceId) return { success: false, error: "Missing workspace ID." };
  const aiProvider = getBusinessPlanAIProvider(formData);
  const customTitle = formData.get("title")?.toString().trim();
  const customProblem = formData.get("problemArea")?.toString().trim();
  const confirmReplace = formData.get("confirmReplace")?.toString() !== "false";

  const db = getServerDbClient(supabase);
  const [{ data: profile }, { data: workspace }] = await Promise.all([
    db
      .from("profiles")
      .select("role, full_name, admission_number, institutions(name)")
      .eq("id", user.id)
      .maybeSingle(),
    db
      .from("project_workspaces")
      .select(
        "id, student_id, supervisor_id, institution_id, workspace_type, level, course, title, problem_area, final_project_status, business_plan_specs"
      )
      .eq("id", workspaceId)
      .maybeSingle(),
  ]);

  const isAdmin = profile?.role === "admin";
  if (!workspace || (workspace.student_id !== user.id && !isAdmin)) {
    return { success: false, error: "Workspace not found or unauthorized." };
  }

  const wsMeta = workspace.business_plan_specs as
    | (Partial<BusinessPlanSpecs> & { isUploadedDraft?: boolean; isAdminMaster?: boolean })
    | null;
  const isAdminMaster = Boolean(isAdmin || wsMeta?.isAdminMaster);

  const [{ data: existingSections }, { data: supervisor }, { data: wsInstitution }] =
    await Promise.all([
      db
        .from("workspace_sections")
        .select("section_key, current_text")
        .eq("workspace_id", workspaceId),
      workspace.supervisor_id
        ? db.from("profiles").select("full_name").eq("id", workspace.supervisor_id).maybeSingle()
        : Promise.resolve({ data: null }),
      workspace.institution_id
        ? db.from("institutions").select("name").eq("id", workspace.institution_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const resolvedModel =
    workspace.workspace_type === "business_plan"
      ? resolveBusinessPlanModel(wsMeta)
      : undefined;
  const sectionDefs = getWorkspaceSections(
    workspace.workspace_type,
    workspace.level,
    resolvedModel
  );
  const existingByKey = new Map(
    (existingSections || []).map((s) => [s.section_key, s.current_text || ""])
  );

  const mappedSections: DraftSectionInput[] = sectionDefs.map((def) => ({
    key: def.key,
    title: def.title,
    guidance: def.guidance,
    minWords: def.minWords ?? 60,
    matchedText: (existingByKey.get(def.key) || "").trim(),
  }));

  const rawInst = profile?.institutions as unknown;
  const profileInstName = Array.isArray(rawInst)
    ? (rawInst[0] as { name?: string })?.name
    : (rawInst as { name?: string })?.name;

  const candidateName = isAdminMaster
    ? "{{CANDIDATE_NAME}}"
    : wsMeta?.candidateName || profile?.full_name || user.email || "Candidate";
  const admissionNumber = isAdminMaster
    ? "{{ADMISSION_NUMBER}}"
    : wsMeta?.admissionNumber || profile?.admission_number || "{{ADMISSION_NUMBER}}";
  const institutionName = isAdminMaster
    ? "{{INSTITUTION_NAME}}"
    : wsMeta?.institutionName || profileInstName || wsInstitution?.name || "TVET Training Institute";
  const supervisorName = isAdminMaster
    ? "{{SUPERVISOR_NAME}}"
    : wsMeta?.supervisorName || supervisor?.full_name || "Project Supervisor";

  const nextTitle = customTitle || workspace.title || "KNEC Project";
  const nextProblemArea = customProblem || workspace.problem_area || nextTitle;

  const refined = await refineDraftToKnecTemplate({
    workspaceType: workspace.workspace_type,
    level: workspace.level,
    course: workspace.course,
    title: nextTitle,
    problemArea: nextProblemArea,
    candidateName,
    admissionNumber,
    institutionName,
    supervisorName,
    mappedSections,
    unmappedText: "",
    businessSpecs: workspace.workspace_type === "business_plan" ? wsMeta : null,
    aiProvider,
    isAdminMaster,
  });

  const adminDb = createAdminClient();
  await temporarilyUnlockWorkspaceForEdit(adminDb, workspaceId, workspace.final_project_status);

  const phaseByKey = new Map(sectionDefs.map((def) => [def.key, def.phase]));
  const rowsToWrite = refined.sections
    .map((sec, idx) => ({ sec, position: idx + 1 }))
    .filter(({ sec }) => confirmReplace || !(existingByKey.get(sec.section_key) || "").trim())
    .map(({ sec, position }) => ({
      workspace_id: workspaceId,
      section_key: sec.section_key,
      phase: phaseByKey.get(sec.section_key) || "project",
      position,
      current_text: sec.content,
      status: "draft" as const,
    }));

  if (rowsToWrite.length > 0) {
    const { data: savedRows, error: secErr } = await adminDb
      .from("workspace_sections")
      .upsert(rowsToWrite, { onConflict: "workspace_id,section_key" })
      .select("id, current_text");
    if (secErr) {
      return { success: false, error: secErr.message || "Failed to save rebuilt sections." };
    }
    if (savedRows?.length) {
      await adminDb.from("section_versions").insert(
        savedRows.map((row) => ({
          section_id: row.id,
          text: row.current_text,
          source: "ai_generated_draft" as const,
          ai_chars_accepted: 0,
        }))
      );
    }
  }

  await adminDb
    .from("project_workspaces")
    .update({
      title: nextTitle,
      problem_area: nextProblemArea,
      status: "approved",
      final_project_status: "approved",
      final_project_approved_at: new Date().toISOString(),
      business_plan_specs: {
        ...(wsMeta || {}),
        ...(refined.resolvedBusinessSpecs || {}),
        isUploadedDraft: true,
        isAdminMaster,
      },
    })
    .eq("id", workspaceId);

  await adminDb.from("project_log_entries").insert({
    workspace_id: workspaceId,
    activity: `Rebuilt draft "${nextTitle}" (${refined.sections.length} KNEC-aligned sections) and published to Marketplace.`,
    auto_generated: true,
    student_signed_at: new Date().toISOString(),
  });

  const warnings = [...refined.warnings];
  let marketplaceProjectId: string | undefined;
  try {
    marketplaceProjectId = await queueApprovedBusinessPlanListing(workspaceId, {
      autoPublish: true,
      allowDraftLength: true,
    });
  } catch (pubErr) {
    warnings.push(
      pubErr instanceof Error
        ? `Marketplace publication pending: ${pubErr.message}`
        : "Marketplace publication pending."
    );
  }

  revalidatePath("/studio");
  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath("/supervisor");
  revalidatePath("/admin");
  revalidatePath("/projects");

  return {
    success: true,
    sectionsCount: refined.sections.length,
    aiRefinedCount: refined.aiRefinedCount,
    marketplaceProjectId,
    warnings,
  };
}

export async function publishBusinessPlanToMarketplace(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspaceId = formData.get("workspaceId")?.toString();
  if (!workspaceId) throw new Error("Missing workspace ID.");

  const db = getServerDbClient(supabase);
  const [{ data: profile }, { data: workspace }] = await Promise.all([
    db.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    db.from("project_workspaces")
      .select("id, student_id, workspace_type, final_project_status, business_plan_specs")
      .eq("id", workspaceId).maybeSingle(),
  ]);
  const isAdmin = profile?.role === "admin";
  if (!workspace || (workspace.student_id !== user.id && !isAdmin)) throw new Error("This project is not yours.");
  if (!["business_plan", "research_secondary", "trade_fabrication"].includes(workspace.workspace_type)) {
    throw new Error("Unsupported workspace type for marketplace listing.");
  }
  const meta = workspace.business_plan_specs as { isUploadedDraft?: boolean; isAdminMaster?: boolean } | null;
  const isUploadedOrAdmin = isAdmin || meta?.isUploadedDraft === true || meta?.isAdminMaster === true;
  if (workspace.final_project_status !== "approved") {
    if (isUploadedOrAdmin) {
      const adminDb = createAdminClient();
      await adminDb.from("project_workspaces").update({
        status: "approved",
        final_project_status: "approved",
        final_project_approved_at: new Date().toISOString(),
      }).eq("id", workspaceId);
    } else {
      throw new Error("A supervisor must approve the complete project before marketplace publication.");
    }
  }

  await queueApprovedBusinessPlanListing(workspaceId, {
    autoPublish: isUploadedOrAdmin,
    allowDraftLength: isUploadedOrAdmin,
  });

  revalidatePath(`/studio/${workspaceId}`);
  revalidatePath("/projects");
  revalidatePath("/admin");
}



