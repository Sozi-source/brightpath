import { createAdminClient } from "@/lib/supabase/admin";

export const SANDBOX_BUILD_LIMITS = {
  full: 1,
  chapter: 3,
  research: 1,
} as const;

export type SandboxBuildKind = keyof typeof SANDBOX_BUILD_LIMITS;

export async function consumeSandboxBuildQuota(
  workspaceId: string,
  studentId: string,
  kind: SandboxBuildKind,
): Promise<{ allowed: boolean; used: number; quota: number }> {
  const { data, error } = await createAdminClient().rpc("consume_studio_build_quota", {
    p_workspace_id: workspaceId,
    p_student_id: studentId,
    p_build_kind: kind,
    p_full_limit: SANDBOX_BUILD_LIMITS.full,
    p_chapter_limit: SANDBOX_BUILD_LIMITS.chapter,
    p_research_limit: SANDBOX_BUILD_LIMITS.research,
  });

  if (error) throw new Error("Could not check the Sandbox build quota.");
  const result = Array.isArray(data) ? data[0] : data;
  return {
    allowed: Boolean(result?.allowed),
    used: Number(result?.used || 0),
    quota: Number(result?.quota || SANDBOX_BUILD_LIMITS[kind]),
  };
}
