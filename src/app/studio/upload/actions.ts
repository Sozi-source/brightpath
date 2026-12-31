"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, getServerDbClient } from "@/lib/supabase/admin";
import { hasStudioAccess } from "@/lib/studio/quotas/access";
import { queueApprovedBusinessPlanListing } from "@/lib/studio/drafts/marketplaceListing";
import {
  analyzeDraftDocument,
  parseUploadedDraftFile,
  type DraftAnalysisResult,
} from "@/lib/studio/drafts/draftParser";
import {
  refineDraftToKnecTemplate,
  type DraftSectionInput,
} from "@/lib/studio/drafts/draftRefiner";
import type { BusinessPlanAIProvider } from "@/lib/studio/business-plan/businessPlanGeneration";
import type { BusinessPlanModel, BusinessPlanSpecs } from "@/lib/studio/business-plan/businessPlanTypes";
import { getWorkspaceSections } from "@/lib/studio/templates";
import type { WorkspaceLevel, WorkspaceType } from "@/types/database";

const VALID_WORKSPACE_TYPES: WorkspaceType[] = [
  "business_plan",
  "research_secondary",
  "trade_fabrication",
];

export type AnalyzeDraftResponse =
  | { success: true; analysis: DraftAnalysisResult }
  | { success: false; error: string };

export type BuildRefinedWorkspaceResponse =
  | {
      success: true;
      workspaceId: string;
      totalSections: number;
      aiRefinedCount: number;
      warnings: string[];
      marketplaceProjectId?: string;
    }
  | { success: false; error: string };

export async function analyzeUploadedDraftAction(
  formData: FormData
): Promise<AnalyzeDraftResponse> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: "Sign in to upload and refine a draft." };
    }

    const db = getServerDbClient(supabase);
    const { data: profile } = await db
      .from("profiles")
      .select("role, institution_id")
      .eq("id", user.id)
      .maybeSingle();

    if (!hasStudioAccess(profile)) {
      return {
        success: false,
        error: "Project Studio is restricted to enrolled class students. Enter your trainer's Class Access Code first.",
      };
    }

    const rawType = formData.get("workspaceType")?.toString() as WorkspaceType;
    const workspaceType: WorkspaceType = VALID_WORKSPACE_TYPES.includes(rawType)
      ? rawType
      : "business_plan";
    const level: WorkspaceLevel =
      formData.get("level")?.toString() === "craft" ? "craft" : "diploma";
    const businessModelOverride = (formData.get("businessModel")?.toString() || "auto") as
      | BusinessPlanModel
      | "auto";
    const aiProvider: BusinessPlanAIProvider =
      formData.get("aiProvider")?.toString() === "gemini" ? "gemini" : "groq";

    const uploadedFile = formData.get("draftFile");
    const pastedText = formData.get("pastedText")?.toString() || "";

    let rawText = "";
    let sourceFileName = "Pasted Draft";
    let fileFormat = "TEXT";
    let parseWarnings: string[] = [];

    if (uploadedFile && typeof uploadedFile === "object" && "arrayBuffer" in uploadedFile && uploadedFile.size > 0) {
      const arrayBuf = await uploadedFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const parsed = await parseUploadedDraftFile({
        name: uploadedFile.name || "draft.docx",
        type: uploadedFile.type || "",
        buffer,
      });
      rawText = parsed.text;
      sourceFileName = uploadedFile.name || "Uploaded Draft";
      fileFormat = parsed.fileFormat;
      parseWarnings = parsed.warnings;
    } else if (pastedText.trim()) {
      rawText = pastedText.trim();
      sourceFileName = "Pasted Draft";
      fileFormat = "TEXT";
    } else {
      return {
        success: false,
        error: "Upload a draft document (.docx, .txt, .md, .pdf) or paste your draft text first.",
      };
    }

    const analysis = await analyzeDraftDocument({
      rawText,
      sourceFileName,
      fileFormat,
      workspaceType,
      level,
      businessModelOverride,
      warnings: parseWarnings,
      aiProvider,
    });

    return { success: true, analysis };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Could not analyze the uploaded draft.",
    };
  }
}

