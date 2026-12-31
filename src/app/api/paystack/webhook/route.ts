import { NextResponse, type NextRequest } from "next/server";
import {
  fulfillOrder,
  verifyPaystackSignature,
  getPaystackSecretKey,
  activateWorkspaceProductionPass,
  getProductionPassPlan,
  unlockWorkspaceExport,
  getWorkspaceExportFeeKes,
} from "@/lib/billing/paystack";

export async function POST(request: NextRequest) {
  const secret = getPaystackSecretKey();
  if (!secret) {
    console.error("[Paystack Webhook] PAYSTACK_SECRET_KEY is not configured.");
    return NextResponse.json({ error: "Webhook secret missing on server." }, { status: 500 });
  }

  const signature = request.headers.get("x-paystack-signature");
  const rawBody = await request.text();

  if (!verifyPaystackSignature(rawBody, signature)) {
    console.warn("[Paystack Webhook] Signature verification failed.");
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: {
    event?: string;
    data?: {
      reference?: string;
      status?: string;
      amount?: number;
      currency?: string;
      metadata?: Record<string, unknown>;
    };
  } = {};

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (event.event === "charge.success" && event.data?.reference) {
    const metadataModuleId = event.data.metadata?.module_id as string | undefined;
    const metadataWorkspaceId = event.data.metadata?.workspace_id as string | undefined;
    const metadataType = event.data.metadata?.type as string | undefined;
    const paidStatus = String(event.data.status ?? "").toLowerCase();
    const currency = String(event.data.currency ?? "").toUpperCase();
    const paidSubunit = Number(event.data.amount ?? 0);

    if (metadataType === "workspace_export_unlock" && metadataWorkspaceId) {
      const metadataAmountKes = Number(event.data.metadata?.amount_kes);
      const expectedAmountKes = Number.isFinite(metadataAmountKes) && metadataAmountKes > 0
        ? Math.round(metadataAmountKes)
        : await getWorkspaceExportFeeKes();
      if (
        paidStatus === "success" &&
        currency === "KES" &&
        expectedAmountKes > 0 &&
        paidSubunit >= expectedAmountKes * 100
      ) {
        await unlockWorkspaceExport(
          metadataWorkspaceId,
          event.data.reference,
          expectedAmountKes,
          Number(event.data.metadata?.wallet_applied_kes || 0)
        );
      } else {
        console.warn(
          `[Paystack Webhook] Workspace unlock verification failed for ${event.data.reference}`
        );
      }
      return NextResponse.json({ received: true });
    }

    if (metadataType === "workspace_production_pass" && metadataWorkspaceId) {
      const plan = getProductionPassPlan(event.data.metadata?.pass_days as number | string | undefined);
      const paidAmountKes = Number(event.data.metadata?.pass_amount_kes || 0);
      if (
        paidStatus === "success" &&
        currency === "KES" &&
        plan &&
        paidAmountKes > 0 &&
        paidSubunit >= paidAmountKes * 100
      ) {
        const activated = await activateWorkspaceProductionPass(
          metadataWorkspaceId,
          plan.days,
          event.data.reference,
          event.data.reference,
          Math.round(paidSubunit / 100),
          Number(event.data.metadata?.wallet_applied_kes || 0)
        );
        if (!activated.success) {
          console.warn(`[Paystack Webhook] Production activation failed for ${event.data.reference}: ${activated.error}`);
        }
      } else {
        console.warn(`[Paystack Webhook] Production pass verification failed for ${event.data.reference}`);
      }
      return NextResponse.json({ received: true });
    }

    const result = await fulfillOrder({
      reference: event.data.reference,
      paidSubunit,
      currency,
      paymentStatus: paidStatus,
      metadataModuleId,
      metadata: event.data.metadata,
    });

    if (!result.success && result.status !== "already_processed") {
      console.warn(
        `[Paystack Webhook] Fulfillment warning for ${event.data.reference}:`,
        result.error
      );
    }
  }

  // Acknowledge receipt to Paystack
  return NextResponse.json({ received: true });
}
