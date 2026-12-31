import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { AppShell } from "@/components/layout/AppShell";
import { ResearchDesk } from "@/components/research/ResearchDesk";
import { RESEARCH_SOURCE_LIST_COLUMNS } from "@/lib/studio/research/researchSources";
import type { ResearchSource, UserProfile } from "@/types/database";

export default async function AdminSourcesPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?portal=faculty&redirect=/admin/sources");
  const db = getServerDbClient(supabase);
  const [{ data: profileData }, { data: sourcesData }] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db.from("research_sources").select(RESEARCH_SOURCE_LIST_COLUMNS).order("created_at", { ascending: false }).limit(250),
  ]);
  const profile = profileData as unknown as UserProfile | null;
  if (profile?.role !== "admin") redirect("/studio");
  return (
    <AppShell user={user} profile={profile} activeContextTitle="Source Library">
      <div className="mb-3"><Link href="/admin/control" className="text-xs font-semibold text-indigo-700 hover:underline">← Back to Admin Control</Link></div>
      <ResearchDesk sources={(sourcesData || []) as unknown as ResearchSource[]} role="admin" userId={user.id} title="Verified Source Library" allowGlobalUpload />
    </AppShell>
  );
}
