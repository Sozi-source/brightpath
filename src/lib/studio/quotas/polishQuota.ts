import { createAdminClient } from "@/lib/supabase/admin";
import { hasActiveProductionAccess } from "@/lib/billing/paystack";

export const SANDBOX_FREE_POLISH_LIMIT = 5;
export const PRODUCTION_EXPORT_POLISH_LIMIT = 40;
export const PRODUCTION_PASS_POLISH_LIMITS = {
  7: 25,
  30: 100,
  90: 250,
} as const;

export interface PolishQuotaEntitlement {
  tier: "admin" | "export" | "pass" | "sandbox";
  tierLabel: string;
  bucketKey: string;
  limit: number;
  isUnlimited: boolean;
}

export interface PolishQuotaStatus extends PolishQuotaEntitlement {
  used: number;
  bonusCredits: number;
  remaining: number;
}

export interface PolishWorkspaceEntitlementInput {
  id: string;
  access_plan?: string | null;
  access_expires_at?: string | null;
  business_plan_specs?: unknown;
}

function resolveWorkspacePassDays(specs: Record<string, unknown>, expiresAt: string | null | undefined): 7 | 30 | 90 {
  const req = specs.production_pass_request as { pass_days?: number } | undefined;
  if (req?.pass_days === 7 || req?.pass_days === 30 || req?.pass_days === 90) {
    return req.pass_days;
  }
  const activatedAt = typeof specs.production_pass_activated_at === "string"
    ? Date.parse(specs.production_pass_activated_at)
    : NaN;
  const expiryMs = expiresAt ? Date.parse(expiresAt) : NaN;
  if (Number.isFinite(activatedAt) && Number.isFinite(expiryMs)) {
    const days = Math.round((expiryMs - activatedAt) / (24 * 60 * 60 * 1000));
    if (days <= 10) return 7;
    if (days <= 45) return 30;
    return 90;
  }
  return 30;
}

export function resolvePolishEntitlement(
  workspace: PolishWorkspaceEntitlementInput,
  role?: string | null
): PolishQuotaEntitlement {
  if (role === "admin" || role === "supervisor") {
    return {
      tier: "admin",
      tierLabel: role === "admin" ? "Admin Unlimited" : "Supervisor",
      bucketKey: "admin_unlimited",
      limit: 9999,
      isUnlimited: true,
    };
  }

  const specs = (workspace.business_plan_specs as Record<string, unknown> | null) || {};
  if (specs.export_unlocked === true || workspace.access_plan === "production_export" || workspace.access_plan === "legacy") {
    return {
      tier: "export",
      tierLabel: "Workspace Unlocked",
      bucketKey: `ws_${workspace.id}`,
      limit: PRODUCTION_EXPORT_POLISH_LIMIT,
      isUnlimited: false,
    };
  }

  if (hasActiveProductionAccess(workspace.access_plan, workspace.access_expires_at)) {
    const passDays = resolveWorkspacePassDays(specs, workspace.access_expires_at);
    const passRef =
      typeof specs.production_pass_reference === "string" && specs.production_pass_reference
        ? specs.production_pass_reference
        : workspace.access_expires_at || workspace.id;
    return {
      tier: "pass",
      tierLabel: `${passDays}-Day Production Pass`,
      bucketKey: `pass_${passRef}`,
      limit: PRODUCTION_PASS_POLISH_LIMITS[passDays],
      isUnlimited: false,
    };
  }

  return {
    tier: "sandbox",
    tierLabel: "Sandbox Free Trial",
    bucketKey: "sandbox_free",
    limit: SANDBOX_FREE_POLISH_LIMIT,
    isUnlimited: false,
  };
}

function isMissingSchemaError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = (err.message || "").toLowerCase();
  return (
    err.code === "42P01" ||
    err.code === "42883" ||
    err.code === "42703" ||
    err.code === "PGRST202" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

export async function getPolishQuotaStatus(params: {
  userId: string;
  workspace: PolishWorkspaceEntitlementInput;
  role?: string | null;
}): Promise<PolishQuotaStatus> {
  const entitlement = resolvePolishEntitlement(params.workspace, params.role);
  if (entitlement.isUnlimited) {
    return { ...entitlement, used: 0, bonusCredits: 0, remaining: 9999 };
  }

  const admin = createAdminClient();
  const [{ data: usageRow, error: usageErr }, { data: profileRow, error: profErr }] = await Promise.all([
    admin
      .from("studio_polish_usage")
      .select("used_count")
      .eq("user_id", params.userId)
      .eq("bucket_key", entitlement.bucketKey)
      .maybeSingle(),
    admin
      .from("profiles")
      .select("bonus_polish_credits")
      .eq("id", params.userId)
      .maybeSingle(),
  ]);

  let used = Number(usageRow?.used_count || 0);
  const bonusCredits = profErr && isMissingSchemaError(profErr)
    ? 0
    : Math.max(0, Number(profileRow?.bonus_polish_credits || 0));

  if (usageErr && isMissingSchemaError(usageErr)) {
    // Fallback before SQL migration runs: count historical ai_events language_suggestion calls.
    let q = admin
      .from("ai_events")
      .select("id", { count: "exact", head: true })
      .eq("user_id", params.userId)
      .eq("kind", "language_suggestion");

    if (entitlement.tier === "export") {
      q = q.eq("workspace_id", params.workspace.id);
    }

    const { count } = await q;
    used = Number(count || 0);
  }

  const tierRemaining = Math.max(0, entitlement.limit - used);
  return {
    ...entitlement,
    used,
    bonusCredits,
    remaining: tierRemaining + bonusCredits,
  };
}

export async function consumeStudioPolishQuota(params: {
  userId: string;
  workspace: PolishWorkspaceEntitlementInput;
  role?: string | null;
}): Promise<{ allowed: boolean; status: PolishQuotaStatus }> {
  const entitlement = resolvePolishEntitlement(params.workspace, params.role);
  if (entitlement.isUnlimited) {
    return {
      allowed: true,
      status: { ...entitlement, used: 0, bonusCredits: 0, remaining: 9999 },
    };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("consume_studio_polish_quota", {
    p_user_id: params.userId,
    p_bucket_key: entitlement.bucketKey,
    p_limit: entitlement.limit,
  });

  if (error) {
    if (isMissingSchemaError(error)) {
      const current = await getPolishQuotaStatus(params);
      if (current.remaining <= 0) {
        return { allowed: false, status: current };
      }
      return {
        allowed: true,
        status: {
          ...current,
          used: current.used + 1,
          remaining: Math.max(0, current.remaining - 1),
        },
      };
    }
    throw new Error("Could not check your AI Polish quota.");
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | { allowed?: boolean; tier_used?: number; bonus_remaining?: number }
    | null;
  const used = Number(row?.tier_used || 0);
  const bonusCredits = Number(row?.bonus_remaining || 0);
  const tierRemaining = Math.max(0, entitlement.limit - used);

  return {
    allowed: Boolean(row?.allowed),
    status: {
      ...entitlement,
      used,
      bonusCredits,
      remaining: tierRemaining + bonusCredits,
    },
  };
}