export async function buildRefinedWorkspaceFromDraftAction(
  formData: FormData
): Promise<BuildRefinedWorkspaceResponse> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: "Your session has expired. Please sign in again." };
    }

    const db = getServerDbClient(supabase);
    const [{ data: existingProfile }, { data: defaultInst }, { data: defaultSupervisor }] =
      await Promise.all([
        db
          .from("profiles")
          .select("role, institution_id, full_name, admission_number, institutions(name)")
          .eq("id", user.id)
          .maybeSingle(),
        db.from("institutions").select("id, name").limit(1).maybeSingle(),
        db.from("profiles").select("id, full_name").in("role", ["supervisor", "admin"]).limit(1).maybeSingle(),
      ]);

    if (!hasStudioAccess(existingProfile)) {
      return {
        success: false,
        error: "Project Studio is restricted to enrolled class students. Enter your trainer's Class Access Code first.",
      };
    }

    const rawType = formData.get("workspaceType")?.toString() as WorkspaceType;
    if (!VALID_WORKSPACE_TYPES.includes(rawType)) {
      return { success: false, error: "Choose a valid KNEC template type." };
    }
    const workspaceType = rawType;
    const level: WorkspaceLevel =
      formData.get("level")?.toString() === "craft" ? "craft" : "diploma";
    const course = formData.get("course")?.toString().trim() || "";
    const admissionNumber = formData.get("admissionNumber")?.toString().trim() || "";
    const title = formData.get("title")?.toString().trim() || "";
    const problemArea = formData.get("problemArea")?.toString().trim() || "";
    const privacyConsent = formData.get("privacyConsent")?.toString();
    const aiProvider: BusinessPlanAIProvider =
      formData.get("aiProvider")?.toString() === "gemini" ? "gemini" : "groq";

    const isAdminMaster = existingProfile?.role === "admin";

    if (!course) {
      return { success: false, error: "Course name is required." };
    }
    if (!isAdminMaster && !admissionNumber) {
      return { success: false, error: "Student admission / registration number is required." };
    }
    if (!title || title.length < 4) {
      return { success: false, error: "Enter a project or business title (at least 4 characters)." };
    }
    if (privacyConsent !== "on") {
      return { success: false, error: "Confirm the privacy notice to build your workspace." };
    }

    const rawMapped = formData.get("mappedSections")?.toString() || "[]";
    const unmappedText = formData.get("unmappedText")?.toString() || "";
    const rawBusinessSpecs = formData.get("businessSpecs")?.toString() || "";
    const sourceFileName = formData.get("sourceFileName")?.toString().trim() || "Uploaded Draft";

    let mappedSections: DraftSectionInput[] = [];
    try {
      const parsed = JSON.parse(rawMapped);
      if (Array.isArray(parsed)) mappedSections = parsed as DraftSectionInput[];
    } catch {
      return { success: false, error: "Invalid mapped sections payload. Re-analyze the draft." };
    }

    let businessSpecs: Partial<BusinessPlanSpecs> | null = null;
    if (workspaceType === "business_plan" && rawBusinessSpecs) {
      try {
        businessSpecs = JSON.parse(rawBusinessSpecs) as Partial<BusinessPlanSpecs>;
      } catch {
        return { success: false, error: "Invalid business plan details." };
      }
    }

    const institutionId = isAdminMaster ? null : (existingProfile?.institution_id || defaultInst?.id || null);
    const supervisorId = isAdminMaster ? null : (defaultSupervisor?.id || null);

    const rawInst = existingProfile?.institutions as unknown;
    const resolvedInstitutionName = isAdminMaster
      ? "{{INSTITUTION_NAME}}"
      : (Array.isArray(rawInst)
          ? (rawInst[0] as { name?: string })?.name
          : (rawInst as { name?: string })?.name) ||
        defaultInst?.name ||
        "TVET Training Institute";

    if (!isAdminMaster) {
      await db
        .from("profiles")
        .update({
          admission_number: admissionNumber,
          institution_id: institutionId,
          course,
          level,
        })
        .eq("id", user.id);
    }

    const candidateName = isAdminMaster
      ? "{{CANDIDATE_NAME}}"
      : existingProfile?.full_name || user.email || "Candidate";
    const resolvedAdmissionNumber = isAdminMaster
      ? "{{ADMISSION_NUMBER}}"
      : admissionNumber;
    const supervisorName = isAdminMaster
      ? "{{SUPERVISOR_NAME}}"
      : defaultSupervisor?.full_name || "Project Supervisor";

    const refined = await refineDraftToKnecTemplate({
      workspaceType,
      level,
      course,
      title,
      problemArea,
      candidateName,
      admissionNumber: resolvedAdmissionNumber,
      institutionName: resolvedInstitutionName,
      supervisorName,
      mappedSections,
      unmappedText,
      businessSpecs,
      aiProvider,
      isAdminMaster,
    });

    const hasSpecificTown =
      refined.resolvedBusinessSpecs?.townOrMarket &&
      !refined.resolvedBusinessSpecs.townOrMarket.includes("{{");
    const hasSpecificCounty =
      refined.resolvedBusinessSpecs?.county &&
      !refined.resolvedBusinessSpecs.county.includes("{{");
    const locationLabel =
      hasSpecificTown && hasSpecificCounty
        ? `${refined.resolvedBusinessSpecs!.townOrMarket}, ${refined.resolvedBusinessSpecs!.county}`
        : hasSpecificTown
        ? refined.resolvedBusinessSpecs!.townOrMarket
        : hasSpecificCounty
        ? `${refined.resolvedBusinessSpecs!.county} County`
        : "";

    const finalTitle =
      workspaceType === "business_plan" && refined.resolvedBusinessSpecs
        ? locationLabel
          ? `Business Plan for ${refined.resolvedBusinessSpecs.businessName} in ${locationLabel}`
          : `Business Plan for ${refined.resolvedBusinessSpecs.businessName}`
        : title;

    const finalProblemArea =
      workspaceType === "business_plan" && refined.resolvedBusinessSpecs
        ? [
            `Business: ${refined.resolvedBusinessSpecs.businessName}`,
            `Ownership: ${refined.resolvedBusinessSpecs.formOfOwnership}`,
            ...(locationLabel ? [`Location: ${locationLabel}`] : []),
            `Product or service: ${refined.resolvedBusinessSpecs.primaryProduct}`,
            `Sector: ${refined.resolvedBusinessSpecs.industrySector}`,
          ].join("\n")
        : problemArea || title;

    const storedBusinessSpecs =
      workspaceType === "business_plan" && refined.resolvedBusinessSpecs
        ? {
            ...refined.resolvedBusinessSpecs,
            isUploadedDraft: true,
            isAdminMaster,
            sourceFileName,
          }
        : {
            isUploadedDraft: true,
            isAdminMaster,
            sourceFileName,
          };

    const { data: workspace, error: wsErr } = await db
      .from("project_workspaces")
      .insert({
        student_id: user.id,
        supervisor_id: supervisorId,
        institution_id: institutionId,
        workspace_type: workspaceType,
        level,
        course,
        title: finalTitle,
        problem_area: finalProblemArea,
        business_plan_specs: storedBusinessSpecs,
        status: "approved",
      })
      .select("id")
      .single();

    if (wsErr || !workspace) {
      return {
        success: false,
        error: wsErr?.message || "Could not create the refined workspace.",
      };
    }

    const defPhaseMap = new Map(
      getWorkspaceSections(
        workspaceType,
        level,
        refined.resolvedBusinessSpecs?.businessModel
      ).map((d) => [d.key, d.phase])
    );

    const sectionRows = refined.sections.map((sec, idx) => ({
      workspace_id: workspace.id,
      section_key: sec.section_key,
      phase: defPhaseMap.get(sec.section_key) || "project",
      position: idx + 1,
      current_text: sec.content,
      status: "draft" as const,
    }));

    const { data: savedSections, error: secErr } = await db
      .from("workspace_sections")
      .upsert(sectionRows, { onConflict: "workspace_id,section_key" })
      .select("id, section_key");

    if (secErr) {
      return {
        success: false,
        error: secErr.message || "Workspace created, but failed to save refined sections.",
      };
    }

    // Record version history: raw uploaded draft (if matched) followed by refined KNEC build
    const sectionIdByKey = new Map(
      (savedSections || []).map((s) => [s.section_key, s.id])
    );
    const versionRows: Array<{
      section_id: string;
      text: string;
      source: "student_typed" | "ai_generated_draft";
      ai_chars_accepted: number;
    }> = [];

    for (const sec of refined.sections) {
      const sectionId = sectionIdByKey.get(sec.section_key);
      if (!sectionId) continue;
      if (sec.rawDraftText) {
        versionRows.push({
          section_id: sectionId,
          text: sec.rawDraftText,
          source: "student_typed",
          ai_chars_accepted: 0,
        });
      }
      versionRows.push({
        section_id: sectionId,
        text: sec.content,
        source: "ai_generated_draft",
        ai_chars_accepted: 0,
      });
    }

    if (versionRows.length > 0) {
      await db.from("section_versions").insert(versionRows);
    }

    await db.from("project_log_entries").insert({
      workspace_id: workspace.id,
      activity: `Uploaded draft "${sourceFileName}" and built ${refined.sections.length} KNEC-aligned sections (${refined.aiRefinedCount} AI-refined).`,
      auto_generated: true,
      student_signed_at: new Date().toISOString(),
    });

    const adminDb = createAdminClient();
    await adminDb
      .from("project_workspaces")
      .update({
        status: "approved",
        final_project_status: "approved",
        final_project_approved_at: new Date().toISOString(),
      })
      .eq("id", workspace.id);

    const warnings = [...refined.warnings];
    let marketplaceProjectId: string | undefined;
    try {
      marketplaceProjectId = await queueApprovedBusinessPlanListing(workspace.id, {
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
    revalidatePath(`/studio/${workspace.id}`);
    revalidatePath("/supervisor");
    revalidatePath("/admin");
    revalidatePath("/projects");

    return {
      success: true,
      workspaceId: workspace.id,
      totalSections: refined.sections.length,
      aiRefinedCount: refined.aiRefinedCount,
      warnings,
      marketplaceProjectId,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Could not build refined work from draft.",
    };
  }
}
