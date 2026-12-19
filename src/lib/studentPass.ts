import { createAdminClient } from "@/lib/supabase/admin";

/** Marketplace material included while a student holds an active Studio Production pass. */
export const PASS_INCLUDED_MATERIAL_TYPES = ["lecture_notes", "study_guide", "past_paper"] as const;

export function isPassIncludedMaterial(materialType: string | null | undefined): boolean {
  return (PASS_INCLUDED_MATERIAL_TYPES as readonly string[]).includes(materialType || "");
}

/**
 * A student has an active pass when any of their workspaces holds an unexpired
 * time-limited Production pass. Access ends automatically at expiry.
 */
export async function hasActiveStudentPass(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  const { count } = await createAdminClient()
    .from("project_workspaces")
    .select("id", { count: "exact", head: true })
    .eq("student_id", userId)
    .eq("access_plan", "production_pass")
    .gt("access_expires_at", new Date().toISOString());
  return (count ?? 0) > 0;
}

/** Included-by-pass access for a specific item. */
export async function hasPassAccessToMaterial(
  userId: string | null | undefined,
  materialType: string | null | undefined
): Promise<boolean> {
  return isPassIncludedMaterial(materialType) && (await hasActiveStudentPass(userId));
}
