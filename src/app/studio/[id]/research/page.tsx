import Link from "next/link";
import { connection } from "next/server";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { AppShell } from "@/components/layout/AppShell";
import { ResearchDesk } from "@/components/research/ResearchDesk";
import { RESEARCH_SOURCE_LIST_COLUMNS } from "@/lib/studio/research/researchSources";
import type { ProjectWorkspace, ResearchSource, UserProfile } from "@/types/database";

interface ResearchDeskPageProps { params: Promise<{ id: string }> }

export default async function WorkspaceResearchDeskPage({ params }: ResearchDeskPageProps) {
  await connection();
  const { id: workspaceId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?redirect=/studio/${workspaceId}/research`);
  const db = getServerDbClient(supabase);
  const [{ data: profileData }, { data: workspaceData }] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db.from("project_workspaces").select("id, student_id, supervisor_id, institution_id, title, course, workspace_type").eq("id", workspaceId).maybeSingle(),
  ]);
  const workspace = workspaceData as unknown as Pick<ProjectWorkspace, "id" | "student_id" | "supervisor_id" | "institution_id" | "title" | "course" | "workspace_type"> | null;
  const profile = profileData as unknown as UserProfile | null;
  if (!workspace || (workspace.student_id !== user.id && workspace.supervisor_id !== user.id && profile?.role !== "admin")) notFound();

  const [{ data: globalSources }, { data: workspaceSources }] = await Promise.all([
    db.from("research_sources").select(RESEARCH_SOURCE_LIST_COLUMNS).eq("scope", "global").eq("status", "verified").order("created_at", { ascending: false }),
    db.from("research_sources").select(RESEARCH_SOURCE_LIST_COLUMNS).eq("workspace_id", workspaceId).order("created_at", { ascending: false }),
  ]);
  const sources = [...(globalSources || []), ...(workspaceSources || [])] as unknown as ResearchSource[];
  const profileInstitution = (profile?.institutions as unknown as { name?: string } | null)?.name || "TVET Project Studio";

  return (
    <AppShell user={user} profile={profile} institutionName={profileInstitution} activeContextTitle="Research Desk">
      <div className="mb-3"><Link href={`/studio/${workspaceId}`} className="text-xs font-semibold text-indigo-700 hover:underline">← Back to workspace</Link></div>
      <ResearchDesk workspaceId={workspaceId} sources={sources} role={profile?.role || "student"} userId={user.id} title={workspace.title || "Workspace Research Desk"} />
    </AppShell>
  );
}
