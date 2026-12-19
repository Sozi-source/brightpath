import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { getWorkspaceSections, type SectionDefinition } from "@/lib/studio/templates";
import { getSectionReviewThreads } from "@/lib/studio/sectionReviewData";
import { AppShell, type SidebarWorkspaceItem } from "@/components/layout/AppShell";
import { ContentCard } from "@/components/layout/ContentCard";
import { StructuredDescription } from "@/components/ui/StructuredDescription";
import { hasStudioAccess } from "@/lib/studio/access";
import { DeleteDraftButton } from "../DeleteDraftButton";
import { BusinessPlanBuilderModal } from "./BusinessPlanBuilderModal";
import { ResearchBuilderButton } from "./ResearchBuilderButton";
import { RebuildUploadedDraftButton } from "./RebuildUploadedDraftButton";
import { FinalProjectSubmissionForm } from "./FinalProjectSubmissionForm";
import {
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  ChevronRight,
  ArrowLeft,
  Sparkles,
  Download,
  FileText,
} from "lucide-react";
import type { ProjectWorkspace, WorkspaceSection, SupervisorReview } from "@/types/database";
import { resolveBusinessPlanModel, type BusinessPlanSpecs } from "@/lib/studio/businessPlanTypes";
import { UnlockExportModal } from "./UnlockExportModal";
import { StudioDownloadModal } from "./StudioDownloadModal";
import { ProductionPassModal } from "./ProductionPassModal";
import { verifyWorkspaceProductionPassWithPaystack, verifyWorkspaceUnlockWithPaystack, WORKSPACE_EXPORT_FEE_KES, hasPaidWorkspaceAccess, isProductionPassExpired, downgradeExpiredWorkspaceAccess } from "@/lib/paystack";
import { getProductionPassPlans } from "@/lib/productionPassPlans";
import { SANDBOX_BUILD_LIMITS } from "@/lib/studio/buildQuota";
import { isBusinessPlanProviderConfigured } from "@/lib/studio/businessPlanGeneration";
import { formatBriefTitle } from "@/lib/marketplace";

interface WorkspaceOverviewPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ reference?: string; trxref?: string; unlocked?: string; production?: string }>;
}

