import { createAdminClient } from "@/lib/supabase/admin";

/** Marketplace material included while a student holds an active Studio Production pass. */
export const PASS_INCLUDED_MATERIAL_TYPES = ["lecture_notes", "study_guide", "past_paper"] as const;

export function isPassIncludedMaterial(materialType: string | null | undefined): boolean {
  return (PASS_INCLUDED_MATERIAL_TYPES as readonly string[]).includes(materialType || "");
}

export function isReadableMaterialFile(filePath: string | null | undefined): boolean {
  const lower = (filePath || "").trim().toLowerCase();
  if (!lower || lower.startsWith("workspace-export:")) return false;
  return lower.endsWith(".pdf") || lower.endsWith(".docx");
}

export interface ActiveStudentPassInfo {
  active: boolean;
  expiresAt: string | null;
  days: 7 | 30 | 90;
  reference: string | null;
  activatedAt: string | null;
}

function inferPassDaysFromWorkspace(
  specs: Record<string, unknown> | null,
  expiresAt: string | null
): 7 | 30 | 90 {
  const req = specs?.production_pass_request as { pass_days?: number } | undefined;
  if (req?.pass_days === 7 || req?.pass_days === 30 || req?.pass_days === 90) {
    return req.pass_days;
  }
  const activatedMs =
    typeof specs?.production_pass_activated_at === "string"
      ? Date.parse(specs.production_pass_activated_at)
      : NaN;
  const expiryMs = expiresAt ? Date.parse(expiresAt) : NaN;
  if (Number.isFinite(activatedMs) && Number.isFinite(expiryMs)) {
    const diffDays = Math.round((expiryMs - activatedMs) / (24 * 60 * 60 * 1000));
    if (diffDays <= 10) return 7;
    if (diffDays <= 45) return 30;
    return 90;
  }
  return 30;
}

export async function getActiveStudentPass(
  userId: string | null | undefined
): Promise<ActiveStudentPassInfo> {
  if (!userId) {
    return { active: false, expiresAt: null, days: 30, reference: null, activatedAt: null };
  }
  const { data } = await createAdminClient()
    .from("project_workspaces")
    .select("access_expires_at, business_plan_specs")
    .eq("student_id", userId)
    .eq("access_plan", "production_pass")
    .gt("access_expires_at", new Date().toISOString())
    .order("access_expires_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data?.access_expires_at) {
    return { active: false, expiresAt: null, days: 30, reference: null, activatedAt: null };
  }

  const specs = (data.business_plan_specs as Record<string, unknown> | null) || null;
  const days = inferPassDaysFromWorkspace(specs, data.access_expires_at);
  return {
    active: true,
    expiresAt: data.access_expires_at,
    days,
    reference:
      typeof specs?.production_pass_reference === "string"
        ? specs.production_pass_reference
        : null,
    activatedAt:
      typeof specs?.production_pass_activated_at === "string"
        ? specs.production_pass_activated_at
        : null,
  };
}

/**
 * A student has an active pass when any of their workspaces holds an unexpired
 * time-limited Production pass. Access ends automatically at expiry.
 */
export async function hasActiveStudentPass(userId: string | null | undefined): Promise<boolean> {
  const pass = await getActiveStudentPass(userId);
  return pass.active;
}

/** Included-by-pass access for a specific item. */
export async function hasPassAccessToMaterial(
  userId: string | null | undefined,
  materialType: string | null | undefined
): Promise<boolean> {
  return isPassIncludedMaterial(materialType) && (await hasActiveStudentPass(userId));
}
