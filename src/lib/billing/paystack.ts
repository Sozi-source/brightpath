import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProductionPassPlan, type ProductionPassSettings } from "@/lib/billing/productionPassPlans";
import {
  consumeWalletCreditsStrict,
  redeemCheckoutWalletAndRewards,
  refundWalletCredits,
} from "@/lib/billing/referrals";

export const WORKSPACE_EXPORT_FEE_KES = 350;

export { getProductionPassPlan } from "@/lib/billing/productionPassPlans";

export function hasActiveProductionAccess(
  accessPlan: string | null | undefined,
  accessExpiresAt: string | null | undefined
): boolean {
  return accessPlan === "legacy" || accessPlan === "production_export" || Boolean(accessPlan === "production_pass" && accessExpiresAt && Date.parse(accessExpiresAt) > Date.now());
}

/**
 * Single source of truth for paid document access on a workspace:
 * a permanent export unlock, a legacy workspace, or an unexpired Production pass.
 */
export function hasPaidWorkspaceAccess(workspace: {
  access_plan?: string | null;
  access_expires_at?: string | null;
  business_plan_specs?: unknown;
} | null | undefined): boolean {
  if (!workspace) return false;
  const specs = (workspace.business_plan_specs as Record<string, unknown> | null) || {};
  return specs.export_unlocked === true || hasActiveProductionAccess(workspace.access_plan, workspace.access_expires_at);
}

/** True when a time-limited pass has lapsed and the workspace should fall back to Sandbox. */
export function isProductionPassExpired(workspace: {
  workspace_mode?: string | null;
  access_plan?: string | null;
  access_expires_at?: string | null;
  business_plan_specs?: unknown;
}): boolean {
  const specs = (workspace.business_plan_specs as Record<string, unknown> | null) || {};
  if (specs.export_unlocked === true) return false;
  if (workspace.workspace_mode !== "production") return false;
  if (workspace.access_plan === "legacy" || workspace.access_plan === "production_export") return false;
  return !workspace.access_expires_at || Date.parse(workspace.access_expires_at) <= Date.now();
}

/** Lazily move an expired or never-paid Production workspace back to Sandbox. Returns true if it changed. */
export async function downgradeExpiredWorkspaceAccess(workspaceId: string): Promise<boolean> {
  const { error, count } = await createAdminClient()
    .from("project_workspaces")
    .update({ workspace_mode: "sandbox", access_plan: "sandbox_free" }, { count: "exact" })
    .eq("id", workspaceId)
    .eq("workspace_mode", "production")
    .eq("access_plan", "production_pass")
    .or(`access_expires_at.is.null,access_expires_at.lte.${new Date().toISOString()}`);
  return !error && (count ?? 0) > 0;
}

export async function getPlatformPricingSettings(): Promise<
  (ProductionPassSettings & { production_export_kes?: number | null }) | null
> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("platform_settings")
    .select(
      "production_export_kes, production_pass_7d_kes, production_pass_30d_kes, production_pass_90d_kes, referral_reward_kes"
    )
    .eq("id", 1)
    .maybeSingle();

  if (!error) return data;

  // Fallback before balanced quota SQL migration adds referral_reward_kes
  const { data: legacy } = await admin
    .from("platform_settings")
    .select("production_export_kes, production_pass_7d_kes, production_pass_30d_kes, production_pass_90d_kes")
    .eq("id", 1)
    .maybeSingle();
  return legacy;
}

export async function getProductionPassSettings() {
  return await getPlatformPricingSettings();
}

export function normalizeCheckoutEmail(raw: string | null | undefined): string | null {
  const email = (raw || "").trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }
  return email;
}

export async function getWorkspaceExportFeeKes(): Promise<number> {
  try {
    const { data } = await createAdminClient()
      .from("platform_settings")
      .select("production_export_kes")
      .eq("id", 1)
      .maybeSingle();
    const fee = Number(data?.production_export_kes);
    return Number.isFinite(fee) && fee > 0 ? Math.round(fee) : WORKSPACE_EXPORT_FEE_KES;
  } catch {
    return WORKSPACE_EXPORT_FEE_KES;
  }
}

