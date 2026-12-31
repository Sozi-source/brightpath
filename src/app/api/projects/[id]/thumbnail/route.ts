import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const adminClient = createAdminClient();

  const { data: project, error: fetchError } = await adminClient
    .from("projects")
    .select("thumbnail_path, status")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !project?.thumbnail_path) {
    return NextResponse.json({ error: "Thumbnail image unavailable." }, { status: 404 });
  }

  if (project.status !== "published") {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Thumbnail image unavailable." }, { status: 404 });
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Thumbnail image unavailable." }, { status: 404 });
    }
  }

  const { data, error } = await adminClient.storage
    .from("project-files")
    .createSignedUrl(project.thumbnail_path, 3600, { download: false });

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "Thumbnail image unavailable." }, { status: 404 });
  }

  return NextResponse.redirect(data.signedUrl, {
    headers: {
      "Cache-Control":
        project.status === "published" ? "public, max-age=300" : "private, max-age=60",
      "X-Robots-Tag": "noindex, noarchive",
    },
  });
}
