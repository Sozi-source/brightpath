import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ChevronRight, ExternalLink, FileText, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { AppShell } from "@/components/layout/AppShell";
import { ContentCard } from "@/components/layout/ContentCard";
import { AdminMaterialUploadForm } from "@/components/admin/AdminMaterialUploadForm";
import { getMaterialTypeLabel } from "@/lib/marketplace";
import type { Project, UserProfile } from "@/types/database";

export default async function AdminUploadPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?portal=faculty&redirect=/admin/upload");

  const db = getServerDbClient(supabase);
  const [{ data: profileData }, { data: recentData }] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db
      .from("projects")
      .select("id, title, material_type, category, price_kes, status, created_at")
      .not("file_path", "like", "workspace-export:%")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const profile = profileData as unknown as UserProfile | null;
  if (profile?.role !== "admin") redirect("/studio");

  const recentUploads = (recentData || []) as unknown as Array<
    Pick<Project, "id" | "title" | "material_type" | "category" | "price_kes" | "status" | "created_at">
  >;

  return (
    <AppShell user={user} profile={profile} activeContextTitle="Upload Material">
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex h-1.5 w-full" aria-hidden="true">
            <div className="w-[60%] bg-blue-600" />
            <div className="w-[40%] bg-amber-400" />
          </div>
          <div className="p-5">
            <nav
              aria-label="Breadcrumb"
              className="mb-3 flex w-fit items-center gap-1 rounded-lg border border-slate-200 bg-[#e8f1f8] p-1 text-[11px] font-semibold text-slate-700"
            >
              <Link href="/admin" className="rounded-md bg-white px-2.5 py-1 text-indigo-700 shadow-xs hover:text-indigo-800">
                Admin
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="rounded-md px-2.5 py-1 text-slate-900">Upload Material</span>
            </nav>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">Upload Material</h1>
                <p className="mt-1 text-xs text-slate-500">Publish lecture notes, past papers, guides, and books.</p>
              </div>
              <Link
                href="/projects?type=lecture_notes"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>Browse Notes</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <ContentCard title="New resource" icon={UploadCloud} compact>
          <AdminMaterialUploadForm />
        </ContentCard>

        <ContentCard
          title="Recent uploads"
          icon={FileText}
          compact
          headerRight={
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {recentUploads.length} shown
            </span>
          }
        >
          {recentUploads.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">No uploaded materials yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentUploads.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900">{item.title}</span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {getMaterialTypeLabel(item.material_type)}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          item.status === "published"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        {item.status.replace("_", " ")}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {item.category || "General"} · {Number(item.price_kes) > 0 ? `KES ${Number(item.price_kes).toLocaleString()}` : "Free"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Link
                      href="/admin#catalog"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/projects/${item.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                    >
                      View
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ContentCard>
      </div>
    </AppShell>
  );
}