export async function claimGuestOrdersForUser(
  userId: string,
  email: string | null | undefined
): Promise<void> {
  const buyerEmail = normalizeCheckoutEmail(email);
  if (!buyerEmail) return;

  const adminClient = createAdminClient();
  await adminClient
    .from("orders")
    .update({ student_id: userId })
    .is("student_id", null)
    .eq("buyer_email", buyerEmail)
    .in("status", ["pending", "paid"]);
}

export function getPaystackSecretKey(): string {
  const rawKey =
    process.env.PAYSTACK_SECRET_KEY ||
    process.env.NEXT_PUBLIC_PAYSTACK_SECRET_KEY ||
    process.env.PAYSTACK_SECRET ||
    process.env.PAYSTACK_KEY;

  return (rawKey || "").trim().replace(/^["']|["']$/g, "");
}

export function verifyPaystackSignature(rawBody: string, signature: string | null): boolean {
  const secret = getPaystackSecretKey();
  if (!secret || !signature) {
    return false;
  }

  const hash = crypto
    .createHmac("sha512", secret)
    .update(rawBody)
    .digest("hex");

  const hashBuf = Buffer.from(hash, "utf-8");
  const sigBuf = Buffer.from(signature, "utf-8");

  if (hashBuf.length !== sigBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(hashBuf, sigBuf);
}

export interface FulfillmentResult {
  success: boolean;
  orderId?: string;
  status: "paid" | "failed" | "already_processed" | "not_found";
  error?: string;
}

/**
 * Fulfill an order when verified via Paystack webhook or direct redirect verification.
 * Strictly verifies amount and currency, ensuring idempotent status transitions.
 */
export async function fulfillOrder({
  reference,
  paidSubunit,
  currency,
  paymentStatus,
  metadataModuleId,
  metadata,
}: {
  reference: string;
  paidSubunit: number;
  currency: string;
  paymentStatus: string;
  metadataModuleId?: string;
  metadata?: Record<string, unknown>;
}): Promise<FulfillmentResult> {
  const adminClient = createAdminClient();

  const { data: order, error: orderErr } = await adminClient
    .from("orders")
    .select("id, status, amount_kes, student_id, project_id, paystack_reference")
    .eq("paystack_reference", reference)
    .maybeSingle();

  if (orderErr) {
    return { success: false, status: "not_found", error: orderErr.message };
  }

  if (order) {
    const { data: relatedOrders } = await adminClient
      .from("orders")
      .select("id, status, amount_kes, student_id, project_id, paystack_reference")
      .ilike("paystack_reference", `${reference}%`);
    const orderGroup = (relatedOrders || []).filter(
      (candidate) =>
        candidate.paystack_reference === reference ||
        candidate.paystack_reference.startsWith(`${reference}_`)
    );

    if (orderGroup.length > 0) {
      if (orderGroup.every((candidate) => candidate.status === "paid")) {
        return { success: true, orderId: orderGroup[0].id, status: "already_processed" };
      }

      if (paymentStatus.toLowerCase() !== "success") {
        await adminClient
          .from("orders")
          .update({ status: "failed" })
          .in("id", orderGroup.map((candidate) => candidate.id));
        return {
          success: false,
          orderId: orderGroup[0].id,
          status: "failed",
          error: `Paystack status was ${paymentStatus}`,
        };
      }

      if (currency.toUpperCase() !== "KES") {
        return {
          success: false,
          orderId: orderGroup[0].id,
          status: "failed",
          error: `Currency mismatch: expected KES, got ${currency}`,
        };
      }

      const expectedSubunit = Math.round(
        orderGroup.reduce((sum, candidate) => sum + Number(candidate.amount_kes || 0), 0) * 100
      );
      if (paidSubunit < expectedSubunit) {
        return {
          success: false,
          orderId: orderGroup[0].id,
          status: "failed",
          error: `Underpaid: expected ${expectedSubunit} subunits, received ${paidSubunit}`,
        };
      }

      const { error: updateErr } = await adminClient
        .from("orders")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .in("id", orderGroup.map((candidate) => candidate.id))
        .neq("status", "paid");

      if (updateErr) {
        return { success: false, orderId: orderGroup[0].id, status: "failed", error: updateErr.message };
      }

      await redeemCheckoutWalletAndRewards({
        buyerUserId: orderGroup[0].student_id,
        orderReference: reference,
        paidAmountKes: Math.round(paidSubunit / 100),
        walletUsedKes: Number(metadata?.wallet_applied_kes || 0),
      });

      return { success: true, orderId: orderGroup[0].id, status: "paid" };
    }
  }

  if (!order) {
    // Only post a new order row when payment is strictly completed and verified
    if (paymentStatus.toLowerCase() !== "success") {
      return { success: false, status: "failed", error: `Paystack status was ${paymentStatus}` };
    }
    if (currency.toUpperCase() !== "KES") {
      return { success: false, status: "failed", error: `Currency mismatch: expected KES, got ${currency}` };
    }

    const projectIds = Array.isArray(metadata?.project_ids)
      ? metadata.project_ids.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
      : typeof metadata?.project_id === "string" && metadata.project_id
      ? [metadata.project_id]
      : [];
    const studentId = typeof metadata?.student_id === "string" ? metadata.student_id : "";
    if (projectIds.length === 0 || !studentId) {
      return { success: false, status: "not_found", error: "Order not found" };
    }

    const { data: projects } = await adminClient
      .from("projects")
      .select("id, price_kes, trainer_id, material_type")
      .in("id", projectIds);

    if (!projects || projects.length === 0) {
      return { success: false, status: "not_found", error: "Project not found" };
    }

    const totalAmountKes = projects.reduce((sum, p) => sum + Number(p.price_kes || 0), 0);
    const expectedSubunit = Math.round(totalAmountKes * 100);
    if (paidSubunit < expectedSubunit) {
      return {
        success: false,
        status: "failed",
        error: `Underpaid: expected ${expectedSubunit} subunits, received ${paidSubunit}`,
      };
    }

    const { data: alreadyOwned } = await adminClient
      .from("orders")
      .select("project_id")
      .eq("student_id", studentId)
      .eq("status", "paid")
      .in("project_id", projects.map((p) => p.id));
    const ownedSet = new Set((alreadyOwned || []).map((r) => r.project_id));
    const toInsert = projects.filter((p) => !ownedSet.has(p.id));

    if (toInsert.length === 0) {
      return { success: true, status: "already_processed" };
    }

    const nowIso = new Date().toISOString();
    const { data: insertedOrders, error: insertErr } = await adminClient
      .from("orders")
      .insert(
        toInsert.map((p, idx) => {
          const itemKes = Number(p.price_kes || 0);
          return {
            student_id: studentId,
            project_id: p.id,
            trainer_id: p.trainer_id,
            amount_kes: itemKes,
            commission_kes: itemKes,
            trainer_share_kes: 0,
            paystack_reference: idx === 0 ? reference : `${reference}_${idx + 1}`,
            status: "paid",
            paid_at: nowIso,
          };
        })
      )
      .select("id");

    if (insertErr || !insertedOrders || insertedOrders.length === 0) {
      return { success: false, status: "failed", error: insertErr?.message || "Failed to record paid order" };
    }

    if (metadataModuleId) {
      await adminClient.from("module_access").upsert({
        user_id: studentId,
        module_id: metadataModuleId,
        granted_by: "purchase",
      });
    }

    await redeemCheckoutWalletAndRewards({
      buyerUserId: studentId,
      orderReference: reference,
      paidAmountKes: Math.round(paidSubunit / 100),
      walletUsedKes: Number(metadata?.wallet_applied_kes || 0),
    });

    return { success: true, orderId: insertedOrders[0].id, status: "paid" };
  }

  // Idempotency: if already paid, return early without repeating side effects
  if (order.status === "paid") {
    return { success: true, orderId: order.id, status: "already_processed" };
  }

  // Verify payment status from Paystack
  if (paymentStatus.toLowerCase() !== "success") {
    await adminClient
      .from("orders")
      .update({ status: "failed" })
      .eq("id", order.id);
    return { success: false, orderId: order.id, status: "failed", error: `Paystack status was ${paymentStatus}` };
  }

  // Verify currency is strictly KES
  if (currency.toUpperCase() !== "KES") {
    await adminClient
      .from("orders")
      .update({ status: "failed" })
      .eq("id", order.id);
    return { success: false, orderId: order.id, status: "failed", error: `Currency mismatch: expected KES, got ${currency}` };
  }

  // Verify amount matches expected subunit (KES * 100)
  const expectedSubunit = Math.round(Number(order.amount_kes) * 100);
  if (paidSubunit < expectedSubunit) {
    await adminClient
      .from("orders")
      .update({ status: "failed" })
      .eq("id", order.id);
    return {
      success: false,
      orderId: order.id,
      status: "failed",
      error: `Underpaid: expected ${expectedSubunit} subunits, received ${paidSubunit}`,
    };
  }

  // Mark order paid
  const { error: updateErr } = await adminClient
    .from("orders")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
    })
    .eq("id", order.id);

  if (updateErr) {
    return { success: false, orderId: order.id, status: "failed", error: updateErr.message };
  }

  // Grant module access if applicable
  if (order.student_id && metadataModuleId) {
    await adminClient.from("module_access").upsert({
      user_id: order.student_id,
      module_id: metadataModuleId,
      granted_by: "purchase",
    });
  }

  await redeemCheckoutWalletAndRewards({
    buyerUserId: order.student_id,
    orderReference: reference,
    paidAmountKes: Math.round(paidSubunit / 100),
    walletUsedKes: Number(metadata?.wallet_applied_kes || 0),
  });

  return { success: true, orderId: order.id, status: "paid" };
}

/**
 * Direct server-to-server verification with Paystack API.
 * Used as fallback on the /library redirect page when webhook hasn't arrived yet.
 */
export async function verifyTransactionWithPaystack(reference: string): Promise<FulfillmentResult> {
  const secret = getPaystackSecretKey();
  if (!secret) {
    return { success: false, status: "failed", error: "Paystack secret key not configured" };
  }

  try {
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    const json = await res.json();
    if (!json.status || !json.data) {
      return { success: false, status: "failed", error: json.message || "Paystack verification failed" };
    }

    const data = json.data;
    const metadataModuleId = data.metadata?.module_id as string | undefined;

    return await fulfillOrder({
      reference,
      paidSubunit: Number(data.amount ?? 0),
      currency: String(data.currency ?? "KES"),
      paymentStatus: String(data.status ?? ""),
      metadataModuleId,
      metadata: (data.metadata as Record<string, unknown> | undefined) || undefined,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to verify transaction";
    return { success: false, status: "failed", error: message };
  }
}

/**
 * Permanently unlock document export (Word .docx and PDF) for a student's business plan workspace.
 */
export async function unlockWorkspaceExport(
  workspaceId: string,
  reference?: string,
  amountKes = WORKSPACE_EXPORT_FEE_KES,
  walletUsedKes = 0
): Promise<{ success: boolean; error?: string }> {
  try {
    const normalizedAmountKes = Number.isFinite(Number(amountKes)) && Number(amountKes) >= 0
      ? Math.round(Number(amountKes))
      : WORKSPACE_EXPORT_FEE_KES;
    const adminClient = createAdminClient();
    const { data: ws, error: wsErr } = await adminClient
      .from("project_workspaces")
      .select("id, student_id, business_plan_specs")
      .eq("id", workspaceId)
      .maybeSingle();

    if (wsErr || !ws) {
      return { success: false, error: "Workspace not found" };
    }

    const currentSpecs = (ws.business_plan_specs as Record<string, unknown>) || {};
    const pendingWallet = Number((currentSpecs.till_unlock_request as { wallet_applied_kes?: number } | undefined)?.wallet_applied_kes || 0);
    const totalWalletUsed = Math.max(0, Math.round(Number(walletUsedKes || pendingWallet || 0)));
    const orderRef = reference || `BP_WS_${workspaceId}`;
    let preDeducted = false;

    if (normalizedAmountKes === 0 && totalWalletUsed > 0) {
      const deduction = await consumeWalletCreditsStrict({
        userId: ws.student_id,
        amountKes: totalWalletUsed,
        reference: orderRef,
        description: `Applied to workspace export ${orderRef}`,
      });
      if (!deduction.ok || deduction.deductedKes < totalWalletUsed) {
        return { success: false, error: deduction.error || "Insufficient wallet credits." };
      }
      preDeducted = true;
    }

    const updatedSpecs = {
      ...currentSpecs,
      export_unlocked: true,
      unlocked_at: new Date().toISOString(),
      unlock_paystack_reference: reference || currentSpecs.unlock_paystack_reference || null,
      unlock_amount_kes: normalizedAmountKes,
    };

    const { error: updateErr } = await adminClient
      .from("project_workspaces")
      .update({
        workspace_mode: "production",
        access_plan: "production_export",
        access_expires_at: null,
        business_plan_specs: updatedSpecs,
      })
      .eq("id", workspaceId);

    if (updateErr) {
      if (preDeducted && ws.student_id) {
        await refundWalletCredits({
          userId: ws.student_id,
          amountKes: totalWalletUsed,
          reference: orderRef,
          reason: "Automatic refund after workspace unlock error",
        });
      }
      return { success: false, error: updateErr.message };
    }

    await redeemCheckoutWalletAndRewards({
      buyerUserId: ws.student_id,
      orderReference: orderRef,
      paidAmountKes: normalizedAmountKes,
      walletUsedKes: preDeducted ? 0 : totalWalletUsed,
    });

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to unlock workspace",
    };
  }
}

/** Activate or extend a paid Production pass after server-side payment verification. */
export async function activateWorkspaceProductionPass(
  workspaceId: string,
  days: number,
  reference?: string,
  ledgerReference?: string,
  paidAmountKes?: number,
  walletUsedKes = 0
): Promise<{ success: boolean; error?: string; expiresAt?: string }> {
  const pricingSettings = await getPlatformPricingSettings();
  let plan = getProductionPassPlan(days, pricingSettings);
  if (!plan) return { success: false, error: "Invalid Production pass." };

  const adminClient = createAdminClient();
  const orderRef = ledgerReference || reference;
  let claimed = false;

  try {
    // Idempotency: atomically claim the pending ledger row. Only one concurrent caller wins.
    if (orderRef) {
      const { data: claimedRows } = await adminClient
        .from("workspace_access_orders")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("payment_reference", orderRef)
        .eq("workspace_id", workspaceId)
        .eq("status", "pending")
        .select("pass_days, amount_kes");
      if (claimedRows && claimedRows.length > 0) {
        claimed = true;
        plan = getProductionPassPlan(claimedRows[0].pass_days, pricingSettings) || plan;
      } else {
        const { data: existing } = await adminClient
          .from("workspace_access_orders")
          .select("status")
          .eq("payment_reference", orderRef)
          .maybeSingle();
        if (existing?.status === "paid") {
          const { data: ws } = await adminClient
            .from("project_workspaces").select("access_expires_at").eq("id", workspaceId).maybeSingle();
          return { success: true, expiresAt: ws?.access_expires_at || undefined };
        }
        if (existing?.status === "failed") {
          return { success: false, error: "This payment was marked failed." };
        }
      }
    }

    const { data: workspace, error: workspaceError } = await adminClient
      .from("project_workspaces")
      .select("id, student_id, workspace_mode, access_plan, access_expires_at, business_plan_specs")
      .eq("id", workspaceId)
      .maybeSingle();

    if (workspaceError || !workspace) {
      if (claimed && orderRef) await adminClient.from("workspace_access_orders").update({ status: "pending", paid_at: null }).eq("payment_reference", orderRef);
      return { success: false, error: "Workspace not found." };
    }

    const currentSpecs = (workspace.business_plan_specs as Record<string, unknown>) || {};
    const reqWallet = Number(
      (currentSpecs.production_pass_request as { wallet_applied_kes?: number } | undefined)?.wallet_applied_kes || 0
    );
    const totalWalletUsed = Math.max(0, Math.round(Number(walletUsedKes || reqWallet || 0)));
    const normalizedPaid = Number.isFinite(Number(paidAmountKes)) ? Number(paidAmountKes) : plan.amountKes;
    const prodRef = orderRef || `BP_PROD_${workspaceId}`;
    let preDeducted = false;

    if (normalizedPaid === 0 && totalWalletUsed > 0) {
      const deduction = await consumeWalletCreditsStrict({
        userId: workspace.student_id,
        amountKes: totalWalletUsed,
        reference: prodRef,
        description: `Applied to Production pass ${prodRef}`,
      });
      if (!deduction.ok || deduction.deductedKes < totalWalletUsed) {
        if (claimed && orderRef) {
          await adminClient.from("workspace_access_orders").update({ status: "failed", paid_at: null }).eq("payment_reference", orderRef);
        }
        return { success: false, error: deduction.error || "Insufficient wallet credits." };
      }
      preDeducted = true;
    }

    const now = new Date();
    const currentExpiry = workspace.access_expires_at ? new Date(workspace.access_expires_at) : null;
    const start = currentExpiry && currentExpiry.getTime() > now.getTime() ? currentExpiry : now;
    const expiresAt = new Date(start.getTime() + plan.days * 24 * 60 * 60 * 1000).toISOString();

    const { error: updateError } = await adminClient
      .from("project_workspaces")
      .update({
        workspace_mode: "production",
        // Never demote a permanent unlock to a time-limited plan.
        access_plan: workspace.access_plan === "production_export" || workspace.access_plan === "legacy"
          ? workspace.access_plan
          : "production_pass",
        access_expires_at: expiresAt,
        business_plan_specs: {
          ...currentSpecs,
          production_pass_reference: reference || null,
          production_pass_activated_at: now.toISOString(),
        },
      })
      .eq("id", workspaceId);

    if (updateError) {
      if (claimed && orderRef) {
        await adminClient.from("workspace_access_orders").update({ status: "pending", paid_at: null }).eq("payment_reference", orderRef);
      }
      if (preDeducted && workspace.student_id) {
        await refundWalletCredits({
          userId: workspace.student_id,
          amountKes: totalWalletUsed,
          reference: prodRef,
          reason: "Automatic refund after Production pass activation error",
        });
      }
      return { success: false, error: updateError.message };
    }

    // Apply the Production pass across all other Sandbox/Pass workspaces owned by the same student.
    if (workspace.student_id) {
      await adminClient
        .from("project_workspaces")
        .update({
          workspace_mode: "production",
          access_plan: "production_pass",
          access_expires_at: expiresAt,
        })
        .eq("student_id", workspace.student_id)
        .neq("id", workspaceId)
        .in("access_plan", ["sandbox_free", "production_pass"]);
    }

    await redeemCheckoutWalletAndRewards({
      buyerUserId: workspace.student_id,
      orderReference: prodRef,
      paidAmountKes: normalizedPaid,
      walletUsedKes: preDeducted ? 0 : totalWalletUsed,
    });

    return { success: true, expiresAt };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to activate Production access." };
  }
}

/** Verify and activate a Production pass returned from Paystack. */
export async function verifyWorkspaceProductionPassWithPaystack(
  reference: string,
  workspaceId: string
): Promise<{ success: boolean; error?: string }> {
  const secret = getPaystackSecretKey();
  if (!secret) {
    if (process.env.NODE_ENV !== "production") {
      return (await activateWorkspaceProductionPass(workspaceId, 30, reference)).success
        ? { success: true }
        : { success: false, error: "Could not activate the development pass." };
    }
    return { success: false, error: "Paystack secret key not configured." };
  }

  try {
    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" }, cache: "no-store" }
    );
    const json = await res.json();
    if (!json.status || !json.data) return { success: false, error: json.message || "Paystack verification failed." };

    const data = json.data;
    if (String(data.status).toLowerCase() !== "success") {
      return { success: false, error: `Paystack status was ${data.status}` };
    }
    if (String(data.currency ?? "").toUpperCase() !== "KES") {
      return { success: false, error: "Currency mismatch: expected KES." };
    }

    const metadata = (data.metadata || {}) as Record<string, unknown>;
    const plan = getProductionPassPlan(metadata.pass_days as number | string | undefined, await getProductionPassSettings());
    if (metadata.type !== "workspace_production_pass" || metadata.workspace_id !== workspaceId || !plan) {
      return { success: false, error: "Transaction does not match this Production pass." };
    }
    const { data: ledgerRow } = await createAdminClient()
      .from("workspace_access_orders")
      .select("amount_kes")
      .eq("payment_reference", reference)
      .maybeSingle();
    const expectedKes = Number(ledgerRow?.amount_kes) > 0 ? Number(ledgerRow?.amount_kes) : plan.amountKes;
    if (Number(data.amount ?? 0) < expectedKes * 100) {
      return { success: false, error: `Underpaid: expected KES ${expectedKes}.` };
    }

    const activated = await activateWorkspaceProductionPass(
      workspaceId,
      plan.days,
      reference,
      reference,
      Math.round(Number(data.amount ?? 0) / 100),
      Number(metadata.wallet_applied_kes || 0)
    );
    return activated.success ? { success: true } : { success: false, error: activated.error };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to verify Production payment." };
  }
}

/**
 * Server-to-server verification for workspace export unlock redirect.
 */
export async function verifyWorkspaceUnlockWithPaystack(
  reference: string,
  workspaceId: string
): Promise<{ success: boolean; error?: string }> {
  const secret = getPaystackSecretKey();
  if (!secret) {
    // In local development or testing without live Paystack key, unlock gracefully
    if (process.env.NODE_ENV !== "production") {
      return await unlockWorkspaceExport(workspaceId, reference);
    }
    return { success: false, error: "Paystack secret key not configured" };
  }

  try {
    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${secret}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const json = await res.json();
    if (!json.status || !json.data) {
      return { success: false, error: json.message || "Paystack verification failed" };
    }

    const data = json.data;
    if (String(data.status).toLowerCase() !== "success") {
      return { success: false, error: `Paystack status was ${data.status}` };
    }

    const currency = String(data.currency ?? "").toUpperCase();
    if (currency !== "KES") {
      return { success: false, error: `Currency mismatch: expected KES, got ${currency || "unknown"}` };
    }

    const paidSubunit = Number(data.amount ?? 0);
    const metadataAmountKes = Number(data.metadata?.amount_kes);
    const expectedAmountKes = Number.isFinite(metadataAmountKes) && metadataAmountKes > 0
      ? Math.round(metadataAmountKes)
      : await getWorkspaceExportFeeKes();
    const expectedSubunit = expectedAmountKes * 100;
    if (paidSubunit < expectedSubunit) {
      return {
        success: false,
        error: `Underpaid: expected ${expectedSubunit} subunits, received ${paidSubunit}`,
      };
    }

    const metaType = data.metadata?.type;
    const metaWorkspaceId = data.metadata?.workspace_id;
    if (metaType !== "workspace_export_unlock" || metaWorkspaceId !== workspaceId) {
      return { success: false, error: "Transaction does not match this workspace" };
    }

    return await unlockWorkspaceExport(
      workspaceId,
      reference,
      expectedAmountKes,
      Number(data.metadata?.wallet_applied_kes || 0)
    );
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to verify transaction",
    };
  }
}
