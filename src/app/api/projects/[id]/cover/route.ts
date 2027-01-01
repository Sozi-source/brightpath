import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { verifyReviewInviteToken } from "@/lib/billing/reviewInvites";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const reviewToken = request.nextUrl.searchParams.get("review");
  const supabase = await createClient();
  const adminClient = createAdminClient();
  const [
    { data: { user } },
    { data: project },
  ] = await Promise.all([
    supabase.auth.getUser(),
    adminClient.from("projects").select("cover_path, status, trainer_id").eq("id", id).maybeSingle(),
  ]);

  if (!project?.cover_path) return NextResponse.json({ error: "Cover image unavailable." }, { status: 404 });

  const hasValidReviewToken = verifyReviewInviteToken(id, project.trainer_id, reviewToken);
  if (project.status !== "published" && !hasValidReviewToken) {
    let isAdmin = false;
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      isAdmin = profile?.role === "admin";
    }
    if (!isAdmin && project.trainer_id !== user?.id) {
      return NextResponse.json({ error: "Cover image unavailable." }, { status: 404 });
    }
  }

  const { data, error } = await adminClient.storage.from("project-files")
    .createSignedUrl(project.cover_path, 900, { download: false });
  if (error || !data?.signedUrl) return NextResponse.json({ error: "Cover image unavailable." }, { status: 404 });
  return NextResponse.redirect(data.signedUrl, {
    headers: {
      "Cache-Control": "private, max-age=60",
      "X-Robots-Tag": "noindex, noarchive",
    },
  });
}
