import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { queryDarajaStkPushStatus } from "@/lib/billing/mpesaTill";
import { activateWorkspaceProductionPass, getWorkspaceExportFeeKes, normalizeCheckoutEmail, unlockWorkspaceExport } from "@/lib/billing/paystack";
import { activateReadingPassByReference } from "@/lib/billing/readingPasses";
import { redeemCheckoutWalletAndRewards } from "@/lib/billing/referrals";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const checkoutRequestId = request.nextUrl.searchParams.get("checkoutRequestId")?.trim();
  const workspaceId = request.nextUrl.searchParams.get("workspaceId")?.trim();
  const workspaceAccess = request.nextUrl.searchParams.get("workspaceAccess")?.trim();
  const readScope = request.nextUrl.searchParams.get("readScope")?.trim();
  const guestEmail = normalizeCheckoutEmail(request.nextUrl.searchParams.get("email"));
  const rawOrderIds = request.nextUrl.searchParams.get("orderIds")?.trim();
  const orderIds = rawOrderIds
    ? rawOrderIds.split(",").map((id) => id.trim()).filter(Boolean)
    : [];

  if (!checkoutRequestId && !workspaceId && orderIds.length === 0) {
    return NextResponse.json(
      { error: "Missing checkoutRequestId, orderIds, or workspaceId." },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();

  if (readScope && checkoutRequestId) {
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const paymentRef = `MPESA_STK_${checkoutRequestId}`;
    const { data: passRow } = await adminClient
      .from("reading_passes")
      .select("id, status, amount_kes")
      .eq("student_id", user.id)
      .eq("payment_reference", paymentRef)
      .maybeSingle();

    if (!passRow) {
      // May have been finalized with TILL receipt reference by callback
      const { data: activeLatest } = await adminClient
        .from("reading_passes")
        .select("status")
        .eq("student_id", user.id)
        .eq("scope", readScope)
        .eq("status", "paid")
        .gt("expires_at", new Date().toISOString())
        .limit(1)
        .maybeSingle();
      return NextResponse.json({ status: activeLatest ? "paid" : "pending" });
    }

    if (passRow.status === "paid") return NextResponse.json({ status: "paid" });
    if (passRow.status === "failed") return NextResponse.json({ status: "failed" });

    const query = await queryDarajaStkPushStatus(checkoutRequestId);
    if (query.settled) {
      if (query.success) {
        const activated = await activateReadingPassByReference({
          paymentReference: paymentRef,
          paidAmountKes: Number(passRow.amount_kes || 0),
        });
        if (activated.success) return NextResponse.json({ status: "paid" });
      } else {
        await adminClient
          .from("reading_passes")
          .update({ status: "failed" })
          .eq("id", passRow.id)
          .eq("status", "pending");
        return NextResponse.json({ status: "failed" });
      }
    }
    return NextResponse.json({ status: "pending" });
  }

  if (workspaceId) {
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: ws } = await adminClient
      .from("project_workspaces")
      .select("student_id, business_plan_specs, access_expires_at")
      .eq("id", workspaceId)
      .maybeSingle();

    if (!ws || ws.student_id !== user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const specs = (ws.business_plan_specs as Record<string, unknown>) || {};
    if (workspaceAccess === "production_pass") {
      const productionReq = specs.production_pass_request as
        | { status?: string; checkout_request_id?: string; pass_days?: number }
        | undefined;
      if (productionReq?.status === "approved" || (ws.access_expires_at && new Date(ws.access_expires_at).getTime() > Date.now())) {
        return NextResponse.json({ status: "paid" });
      }
      if (productionReq?.status === "rejected") return NextResponse.json({ status: "failed" });
      const productionStkId = checkoutRequestId || productionReq?.checkout_request_id;
      if (productionReq?.status === "pending" && productionStkId) {
        const query = await queryDarajaStkPushStatus(productionStkId);
        if (query.settled) {
          const nowIso = new Date().toISOString();
          if (query.success) {
            const activated = await activateWorkspaceProductionPass(
              workspaceId,
              Number(productionReq.pass_days || 30),
              `MPESA_STK_${productionStkId}`,
              `MPESA_STK_${productionStkId}`
            );
            if (activated.success) {
              await adminClient.from("project_workspaces").update({
                business_plan_specs: {
                  ...specs,
                  production_pass_request: { ...productionReq, status: "approved", reviewed_at: nowIso },
                },
              }).eq("id", workspaceId);
              return NextResponse.json({ status: "paid" });
            }
          }
          if (!query.success) {
            await adminClient.from("workspace_access_orders").update({ status: "failed" })
              .eq("payment_reference", `MPESA_STK_${productionStkId}`).eq("status", "pending");
          }
          await adminClient.from("project_workspaces").update({
            business_plan_specs: {
              ...specs,
              production_pass_request: {
                ...productionReq,
                status: "rejected",
                failure_reason: query.resultDesc || "Payment cancelled or failed.",
                reviewed_at: nowIso,
              },
            },
          }).eq("id", workspaceId);
          return NextResponse.json({ status: "failed" });
        }
      }
      return NextResponse.json({ status: "pending" });
    }
    if (specs.export_unlocked === true) {
      return NextResponse.json({ status: "paid" });
    }
    const req = specs.till_unlock_request as
      | { status?: string; checkout_request_id?: string; amount_kes?: number }
      | undefined;
    if (req?.status === "rejected") {
      return NextResponse.json({ status: "failed" });
    }

    const stkId = checkoutRequestId || req?.checkout_request_id;
    if (req?.status === "pending" && stkId) {
      const query = await queryDarajaStkPushStatus(stkId);
      if (query.settled) {
        const nowIso = new Date().toISOString();
        if (query.success) {
          const productionExportFeeKes = Number(req?.amount_kes) || await getWorkspaceExportFeeKes();
          const walletUsed = Number((req as { wallet_applied_kes?: number })?.wallet_applied_kes || 0);
          await unlockWorkspaceExport(workspaceId, `MPESA_STK_${stkId}`, productionExportFeeKes, walletUsed);
          const { data: freshWs } = await adminClient
            .from("project_workspaces")
            .select("business_plan_specs")
            .eq("id", workspaceId)
            .maybeSingle();
          const freshSpecs = (freshWs?.business_plan_specs as Record<string, unknown>) || specs;
          await adminClient
            .from("project_workspaces")
            .update({
              business_plan_specs: {
                ...freshSpecs,
                till_unlock_request: {
                  ...req,
                  status: "approved",
                  reviewed_at: nowIso,
                },
              },
            })
            .eq("id", workspaceId);
          return NextResponse.json({ status: "paid" });
        }

        await adminClient
          .from("project_workspaces")
          .update({
            business_plan_specs: {
              ...specs,
              till_unlock_request: {
                ...req,
                status: "rejected",
                failure_reason: query.resultDesc || "Payment cancelled or failed.",
                reviewed_at: nowIso,
              },
            },
          })
          .eq("id", workspaceId);
        return NextResponse.json({ status: "failed" });
      }
    }

    return NextResponse.json({ status: "pending" });
  }

  if (!user && !guestEmail) {
    return NextResponse.json({ error: "Email is required for guest payment status." }, { status: 400 });
  }

  const query = user
    ? adminClient.from("orders").select("id, status, amount_kes, student_id, paystack_reference").eq("student_id", user.id)
    : adminClient
        .from("orders")
        .select("id, status, amount_kes, student_id, paystack_reference")
        .is("student_id", null)
        .eq("buyer_email", guestEmail as string);
  const { data: orders } =
    orderIds.length > 0
      ? await query.in("id", orderIds)
      : await query.ilike("paystack_reference", `MPESA_STK_${checkoutRequestId}%`);

  if (!orders || orders.length === 0) {
    return NextResponse.json({ status: "pending" });
  }

  if (orders.every((o) => o.status === "paid")) {
    return NextResponse.json({ status: "paid" });
  }
  if (orders.some((o) => o.status === "failed")) {
    return NextResponse.json({ status: "failed" });
  }

  const inferredCheckoutId =
    checkoutRequestId ||
    orders
      .map((o) => o.paystack_reference.match(/^MPESA_STK_([^_]+(?:_[^_]+)*?)(?:_\d+)?$/)?.[1])
      .find(Boolean);

  if (inferredCheckoutId) {
    const stkQuery = await queryDarajaStkPushStatus(inferredCheckoutId);
    if (stkQuery.settled) {
      const pendingOrders = orders.filter((o) => o.status === "pending");
      const targetIds = pendingOrders.map((o) => o.id);
      if (targetIds.length > 0) {
        if (stkQuery.success) {
          await adminClient
            .from("orders")
            .update({ status: "paid", paid_at: new Date().toISOString() })
            .in("id", targetIds);
          if (pendingOrders[0]?.student_id) {
            const totalNet = pendingOrders.reduce((s, o) => s + Number(o.amount_kes || 0), 0);
            await redeemCheckoutWalletAndRewards({
              buyerUserId: pendingOrders[0].student_id,
              orderReference: `MPESA_STK_${inferredCheckoutId}`,
              paidAmountKes: totalNet,
            });
          }
          return NextResponse.json({ status: "paid" });
        }
        await adminClient
          .from("orders")
          .update({ status: "failed" })
          .in("id", targetIds);
        return NextResponse.json({ status: "failed" });
      }
    }
  }

  return NextResponse.json({ status: "pending" });
}
