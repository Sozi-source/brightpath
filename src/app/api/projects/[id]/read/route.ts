import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hasPassAccessToMaterial } from "@/lib/billing/studentPass";
import { hasReadingPassAccess } from "@/lib/billing/readingPasses";
import { NextResponse } from "next/server";

const READER_HEADERS = {
  "Cache-Control": "private, no-store",
  "Content-Disposition": "inline",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "frame-ancestors 'self'",
  "Referrer-Policy": "same-origin",
};

/** In-app reading of notes and past papers for students with an active Production pass. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const isViewerRequest = request.headers.get("x-brightpath-viewer") === "1";
  const fetchDest = request.headers.get("sec-fetch-dest");
  if (!isViewerRequest || (fetchDest && fetchDest !== "empty")) {
    return NextResponse.json({ error: "Reading is available inside the app only." }, { status: 403 });
  }

  const { id } = await context.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to read this resource." }, { status: 401 });

  const { data: project } = await supabase.from("projects")
    .select("file_path, material_type, status").eq("id", id).maybeSingle();
  if (!project || project.status !== "published" || project.file_path.startsWith("workspace-export:")) {
    return NextResponse.json({ error: "Resource unavailable." }, { status: 404 });
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const allowed =
    profile?.role === "admin" ||
    (await hasPassAccessToMaterial(user.id, project.material_type)) ||
    (await hasReadingPassAccess(user.id, id, project.material_type));
  if (!allowed) {
    return NextResponse.json({ error: "An active reading pass is required to read this resource." }, { status: 403 });
  }

  if (!project.file_path.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json({ error: "In-app reading is available for PDF resources only." }, { status: 415 });
  }

  const { data, error } = await createAdminClient().storage.from("project-files").download(project.file_path);
  if (error || !data) return NextResponse.json({ error: "Resource unavailable." }, { status: 404 });

  return new NextResponse(await data.arrayBuffer(), {
    headers: { "Content-Type": "application/pdf", ...READER_HEADERS },
  });
}
