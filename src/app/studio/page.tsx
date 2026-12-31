import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { AppShell, type SidebarWorkspaceItem } from "@/components/layout/AppShell";
import { StudioAccessGate } from "./StudioAccessGate";
import { StudioWorkspaceClient, type StudioProjectItem } from "./StudioWorkspaceClient";
import { hasStudioAccess } from "@/lib/studio/quotas/access";
import type { ProjectWorkspace } from "@/types/database";
import { formatBriefTitle } from "@/lib/marketplace";
import { getReferralDashboardSummary } from "@/lib/billing/referrals";
import { ReferralInviteCard } from "@/components/referrals/ReferralInviteCard";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recent";
  return new Intl.DateTimeFormat("en-KE", {
    month: "short",
    day: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(date);
}

export default async function StudioDashboardPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/studio");
  }

  const db = getServerDbClient(supabase);

  const { data: profile } = await db
    .from("profiles")
    .select("full_name, role, admission_number, course, level, institution_id, institutions(name)")
    .eq("id", user.id)
    .single();

  const { data: workspacesData } = await db
    .from("project_workspaces")
    .select(`
      id,
      student_id,
      supervisor_id,
      institution_id,
      workspace_type,
      workspace_mode,
      access_plan,
      level,
      course,
      title,
      problem_area,
      status,
      final_project_status,
      approved_at,
      submitted_at,
      created_at,
      updated_at,
      workspace_sections(id, section_key, phase, status, current_text)
    `)
    .eq("student_id", user.id)
    .order("updated_at", { ascending: false });

  const workspaces: ProjectWorkspace[] = (workspacesData as unknown as ProjectWorkspace[]) || [];

  const rawInst = profile?.institutions as unknown;
  const institutionName =
    (Array.isArray(rawInst)
      ? (rawInst[0] as { name?: string })?.name
      : (rawInst as { name?: string })?.name) || "Independent Candidate";

  const sidebarWorkspaces: SidebarWorkspaceItem[] = [];
  const studioItems: StudioProjectItem[] = [];

  for (const ws of workspaces) {
    const typeLabel =
      ws.workspace_type === "trade_fabrication"
        ? "Trade Fabrication"
        : ws.workspace_type === "research_secondary"
        ? "Research Project"
        : "Business Plan";

    const sections = ws.workspace_sections || [];
    const totalSections = sections.length;
    const completedSections = sections.filter(
      (s) => s.current_text && s.current_text.trim().length > 30
    ).length;
    const progressPct =
      totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;

    const isCompleted =
      ws.final_project_status === "approved" ||
      ws.status === "submitted" ||
      ws.status === "closed";

    const lifecycle: StudioProjectItem["lifecycle"] = isCompleted
      ? "completed"
      : ws.final_project_status === "pending_review" || ws.status === "proposal_pending"
      ? "review"
      : ws.final_project_status === "changes_requested"
      ? "revisions"
      : "draft";

    const sidebarStatus: SidebarWorkspaceItem["status"] =
      ws.status === "approved" || ws.status === "submitted"
        ? "approved"
        : ws.status === "proposal_pending"
        ? "pending"
        : "draft";

    const briefTitle = ws.title ? formatBriefTitle(ws.title) : "Untitled project";

    sidebarWorkspaces.push({
      id: ws.id,
      title: briefTitle,
      typeLabel,
      workspace_mode: ws.workspace_mode,
      status: sidebarStatus,
      completedSections,
      totalSections,
      progressPct,
    });

    studioItems.push({
      id: ws.id,
      title: briefTitle,
      workspaceType: ws.workspace_type,
      typeLabel,
      levelLabel: ws.level === "craft" ? "Craft" : "Diploma",
      workspaceMode: ws.workspace_mode,
      lifecycle,
      completedSections,
      totalSections,
      progressPct,
      updatedLabel: formatShortDate(ws.updated_at || ws.created_at),
    });
  }

  const canUseStudio = hasStudioAccess(profile);
  const referralSummary = canUseStudio
    ? await getReferralDashboardSummary(user.id, profile?.full_name)
    : null;

  return (
    <AppShell
      user={user}
      profile={profile}
      institutionName={institutionName}
      activeContextTitle={profile?.course || "TVET Project Studio"}
      studioWorkspaces={canUseStudio ? sidebarWorkspaces : undefined}
    >
      {canUseStudio ? (
        <div className="space-y-4">
          <StudioWorkspaceClient items={studioItems} />
          {referralSummary && <ReferralInviteCard summary={referralSummary} compact />}
        </div>
      ) : (
        <StudioAccessGate />
      )}
    </AppShell>
  );
}
