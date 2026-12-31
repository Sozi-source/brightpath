"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockOpen, Minus, Plus } from "lucide-react";
import { BuyButton } from "@/components/BuyButton";
import { CheckoutPaymentModal } from "./CheckoutPaymentModal";
import { clampReadQuantity, resolveReadPassPlan } from "@/lib/billing/readPassPlans";

interface ReadPassButtonsProps {
  projectId: string;
  title: string;
  singleNoteKes: number;
  fullNotesKes: number;
  durationHours: number;
  hasAccount: boolean;
  priceKes?: number;
  isDark?: boolean;
  redirectPath?: string;
  onCheckoutSuccess?: () => void;
}

export function ReadPassButtons({
  projectId,
  title,
  singleNoteKes,
  fullNotesKes,
  durationHours,
  hasAccount,
  priceKes,
  isDark = false,
  redirectPath,
  onCheckoutSuccess,
}: ReadPassButtonsProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const selectedPlan = resolveReadPassPlan({
    readScope: "single",
    quantity,
    pricing: { singleNoteKes, fullNotesKes, durationHours },
  });

  const baseHours = Math.max(1, Math.round(durationHours || 24));
  const unitRateKes = Math.max(1, Math.round(singleNoteKes || 10));
  const unitPeriodLabel = baseHours === 24 ? "day" : `${baseHours}h pass`;
  const durationSummary =
    baseHours === 24
      ? `${quantity} ${quantity === 1 ? "day" : "days"} (${selectedPlan.durationHours}h)`
      : `${quantity} ${quantity === 1 ? "pass" : "passes"} (${selectedPlan.durationHours}h)`;

  const handlePayClick = () => {
    if (!hasAccount) {
      const target =
        redirectPath ||
        (typeof window !== "undefined" ? window.location.pathname : `/projects/${projectId}/read`);
      router.push(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }
    setCheckoutOpen(true);
  };

  const modalTitle = `Read Online (${durationSummary}): ${title}`;

  return (
    <>
      <div className="space-y-3">
        {/* Duration & Quantity Selector */}
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
            isDark
              ? "border-[#2a384f] bg-[#141b27]"
              : "border-slate-200 bg-slate-50/70"
          }`}
        >
          <div className="min-w-0">
            <div
              className={`text-sm font-semibold tracking-tight ${
                isDark ? "text-slate-100" : "text-slate-900"
              }`}
            >
              {durationSummary}
            </div>
            <div
              className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              KES {unitRateKes.toLocaleString()} / {unitPeriodLabel}
            </div>
          </div>

          <div
            className={`inline-flex items-center rounded-lg border p-0.5 ${
              isDark
                ? "border-slate-700 bg-slate-900"
                : "border-slate-200 bg-white shadow-2xs"
            }`}
          >
            <button
              type="button"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => clampReadQuantity(q - 1))}
              aria-label="Decrease access days"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                isDark
                  ? "text-slate-200 hover:bg-slate-800"
                  : "text-slate-700 hover:bg-emerald-50 hover:text-[#00843D]"
              }`}
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              aria-live="polite"
              className={`min-w-8 px-1.5 text-center font-mono text-xs font-semibold tabular-nums ${
                isDark ? "text-slate-100" : "text-slate-900"
              }`}
            >
              {quantity}
            </span>
            <button
              type="button"
              disabled={quantity >= 30}
              onClick={() => setQuantity((q) => clampReadQuantity(q + 1))}
              aria-label="Increase access days"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                isDark
                  ? "text-slate-200 hover:bg-slate-800"
                  : "text-slate-700 hover:bg-emerald-50 hover:text-[#00843D]"
              }`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Primary Fintech Green Payment Action */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={handlePayClick}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#00843D] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#006B31] active:bg-[#005828] transition-colors cursor-pointer"
          >
            <LockOpen className="h-4 w-4 shrink-0" strokeWidth={1.85} aria-hidden="true" />
            <span className="tabular-nums">
              Pay KES {selectedPlan.amountKes.toLocaleString()} &amp; Continue Reading
            </span>
          </button>
          <p
            className={`text-center font-mono text-[10.5px] ${
              isDark ? "text-slate-400" : "text-slate-500"
            }`}
          >
            M-Pesa or Wallet · Instant unlock
          </p>
        </div>

        {/* Quiet Optional Permanent Copy Purchase */}
        {typeof priceKes === "number" && priceKes > 0 && (
          <div
            className={`flex items-center justify-between gap-3 border-t pt-3 ${
              isDark ? "border-[#263244]" : "border-slate-100"
            }`}
          >
            <div className="min-w-0 text-xs">
              <span
                className={`block font-medium ${
                  isDark ? "text-slate-200" : "text-slate-800"
                }`}
              >
                Permanent download
              </span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                KES {priceKes.toLocaleString()}
              </span>
            </div>
            <BuyButton
              projectId={projectId}
              title={title}
              priceKes={priceKes}
              hasAccount={hasAccount}
              className={
                isDark
                  ? "shrink-0 px-3.5 py-2 text-xs !border-slate-600 !bg-slate-800 !text-slate-100 hover:!bg-slate-700 !shadow-none"
                  : "shrink-0 px-3.5 py-2 text-xs !border-slate-300 !bg-white !text-slate-800 hover:!border-emerald-600/40 hover:!bg-emerald-50/50 hover:!text-[#006B31] !shadow-none"
              }
            />
          </div>
        )}
      </div>

      <CheckoutPaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={modalTitle}
        amountKes={selectedPlan.amountKes}
        projectId={projectId}
        readScope="single"
        readPlanId="single_24h"
        readQuantity={quantity}
        hasAccount={hasAccount}
        onPaystackSuccess={() => {
          setCheckoutOpen(false);
          onCheckoutSuccess?.();
          router.refresh();
        }}
      />
    </>
  );
}
