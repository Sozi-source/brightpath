import { createAdminClient } from "@/lib/supabase/admin";
import { isPassIncludedMaterial } from "./studentPass";
import {
  consumeWalletCreditsStrict,
  redeemCheckoutWalletAndRewards,
  refundWalletCredits,
} from "./referrals";

export const DEFAULT_SINGLE_NOTE_READ_KES = 10;
export const DEFAULT_FULL_NOTES_READ_KES = 50;
export const DEFAULT_READ_PASS_HOURS = 24;

export type ReadPassScope = "single" | "all_notes";

export interface ReadingPassPricing {
  singleNoteKes: number;
  fullNotesKes: number;
  durationHours: number;
}

export interface ActiveReadingPassInfo {
  active: boolean;
  scope: ReadPassScope | null;
  expiresAt: string | null;
}

function isMissingReadingPassSchema(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = (err.message || "").toLowerCase();
  return (
    err.code === "42P01" ||
    err.code === "42703" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

export async function getReadingPassPricing(): Promise<ReadingPassPricing> {
  const defaults: ReadingPassPricing = {
    singleNoteKes: DEFAULT_SINGLE_NOTE_READ_KES,
    fullNotesKes: DEFAULT_FULL_NOTES_READ_KES,
    durationHours: DEFAULT_READ_PASS_HOURS,
  };

  try {
    const { data, error } = await createAdminClient()
      .from("platform_settings")
      .select("single_note_read_kes, full_notes_read_kes, read_pass_hours")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) return defaults;

    const single = Number(data.single_note_read_kes);
    const full = Number(data.full_notes_read_kes);
    const hours = Number(data.read_pass_hours);

    return {
      singleNoteKes: Number.isFinite(single) && single > 0 ? Math.round(single) : defaults.singleNoteKes,
      fullNotesKes: Number.isFinite(full) && full > 0 ? Math.round(full) : defaults.fullNotesKes,
      durationHours: Number.isFinite(hours) && hours > 0 ? Math.round(hours) : defaults.durationHours,
    };
  } catch {
    return defaults;
  }
}

export async function getActiveReadingPass(
  userId: string | null | undefined,
  projectId?: string | null
): Promise<ActiveReadingPassInfo> {
  if (!userId) {
    return { active: false, scope: null, expiresAt: null };
  }

  try {
    const admin = createAdminClient();
    let query = admin
      .from("reading_passes")
      .select("scope, project_id, expires_at")
      .eq("student_id", userId)
      .eq("status", "paid")
      .gt("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: false })
      .limit(10);

    if (projectId) {
      query = query.or(`scope.eq.all_notes,project_id.eq.${projectId}`);
    } else {
      query = query.eq("scope", "all_notes");
    }

    const { data, error } = await query;
    if (error && isMissingReadingPassSchema(error)) {
      return { active: false, scope: null, expiresAt: null };
    }
    const rows = data || [];
    const allNotesHit = rows.find((r) => r.scope === "all_notes");
    const hit = allNotesHit || rows.find((r) => r.scope === "single" && r.project_id === projectId);
    if (!hit?.expires_at) {
      return { active: false, scope: null, expiresAt: null };
    }
    return {
      active: true,
      scope: hit.scope as ReadPassScope,
      expiresAt: hit.expires_at,
    };
  } catch {
    return { active: false, scope: null, expiresAt: null };
  }
}

export async function hasReadingPassAccess(
  userId: string | null | undefined,
  projectId: string | null | undefined,
  materialType: string | null | undefined
): Promise<boolean> {
  if (!userId || !projectId || !isPassIncludedMaterial(materialType)) {
    return false;
  }
  const info = await getActiveReadingPass(userId, projectId);
  return info.active;
}

export async function activateReadingPassByReference(params: {
  paymentReference: string;
  finalReference?: string;
  paidAmountKes: number;
}): Promise<{ success: boolean; passId?: string }> {
  const admin = createAdminClient();
  const { data: pass } = await admin
    .from("reading_passes")
    .select("id, student_id, duration_hours, amount_kes, wallet_applied_kes, status")
    .eq("payment_reference", params.paymentReference)
    .maybeSingle();

  if (!pass) return { success: false };
  if (pass.status === "paid") return { success: true, passId: pass.id };
  if (params.paidAmountKes < Number(pass.amount_kes || 0)) return { success: false };

  const now = new Date();
  const hours = Math.max(1, Number(pass.duration_hours || DEFAULT_READ_PASS_HOURS));
  const expiresAt = new Date(now.getTime() + hours * 60 * 60 * 1000).toISOString();

  const { error } = await admin
    .from("reading_passes")
    .update({
      status: "paid",
      paid_at: now.toISOString(),
      expires_at: expiresAt,
      ...(params.finalReference ? { payment_reference: params.finalReference } : {}),
    })
    .eq("id", pass.id)
    .eq("status", "pending");

  if (error) return { success: false };

  await redeemCheckoutWalletAndRewards({
    buyerUserId: pass.student_id,
    orderReference: params.finalReference || params.paymentReference,
    paidAmountKes: params.paidAmountKes,
    walletUsedKes: Number(pass.wallet_applied_kes || 0),
  });

  return { success: true, passId: pass.id };
}

export async function grantReadingPassWithCredits(params: {
  studentId: string;
  scope: ReadPassScope;
  projectId?: string | null;
  durationHours: number;
  walletUsedKes: number;
}): Promise<{ success: boolean; reference?: string; error?: string }> {
  const admin = createAdminClient();
  const now = new Date();
  const hours = Math.max(1, Math.round(params.durationHours || DEFAULT_READ_PASS_HOURS));
  const expiresAt = new Date(now.getTime() + hours * 60 * 60 * 1000).toISOString();
  const walletRequired = Math.max(0, Math.round(Number(params.walletUsedKes || 0)));
  const ref = `BP_READ_${params.scope === "all_notes" ? "ALL" : "NOTE"}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  // Always deduct and verify wallet credits BEFORE granting the pass so exhausted
  // or concurrent requests fail closed without issuing unlimited passes.
  if (walletRequired > 0) {
    const deduction = await consumeWalletCreditsStrict({
      userId: params.studentId,
      amountKes: walletRequired,
      reference: ref,
      description: `Reading pass (${params.scope === "all_notes" ? "All notes" : "Single note"})`,
    });
    if (!deduction.ok || deduction.deductedKes < walletRequired) {
      return {
        success: false,
        error: deduction.error || "Insufficient wallet credits to unlock this reading pass.",
      };
    }
  }

  const { error } = await admin.from("reading_passes").insert({
    student_id: params.studentId,
    scope: params.scope,
    project_id: params.scope === "single" ? params.projectId : null,
    amount_kes: 0,
    wallet_applied_kes: walletRequired,
    duration_hours: hours,
    payment_method: "wallet_credits",
    payment_reference: ref,
    status: "paid",
    paid_at: now.toISOString(),
    expires_at: expiresAt,
  });

  if (error) {
    if (walletRequired > 0) {
      await refundWalletCredits({
        userId: params.studentId,
        amountKes: walletRequired,
        reference: ref,
        reason: "Automatic refund after reading pass activation error",
      });
    }
    return { success: false, error: error.message || "Could not activate reading pass." };
  }

  await redeemCheckoutWalletAndRewards({
    buyerUserId: params.studentId,
    orderReference: ref,
    paidAmountKes: 0,
    walletUsedKes: 0,
  });

  return { success: true, reference: ref };
}
