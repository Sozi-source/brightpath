import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { getWorkspaceSections } from "@/lib/studio/templates";
import { getSectionReviewThreads } from "@/lib/studio/sectionReviewData";
import {
  polishBusinessPlanSectionAction,
  polishResearchSectionAction,
  saveSectionText,
} from "@/app/studio/actions";
import { getSectionQuestionGuide, type WorkspaceContext } from "@/lib/studio/aiEngine";
import {
  retrieveWorkspaceLibraryEvidence,
  shouldAttachLibraryEvidence,
  type LibraryEvidenceItem,
} from "@/lib/studio/researchLibraryRetrieval";
import {
  resolveNotebookLmUrl,
  getNotebookLmPromptsForSection,
} from "@/lib/studio/notebookLmHelper";
import { SectionEditor, type StepItem } from "./SectionEditor";
import { AppShell } from "@/components/layout/AppShell";
import { hasStudioAccess } from "@/lib/studio/access";
import type { UserProfile } from "@/types/database";
import { resolveBusinessPlanModel, type BusinessPlanSpecs } from "@/lib/studio/businessPlanTypes";
import { formatBriefTitle } from "@/lib/marketplace";
import { WORKSPACE_EXPORT_FEE_KES, getPlatformPricingSettings, hasPaidWorkspaceAccess } from "@/lib/paystack";
import { getProductionPassPlans } from "@/lib/productionPassPlans";
import { isSectionBulkGenerated } from "@/lib/studio/sectionOrigin";
import { getPolishQuotaStatus } from "@/lib/studio/polishQuota";
import { getActiveStudentPass } from "@/lib/studentPass";

interface WriteSectionPageProps {
  params: Promise<{ id: string; sectionKey: string }>;
}

