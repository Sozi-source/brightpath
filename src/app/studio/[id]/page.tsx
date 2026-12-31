import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { getWorkspaceSections, type SectionDefinition } from "@/lib/studio/templates";
import { getSectionReviewThreads } from "@/lib/studio/drafts/sectionReviewData";
import { AppShell, type SidebarWorkspaceItem } from "@/components/layout/AppShell";
import { ContentCard } from "@/components/layout/ContentCard";
import { StructuredDescription } from "@/components/ui/StructuredDescription";
import { hasStudioAccess } from "@/lib/studio/quotas/access";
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
import { resolveBusinessPlanModel, type BusinessPlanSpecs } from "@/lib/studio/business-plan/businessPlanTypes";
import { UnlockExportModal } from "./UnlockExportModal";
import { StudioDownloadModal } from "./StudioDownloadModal";
import { ProductionPassModal } from "./ProductionPassModal";
import { verifyWorkspaceProductionPassWithPaystack, verifyWorkspaceUnlockWithPaystack, WORKSPACE_EXPORT_FEE_KES, hasPaidWorkspaceAccess, isProductionPassExpired, downgradeExpiredWorkspaceAccess, getPlatformPricingSettings } from "@/lib/billing/paystack";
import { getProductionPassPlans } from "@/lib/billing/productionPassPlans";
import { getActiveStudentPass } from "@/lib/billing/studentPass";
import { isBusinessPlanProviderConfigured } from "@/lib/studio/business-plan/businessPlanGeneration";
import { formatBriefTitle } from "@/lib/marketplace";
import { TopicPolishCard } from "./TopicPolishCard";
import type { TopicPolishBrief } from "@/lib/studio/drafts/topicPolisher";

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

  const productionExportSettings = await getPlatformPricingSettings();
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
    topicPolish?: TopicPolishBrief;
  } | null;
  const hasPlanContent = (isBusiness || isResearch || isTrade) && sections.some((section) => section.current_text.trim());
  const activeStudentPass = await getActiveStudentPass(user.id);
  const isUnlocked = Boolean(
    profile?.role === "admin" ||
    hasPaidWorkspaceAccess(workspace) ||
    activeStudentPass.active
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

  // Fetch all student workspaces for sidebar switching when owner is viewing
  const { data: studentWorkspacesData } =
    workspace.student_id === user.id
      ? await db
          .from("project_workspaces")
          .select("id, title, workspace_type, workspace_mode, status, workspace_sections(current_text)")
          .eq("student_id", user.id)
          .order("updated_at", { ascending: false })
      : { data: null };

  const allStudentWorkspaces = (studentWorkspacesData as unknown as ProjectWorkspace[] | null) || [];

  const firstIncompleteSection = templateDefs.find((def) => {
    const text = sectionsMap.get(def.key)?.current_text || "";
    return text.trim().split(/\s+/).filter(Boolean).length < (def.minWords || 30);
  });

  const firstIncompleteChapterKey =
    firstIncompleteSection?.chapter || chapterGroups[0]?.chapterKey;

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

  const sidebarWorkspaces: SidebarWorkspaceItem[] =
    allStudentWorkspaces.length > 0
      ? allStudentWorkspaces.map((ws) => {
          const secs = ws.workspace_sections || [];
          const totalSecs = secs.length;
          const doneSecs = secs.filter(
            (s) => s.current_text && s.current_text.trim().length > 30
          ).length;
          const pct = totalSecs > 0 ? Math.round((doneSecs / totalSecs) * 100) : 0;
          const wsStatus: SidebarWorkspaceItem["status"] =
            ws.status === "approved" || ws.status === "submitted"
              ? "approved"
              : ws.status === "proposal_pending"
              ? "pending"
              : "draft";
          return {
            id: ws.id,
            title: ws.title ? formatBriefTitle(ws.title) : "Untitled project",
            typeLabel:
              ws.workspace_type === "trade_fabrication"
                ? "Trade Fabrication"
                : ws.workspace_type === "research_secondary"
                ? "Research Project"
                : "Business Plan",
            workspace_mode: ws.workspace_mode,
            status: wsStatus,
            completedSections: doneSecs,
            totalSections: totalSecs,
            progressPct: pct,
          };
        })
      : [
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
                  <span>Studio</span>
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
                ) : null}

              </div>

              {/* Consolidated Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                {firstIncompleteSection && (
                  <Link
                    href={`/studio/${workspaceId}/write/${encodeURIComponent(firstIncompleteSection.key)}`}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-indigo-700"
                  >
                    <span>{hasPlanContent ? "Continue Writing" : "Start Writing"}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                {hasPlanContent && isBusiness && (
                  <Link
                    href={`/studio/${workspaceId}/research`}
                    className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Research Desk
                  </Link>
                )}
                {hasPlanContent && isUnlocked && (
                  <>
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
                        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <Download className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Download .docx</span>
                      </Link>
                    )}
                  </>
                )}

                {hasPlanContent && !isUnlocked && isProjectComplete && (isBusiness || isResearch || isTrade) && (
                  <>
                    {tillUnlockRequest?.status === "pending" && tillUnlockRequest.code && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                        <Clock className="h-3 w-3" />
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

                {hasPlanContent && canOfferProductionPass && (isBusiness || isResearch || isTrade) && (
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
                        className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Set &amp; Build</span>
                      </button>
                    }
                  />
                ) : isResearch && (workspace.student_id === user.id || profile?.role === "admin") ? (
                  <>
                    {isApproved || profile?.role === "admin" ? (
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
                      <Link
                        href={`/studio/${workspaceId}/problem`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Polish Topic</span>
                      </Link>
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
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <span>{workspace.title ? "Edit Topic" : "Formulate Topic"}</span>
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1.5" aria-label={`Project progress: ${overallProgressPct}%`}>
              <div className="flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <span>Project progress</span>
                <span className="font-mono text-emerald-700">{overallProgressPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={overallProgressPct}>
                <div
                  className="h-full rounded-full bg-emerald-600 transition-[width] duration-500"
                  style={{ width: `${overallProgressPct}%` }}
                />
              </div>
            </div>

            {/* Project Title (Light Plus Jakarta Sans) & Collapsible Concept Profile */}
            <div className="space-y-2">
              <div className="space-y-0.5">
                <div className="text-[11px] font-medium text-slate-500">
                  {isBusiness
                    ? "Business Plan"
                    : workspace.workspace_type === "trade_fabrication"
                    ? "Trade Fabrication"
                    : "Research Project"}
                </div>
                <h1 className="bp-project-title text-xl sm:text-2xl text-slate-900 leading-snug" title={workspace.title || undefined}>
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

        {isApproved && !isBusiness && wsMeta?.topicPolish && (
          <TopicPolishCard brief={wsMeta.topicPolish} />
        )}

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

        {/* 3. Chapters & Sections */}
        <ContentCard
          title="Chapters & Sections"
          headerRight={
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {completedDefinedSections}/{totalDefinedSections} complete
            </span>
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
                            className="px-3.5 py-2.5 sm:px-5 sm:py-3 hover:bg-slate-50/70 transition-colors flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                {isDone ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                ) : (
                                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                )}
                                <span className="text-[12px] sm:text-xs font-semibold text-slate-900 leading-snug">
                                  {def.title}
                                </span>
                                {def.rubricMarks !== undefined && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                                    {def.rubricMarks}m
                                  </span>
                                )}
                                {sectionThreads.length > 0 && (
                                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium shrink-0 ${openComments ? "border-amber-200 bg-amber-50 text-amber-800" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
                                    {openComments ? `${openComments} open` : `${sectionThreads.length} resolved`}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 pl-5 sm:pl-0 shrink-0">
                              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                                {wordCount}w
                              </span>
                              <Link
                                href={`/studio/${workspaceId}/write/${encodeURIComponent(def.key)}`}
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11.5px] sm:text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 transition-colors whitespace-nowrap"
                              >
                                {!isUnlocked && s?.current_text ? (
                                  <>
                                    <Lock className="h-3 w-3 text-amber-600" />
                                    <span>Preview</span>
                                  </>
                                ) : (
                                  <>
                                    <span>{s?.current_text ? "Edit" : "Write"}</span>
                                    <ChevronRight className="h-3 w-3 text-slate-400" />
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

        {/* 4. Final Review */}
        {(workspace.student_id === user.id || profile?.role === "admin") && (isProjectComplete || workspace.final_project_status !== "not_submitted" || isResearch || isTrade) && (
          <ContentCard title="Final Review" icon={CheckCircle2}>
            {workspace.final_project_status === "approved" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-4">
                <div>
                  <p className="text-sm font-medium text-emerald-800">Approved</p>
                  {(isBusiness || isResearch || isTrade) && marketplaceListing && <p className="mt-0.5 text-xs text-slate-600">Listing: {marketplaceListing.status.replaceAll("_", " ")} · KES {Number(marketplaceListing.price_kes).toLocaleString()}</p>}
                </div>
                {marketplaceListing?.status === "published" && <Link href={`/projects/${marketplaceListing.id}`} className="text-xs font-medium text-indigo-700 hover:underline">View listing</Link>}
              </div>
            ) : workspace.final_project_status === "pending_review" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 border-l-4 border-l-amber-400 bg-white p-3 text-xs text-slate-800">
                <span>Submitted · Awaiting review</span>
                {(profile?.role === "admin" || profile?.role === "supervisor") && (
                  <Link href={`/supervisor/${workspaceId}`} className="font-medium text-indigo-700 hover:underline">
                    Open Review →
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2">
                  {workspace.final_project_status === "changes_requested" && latestReview?.review_stage === "final_project" && (
                    <div className="rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white p-3 text-xs text-slate-800">
                      <p className="font-medium text-rose-800">Revisions requested</p>
                      <p className="mt-1">{latestReview.comment}</p>
                    </div>
                  )}
                  <p className="text-xs text-slate-600">
                    {isProjectComplete ? "Ready for final review" : `${incompleteProjectSections} section(s) remaining`}
                  </p>
                </div>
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
