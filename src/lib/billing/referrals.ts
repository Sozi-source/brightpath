import { createAdminClient } from "@/lib/supabase/admin";
import crypto from "crypto";

export const DEFAULT_REFERRAL_REWARD_KES = 50;
export const DEFAULT_REFERRAL_BONUS_POLISHES = 15;
export const DEFAULT_REFERRAL_MIN_ORDER_KES = 150;

function isMissingReferralSchema(err: { code?: string; message?: string } | null | undefined): boolean {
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

export function normalizeReferralCode(raw: string | null | undefined): string {
  return (raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
}

function buildReferralCode(userId: string, fullName?: string | null): string {
  const prefix = (fullName || "BP")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 3)
    .padEnd(2, "X");
  const digest = crypto
    .createHash("sha256")
    .update(userId)
    .digest("hex")
    .toUpperCase()
    .slice(0, 5);
  return `BP-${prefix}${digest}`;
}

export async function getReferralConfig(): Promise<{
  rewardKes: number;
  bonusPolishes: number;
  minOrderKes: number;
}> {
  try {
    const { data, error } = await createAdminClient()
      .from("platform_settings")
      .select("referral_reward_kes, referral_bonus_polishes, referral_min_order_kes")
      .eq("id", 1)
      .maybeSingle();

    if (error && isMissingReferralSchema(error)) {
      return {
        rewardKes: DEFAULT_REFERRAL_REWARD_KES,
        bonusPolishes: DEFAULT_REFERRAL_BONUS_POLISHES,
        minOrderKes: DEFAULT_REFERRAL_MIN_ORDER_KES,
      };
    }

    return {
      rewardKes: Math.max(0, Number(data?.referral_reward_kes ?? DEFAULT_REFERRAL_REWARD_KES)),
      bonusPolishes: Math.max(0, Number(data?.referral_bonus_polishes ?? DEFAULT_REFERRAL_BONUS_POLISHES)),
      minOrderKes: Math.max(50, Number(data?.referral_min_order_kes ?? DEFAULT_REFERRAL_MIN_ORDER_KES)),
    };
  } catch {
    return {
      rewardKes: DEFAULT_REFERRAL_REWARD_KES,
      bonusPolishes: DEFAULT_REFERRAL_BONUS_POLISHES,
      minOrderKes: DEFAULT_REFERRAL_MIN_ORDER_KES,
    };
  }
}

export async function ensureUserReferralCode(userId: string, fullName?: string | null): Promise<string | null> {
  if (!userId) return null;
  const admin = createAdminClient();
  const { data: profile, error } = await admin
    .from("profiles")
    .select("referral_code, full_name")
    .eq("id", userId)
    .maybeSingle();

  if (error && isMissingReferralSchema(error)) {
    return buildReferralCode(userId, fullName);
  }
  if (profile?.referral_code) {
    return profile.referral_code;
  }

  const candidate = buildReferralCode(userId, fullName || profile?.full_name);
  const { error: updErr } = await admin
    .from("profiles")
    .update({ referral_code: candidate })
    .eq("id", userId)
    .is("referral_code", null);

  if (updErr && !isMissingReferralSchema(updErr)) {
    const fallback = `BP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    await admin
      .from("profiles")
      .update({ referral_code: fallback })
      .eq("id", userId)
      .is("referral_code", null);
    return fallback;
  }
  return candidate;
}

export async function captureReferralOnSignup(newUserId: string, rawCode: string | null | undefined): Promise<void> {
  const code = normalizeReferralCode(rawCode);
  if (!newUserId || !code) return;

  const admin = createAdminClient();
  try {
    const { data: referrer, error } = await admin
      .from("profiles")
      .select("id")
      .eq("referral_code", code)
      .maybeSingle();

    if (error && isMissingReferralSchema(error)) return;
    if (!referrer || referrer.id === newUserId) return;

    await admin
      .from("profiles")
      .update({ referred_by: referrer.id })
      .eq("id", newUserId)
      .is("referred_by", null);
  } catch {
    // Non-blocking: never fail student registration because of an optional referral code.
  }
}

export interface CheckoutDiscountPreview {
  grossAmountKes: number;
  welcomeDiscountKes: number;
  walletBalanceKes: number;
  walletCreditAppliedKes: number;
  netAmountKes: number;
}

export async function getCheckoutDiscountPreview(params: {
  userId: string | null | undefined;
  grossAmountKes: number;
  applyWallet?: boolean;
}): Promise<CheckoutDiscountPreview> {
  const gross = Math.max(0, Math.round(params.grossAmountKes));
  const empty: CheckoutDiscountPreview = {
    grossAmountKes: gross,
    welcomeDiscountKes: 0,
    walletBalanceKes: 0,
    walletCreditAppliedKes: 0,
    netAmountKes: gross,
  };
  if (!params.userId || gross <= 0) return empty;

  const admin = createAdminClient();
  try {
    const [config, { data: profile, error: profErr }, { data: existingReward, error: rewErr }] =
      await Promise.all([
        getReferralConfig(),
        admin
          .from("profiles")
          .select("referred_by, wallet_credits_kes")
          .eq("id", params.userId)
          .maybeSingle(),
        admin
          .from("referral_rewards")
          .select("id")
          .eq("referred_user_id", params.userId)
          .maybeSingle(),
      ]);

    if ((profErr && isMissingReferralSchema(profErr)) || (rewErr && isMissingReferralSchema(rewErr))) {
      return empty;
    }

    const walletBalanceKes = Math.max(0, Number(profile?.wallet_credits_kes || 0));
    const eligibleForWelcome =
      Boolean(profile?.referred_by) &&
      !existingReward &&
      gross >= config.minOrderKes;
    const welcomeDiscountKes = eligibleForWelcome
      ? Math.min(config.rewardKes, Math.max(0, gross - 1))
      : 0;

    const afterWelcome = Math.max(0, gross - welcomeDiscountKes);
    const shouldApplyWallet = params.applyWallet !== false;
    const walletCreditAppliedKes = shouldApplyWallet
      ? Math.min(walletBalanceKes, Math.max(0, afterWelcome))
      : 0;

    return {
      grossAmountKes: gross,
      welcomeDiscountKes,
      walletBalanceKes,
      walletCreditAppliedKes,
      netAmountKes: Math.max(0, afterWelcome - walletCreditAppliedKes),
    };
  } catch {
    return empty;
  }
}

export interface WalletConsumptionResult {
  ok: boolean;
  deductedKes: number;
  error?: string;
}

/**
 * Atomically deduct wallet credits via RPC (with optimistic-lock fallback when
 * the RPC function has not been deployed yet) and record an idempotent ledger entry.
 */
export async function consumeWalletCreditsStrict(params: {
  userId: string | null | undefined;
  amountKes: number;
  reference: string;
  description?: string;
}): Promise<WalletConsumptionResult> {
  const requestedWallet = Math.max(0, Math.round(Number(params.amountKes || 0)));
  const cleanRef = (params.reference || "").trim();
  if (!params.userId || requestedWallet <= 0 || !cleanRef) {
    return { ok: false, deductedKes: 0, error: "Invalid wallet deduction request." };
  }

  const admin = createAdminClient();
  const desc = params.description || `Applied to order ${cleanRef}`;

  try {
    const { data, error } = await admin.rpc("consume_wallet_credits", {
      p_user_id: params.userId,
      p_amount_kes: requestedWallet,
      p_reference: cleanRef,
      p_description: desc,
    });

    if (!error) {
      const deductedKes = Math.max(0, Math.round(Number(data ?? 0)));
      return {
        ok: deductedKes >= requestedWallet,
        deductedKes,
        ...(deductedKes < requestedWallet ? { error: "Insufficient wallet credits." } : {}),
      };
    }

    if (!isMissingReferralSchema(error)) {
      return { ok: false, deductedKes: 0, error: error.message || "Could not deduct wallet credits." };
    }

    // Fallback if consume_wallet_credits RPC is missing: optimistic CAS update on profiles.
    const { data: existingTx } = await admin
      .from("wallet_transactions")
      .select("amount_kes")
      .eq("user_id", params.userId)
      .eq("kind", "checkout_redemption")
      .eq("reference", cleanRef)
      .maybeSingle();

    if (existingTx) {
      const prev = Math.abs(Math.round(Number(existingTx.amount_kes || 0)));
      return { ok: prev >= requestedWallet, deductedKes: prev };
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { data: profile, error: profErr } = await admin
        .from("profiles")
        .select("wallet_credits_kes")
        .eq("id", params.userId)
        .maybeSingle();

      if (profErr || !profile) {
        return { ok: false, deductedKes: 0, error: profErr?.message || "Wallet profile unavailable." };
      }

      const balance = Math.max(0, Math.round(Number(profile.wallet_credits_kes || 0)));
      const deduct = Math.min(balance, requestedWallet);
      if (deduct < requestedWallet) {
        return { ok: false, deductedKes: 0, error: "Insufficient wallet credits." };
      }

      const { data: updated, error: updErr } = await admin
        .from("profiles")
        .update({ wallet_credits_kes: balance - deduct })
        .eq("id", params.userId)
        .eq("wallet_credits_kes", balance)
        .select("wallet_credits_kes")
        .maybeSingle();

      if (updErr) {
        return { ok: false, deductedKes: 0, error: updErr.message || "Could not update wallet balance." };
      }

      if (updated) {
        await admin.from("wallet_transactions").insert({
          user_id: params.userId,
          amount_kes: -deduct,
          kind: "checkout_redemption",
          reference: cleanRef,
          description: desc,
        });
        return { ok: true, deductedKes: deduct };
      }
    }

    return { ok: false, deductedKes: 0, error: "Wallet balance changed during checkout. Please retry." };
  } catch (err) {
    return {
      ok: false,
      deductedKes: 0,
      error: err instanceof Error ? err.message : "Could not deduct wallet credits.",
    };
  }
}

/** Refund wallet credits when post-deduction fulfillment fails before completion. */
export async function refundWalletCredits(params: {
  userId: string;
  amountKes: number;
  reference: string;
  reason: string;
}): Promise<void> {
  const refund = Math.max(0, Math.round(Number(params.amountKes || 0)));
  if (!params.userId || refund <= 0) return;

  const admin = createAdminClient();
  try {
    const { data: profile } = await admin
      .from("profiles")
      .select("wallet_credits_kes")
      .eq("id", params.userId)
      .maybeSingle();
    if (!profile) return;

    const current = Math.max(0, Math.round(Number(profile.wallet_credits_kes || 0)));
    await admin
      .from("profiles")
      .update({ wallet_credits_kes: current + refund })
      .eq("id", params.userId);

    await admin.from("wallet_transactions").insert({
      user_id: params.userId,
      amount_kes: refund,
      kind: "admin_adjustment",
      reference: `REFUND_${params.reference}`,
      description: params.reason.slice(0, 180),
    });
  } catch {
    // Non-blocking refund safeguard
  }
}

export async function redeemCheckoutWalletAndRewards(params: {
  buyerUserId: string | null | undefined;
  orderReference: string;
  paidAmountKes: number;
  walletUsedKes?: number;
}): Promise<void> {
  if (!params.buyerUserId || !params.orderReference) return;
  const admin = createAdminClient();

  try {
    // 1. Deduct any wallet credit applied at checkout (idempotent via unique (user_id, kind, reference)).
    const requestedWallet = Math.max(0, Math.round(Number(params.walletUsedKes || 0)));
    if (requestedWallet > 0) {
      await consumeWalletCreditsStrict({
        userId: params.buyerUserId,
        amountKes: requestedWallet,
        reference: params.orderReference,
        description: `Applied to order ${params.orderReference}`,
      });
    }

    // 2. Check referral eligibility: first qualifying paid order >= minOrderKes unlocks two-sided rewards.
    const config = await getReferralConfig();
    const totalOrderValue = Math.max(0, Math.round(params.paidAmountKes + requestedWallet));
    if (totalOrderValue < config.minOrderKes) return;

    const { data: buyerProfile, error: profErr } = await admin
      .from("profiles")
      .select("id, referred_by")
      .eq("id", params.buyerUserId)
      .maybeSingle();

    if (profErr && isMissingReferralSchema(profErr)) return;
    if (!buyerProfile?.referred_by || buyerProfile.referred_by === params.buyerUserId) return;

    const referrerId = buyerProfile.referred_by;

    // Insert referral_rewards atomically (unique constraint on referred_user_id guarantees 1 reward per friend).
    const { count: existingCount } = await admin
      .from("referral_rewards")
      .select("id", { count: "exact", head: true })
      .eq("referrer_id", referrerId);
    const nextSuccessfulCount = Number(existingCount ?? 0) + 1;
    const milestoneBonusKes =
      nextSuccessfulCount === 3 ? 150 : nextSuccessfulCount === 5 ? 300 : 0;

    const { error: insertErr } = await admin.from("referral_rewards").insert({
      referrer_id: referrerId,
      referred_user_id: params.buyerUserId,
      trigger_reference: params.orderReference,
      order_amount_kes: totalOrderValue,
      referrer_credit_kes: config.rewardKes,
      referrer_polishes: config.bonusPolishes,
      referred_credit_kes: config.rewardKes,
      milestone_bonus_kes: milestoneBonusKes,
    });

    if (insertErr) {
      // Already rewarded (unique constraint 23505) or schema missing: exit idempotently.
      return;
    }

    // Credit referrer wallet & bonus polish credits safely.
    const { data: refProfile } = await admin
      .from("profiles")
      .select("wallet_credits_kes, bonus_polish_credits")
      .eq("id", referrerId)
      .maybeSingle();

    const totalWalletAdd = config.rewardKes + milestoneBonusKes;
    await admin
      .from("profiles")
      .update({
        wallet_credits_kes: Math.max(0, Number(refProfile?.wallet_credits_kes || 0)) + totalWalletAdd,
        bonus_polish_credits: Math.max(0, Number(refProfile?.bonus_polish_credits || 0)) + config.bonusPolishes,
      })
      .eq("id", referrerId);

    const txRows: Array<{
      user_id: string;
      amount_kes: number;
      kind: string;
      reference: string;
      description: string;
    }> = [
      {
        user_id: referrerId,
        amount_kes: config.rewardKes,
        kind: "referral_bonus",
        reference: params.orderReference,
        description: `Friend referral reward (+${config.bonusPolishes} AI Polishes)`,
      },
    ];

    if (milestoneBonusKes > 0) {
      txRows.push({
        user_id: referrerId,
        amount_kes: milestoneBonusKes,
        kind: "referral_milestone",
        reference: params.orderReference,
        description: `${nextSuccessfulCount}-friend referral milestone bonus`,
      });
    }

    await admin.from("wallet_transactions").insert(txRows);
  } catch {
    // Never abort paid order fulfillment because of optional referral settlement.
  }
}

export interface ReferralDashboardSummary {
  referralCode: string;
  sharePath: string;
  walletCreditsKes: number;
  bonusPolishCredits: number;
  successfulReferrals: number;
  pendingWelcomeDiscountKes: number;
  rewardPerReferralKes: number;
  polishesPerReferral: number;
  minOrderKes: number;
  recentTransactions: Array<{
    id: string;
    amount_kes: number;
    kind: string;
    description: string | null;
    created_at: string;
  }>;
}

export async function getReferralDashboardSummary(userId: string, fullName?: string | null): Promise<ReferralDashboardSummary> {
  const admin = createAdminClient();
  const [config, referralCode] = await Promise.all([
    getReferralConfig(),
    ensureUserReferralCode(userId, fullName),
  ]);

  const code = referralCode || buildReferralCode(userId, fullName);
  const sharePath = `/signup?ref=${encodeURIComponent(code)}`;

  try {
    const [{ data: profile, error: pErr }, { count: refCount }, { data: buyerReward }, { data: txData }] =
      await Promise.all([
        admin
          .from("profiles")
          .select("referred_by, wallet_credits_kes, bonus_polish_credits")
          .eq("id", userId)
          .maybeSingle(),
        admin
          .from("referral_rewards")
          .select("id", { count: "exact", head: true })
          .eq("referrer_id", userId),
        admin
          .from("referral_rewards")
          .select("id")
          .eq("referred_user_id", userId)
          .maybeSingle(),
        admin
          .from("wallet_transactions")
          .select("id, amount_kes, kind, description, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(6),
      ]);

    if (pErr && isMissingReferralSchema(pErr)) {
      return {
        referralCode: code,
        sharePath,
        walletCreditsKes: 0,
        bonusPolishCredits: 0,
        successfulReferrals: 0,
        pendingWelcomeDiscountKes: 0,
        rewardPerReferralKes: config.rewardKes,
        polishesPerReferral: config.bonusPolishes,
        minOrderKes: config.minOrderKes,
        recentTransactions: [],
      };
    }

    return {
      referralCode: code,
      sharePath,
      walletCreditsKes: Math.max(0, Number(profile?.wallet_credits_kes || 0)),
      bonusPolishCredits: Math.max(0, Number(profile?.bonus_polish_credits || 0)),
      successfulReferrals: Number(refCount || 0),
      pendingWelcomeDiscountKes: profile?.referred_by && !buyerReward ? config.rewardKes : 0,
      rewardPerReferralKes: config.rewardKes,
      polishesPerReferral: config.bonusPolishes,
      minOrderKes: config.minOrderKes,
      recentTransactions: (txData || []) as ReferralDashboardSummary["recentTransactions"],
    };
  } catch {
    return {
      referralCode: code,
      sharePath,
      walletCreditsKes: 0,
      bonusPolishCredits: 0,
      successfulReferrals: 0,
      pendingWelcomeDiscountKes: 0,
      rewardPerReferralKes: config.rewardKes,
      polishesPerReferral: config.bonusPolishes,
      minOrderKes: config.minOrderKes,
      recentTransactions: [],
    };
  }
}

/** Allocate a KES order discount sequentially across item prices without going negative. */
export function distributeDiscountAcrossItems(
  itemPricesKes: number[],
  totalDiscountKes: number
): number[] {
  let remainingDiscount = Math.max(0, Math.round(totalDiscountKes));
  return itemPricesKes.map((rawPrice) => {
    const price = Math.max(0, Math.round(Number(rawPrice || 0)));
    if (remainingDiscount <= 0 || price <= 0) return price;
    const take = Math.min(price, remainingDiscount);
    remainingDiscount -= take;
    return price - take;
  });
}
