import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export interface GrantStudentCreditsResult {
  success: boolean;
  walletCreditsKes: number;
  bonusPolishCredits: number;
  error?: string;
}

export interface BulkGrantCreditsResult {
  success: boolean;
  affectedCount: number;
  error?: string;
}

export async function grantCreditsToStudent(params: {
  userId: string;
  walletDeltaKes: number;
  polishDelta: number;
  reason: string;
}): Promise<GrantStudentCreditsResult> {
  const walletDelta = Math.round(params.walletDeltaKes || 0);
  const polishDelta = Math.round(params.polishDelta || 0);
  const reason = params.reason.trim();

  if (!params.userId) {
    return { success: false, walletCreditsKes: 0, bonusPolishCredits: 0, error: "Missing user id." };
  }
  if (walletDelta === 0 && polishDelta === 0) {
    return {
      success: false,
      walletCreditsKes: 0,
      bonusPolishCredits: 0,
      error: "Enter a KES amount or AI polish credits to apply.",
    };
  }
  if (!reason) {
    return { success: false, walletCreditsKes: 0, bonusPolishCredits: 0, error: "Reason is required." };
  }

  const admin = createAdminClient();
  const { data: current, error: fetchErr } = await admin
    .from("profiles")
    .select("wallet_credits_kes, bonus_polish_credits")
    .eq("id", params.userId)
    .maybeSingle();

  if (fetchErr || !current) {
    return {
      success: false,
      walletCreditsKes: 0,
      bonusPolishCredits: 0,
      error: fetchErr?.message || "Student profile not found.",
    };
  }

  const nextWallet = Math.max(0, Number(current.wallet_credits_kes || 0) + walletDelta);
  const nextPolish = Math.max(0, Number(current.bonus_polish_credits || 0) + polishDelta);

  const { error: updErr } = await admin
    .from("profiles")
    .update({
      wallet_credits_kes: nextWallet,
      bonus_polish_credits: nextPolish,
    })
    .eq("id", params.userId);

  if (updErr) {
    return {
      success: false,
      walletCreditsKes: Number(current.wallet_credits_kes || 0),
      bonusPolishCredits: Number(current.bonus_polish_credits || 0),
      error: updErr.message || "Could not update credits.",
    };
  }

  if (walletDelta !== 0) {
    const ref = `ADMIN_ADJ_${Date.now()}_${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    await admin.from("wallet_transactions").insert({
      user_id: params.userId,
      amount_kes: walletDelta,
      kind: "admin_adjustment",
      reference: ref,
      description: reason.slice(0, 180),
    });
  }

  return {
    success: true,
    walletCreditsKes: nextWallet,
    bonusPolishCredits: nextPolish,
  };
}

export async function grantCreditsBulk(params: {
  scope: "institution" | "all_existing";
  institutionId?: string | null;
  walletKes: number;
  polishCredits: number;
  reason: string;
}): Promise<BulkGrantCreditsResult> {
  const walletAdd = Math.max(0, Math.min(500, Math.round(params.walletKes || 0)));
  const polishAdd = Math.max(0, Math.min(200, Math.round(params.polishCredits || 0)));
  const reason = params.reason.trim();

  if (walletAdd === 0 && polishAdd === 0) {
    return { success: false, affectedCount: 0, error: "Enter KES wallet credits or AI polishes." };
  }
  if (!reason) {
    return { success: false, affectedCount: 0, error: "Enter a campaign reason." };
  }
  if (params.scope === "institution" && !params.institutionId) {
    return { success: false, affectedCount: 0, error: "Select a class / institution." };
  }

  const admin = createAdminClient();
  const cutoffIso = new Date().toISOString();

  let query = admin
    .from("profiles")
    .select("id, wallet_credits_kes, bonus_polish_credits")
    .eq("role", "student")
    .is("archived_at", null)
    .lte("created_at", cutoffIso)
    .limit(5000);

  if (params.scope === "institution" && params.institutionId) {
    query = query.eq("institution_id", params.institutionId);
  }

  const { data: students, error } = await query;
  if (error) {
    return { success: false, affectedCount: 0, error: error.message || "Could not load students." };
  }
  if (!students || students.length === 0) {
    return { success: false, affectedCount: 0, error: "No matching active students found." };
  }

  const campaignRef = `ADMIN_BULK_${Date.now()}_${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  let updatedCount = 0;

  for (const s of students) {
    const nextWallet = Number(s.wallet_credits_kes || 0) + walletAdd;
    const nextPolish = Number(s.bonus_polish_credits || 0) + polishAdd;

    const { error: uErr } = await admin
      .from("profiles")
      .update({
        ...(walletAdd > 0 ? { wallet_credits_kes: nextWallet } : {}),
        ...(polishAdd > 0 ? { bonus_polish_credits: nextPolish } : {}),
      })
      .eq("id", s.id);

    if (!uErr) {
      updatedCount += 1;
      if (walletAdd > 0) {
        await admin.from("wallet_transactions").insert({
          user_id: s.id,
          amount_kes: walletAdd,
          kind: "admin_adjustment",
          reference: campaignRef,
          description: reason.slice(0, 180),
        });
      }
    }
  }

  return { success: true, affectedCount: updatedCount };
}