export default async function WriteSectionPage({ params }: WriteSectionPageProps) {
  await connection();
  const { id: workspaceId, sectionKey: rawSectionKey } = await params;
  const sectionKey = decodeURIComponent(rawSectionKey);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?redirect=/studio/${workspaceId}/write/${sectionKey}`);
  }

  const db = getServerDbClient(supabase);

  const { data: profileData } = await db
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const profile = profileData as UserProfile | null;
  if (!hasStudioAccess(profile)) {
    redirect("/studio");
  }

  // Load workspace
  const { data: workspace } = await db
    .from("project_workspaces")
    .select(`
      id,
      title,
      problem_area,
      workspace_type,
      level,
      course,
      status,
      student_id,
      supervisor_id,
      final_project_status,
      access_plan,
      access_expires_at,
      business_plan_specs
    `)
    .eq("id", workspaceId)
    .single();

  if (!workspace) notFound();

  // Authorize student (or supervisor/admin)
  if (workspace.student_id !== user.id && profile?.role !== "admin" && profile?.role !== "supervisor") {
    redirect("/studio");
  }

  const sectionReviewThreads = await getSectionReviewThreads(db, workspaceId);

  // Find section definitions from template
  const rawSpecs = workspace.business_plan_specs as Partial<BusinessPlanSpecs> | null;
  const resolvedModel = rawSpecs ? resolveBusinessPlanModel(rawSpecs) : undefined;
  const isInstitutionalPlan = rawSpecs?.isInstitutional === true;
  const sectionDefs = getWorkspaceSections(workspace.workspace_type, workspace.level, resolvedModel).filter(
    (def) => !(isInstitutionalPlan && ["prelim.declaration", "prelim.dedication", "prelim.acknowledgements"].includes(def.key))
  );
  const sectionDefIndex = sectionDefs.findIndex((s) => s.key === sectionKey);

  if (sectionDefIndex === -1) {
    notFound();
  }

  const sectionDef = sectionDefs[sectionDefIndex];

  // Load all existing sections to build the live step tracker
  const { data: allSectionsData } = await db
    .from("workspace_sections")
    .select("id, section_key, phase, position, current_text, status, updated_at")
    .eq("workspace_id", workspaceId)
    .order("position", { ascending: true });

  const allSections = allSectionsData || [];
  const textMap = new Map(allSections.map((s) => [s.section_key, s.current_text || ""]));

  // Sections belonging to the current chapter (e.g. Chapter 1: 1.1 - 1.8)
  const chapterSections = sectionDefs.filter(
    (s) => (s.chapter || s.phase) === (sectionDef.chapter || sectionDef.phase)
  );
  const currentChapterIndex = chapterSections.findIndex((s) => s.key === sectionKey);

  const prevStepDef = sectionDefIndex > 0 ? sectionDefs[sectionDefIndex - 1] : null;
  const nextStepDef =
    sectionDefIndex < sectionDefs.length - 1 ? sectionDefs[sectionDefIndex + 1] : null;

  const isLocked =
    workspace.status !== "approved" && workspace.status !== "submitted";

  // Build interactive step list for the current chapter
  const steps: StepItem[] = chapterSections.map((sec, idx) => {
    const rawText = textMap.get(sec.key) || "";
    const words = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
    const isDone = words >= (sec.minWords || 30);

    return {
      key: sec.key,
      title: sec.title,
      phase: sec.phase,
      stepNumber: idx + 1,
      isDone,
      isCurrent: sec.key === sectionKey,
      isLocked,
      wordCount: words,
      minWords: sec.minWords || 30,
    };
  });

  const wsContext: WorkspaceContext = {
    title: workspace.title,
    course: workspace.course,
    level: workspace.level,
    problemArea: workspace.problem_area,
    workspaceType: workspace.workspace_type,
  };
  const questionGuide = getSectionQuestionGuide(sectionDef.key, wsContext);

  const { data: settingsData } = await db
    .from("platform_settings")
    .select("notebook_research_url, notebook_fabrication_url, notebook_business_url")
    .eq("id", 1)
    .maybeSingle();

  const { url: notebookUrl, trackName: notebookTrackName } = resolveNotebookLmUrl(
    workspace.workspace_type,
    settingsData
  );

  const notebookPrompts = getNotebookLmPromptsForSection({
    sectionKey: sectionDef.key,
    sectionTitle: sectionDef.title,
    workspaceTitle: workspace.title,
    problemArea: workspace.problem_area,
    course: workspace.course,
    level: workspace.level,
    workspaceType: workspace.workspace_type,
  });

  const activeStudentPass = await getActiveStudentPass(user.id);
  const isExportUnlocked = Boolean(
    profile?.role === "admin" ||
    (profile?.role === "supervisor" && workspace.supervisor_id === user.id) ||
    hasPaidWorkspaceAccess(workspace as unknown as { access_plan?: string | null; access_expires_at?: string | null; business_plan_specs?: unknown }) ||
    activeStudentPass.active
  );

  const currentSectionRow = allSections.find((s) => s.section_key === sectionDef.key);
  const rawSectionText = textMap.get(sectionDef.key) || "";
  const fullSectionWordCount = rawSectionText.trim()
    ? rawSectionText.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const isBulkGenerated =
    !isExportUnlocked && currentSectionRow
      ? await isSectionBulkGenerated({
          id: currentSectionRow.id,
          current_text: rawSectionText,
          starterTemplate: sectionDef.starterTemplate,
        })
      : false;
  const isSectionRedacted = !isExportUnlocked && isBulkGenerated;

  // Never send full bulk-generated text to the client while workspace content is locked,
  // while keeping student-typed Sandbox text completely readable and editable.
  const clientSafeText = isSectionRedacted
    ? `${rawSectionText.trim().split(/\s+/).slice(0, 22).join(" ")} …`
    : rawSectionText;

  const quotaWorkspace =
    activeStudentPass.active &&
    !hasPaidWorkspaceAccess(workspace as unknown as { access_plan?: string | null; access_expires_at?: string | null; business_plan_specs?: unknown })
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
      : {
          id: workspace.id,
          access_plan: (workspace as { access_plan?: string | null }).access_plan,
          access_expires_at: (workspace as { access_expires_at?: string | null }).access_expires_at,
          business_plan_specs: workspace.business_plan_specs,
        };

  const [polishQuota, pricingSettings] = await Promise.all([
    getPolishQuotaStatus({
      userId: user.id,
      workspace: quotaWorkspace,
      role: profile?.role,
    }),
    getPlatformPricingSettings(),
  ]);
  const exportFeeKes =
    Number.isFinite(Number(pricingSettings?.production_export_kes)) &&
    Number(pricingSettings?.production_export_kes) > 0
      ? Math.round(Number(pricingSettings?.production_export_kes))
      : WORKSPACE_EXPORT_FEE_KES;
  const passPlans = getProductionPassPlans(pricingSettings);

  let libraryEvidence: LibraryEvidenceItem[] = [];
  if (shouldAttachLibraryEvidence(sectionDef.key, workspace.workspace_type)) {
    const query = [
      sectionDef.title,
      workspace.title,
      workspace.problem_area,
      !isSectionRedacted ? rawSectionText.slice(0, 300) : "",
    ]
      .filter(Boolean)
      .join(" ");
    const retrieved = await retrieveWorkspaceLibraryEvidence({
      admin: db,
      workspaceId: workspace.id,
      query,
      limit: 5,
      charBudget: 4_500,
      includePendingWorkspace: false,
    });
    libraryEvidence = retrieved.items;
  }

  return (
    <AppShell
      user={user}
      profile={profile}
      activeContextTitle={sectionDef.title}
    >
      <SectionEditor
        workspaceId={workspace.id}
        workspaceTitle={workspace.title ? formatBriefTitle(workspace.title) : workspace.course}
        course={workspace.course}
        sectionKey={sectionDef.key}
        sectionTitle={sectionDef.title}
        chapterTitle={sectionDef.chapterTitle || "Chapter"}
        guidance={sectionDef.guidance}
        rubricMarks={sectionDef.rubricMarks}
        minWords={sectionDef.minWords}
        phase={sectionDef.phase}
        isLocked={isLocked}
        isExportUnlocked={isExportUnlocked}
        isContentRedacted={isSectionRedacted}
        lockedWordCount={isSectionRedacted ? fullSectionWordCount : undefined}
        polishQuota={polishQuota}
        exportFeeKes={exportFeeKes}
        passPlans={passPlans}
        currentText={clientSafeText}
        reviewThreads={sectionReviewThreads.filter((thread) => thread.section_key === sectionDef.key)}
        currentSectionUpdatedAt={currentSectionRow?.updated_at || ""}
        viewerRole={profile?.role || "student"}
        canReview={(profile?.role === "admin" || (profile?.role === "supervisor" && workspace.supervisor_id === user.id)) && workspace.status !== "closed" && workspace.final_project_status !== "approved"}
        canReply={workspace.status !== "closed" && workspace.final_project_status !== "approved"}
        questionGuide={questionGuide}
        notebookUrl={notebookUrl}
        notebookTrackName={notebookTrackName}
        notebookPrompts={notebookPrompts}
        libraryEvidence={libraryEvidence}
        steps={steps}
        currentStepIndex={currentChapterIndex}
        prevStep={prevStepDef ? { key: prevStepDef.key, title: prevStepDef.title } : null}
        nextStep={nextStepDef ? { key: nextStepDef.key, title: nextStepDef.title } : null}
        saveAction={saveSectionText}
        polishAction={
          !isLocked && !isSectionRedacted
            ? workspace.workspace_type === "business_plan"
              ? polishBusinessPlanSectionAction
              : polishResearchSectionAction
            : undefined
        }
      />
    </AppShell>
  );
}
