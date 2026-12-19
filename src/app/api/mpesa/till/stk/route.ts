import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getWorkspaceExportFeeKes, normalizeCheckoutEmail } from "@/lib/paystack";
import { getProductionPassPlan } from "@/lib/paystack";
import {
  buildDarajaCallbackUrl,
  getPublicTillConfig,
  initiateDarajaTillStkPush,
  normalizeKenyanPhone,
} from "@/lib/mpesaTill";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const { projectId, projectIds, workspaceId, workspaceAccess, workspacePassDays, phone: rawPhone, email: rawEmail } = body as {
    projectId?: string;
    projectIds?: string[];
    workspaceId?: string;
    workspaceAccess?: "production_pass";
    workspacePassDays?: number;
    phone?: string;
    email?: string;
  };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && workspaceId) {
    return NextResponse.json({ error: "Sign in to pay via M-Pesa." }, { status: 401 });
  }

  const config = getPublicTillConfig();
  if (!config.darajaEnabled) {
    return NextResponse.json(
      { error: "Direct STK Push is not configured. Pay directly to the Till Number instead." },
      { status: 503 }
    );
  }

  const phone254 = normalizeKenyanPhone(rawPhone || "");
  if (!phone254) {
    return NextResponse.json(
      { error: "Enter a valid Kenyan M-Pesa phone number (07XX or 01XX)." },
      { status: 400 }
    );
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://tvethub.co.ke").replace(
    /\/+$/,
    ""
  );
  const rawCallbackUrl =
    process.env.MPESA_CALLBACK_URL?.trim() || `${siteUrl}/api/mpesa/callback`;
  const callbackUrl = buildDarajaCallbackUrl(rawCallbackUrl);

  const adminClient = createAdminClient();

  if (workspaceId) {
    if (!user) {
      return NextResponse.json({ error: "Sign in to unlock a workspace." }, { status: 401 });
    }

    const { data: workspace } = await adminClient
      .from("project_workspaces")
      .select("id, student_id, workspace_mode, access_expires_at, business_plan_specs")
      .eq("id", workspaceId)
      .maybeSingle();

    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
    }
    if (workspace.student_id !== user.id) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
    }

    if (workspaceAccess === "production_pass") {
      const { data: accessSettings } = await adminClient
        .from("platform_settings")
        .select("production_pass_7d_kes, production_pass_30d_kes, production_pass_90d_kes")
        .eq("id", 1)
        .maybeSingle();
      const plan = getProductionPassPlan(workspacePassDays, accessSettings);
      if (!plan) return NextResponse.json({ error: "Select a valid Production pass." }, { status: 400 });
      const currentExpiry = (workspace as { access_expires_at?: string | null }).access_expires_at;
      if (currentExpiry && new Date(currentExpiry).getTime() > Date.now()) {
        return NextResponse.json({ alreadyUnlocked: true });
      }

      try {
        const stk = await initiateDarajaTillStkPush({
          phone254,
          amountKes: plan.amountKes,
          accountReference: `PROD_${workspaceId.replace(/-/g, "").slice(0, 8)}`,
          description: `Production ${plan.label} pass`,
          callbackUrl,
        });

        const currentSpecs = (workspace.business_plan_specs as Record<string, unknown>) || {};
        const accessReference = `MPESA_STK_${stk.checkoutRequestId}`;
        const { error: accessOrderError } = await adminClient.from("workspace_access_orders").insert({
          workspace_id: workspaceId,
          student_id: user.id,
          access_mode: "production",
          pass_days: plan.days,
          amount_kes: plan.amountKes,
          payment_method: "mpesa_stk",
          payment_reference: accessReference,
          status: "pending",
        });
        if (accessOrderError) return NextResponse.json({ error: accessOrderError.message || "Could not create access order." }, { status: 500 });

        await adminClient.from("project_workspaces").update({
          business_plan_specs: {
            ...currentSpecs,
            production_pass_request: {
              checkout_request_id: stk.checkoutRequestId,
              amount_kes: plan.amountKes,
              pass_days: plan.days,
              status: "pending",
              submitted_at: new Date().toISOString(),
            },
          },
        }).eq("id", workspaceId);

        return NextResponse.json({ success: true, checkoutRequestId: stk.checkoutRequestId, customerMessage: stk.customerMessage, amountKes: plan.amountKes });
      } catch (err) {
        return NextResponse.json({ error: err instanceof Error ? err.message : "STK push failed." }, { status: 502 });
      }
    }

    const currentSpecs = (workspace.business_plan_specs as Record<string, unknown>) || {};
    if (currentSpecs.export_unlocked === true) {
      return NextResponse.json({ alreadyUnlocked: true });
    }

    try {
      const productionExportFeeKes = await getWorkspaceExportFeeKes();
      const stk = await initiateDarajaTillStkPush({
        phone254,
        amountKes: productionExportFeeKes,
        accountReference: `WS_${workspaceId.replace(/-/g, "").slice(0, 8)}`,
        description: "Studio Export",
        callbackUrl,
      });

      await adminClient
        .from("project_workspaces")
        .update({
          business_plan_specs: {
            ...currentSpecs,
            till_unlock_request: {
              code: stk.checkoutRequestId,
              phone: phone254,
              amount_kes: productionExportFeeKes,
              status: "pending",
              submitted_at: new Date().toISOString(),
              checkout_request_id: stk.checkoutRequestId,
            },
          },
        })
        .eq("id", workspaceId);

      return NextResponse.json({
        success: true,
        checkoutRequestId: stk.checkoutRequestId,
        customerMessage: stk.customerMessage,
        amountKes: productionExportFeeKes,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "STK push failed." },
        { status: 502 }
      );
    }
  }

  const normalizedIds = Array.from(
    new Set(
      [
        ...(Array.isArray(projectIds) ? projectIds : []),
        ...(typeof projectId === "string" && projectId ? [projectId] : []),
      ].filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    )
  );

  if (normalizedIds.length === 0) {
    return NextResponse.json(
      { error: "Missing projectId, projectIds, or workspaceId." },
      { status: 400 }
    );
  }

  const buyerEmail = normalizeCheckoutEmail(user?.email) || normalizeCheckoutEmail(rawEmail);
  if (!buyerEmail) {
    return NextResponse.json(
      { error: "Enter a valid email address to receive your purchase access." },
      { status: 400 }
    );
  }

  const { data: projects } = await adminClient
    .from("projects")
    .select("id, price_kes, trainer_id, status")
    .in("id", normalizedIds);

  const published = (projects || []).filter((p) => p.status === "published");
  if (published.length === 0) {
    return NextResponse.json({ error: "Selected items were not found." }, { status: 404 });
  }

  const { data: existingPaid } = user
    ? await adminClient
        .from("orders")
        .select("project_id")
        .eq("student_id", user.id)
        .eq("status", "paid")
        .in(
          "project_id",
          published.map((p) => p.id)
        )
    : { data: [] as { project_id: string }[] };
  const ownedSet = new Set((existingPaid || []).map((r) => r.project_id));
  const purchasable = published.filter(
    (p) => (!user || p.trainer_id !== user.id) && !ownedSet.has(p.id)
  );
  if (purchasable.length === 0) {
    return NextResponse.json(
      { error: "Selected items are already owned or belong to your account." },
      { status: 400 }
    );
  }

  const amountKes = purchasable.reduce((sum, p) => sum + Number(p.price_kes || 0), 0);
  if (amountKes <= 0) {
    return NextResponse.json(
      { error: "Free items do not require M-Pesa payment." },
      { status: 400 }
    );
  }

  try {
    const stk = await initiateDarajaTillStkPush({
      phone254,
      amountKes,
      accountReference: `BP_${Date.now().toString().slice(-8)}`,
      description: "TVET Resource",
      callbackUrl,
    });

    const { data: insertedOrders, error: insertErr } = await adminClient
      .from("orders")
      .insert(
        purchasable.map((p, idx) => {
          const itemKes = Number(p.price_kes || 0);
          const baseRef = `MPESA_STK_${stk.checkoutRequestId}`;
          return {
            student_id: user?.id ?? null,
            buyer_email: buyerEmail,
            buyer_phone: phone254,
            project_id: p.id,
            trainer_id: p.trainer_id,
            amount_kes: itemKes,
            commission_kes: itemKes,
            trainer_share_kes: 0,
            paystack_reference: idx === 0 ? baseRef : `${baseRef}_${idx + 1}`,
            status: "pending",
          };
        })
      )
      .select("id");

    if (insertErr) {
      return NextResponse.json(
        { error: insertErr.message || "Failed to initialize pending order." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      checkoutRequestId: stk.checkoutRequestId,
      orderIds: (insertedOrders || []).map((o) => o.id),
      customerMessage: stk.customerMessage,
      amountKes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "STK push failed." },
      { status: 502 }
    );
  }
}
