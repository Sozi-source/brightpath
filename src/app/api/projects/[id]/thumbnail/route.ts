import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    isAdmin = profile?.role === "admin";
  }

  let query = supabase.from("projects").select("thumbnail_path, status").eq("id", id);
  if (!isAdmin) {
    query = query.eq("status", "published");
  }

  const { data: project, error: fetchError } = await query.maybeSingle();
  if (fetchError || !project?.thumbnail_path) {
    return NextResponse.json({ error: "Thumbnail image unavailable." }, { status: 404 });
  }

  const { data, error } = await createAdminClient()
    .storage.from("project-files")
    .createSignedUrl(project.thumbnail_path, 900, { download: false });

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "Thumbnail image unavailable." }, { status: 404 });
  }

  return NextResponse.redirect(data.signedUrl, {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
