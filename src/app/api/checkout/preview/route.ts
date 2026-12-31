import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCheckoutDiscountPreview } from "@/lib/billing/referrals";

export async function GET(request: NextRequest) {
  const grossRaw = Number(request.nextUrl.searchParams.get("grossKes") || 0);
  const grossAmountKes = Number.isFinite(grossRaw) && grossRaw > 0 ? Math.round(grossRaw) : 0;
  const applyWallet = request.nextUrl.searchParams.get("applyWallet") !== "0";

  if (grossAmountKes <= 0) {
    return NextResponse.json({
      grossAmountKes: 0,
      welcomeDiscountKes: 0,
      walletBalanceKes: 0,
      walletCreditAppliedKes: 0,
      netAmountKes: 0,
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const preview = await getCheckoutDiscountPreview({
    userId: user?.id,
    grossAmountKes,
    applyWallet,
  });

  return NextResponse.json(preview);
}
