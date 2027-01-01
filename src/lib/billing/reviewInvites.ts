import { createHmac, timingSafeEqual } from "node:crypto";
import { SITE_URL } from "@/lib/seo";

function getReviewInviteSecret(): string {
  return (
    process.env.REVIEW_INVITE_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "brightpath-review-invite-fallback"
  );
}

/** Generate a stateless HMAC-SHA256 invite token scoped to a project and its owner. */
export function createReviewInviteToken(projectId: string, trainerId: string): string {
  return createHmac("sha256", getReviewInviteSecret())
    .update(`brightpath-review:${projectId}:${trainerId}`)
    .digest("base64url")
    .slice(0, 32);
}

/** Constant-time verification of a reviewer invite token for a specific project. */
export function verifyReviewInviteToken(
  projectId: string,
  trainerId: string | null | undefined,
  token: string | null | undefined
): boolean {
  const cleaned = (token || "").trim();
  if (!projectId || !trainerId || !cleaned) return false;
  const expected = createReviewInviteToken(projectId, trainerId);
  const a = Buffer.from(cleaned, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function buildReviewInvitePath(projectId: string, trainerId: string): string {
  const token = createReviewInviteToken(projectId, trainerId);
  return `/projects/${projectId}?review=${encodeURIComponent(token)}`;
}

export function buildReviewInviteUrl(
  projectId: string,
  trainerId: string,
  baseUrl: string = SITE_URL
): string {
  const origin = baseUrl.replace(/\/+$/, "");
  return `${origin}${buildReviewInvitePath(projectId, trainerId)}`;
}
