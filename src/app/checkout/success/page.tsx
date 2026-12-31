import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { claimGuestOrdersForUser } from "@/lib/billing/paystack";
import { BrandLogo } from "@/components/ui/BrandLogo";

export const metadata: Metadata = {
  title: "Order Status",
  robots: { index: false, follow: false },
};

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams?: Promise<{ reference?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const reference = params.reference?.trim() || "";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    await claimGuestOrdersForUser(user.id, user.email);
    redirect(reference ? `/library?reference=${encodeURIComponent(reference)}` : "/library");
  }

  const returnPath = reference
    ? `/checkout/success?reference=${encodeURIComponent(reference)}`
    : "/checkout/success";
  const returnQuery = encodeURIComponent(returnPath);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#f4f7fb] px-4 py-8">
      <div className="mb-5">
        <Link href="/" aria-label="BrightPath home">
          <BrandLogo size="sm" />
        </Link>
      </div>

      <section className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="space-y-5 p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Payment received</h1>
          </div>
          <div className="grid gap-2.5">
            <Link
              href={`/login?redirect=${returnQuery}`}
              className="inline-flex items-center justify-center rounded-lg bg-[#092B68] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#07204f]"
            >
              Sign in to access
            </Link>
            <Link
              href={`/signup?redirect=${returnQuery}`}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Create student account
            </Link>
          </div>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#092B68]" />
            Use your checkout email.
          </p>
        </div>
      </section>
    </main>
  );
}
