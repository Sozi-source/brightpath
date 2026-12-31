import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  formatTillOrderReference,
  getPublicTillConfig,
  normalizeKenyanPhone,
  normalizeMpesaReceiptCode,
} from "@/lib/billing/mpesaTill";
import { getWorkspaceExportFeeKes } from "@/lib/billing/paystack";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to submit an M-Pesa Till payment." },
      { status: 401 }
    );
  }

  const config = getPublicTillConfig();
  if (!config.isConfigured) {
    return NextResponse.json(
      { error: "Lipa na Till number is not configured on this portal yet." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const {
    projectId,
    projectIds,
    workspaceId,
    mpesaCode: rawCode,
    phone: rawPhone,
  } = body as {
    projectId?: string;
    projectIds?: string[];
    workspaceId?: string;
    mpesaCode?: string;
    phone?: string;
  };

  const mpesaCode = normalizeMpesaReceiptCode(rawCode || "");
  if (!mpesaCode) {
    return NextResponse.json(
      { error: "Enter a valid M-Pesa confirmation code (e.g. UA71K9M2P4)." },
      { status: 400 }
    );
  }

  const phone254 = normalizeKenyanPhone(rawPhone || "");
  if (!phone254) {
    return NextResponse.json(
      { error: "Enter a valid Kenyan M-Pesa phone number (07XX or 01XX)." },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();

  // Prevent reusing an M-Pesa confirmation code already claimed in orders or workspace unlocks
  const [{ data: existingOrderRef }, { data: existingWsRef }] = await Promise.all([
    adminClient
      .from("orders")
      .select("id")
      .ilike("paystack_reference", `TILL-${mpesaCode}%`)
      .limit(1)
      .maybeSingle(),
    adminClient
      .from("project_workspaces")
      .select("id, business_plan_specs")
      .or(
        `business_plan_specs->till_unlock_request->>code.eq.${mpesaCode},business_plan_specs->>unlock_paystack_reference.ilike.TILL-${mpesaCode}%`
      )
      .limit(1)
      .maybeSingle(),
  ]);

  const wsSpecs = existingWsRef?.business_plan_specs as
    | { till_unlock_request?: { status?: string } }
    | undefined;
  const wsClaimed =
    Boolean(existingWsRef) && wsSpecs?.till_unlock_request?.status !== "rejected";

  if (existingOrderRef || wsClaimed) {
    return NextResponse.json(
      { error: `M-Pesa code ${mpesaCode} has already been submitted.` },
      { status: 409 }
    );
  }

  // CASE 1: Studio one-time production document unlock
  if (workspaceId) {
    const { data: workspace, error: wsErr } = await adminClient
      .from("project_workspaces")
      .select("id, student_id, business_plan_specs")
      .eq("id", workspaceId)
      .maybeSingle();

    if (wsErr || !workspace) {
      return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
    }
    if (workspace.student_id !== user.id) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
    }

    const currentSpecs = (workspace.business_plan_specs as Record<string, unknown>) || {};
    if (currentSpecs.export_unlocked === true) {
      return NextResponse.json({
        alreadyUnlocked: true,
        message: "This workspace is already unlocked.",
      });
    }

    const productionExportFeeKes = await getWorkspaceExportFeeKes();
    const updatedSpecs = {
      ...currentSpecs,
      till_unlock_request: {
        code: mpesaCode,
        phone: phone254,
        amount_kes: productionExportFeeKes,
        status: "pending",
        submitted_at: new Date().toISOString(),
      },
    };

    const { error: updateErr } = await adminClient
      .from("project_workspaces")
      .update({ business_plan_specs: updatedSpecs })
      .eq("id", workspaceId);

    if (updateErr) {
      return NextResponse.json(
        { error: updateErr.message || "Could not save Till payment submission." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      pendingVerification: true,
      reference: formatTillOrderReference(mpesaCode),
      amountKes: productionExportFeeKes,
      message: "M-Pesa Till payment submitted for verification.",
    });
  }

  // CASE 2: Marketplace / Cart Purchase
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

  const { data: projects, error: projErr } = await adminClient
    .from("projects")
    .select("id, title, price_kes, trainer_id, status")
    .in("id", normalizedIds);

  if (projErr || !projects || projects.length === 0) {
    return NextResponse.json({ error: "Selected items were not found." }, { status: 404 });
  }

  const publishedProjects = projects.filter((p) => p.status === "published");
  if (publishedProjects.length === 0) {
    return NextResponse.json(
      { error: "Selected items are not available for purchase." },
      { status: 404 }
    );
  }

  const { data: existingPaid } = await adminClient
    .from("orders")
    .select("project_id")
    .eq("student_id", user.id)
    .eq("status", "paid")
    .in(
      "project_id",
      publishedProjects.map((p) => p.id)
    );

  const ownedSet = new Set((existingPaid || []).map((row) => row.project_id));
  const purchasable = publishedProjects.filter(
    (p) => p.trainer_id !== user.id && !ownedSet.has(p.id)
  );

  if (purchasable.length === 0) {
    return NextResponse.json(
      { error: "All selected items are already in your library or belong to your account." },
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

  const { error: insertErr } = await adminClient.from("orders").insert(
    purchasable.map((p, idx) => {
      const itemKes = Number(p.price_kes || 0);
      return {
        student_id: user.id,
        project_id: p.id,
        trainer_id: p.trainer_id,
        amount_kes: itemKes,
        commission_kes: itemKes,
        trainer_share_kes: 0,
        paystack_reference: formatTillOrderReference(mpesaCode, idx),
        status: "pending",
      };
    })
  );

  if (insertErr) {
    return NextResponse.json(
      { error: insertErr.message || "Could not record Till payment." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    pendingVerification: true,
    reference: formatTillOrderReference(mpesaCode),
    amountKes,
    message: "M-Pesa Till payment submitted. Your download unlocks as soon as it is verified.",
  });
}
