import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getPlatformPricingSettings,
  getProductionPassPlan,
  getWorkspaceExportFeeKes,
  normalizeCheckoutEmail,
  activateWorkspaceProductionPass,
  unlockWorkspaceExport,
} from "@/lib/billing/paystack";
import {
  distributeDiscountAcrossItems,
  getCheckoutDiscountPreview,
} from "@/lib/billing/referrals";
import {
  getActiveReadingPass,
  getReadingPassPricing,
  grantReadingPassWithCredits,
  type ReadPassScope,
} from "@/lib/billing/readingPasses";
import { resolveReadPassPlan, type ReadPassPlanId } from "@/lib/billing/readPassPlans";
import { isPassIncludedMaterial, isReadableMaterialFile } from "@/lib/billing/studentPass";
import {
  buildDarajaCallbackUrl,
  getPublicTillConfig,
  initiateDarajaTillStkPush,
  normalizeKenyanPhone,
} from "@/lib/billing/mpesaTill";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const { projectId, projectIds, workspaceId, workspaceAccess, workspacePassDays, readScope, readPlanId, readQuantity, phone: rawPhone, email: rawEmail, applyWallet = true } = body as {
    projectId?: string;
    projectIds?: string[];
    workspaceId?: string;
    workspaceAccess?: "production_pass";
    workspacePassDays?: number;
    readScope?: ReadPassScope;
    readPlanId?: ReadPassPlanId;
    readQuantity?: number;
    phone?: string;
    email?: string;
    applyWallet?: boolean;
  };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (workspaceId || readScope)) {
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

  if (readScope === "single" || readScope === "all_notes") {
    if (!user) {
      return NextResponse.json({ error: "Sign in to unlock in-app reading." }, { status: 401 });
    }
    if (readScope === "single") {
      if (!projectId) {
        return NextResponse.json({ error: "Missing projectId for single-note reading pass." }, { status: 400 });
      }
      const { data: noteProject } = await adminClient
        .from("projects")
        .select("id, material_type, file_path, status")
        .eq("id", projectId)
        .maybeSingle();
      if (
        !noteProject ||
        noteProject.status !== "published" ||
        !isPassIncludedMaterial(noteProject.material_type) ||
        !isReadableMaterialFile(noteProject.file_path)
      ) {
        return NextResponse.json(
          { error: "In-app reading passes apply to published study notes and past papers." },
          { status: 400 }
        );
      }
    }

    const activeRead = await getActiveReadingPass(user.id, projectId);
    if (activeRead.active && (readScope === "single" || activeRead.scope === "all_notes")) {
      return NextResponse.json({ alreadyUnlocked: true });
    }

    const pricing = await getReadingPassPricing();
    const selectedPlan = resolveReadPassPlan({ readScope, readPlanId, quantity: readQuantity, pricing });
    const grossReadKes = selectedPlan.amountKes;
    const discount = await getCheckoutDiscountPreview({
      userId: user.id,
      grossAmountKes: grossReadKes,
      applyWallet: applyWallet !== false,
    });
    const netReadKes = discount.netAmountKes;

    if (netReadKes <= 0) {
      const granted = await grantReadingPassWithCredits({
        studentId: user.id,
        scope: readScope,
        projectId: projectId || null,
        durationHours: selectedPlan.durationHours,
        walletUsedKes: discount.walletCreditAppliedKes,
      });
      if (!granted.success) {
        return NextResponse.json({ error: granted.error || "Could not unlock with credits." }, { status: 500 });
      }
      return NextResponse.json({ alreadyUnlocked: true, coveredByCredits: true });
    }

    try {
      const stk = await initiateDarajaTillStkPush({
        phone254,
        amountKes: netReadKes,
        accountReference: readScope === "all_notes" ? "READ_ALL" : `READ_${(projectId || "").replace(/-/g, "").slice(0, 8)}`,
        description: readScope === "all_notes" ? `All Notes ${selectedPlan.durationLabel}` : `Read Pass ${selectedPlan.durationLabel}`,
        callbackUrl,
      });

      const paymentRef = `MPESA_STK_${stk.checkoutRequestId}`;
      const { error: passErr } = await adminClient.from("reading_passes").insert({
        student_id: user.id,
        scope: readScope,
        project_id: readScope === "single" ? projectId : null,
        amount_kes: netReadKes,
        wallet_applied_kes: discount.walletCreditAppliedKes,
        duration_hours: selectedPlan.durationHours,
        payment_method: "mpesa_stk",
        payment_reference: paymentRef,
        status: "pending",
      });
      if (passErr) {
        return NextResponse.json({ error: passErr.message || "Could not initialize reading pass." }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        checkoutRequestId: stk.checkoutRequestId,
        customerMessage: stk.customerMessage,
        amountKes: netReadKes,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "STK push failed." },
        { status: 502 }
      );
    }
  }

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
      const accessSettings = await getPlatformPricingSettings();
      const plan = getProductionPassPlan(workspacePassDays, accessSettings);
      if (!plan) return NextResponse.json({ error: "Select a valid Production pass." }, { status: 400 });
      const currentExpiry = (workspace as { access_expires_at?: string | null }).access_expires_at;
      if (currentExpiry && new Date(currentExpiry).getTime() > Date.now()) {
        return NextResponse.json({ alreadyUnlocked: true });
      }

      const discount = await getCheckoutDiscountPreview({
        userId: user.id,
        grossAmountKes: plan.amountKes,
        applyWallet: applyWallet !== false,
      });
      const netPassKes = discount.netAmountKes;

      if (netPassKes <= 0) {
        const ref = `BP_CREDITS_${workspaceId.replace(/-/g, "").slice(0, 8)}_${Date.now()}`;
        const activated = await activateWorkspaceProductionPass(
          workspaceId,
          plan.days,
          ref,
          ref,
          0,
          discount.walletCreditAppliedKes
        );
        if (!activated.success) {
          return NextResponse.json({ error: activated.error || "Could not activate with wallet credits." }, { status: 500 });
        }
        return NextResponse.json({ alreadyUnlocked: true, coveredByCredits: true });
      }

      try {
        const stk = await initiateDarajaTillStkPush({
          phone254,
          amountKes: netPassKes,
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
          amount_kes: netPassKes,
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
              amount_kes: netPassKes,
              wallet_applied_kes: discount.walletCreditAppliedKes,
              pass_days: plan.days,
              status: "pending",
              submitted_at: new Date().toISOString(),
            },
          },
        }).eq("id", workspaceId);

        return NextResponse.json({ success: true, checkoutRequestId: stk.checkoutRequestId, customerMessage: stk.customerMessage, amountKes: netPassKes });
      } catch (err) {
        return NextResponse.json({ error: err instanceof Error ? err.message : "STK push failed." }, { status: 502 });
      }
    }

    const currentSpecs = (workspace.business_plan_specs as Record<string, unknown>) || {};
    if (currentSpecs.export_unlocked === true) {
      return NextResponse.json({ alreadyUnlocked: true });
    }

    try {
      const grossExportFeeKes = await getWorkspaceExportFeeKes();
      const discount = await getCheckoutDiscountPreview({
        userId: user.id,
        grossAmountKes: grossExportFeeKes,
        applyWallet: applyWallet !== false,
      });
      const netExportFeeKes = discount.netAmountKes;

      if (netExportFeeKes <= 0) {
        const ref = `BP_CREDITS_${workspaceId.replace(/-/g, "").slice(0, 8)}_${Date.now()}`;
        const unlocked = await unlockWorkspaceExport(workspaceId, ref, 0, discount.walletCreditAppliedKes);
        if (!unlocked.success) {
          return NextResponse.json({ error: unlocked.error || "Could not unlock with wallet credits." }, { status: 400 });
        }
        return NextResponse.json({ alreadyUnlocked: true, coveredByCredits: true });
      }

      const stk = await initiateDarajaTillStkPush({
        phone254,
        amountKes: netExportFeeKes,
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
              amount_kes: netExportFeeKes,
              wallet_applied_kes: discount.walletCreditAppliedKes,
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
        amountKes: netExportFeeKes,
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

  const grossAmountKes = purchasable.reduce((sum, p) => sum + Number(p.price_kes || 0), 0);
  if (grossAmountKes <= 0) {
    return NextResponse.json(
      { error: "Free items do not require M-Pesa payment." },
      { status: 400 }
    );
  }

  const discount = await getCheckoutDiscountPreview({
    userId: user?.id,
    grossAmountKes,
    applyWallet: applyWallet !== false,
  });
  const amountKes = discount.netAmountKes;
  if (amountKes <= 0) {
    return NextResponse.json(
      { error: "Your wallet credits cover this purchase completely. Claim directly without M-Pesa." },
      { status: 400 }
    );
  }
  const itemNetPrices = distributeDiscountAcrossItems(
    purchasable.map((p) => Number(p.price_kes || 0)),
    discount.welcomeDiscountKes + discount.walletCreditAppliedKes
  );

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
          const itemKes = itemNetPrices[idx] ?? Number(p.price_kes || 0);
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
