import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hasPassAccessToMaterial, isReadableMaterialFile } from "@/lib/billing/studentPass";
import { hasReadingPassAccess } from "@/lib/billing/readingPasses";
import { renderDocxBufferToProtectedHtml } from "@/lib/billing/docxReaderHtml";
import { loadCachedDocxStudyDocument } from "@/lib/billing/docxStudyLoader";
import { NextResponse, type NextRequest } from "next/server";

const READER_HEADERS = {
  "Cache-Control": "private, no-store",
  "Content-Disposition": "inline",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "frame-ancestors 'self'",
  "Referrer-Policy": "same-origin",
};

/** In-app reading of PDF and DOCX notes/past papers for pass holders. */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const format = request.nextUrl.searchParams.get("format");
  const isViewerRequest = request.headers.get("x-brightpath-viewer") === "1";
  const fetchDest = request.headers.get("sec-fetch-dest");
  const isIframeRequest = fetchDest === "iframe";
  if ((!isViewerRequest && !isIframeRequest) || (isViewerRequest && fetchDest && fetchDest !== "empty")) {
    return NextResponse.json({ error: "Reading is available inside the app only." }, { status: 403 });
  }

  const { id } = await context.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to read this resource." }, { status: 401 });

  const { data: project } = await supabase.from("projects")
    .select("title, file_path, material_type, status, trainer_id").eq("id", id).maybeSingle();
  if (!project || (project.status !== "published" && project.trainer_id !== user.id) || !isReadableMaterialFile(project.file_path)) {
    return NextResponse.json({ error: "Resource unavailable." }, { status: 404 });
  }

  const [
    { data: profile },
    { data: paidOrder },
    passIncluded,
    readPassAllowed,
  ] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase
      .from("orders")
      .select("id")
      .eq("student_id", user.id)
      .eq("project_id", id)
      .eq("status", "paid")
      .maybeSingle(),
    hasPassAccessToMaterial(user.id, project.material_type),
    hasReadingPassAccess(user.id, id, project.material_type),
  ]);
  const allowed =
    project.trainer_id === user.id ||
    profile?.role === "admin" ||
    Boolean(paidOrder) ||
    passIncluded ||
    readPassAllowed;
  if (!allowed) {
    return NextResponse.json({ error: "An active reading pass is required to read this resource." }, { status: 403 });
  }

  const lowerPath = project.file_path.toLowerCase();
  if (lowerPath.endsWith(".docx") && format === "json") {
    if (!isViewerRequest) {
      return NextResponse.json({ error: "Reading is available inside the app only." }, { status: 403 });
    }
    const structured = await loadCachedDocxStudyDocument({
      filePath: project.file_path,
      title: project.title,
    });
    if (!structured) return NextResponse.json({ error: "Resource unavailable." }, { status: 404 });
    return NextResponse.json(structured, {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const { data, error } = await createAdminClient().storage.from("project-files").download(project.file_path);
  if (error || !data) return NextResponse.json({ error: "Resource unavailable." }, { status: 404 });

  if (lowerPath.endsWith(".docx")) {
    const buffer = Buffer.from(await data.arrayBuffer());
    const html = renderDocxBufferToProtectedHtml(buffer, project.title);
    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8", ...READER_HEADERS },
    });
  }

  if (!isViewerRequest) {
    return NextResponse.json({ error: "Reading is available inside the app only." }, { status: 403 });
  }

  return new NextResponse(await data.arrayBuffer(), {
    headers: { "Content-Type": "application/pdf", ...READER_HEADERS },
  });
}
