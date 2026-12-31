"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, Gift, Sparkles, X } from "lucide-react";
import { CheckoutPaymentModal } from "@/components/payments/CheckoutPaymentModal";
import type { ProductionPassPlan } from "@/lib/productionPassPlans";
import { formatBriefTitle } from "@/lib/marketplace";

interface UpgradeAccessModalProps {
  workspaceId: string;
  businessTitle: string;
  exportFeeKes: number;
  plans: ProductionPassPlan[];
  triggerLabel?: string;
}

export function UpgradeAccessModal({
  workspaceId,
  businessTitle,
  exportFeeKes,
  plans,
  triggerLabel = "Upgrade · 0 left",
}: UpgradeAccessModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  // "export" selects one-time lifetime workspace unlock; otherwise selects pass plan id
  const [selectedChoice, setSelectedChoice] = useState<string>(
    plans[1]?.id || plans[0]?.id || "export"
  );

  const selectedPass = plans.find((p) => p.id === selectedChoice) || null;
  const isSingleUnlock = selectedChoice === "export" || !selectedPass;
  const checkoutAmountKes = isSingleUnlock ? exportFeeKes : selectedPass.amountKes;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d48806] bg-[#F5A000] px-2.5 sm:px-3 text-[11.5px] sm:text-xs font-semibold text-slate-950 shadow-2xs hover:bg-[#df9100] transition-colors cursor-pointer whitespace-nowrap"
      >
        <Sparkles className="h-3.5 w-3.5 text-slate-950 shrink-0" />
        <span>{triggerLabel}</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-access-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-xl border border-slate-200 bg-white shadow-xl pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 flex w-full">
              <div className="w-[60%] bg-blue-600" />
              <div className="w-[40%] bg-amber-400" />
            </div>

            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5 sm:py-4">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-indigo-700">
                  Continue AI Polishing &amp; Export
                </p>
                <h2
                  id="upgrade-access-title"
                  className="mt-0.5 text-base sm:text-lg font-semibold tracking-tight text-slate-900"
                >
                  Upgrade Your Workspace
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close upgrade options"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 px-4 py-4 sm:px-5">
              {/* Plan Selector Grid (Passes + Single Project) */}
              <div className="grid grid-cols-2 gap-2">
                {plans.map((plan) => {
                  const active = selectedChoice === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedChoice(plan.id)}
                      className={`rounded-lg border p-2.5 text-left transition cursor-pointer ${
                        active
                          ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                          : "border-slate-200 bg-white hover:border-indigo-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11.5px] font-semibold text-slate-900">
                          {plan.label} Pass
                        </span>
                        {plan.days === 30 && (
                          <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase text-white">
                            Best
                          </span>
                        )}
                      </div>
                      <div className="mt-1 font-mono text-xs sm:text-sm font-semibold text-indigo-700">
                        KES {plan.amountKes.toLocaleString("en-KE")}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-600 leading-tight">
                        {plan.polishLimit} AI Polishes · All projects
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSelectedChoice("export")}
                  className={`rounded-lg border p-2.5 text-left transition cursor-pointer ${
                    isSingleUnlock
                      ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11.5px] font-semibold text-slate-900">
                      This Project Only
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xs sm:text-sm font-semibold text-indigo-700">
                    KES {exportFeeKes.toLocaleString("en-KE")}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-slate-600 leading-tight">
                    40 AI Polishes · Lifetime .docx
                  </div>
                </button>
              </div>

              {/* Concise Benefits List */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-900">
                  {isSingleUnlock
                    ? "What This Project Unlock includes:"
                    : `What ${selectedPass.label} Pass includes:`}
                </p>
                <ul className="space-y-1.5 text-[11px] sm:text-[11.5px] text-slate-700 leading-snug">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>
                      {isSingleUnlock
                        ? "40 AI Polishes with KNEC alignment & citations for this project"
                        : `${selectedPass.polishLimit} AI Polishes & unlimited rebuilds across all your projects`}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>
                      {isSingleUnlock
                        ? "Permanent Word (.docx) export with no expiry"
                        : `Full Word (.docx) export + online access to study notes & past papers for ${selectedPass.label}`}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>
                      Tip: Invite a classmate from Learning Hub to earn +15 AI Polishes &amp; KES 50 credit
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setCheckoutOpen(true);
                }}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                <CreditCard className="h-4 w-4 shrink-0" />
                <span>
                  {isSingleUnlock
                    ? `Unlock This Project · KES ${checkoutAmountKes.toLocaleString("en-KE")}`
                    : `Get ${selectedPass.label} Pass · KES ${checkoutAmountKes.toLocaleString("en-KE")}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <CheckoutPaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={
          isSingleUnlock
            ? `Unlock Word Document: ${formatBriefTitle(businessTitle)}`
            : `Production Access (${selectedPass?.label}): ${formatBriefTitle(businessTitle)}`
        }
        amountKes={checkoutAmountKes}
        workspaceId={workspaceId}
        workspaceAccess={isSingleUnlock ? undefined : "production_pass"}
        workspacePassDays={isSingleUnlock ? undefined : selectedPass?.days}
        hasAccount
      />
    </>
  );
}
