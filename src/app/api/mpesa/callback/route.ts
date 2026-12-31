import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  formatTillOrderReference,
  getPublicTillConfig,
  normalizeMpesaReceiptCode,
  queryDarajaStkPushStatus,
  verifyDarajaCallbackToken,
} from "@/lib/billing/mpesaTill";
import { activateWorkspaceProductionPass, getWorkspaceExportFeeKes, unlockWorkspaceExport } from "@/lib/billing/paystack";
import { activateReadingPassByReference } from "@/lib/billing/readingPasses";
import { redeemCheckoutWalletAndRewards } from "@/lib/billing/referrals";

interface CallbackMetadataItem {
  Name?: string;
  Value?: string | number;
}

export async function POST(request: NextRequest) {
  const config = getPublicTillConfig();
  if (!config.darajaEnabled) {
    return NextResponse.json({ error: "Daraja STK is not configured." }, { status: 503 });
  }

  const tokenCheck = verifyDarajaCallbackToken(request.nextUrl.searchParams.get("token"));
  if (tokenCheck.explicitlyRequired && !tokenCheck.valid) {
    return NextResponse.json({ error: "Unauthorized callback." }, { status: 401 });
  }

  const payload = (await request.json().catch(() => null)) as {
    Body?: {
      stkCallback?: {
        CheckoutRequestID?: string;
        ResultCode?: number;
        ResultDesc?: string;
        CallbackMetadata?: { Item?: CallbackMetadataItem[] };
      };
    };
  } | null;

  const stk = payload?.Body?.stkCallback;
  const checkoutRequestId = stk?.CheckoutRequestID?.trim();
  if (!stk || !checkoutRequestId) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  // If no valid callback token was supplied (e.g. custom MPESA_CALLBACK_URL without token),
  // verify the transaction status directly with Safaricom Daraja before mutating state.
  if (!tokenCheck.valid) {
    const query = await queryDarajaStkPushStatus(checkoutRequestId);
    const expectedSuccess = stk.ResultCode === 0;
    if (!query.settled || query.success !== expectedSuccess) {
      return NextResponse.json({ error: "Callback could not be verified." }, { status: 401 });
    }
  }

  const adminClient = createAdminClient();
  const stkRefPrefix = `MPESA_STK_${checkoutRequestId}`;

  if (stk.ResultCode !== 0) {
    await adminClient
      .from("orders")
      .update({ status: "failed" })
      .ilike("paystack_reference", `${stkRefPrefix}%`)
      .eq("status", "pending");

    await adminClient
      .from("workspace_access_orders")
      .update({ status: "failed" })
      .eq("payment_reference", stkRefPrefix)
      .eq("status", "pending");

    await adminClient
      .from("reading_passes")
      .update({ status: "failed" })
      .eq("payment_reference", stkRefPrefix)
      .eq("status", "pending");

    const { data: failedWorkspaces } = await adminClient
      .from("project_workspaces")
      .select("id, business_plan_specs")
      .filter("business_plan_specs->till_unlock_request->>checkout_request_id", "eq", checkoutRequestId)
      .limit(1);

    const failedWs = failedWorkspaces?.[0];
    if (failedWs) {
      const specs = (failedWs.business_plan_specs as Record<string, unknown>) || {};
      const existingReq = (specs.till_unlock_request as Record<string, unknown>) || {};
      if (specs.export_unlocked !== true && existingReq.status === "pending") {
        await adminClient
          .from("project_workspaces")
          .update({
            business_plan_specs: {
              ...specs,
              till_unlock_request: {
                ...existingReq,
                status: "rejected",
                failure_reason: stk.ResultDesc || "Payment cancelled or failed.",
                reviewed_at: new Date().toISOString(),
              },
            },
          })
          .eq("id", failedWs.id);
      }
      const productionReq = specs.production_pass_request as Record<string, unknown> | undefined;
      if (productionReq?.status === "pending" && productionReq.checkout_request_id === checkoutRequestId) {
        await adminClient.from("project_workspaces").update({
          business_plan_specs: {
            ...specs,
            production_pass_request: {
              ...productionReq,
              status: "rejected",
              failure_reason: stk.ResultDesc || "Payment cancelled or failed.",
              reviewed_at: new Date().toISOString(),
            },
          },
        }).eq("id", failedWs.id);
      }
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const items = stk.CallbackMetadata?.Item || [];
  const receiptRaw = items.find((i) => i.Name === "MpesaReceiptNumber")?.Value;
  const paidAmount = Number(items.find((i) => i.Name === "Amount")?.Value || 0);
  const receiptCode = normalizeMpesaReceiptCode(String(receiptRaw || ""));

  // 1. Check matching marketplace/cart orders
  const { data: matchingOrders } = await adminClient
    .from("orders")
    .select("id, student_id, amount_kes, status, paystack_reference")
    .ilike("paystack_reference", `${stkRefPrefix}%`);

  if (matchingOrders && matchingOrders.length > 0) {
    const expectedTotal = matchingOrders.reduce(
      (sum, o) => sum + Number(o.amount_kes || 0),
      0
    );
    if (paidAmount >= expectedTotal) {
      const nowIso = new Date().toISOString();
      let settledAny = false;
      for (let i = 0; i < matchingOrders.length; i += 1) {
        const order = matchingOrders[i];
        if (order.status === "paid") continue;
        settledAny = true;
        await adminClient
          .from("orders")
          .update({
            status: "paid",
            paid_at: nowIso,
            ...(receiptCode ? { paystack_reference: formatTillOrderReference(receiptCode, i) } : {}),
          })
          .eq("id", order.id);
      }
      if (settledAny && matchingOrders[0]?.student_id) {
        await redeemCheckoutWalletAndRewards({
          buyerUserId: matchingOrders[0].student_id,
          orderReference: receiptCode ? formatTillOrderReference(receiptCode) : stkRefPrefix,
          paidAmountKes: paidAmount,
        });
      }
    }
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const readingActivated = await activateReadingPassByReference({
    paymentReference: stkRefPrefix,
    finalReference: receiptCode ? formatTillOrderReference(receiptCode) : stkRefPrefix,
    paidAmountKes: paidAmount,
  });
  if (readingActivated.success) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  // 2. Check matching workspace export unlock request
  const { data: productionWorkspaces } = await adminClient
    .from("project_workspaces")
    .select("id, business_plan_specs")
    .filter("business_plan_specs->production_pass_request->>checkout_request_id", "eq", checkoutRequestId)
    .limit(1);

  const productionWorkspace = productionWorkspaces?.[0];
  if (productionWorkspace) {
    const specs = (productionWorkspace.business_plan_specs as Record<string, unknown>) || {};
    const productionReq = specs.production_pass_request as { amount_kes?: number; pass_days?: number; wallet_applied_kes?: number; status?: string } | undefined;
    if (productionReq?.status === "pending" && paidAmount >= Number(productionReq.amount_kes || 0)) {
      const activated = await activateWorkspaceProductionPass(
        productionWorkspace.id,
        Number(productionReq.pass_days || 30),
        receiptCode ? formatTillOrderReference(receiptCode) : stkRefPrefix,
        stkRefPrefix,
        paidAmount,
        Number(productionReq.wallet_applied_kes || 0)
      );
      if (activated.success) {
        await adminClient.from("project_workspaces").update({
          business_plan_specs: {
            ...specs,
            production_pass_request: { ...productionReq, status: "approved", reviewed_at: new Date().toISOString() },
          },
        }).eq("id", productionWorkspace.id);
      }
    }
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const productionExportFeeKes = await getWorkspaceExportFeeKes();
  const { data: workspaces } = await adminClient
    .from("project_workspaces")
    .select("id, business_plan_specs")
    .filter("business_plan_specs->till_unlock_request->>checkout_request_id", "eq", checkoutRequestId)
    .limit(1);

  const ws = workspaces?.[0];
  if (ws) {
    const specs = (ws.business_plan_specs as Record<string, unknown>) || {};
    const existingReq = (specs.till_unlock_request as { amount_kes?: number; wallet_applied_kes?: number } | undefined) || {};
    const expectedFee = Number(existingReq.amount_kes || 0) > 0 ? Number(existingReq.amount_kes) : productionExportFeeKes;
    if (paidAmount >= expectedFee) {
      const ref = receiptCode ? formatTillOrderReference(receiptCode) : stkRefPrefix;
      const nowIso = new Date().toISOString();
      await unlockWorkspaceExport(ws.id, ref, expectedFee, Number(existingReq.wallet_applied_kes || 0));
      const { data: freshWs } = await adminClient
        .from("project_workspaces")
        .select("business_plan_specs")
        .eq("id", ws.id)
        .maybeSingle();
      const freshSpecs = (freshWs?.business_plan_specs as Record<string, unknown>) || specs;
      await adminClient
        .from("project_workspaces")
        .update({
          business_plan_specs: {
            ...freshSpecs,
            till_unlock_request: {
              ...existingReq,
              code: receiptCode || checkoutRequestId,
              status: "approved",
              reviewed_at: nowIso,
            },
          },
        })
        .eq("id", ws.id);
    }
  }

  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