export default async function WorkspaceOverviewPage({
  params,
  searchParams,
}: WorkspaceOverviewPageProps) {
  await connection();
  const { id: workspaceId } = await params;
  const resolvedParams = searchParams ? await searchParams : {};
  const redirectRef = (resolvedParams.reference || resolvedParams.trxref)?.trim();

  if (redirectRef) {
    if (resolvedParams.production === "true") {
      await verifyWorkspaceProductionPassWithPaystack(redirectRef, workspaceId);
    } else {
      await verifyWorkspaceUnlockWithPaystack(redirectRef, workspaceId);
    }
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?redirect=/studio/${workspaceId}`);
  }

  const db = getServerDbClient(supabase);

  const { data: productionExportSettings } = await db
    .from("platform_settings")
    .select("production_export_kes, production_pass_7d_kes, production_pass_30d_kes, production_pass_90d_kes")
    .eq("id", 1)
    .maybeSingle();
  const productionExportFeeKes = Number.isFinite(Number(productionExportSettings?.production_export_kes)) && Number(productionExportSettings?.production_export_kes) > 0
    ? Math.round(Number(productionExportSettings?.production_export_kes))
    : WORKSPACE_EXPORT_FEE_KES;
  const productionPassPlans = getProductionPassPlans(productionExportSettings);

  // Fetch student's profile
  const { data: profile } = await db
    .from("profiles")
    .select("full_name, role, admission_number, course, level, institution_id, institutions(name)")
    .eq("id", user.id)
    .single();

  // Fetch workspace details
  const { data: workspaceData } = await db
    .from("project_workspaces")
    .select(`
      id,
      student_id,
      supervisor_id,
      institution_id,
      workspace_type,
      workspace_mode,
      access_plan,
      access_expires_at,
      level,
      course,
      title,
      problem_area,
      business_plan_specs,
      status,
      final_project_status,
      marketplace_price_kes,
      approved_at,
      submitted_at,
      created_at,
      updated_at,
      student:student_id(full_name, admission_number),
      supervisor:supervisor_id(full_name),
      institution:institution_id(name, code)
    `)
    .eq("id", workspaceId)
    .single();

  if (!workspaceData) {
    notFound();
  }

  const workspace = workspaceData as unknown as ProjectWorkspace;

  // Lapsed or never-paid Production passes fall back to Sandbox.
  if (workspace.student_id === user.id && isProductionPassExpired(workspace)) {
    if (await downgradeExpiredWorkspaceAccess(workspace.id)) {
      workspace.workspace_mode = "sandbox";
      workspace.access_plan = "sandbox_free";
    }
  }
  if (!hasStudioAccess(profile)) {
    redirect("/studio");
  }

  // Authorize student (or supervisor/admin)
  if (workspace.student_id !== user.id) {
    if (profile?.role !== "admin" && profile?.role !== "supervisor") {
      redirect("/studio");
    }
  }

  // Fetch all sections
  const { data: sectionsData } = await db
    .from("workspace_sections")
    .select("id, workspace_id, section_key, phase, position, current_text, status, ai_accepted_chars, updated_at")
    .eq("workspace_id", workspaceId)
    .order("position", { ascending: true });

  const sections: WorkspaceSection[] = (sectionsData as WorkspaceSection[]) || [];

  // Fetch recent supervisor reviews
  const { data: reviewsData } = await db
    .from("supervisor_reviews")
    .select("id, status, review_stage, comment, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  const reviews = (reviewsData as SupervisorReview[]) || [];
  const latestReview = reviews[0] || null;
  const sectionReviewThreads = await getSectionReviewThreads(db, workspaceId);

  // Template definitions & KNEC Rubric
  const rawSpecs = workspace.business_plan_specs as Partial<BusinessPlanSpecs> | null;
  const resolvedModel = rawSpecs ? resolveBusinessPlanModel(rawSpecs) : undefined;
  const isInstitutionalPlan = rawSpecs?.isInstitutional === true;
  const templateDefs = getWorkspaceSections(workspace.workspace_type, workspace.level, resolvedModel).filter(
    (def) => !(isInstitutionalPlan && ["prelim.declaration", "prelim.dedication", "prelim.acknowledgements"].includes(def.key))
  );
  const sectionsMap = new Map(sections.map((s) => [s.section_key, s]));

  // Group templateDefs by chapter
  const chapterGroups: { chapterKey: string; chapterTitle: string; defs: SectionDefinition[] }[] = [];
  for (const def of templateDefs) {
    const cKey = def.chapter || "project";
    const cTitle = def.chapterTitle || "Project Sections";
    let group = chapterGroups.find((g) => g.chapterKey === cKey);
    if (!group) {
      group = { chapterKey: cKey, chapterTitle: cTitle, defs: [] };
      chapterGroups.push(group);
    }
    group.defs.push(def);
  }

  const isBusiness = workspace.workspace_type === "business_plan";
  const isResearch = workspace.workspace_type === "research_secondary";
  const isTrade = workspace.workspace_type === "trade_fabrication";
  const wsMeta = workspace.business_plan_specs as {
    export_unlocked?: boolean;
    isUploadedDraft?: boolean;
    isAdminMaster?: boolean;
    till_unlock_request?: { code?: string; status?: string };
  } | null;
  const hasPlanContent = (isBusiness || isResearch || isTrade) && sections.some((section) => section.current_text.trim());
  const isUnlocked = Boolean(
    profile?.role === "admin" ||
    hasPaidWorkspaceAccess(workspace)
  );
  const canOfferProductionPass = profile?.role !== "admin" && !["production_export", "legacy"].includes(workspace.access_plan || "");
  const tillUnlockRequest = wsMeta?.till_unlock_request;
  const hasGroq = isBusinessPlanProviderConfigured("groq");
  const hasGemini = isBusinessPlanProviderConfigured("gemini");
  const totalDefinedSections = templateDefs.length;
  const completedDefinedSections = templateDefs.filter((definition) => {
    const text = sectionsMap.get(definition.key)?.current_text || "";
    return text.trim().split(/\s+/).filter(Boolean).length >= (definition.minWords || 30);
  }).length;
  const overallProgressPct =
    totalDefinedSections > 0 ? Math.round((completedDefinedSections / totalDefinedSections) * 100) : 0;

  const isProjectComplete = completedDefinedSections === totalDefinedSections;
  const incompleteProjectSections = totalDefinedSections - completedDefinedSections;

  const { data: marketplaceListing } = (isBusiness || isResearch || isTrade) && (workspace.student_id === user.id || profile?.role === "admin")
    ? await db.from("projects").select("id, status, price_kes").eq("file_path", `workspace-export:${workspaceId}`).maybeSingle()
    : { data: null };
  const isApproved = workspace.status === "approved" || workspace.status === "submitted";
  const isSubmitted = workspace.status === "submitted";
  const isPending = workspace.status === "proposal_pending";
  const hasChangesRequested = latestReview?.status === "changes_requested" && !isPending && !isSubmitted;

  const firstIncompleteChapterKey =
    chapterGroups.find((group) =>
      group.defs.some((def) => {
        const text = sectionsMap.get(def.key)?.current_text || "";
        return text.trim().split(/\s+/).filter(Boolean).length < (def.minWords || 30);
      })
    )?.chapterKey || chapterGroups[0]?.chapterKey;

  const cleanBusinessTitle = formatBriefTitle(
    workspace.title || (isBusiness ? "Untitled Business Enterprise" : "Untitled Project Workspace")
  );

  const rawInst = profile?.institutions as unknown;
  const institutionName =
    workspace.institution?.name ||
    (Array.isArray(rawInst)
      ? (rawInst[0] as { name?: string })?.name
      : (rawInst as { name?: string })?.name) ||
    "Independent Candidate";

  const sidebarWorkspaces: SidebarWorkspaceItem[] = [
    {
      id: workspace.id,
      title: workspace.title ? formatBriefTitle(workspace.title) : "Untitled project",
      typeLabel: isBusiness ? "Business Plan" : isTrade ? "Trade Fabrication" : "Research Project",
      workspace_mode: workspace.workspace_mode,
      status: isApproved ? "approved" : isPending ? "pending" : "draft",
      completedSections: completedDefinedSections,
      totalSections: totalDefinedSections,
      progressPct: overallProgressPct,
    },
  ];

  return (
    <AppShell
      user={user}
      profile={profile}
      institutionName={institutionName}
      activeContextTitle={workspace.course || "TVET Project Studio"}
      studioWorkspaces={sidebarWorkspaces}
    >
      <div className="space-y-4">
        {/* Payment Confirmation Banner */}
        {isUnlocked && (resolvedParams.unlocked === "true" || redirectRef) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 border-l-4 border-l-emerald-700 bg-white px-4 py-3 text-xs text-slate-800 shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                <strong>Payment confirmed!</strong> Official Word (.docx) export has been unlocked for this workspace.
              </span>
            </div>
            <div className="flex items-center gap-2">
              {workspace.workspace_type === "research_secondary" ? (
                <StudioDownloadModal
                  workspaceId={workspaceId}
                  projectTitle={cleanBusinessTitle}
                  isAdmin={profile?.role === "admin"}
                  defaultFullName={workspace.student?.full_name || ""}
                  defaultAdmissionNumber={workspace.student?.admission_number || ""}
                  defaultInstitution={workspace.institution?.name || ""}
                  defaultSupervisorName={workspace.supervisor?.full_name || ""}
                  buttonLabel="Download .docx"
                  buttonClassName="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 py-1.5 transition-colors cursor-pointer"
                />
              ) : (
                <Link
                  href={`/api/studio/${workspaceId}/export?format=docx`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 py-1.5 transition-colors"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Download .docx</span>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* 1. Unified Compact Workspace Bar & Concept Card (Replaces 4 stacked banners) */}
        <section className="bp-card overflow-hidden">
          <div className="p-5 sm:p-6 space-y-4">
            {/* Top Toolbar: Back Link + Status Pill + Primary Action Buttons */}
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>All Areas</span>
                </Link>

                <span className="text-slate-300">|</span>

                <span className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-[11px] font-semibold ${
                  workspace.workspace_mode === "production"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-indigo-200 bg-indigo-50 text-indigo-800"
                }`}>
                  {workspace.workspace_mode === "production" ? "Production" : "Sandbox"}
                </span>

                {workspace.final_project_status === "approved" ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-700 bg-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <CheckCircle2 className="h-3 w-3 text-white" />
                    <span>Approved & Published</span>
                  </span>
                ) : workspace.final_project_status === "pending_review" ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#b45309] bg-[#b45309] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Clock className="h-3 w-3 text-[#F5A000]" />
                    <span>Under Review</span>
                  </span>
                ) : workspace.final_project_status === "changes_requested" ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-700 bg-rose-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <ShieldAlert className="h-3 w-3 text-white" />
                    <span>Revisions Requested</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Clock className="h-3 w-3 text-slate-200" />
                    <span>Draft Workspace</span>
                  </span>
                )}

                <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                  {completedDefinedSections}/{totalDefinedSections} sections ({overallProgressPct}%)
                </span>
                {!isUnlocked && profile?.role !== "admin" && (
                  <span className="hidden lg:inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    Sandbox: {SANDBOX_BUILD_LIMITS.full} business · {SANDBOX_BUILD_LIMITS.chapter} chapters/day · {SANDBOX_BUILD_LIMITS.research} research
                  </span>
                )}
              </div>

              {/* Consolidated Action Toolbar */}
              <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:justify-end">
                {hasPlanContent && (
                  <Link href={`/studio/${workspaceId}/research`} className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 text-xs font-semibold text-indigo-700 shadow-xs hover:bg-indigo-100">
                    Research Desk
                  </Link>
                )}
                {hasPlanContent && isUnlocked && (
                  <>
                    <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-emerald-700 border border-emerald-700 px-2 py-1 text-[11px] font-semibold text-white">
                      <CheckCircle2 className="h-3 w-3 text-white" />
                      <span>Word Export Unlocked</span>
                    </span>
                    {(isResearch || isTrade) ? (
                      <StudioDownloadModal
                        workspaceId={workspaceId}
                        projectTitle={cleanBusinessTitle}
                        isAdmin={profile?.role === "admin"}
                        defaultFullName={workspace.student?.full_name || ""}
                        defaultAdmissionNumber={workspace.student?.admission_number || ""}
                        defaultInstitution={workspace.institution?.name || ""}
                        defaultSupervisorName={workspace.supervisor?.full_name || ""}
                      />
                    ) : (
                      <Link
                        href={`/api/studio/${workspaceId}/export?format=docx`}
                        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
                      >
                        <Download className="h-4 w-4 text-[#092B68]" />
                        <span>Download Word (.docx)</span>
                      </Link>
                    )}
                  </>
                )}

                {hasPlanContent && !isUnlocked && !isProjectComplete && (isBusiness || isResearch || isTrade) && (
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-600">
                    <Lock className="h-3.5 w-3.5 text-amber-600" />
                    <span>Complete {incompleteProjectSections} more sections to unlock Word</span>
                  </span>
                )}

                {hasPlanContent && !isUnlocked && isProjectComplete && (isBusiness || isResearch || isTrade) && (
                  <>
                    {tillUnlockRequest?.status === "pending" && tillUnlockRequest.code && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-700 bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white">
                        <Clock className="h-3 w-3 text-white" />
                        <span>Till Pending ({tillUnlockRequest.code})</span>
                      </span>
                    )}
                    <UnlockExportModal
                      workspaceId={workspaceId}
                      businessTitle={cleanBusinessTitle}
                      amountKes={productionExportFeeKes}
                    />
                  </>
                )}

                {canOfferProductionPass && (isBusiness || isResearch || isTrade) && (
                  <ProductionPassModal
                    workspaceId={workspaceId}
                    businessTitle={cleanBusinessTitle}
                    plans={productionPassPlans}
                    hasActivePass={workspace.access_plan === "production_pass" && workspace.workspace_mode === "production"}
                  />
                )}

                {isBusiness && (workspace.student_id === user.id || profile?.role === "admin") ? (
                  <BusinessPlanBuilderModal
                    workspaceId={workspaceId}
                    isAdmin={profile?.role === "admin"}
                    defaultCandidateName={workspace.student?.full_name || ""}
                    defaultAdmissionNumber={workspace.student?.admission_number || ""}
                    defaultInstitutionName={workspace.institution?.name || ""}
                    defaultSupervisorName={workspace.supervisor?.full_name || ""}
                    defaultCourse={workspace.course}
                    defaultLevel={workspace.level}
                    initialSpecs={workspace.business_plan_specs as Partial<BusinessPlanSpecs> | undefined}
                    triggerButton={
                      <button
                        type="button"
                        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#092B68] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#07204f] cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{hasPlanContent ? "Configure & Rebuild" : "Build Business Plan"}</span>
                      </button>
                    }
                  />
                ) : isResearch && (workspace.student_id === user.id || profile?.role === "admin") ? (
                  <>
                    <ResearchBuilderButton
                      workspaceId={workspaceId}
                      currentTitle={workspace.title}
                      hasExistingContent={hasPlanContent}
                      isUnlocked={isUnlocked}
                    />
                    {(wsMeta?.isUploadedDraft || profile?.role === "admin") && (
                      <RebuildUploadedDraftButton
                        workspaceId={workspaceId}
                        currentTitle={workspace.title}
                        hasGroq={hasGroq}
                        hasGemini={hasGemini}
                      />
                    )}
                  </>
                ) : (
                  <>
                    {isTrade && (workspace.student_id === user.id || profile?.role === "admin") && (wsMeta?.isUploadedDraft || hasPlanContent) && (
                      <RebuildUploadedDraftButton
                        workspaceId={workspaceId}
                        currentTitle={workspace.title}
                        hasGroq={hasGroq}
                        hasGemini={hasGemini}
                      />
                    )}
                    <Link
                      href={`/studio/${workspaceId}/problem`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      <span>{workspace.title ? "Edit Topic" : "Formulate Topic"}</span>
                      <ChevronRight className="h-3 w-3 text-slate-400" />
                    </Link>
                  </>
                )}



                {workspace.student_id === user.id && (
                  <DeleteDraftButton
                    workspaceId={workspaceId}
                    title={cleanBusinessTitle}
                    redirectAfter
                    compact
                  />
                )}
              </div>
            </div>

            {/* Project Title (Two-Line Format) & Collapsible Concept Profile */}
            <div className="space-y-2">
              <div className="space-y-0.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#092B68]">
                  {isBusiness
                    ? "BUSINESS PLAN"
                    : workspace.workspace_type === "trade_fabrication"
                    ? "TRADE FABRICATION"
                    : "RESEARCH PROJECT"}
                </div>
                <h1 className="bp-project-title text-lg sm:text-xl leading-snug" title={workspace.title || undefined}>
                  {cleanBusinessTitle}
                </h1>
              </div>

              {workspace.problem_area && (
                <details className="group rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-slate-700">
                    <span>{isBusiness ? "Enterprise Profile & Concept Summary" : "Problem Focus & Objectives"}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#092B68]">
                      <span className="group-open:hidden">Show details</span>
                      <span className="hidden group-open:inline">Hide details</span>
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
                    </span>
                  </summary>
                  <div className="mt-2 border-t border-slate-200/70 pt-2">
                    <StructuredDescription text={workspace.problem_area} />
                  </div>
                </details>
              )}
            </div>
          </div>
        </section>

        {/* 2. Supervisor Feedback Alert (Only when changes are requested) */}
        {hasChangesRequested && latestReview && (
          <div className="bg-white border border-slate-200 border-l-4 border-l-rose-700 rounded-xl p-4 space-y-2 shadow-2xs">
            <div className="flex items-center gap-2 text-rose-800 font-semibold text-xs sm:text-sm">
              <ShieldAlert className="h-4 w-4 text-rose-700" />
              <span>Supervisor Feedback</span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
              &ldquo;{latestReview.comment}&rdquo;
            </p>
          </div>
        )}

        {/* 3. Chapters & Sections (Immediately Visible) */}
        <ContentCard
          title="Chapters & Sections"
          headerRight={
            workspace.final_project_status === "approved" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-emerald-700 text-white border border-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                <span>Approved & Published</span>
              </span>
            ) : workspace.final_project_status === "pending_review" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-[#b45309] text-white border border-[#b45309]">
                <Clock className="h-3.5 w-3.5 text-[#F5A000]" />
                <span>Under Review</span>
              </span>
            ) : isProjectComplete && (workspace.student_id === user.id || profile?.role === "admin") ? (
              <FinalProjectSubmissionForm workspaceId={workspaceId} isBusinessPlan={isBusiness || isResearch} defaultPrice={workspace.marketplace_price_kes} />
            ) : (
              <span className="text-xs font-medium text-slate-500">
                {totalDefinedSections - completedDefinedSections} section(s) remaining
              </span>
            )
          }
        >
          <div className="space-y-3">
              {chapterGroups.map((group) => {
                const completedCount = group.defs.filter((d) => {
                  const sec = sectionsMap.get(d.key);
                  const words = sec?.current_text
                    ? sec.current_text.trim().split(/\s+/).length
                    : 0;
                  return words >= (d.minWords || 30);
                }).length;

                return (
                  <details
                    key={group.chapterKey}
                    open={group.chapterKey === firstIncompleteChapterKey || (isResearch && group.chapterKey === "ch1")}
                    className="group rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50/70 px-4 py-3 hover:bg-slate-50 transition-colors">
                      <span className="text-xs font-semibold text-slate-900">{group.chapterTitle}</span>
                      <span className="flex items-center gap-2 text-[11px] font-medium text-slate-600">
                        <span className="font-mono">{completedCount}/{group.defs.length} done</span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
                      </span>
                    </summary>

                    <div className="divide-y divide-slate-100 bg-white">
                      {group.defs.map((def) => {
                        const s = sectionsMap.get(def.key);
                        const wordCount = s?.current_text
                          ? s.current_text.trim().split(/\s+/).length
                          : 0;
                        const isDone = wordCount >= (def.minWords || 30);
                        const sectionThreads = sectionReviewThreads.filter((thread) => thread.section_key === def.key);
                        const openComments = sectionThreads.filter((thread) => thread.status !== "resolved").length;

                        return (
                          <div
                            key={def.key}
                            className="px-5 py-3 hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-4"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-2">
                                {isDone ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                ) : (
                                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                )}
                                <span className="text-xs font-semibold text-slate-900 truncate">
                                  {def.title}
                                </span>
                                {def.rubricMarks !== undefined && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {def.rubricMarks}m
                                  </span>
                                )}
                                {sectionThreads.length > 0 && (
                                  <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${openComments ? "border-[#b45309] bg-[#b45309] text-white" : "border-emerald-700 bg-emerald-700 text-white"}`}>
                                    {openComments ? `${openComments} comment${openComments === 1 ? "" : "s"} open` : `${sectionThreads.length} resolved`}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-[11px] font-mono text-slate-500">
                                {wordCount}w
                              </span>
                              <Link
                                href={`/studio/${workspaceId}/write/${encodeURIComponent(def.key)}`}
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                  !isUnlocked && s?.current_text
                                    ? "bg-[#F5A000] hover:bg-amber-400 text-[#092B68]"
                                    : "bg-[#092B68] hover:bg-[#07204f] text-white"
                                }`}
                              >
                                {!isUnlocked && s?.current_text ? (
                                  <>
                                    <Lock className="h-3 w-3" />
                                    <span>Preview</span>
                                  </>
                                ) : (
                                  <>
                                    <span>{s?.current_text ? "Edit" : "Write"}</span>
                                    <ChevronRight className="h-3 w-3" />
                                  </>
                                )}
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
        </ContentCard>

        {/* 4. Final Project Approval Card */}
        {(workspace.student_id === user.id || profile?.role === "admin") && (isProjectComplete || workspace.final_project_status !== "not_submitted" || isResearch || isTrade) && (
          <ContentCard title="Final Project Approval" icon={CheckCircle2}>
            {workspace.final_project_status === "approved" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 border-l-4 border-l-emerald-700 bg-white p-4">
                <div>
                  <p className="text-sm font-semibold text-emerald-800">Final approval recorded</p>
                  {(isBusiness || isResearch || isTrade) && marketplaceListing && <p className="mt-1 text-xs text-slate-700">Marketplace listing: {marketplaceListing.status.replaceAll("_", " ")} · KES {Number(marketplaceListing.price_kes).toLocaleString()}</p>}
                  {(isBusiness || isResearch || isTrade) && !marketplaceListing && <p className="mt-1 text-xs text-slate-700">Marketplace listing is being prepared for admin review.</p>}
                </div>
                {marketplaceListing?.status === "published" && <Link href={`/projects/${marketplaceListing.id}`} className="text-xs font-semibold text-[#092B68] hover:underline">View on marketplace</Link>}
              </div>
            ) : workspace.final_project_status === "pending_review" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 border-l-4 border-l-[#F5A000] bg-white p-3 text-xs text-slate-800">
                <span>Completed project submitted. Waiting for final supervisor review.</span>
                {(profile?.role === "admin" || profile?.role === "supervisor") && (
                  <Link href={`/supervisor/${workspaceId}`} className="font-semibold text-[#092B68] hover:underline">
                    Open Supervisor Review →
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {workspace.final_project_status === "changes_requested" && latestReview?.review_stage === "final_project" && (
                  <div className="rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white p-3 text-xs text-slate-800">
                    <p className="font-semibold text-rose-800">Final changes requested</p>
                    <p className="mt-1">{latestReview.comment}</p>
                  </div>
                )}
                <p className="text-xs text-slate-700">{isProjectComplete ? "Your completed project is ready for a separate final supervisor review." : `${incompleteProjectSections} section(s) still need content before final review.`}</p>
                {isProjectComplete && (
                  <FinalProjectSubmissionForm
                    workspaceId={workspaceId}
                    isBusinessPlan={isBusiness || isResearch || isTrade}
                    defaultPrice={workspace.marketplace_price_kes}
                  />
                )}
              </div>
            )}
          </ContentCard>
        )}
      </div>
    </AppShell>
  );
}
