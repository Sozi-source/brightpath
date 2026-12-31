import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { RESEARCH_SOURCE_BUCKET } from "@/lib/studio/research/researchSources";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const stream = request.nextUrl.searchParams.get("stream") === "1";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to view this source." }, { status: 401 });

  const admin = createAdminClient();
  const [{ data: profile }, { data: source }] = await Promise.all([
    admin.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    admin.from("research_sources").select("id, workspace_id, uploaded_by, scope, status, storage_path, file_name").eq("id", id).maybeSingle(),
  ]);
  if (!source) return NextResponse.json({ error: "Source not found." }, { status: 404 });

  let allowed = profile?.role === "admin" || source.uploaded_by === user.id || (source.scope === "global" && source.status === "verified");
  if (!allowed && source.workspace_id) {
    const { data: workspace } = await admin.from("project_workspaces").select("student_id, supervisor_id").eq("id", source.workspace_id).maybeSingle();
    allowed = workspace?.student_id === user.id || workspace?.supervisor_id === user.id;
  }
  if (!allowed) return NextResponse.json({ error: "You cannot view this source." }, { status: 403 });

  const { data: signed, error } = await admin.storage.from(RESEARCH_SOURCE_BUCKET).createSignedUrl(source.storage_path, 300);
  if (error || !signed?.signedUrl) return NextResponse.json({ error: "The source file is unavailable." }, { status: 404 });

  if (stream) {
    const upstream = await fetch(signed.signedUrl);
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Could not stream source file." }, { status: 502 });
    }
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Cache-Control": "private, no-store",
      },
    });
  }

  return NextResponse.redirect(signed.signedUrl);
}
