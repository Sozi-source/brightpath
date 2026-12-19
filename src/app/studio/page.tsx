import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { AppShell, type SidebarWorkspaceItem } from "@/components/layout/AppShell";
import { ProjectAreaCatalog } from "@/components/studio/ProjectAreaCatalog";
import { StudioAccessGate } from "./StudioAccessGate";
import { hasStudioAccess } from "@/lib/studio/access";
import Link from "next/link";
import { BookOpen, ArrowRight, UploadCloud } from "lucide-react";
import type { ProjectWorkspace } from "@/types/database";
import { formatBriefTitle } from "@/lib/marketplace";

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

  // Fetch student's profile and active workspaces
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
      approved_at,
      submitted_at,
      created_at,
      updated_at,
      supervisor:supervisor_id(full_name),
      institution:institution_id(name, code),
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

  const sidebarWorkspaces: SidebarWorkspaceItem[] = workspaces.map((ws) => {
    const typeLabel =
      ws.workspace_type === "trade_fabrication"
        ? "Trade Fabrication"
        : ws.workspace_type === "research_secondary"
        ? "Secondary Research"
        : "Business Plan";

    const sections = ws.workspace_sections || [];
    const totalSections = sections.length;
    const completedSections = sections.filter(
      (s) => s.current_text && s.current_text.trim().length > 30
    ).length;
    const progressPct =
      totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;

    const status: SidebarWorkspaceItem["status"] =
      ws.status === "approved" || ws.status === "submitted"
        ? "approved"
        : ws.status === "proposal_pending"
        ? "pending"
        : "draft";

    return {
      id: ws.id,
      title: ws.title ? formatBriefTitle(ws.title) : "Untitled project",
      typeLabel,
      workspace_mode: ws.workspace_mode,
      status,
      completedSections,
      totalSections,
      progressPct,
    };
  });

  const canUseStudio = hasStudioAccess(profile);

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
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-semibold tracking-tight text-slate-900">
                  Project Studio
                </div>
                <div className="text-xs text-slate-500">
                  Sandbox and production workspaces
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/studio/upload"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <UploadCloud className="h-3.5 w-3.5 text-blue-700" />
                <span>Upload</span>
              </Link>
              <Link
                href="/studio/research/new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#092B68] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07204f] transition-colors"
              >
                <span>New Project</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {sidebarWorkspaces.length > 0 && (
            <div className="bp-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  My Projects ({sidebarWorkspaces.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {sidebarWorkspaces.map((ws) => (
                  <div
                    key={ws.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="bp-project-title truncate text-[13px] font-medium text-slate-900">{ws.title}</span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          ws.workspace_mode === "production"
                            ? "bg-amber-50 text-amber-700"
                            : ws.workspace_mode === "enterprise"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-indigo-50 text-indigo-700"
                        }`}>
                          {ws.workspace_mode === "production" ? "Production" : ws.workspace_mode === "enterprise" ? "Enterprise" : "Sandbox"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/studio/${ws.id}`}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        Open
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <ProjectAreaCatalog
            isAdmin={profile?.role === "admin"}
            candidateName={profile?.full_name || user.email || "Candidate"}
            admissionNumber={profile?.admission_number || ""}
            course={profile?.course || "Diploma in Human Nutrition and Dietetics"}
            level={profile?.level || "diploma"}
            currentWorkspacesCount={workspaces.length}
          />
        </div>
      ) : (
        <StudioAccessGate />
      )}
    </AppShell>
  );
}
