import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import Link from "next/link";
import { UploadCloud } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectAreaCatalog } from "@/components/studio/ProjectAreaCatalog";
import { StudioAccessGate } from "../StudioAccessGate";
import { hasStudioAccess } from "@/lib/studio/access";

export default async function NewWorkspacePage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/studio/new");
  }

  const db = getServerDbClient(supabase);

  const { data: profile } = await db
    .from("profiles")
    .select("full_name, role, admission_number, course, level, institution_id, institutions(name)")
    .eq("id", user.id)
    .single();

  const rawInst = profile?.institutions as unknown;
  const institutionName =
    (Array.isArray(rawInst)
      ? (rawInst[0] as { name?: string })?.name
      : (rawInst as { name?: string })?.name) || "Independent Candidate";

  const canUseStudio = hasStudioAccess(profile);

  return (
    <AppShell
      user={user}
      profile={profile}
      institutionName={institutionName}
      activeContextTitle={profile?.course || "New Project"}
    >
      {canUseStudio ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-800">
              Already have a draft? Upload it to map and refine into a KNEC template.
            </span>
            <Link
              href="/studio/upload"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <UploadCloud className="h-3.5 w-3.5 text-blue-700" />
              <span>Upload Draft</span>
            </Link>
          </div>
          <ProjectAreaCatalog
            isAdmin={profile?.role === "admin"}
            candidateName={profile?.full_name || user.email || "Candidate"}
            admissionNumber={profile?.admission_number || ""}
            course={profile?.course || "Diploma in Human Nutrition and Dietetics"}
            level={profile?.level || "diploma"}
            currentWorkspacesCount={0}
          />
        </div>
      ) : (
        <StudioAccessGate />
      )}
    </AppShell>
  );
}
