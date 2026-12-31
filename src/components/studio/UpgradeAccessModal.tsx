"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { CheckoutPaymentModal } from "@/components/payments/CheckoutPaymentModal";
import type { ProductionPassPlan } from "@/lib/billing/productionPassPlans";
import { formatBriefTitle } from "@/lib/marketplace";

interface UpgradeAccessModalProps {
  workspaceId: string;
  businessTitle: string;
  exportFeeKes: number;
  plans: ProductionPassPlan[];
  triggerLabel?: string;
}

function formatPlanHeading(days: number): string {
  return `${days}-Day Pass`;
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
  const [selectedChoice, setSelectedChoice] = useState<string>(
    plans[1]?.id || plans[0]?.id || "export"
  );

  const selectedPass = plans.find((p) => p.id === selectedChoice) || null;
  const isSingleUnlock = selectedChoice === "export" || !selectedPass;
  const checkoutAmountKes = isSingleUnlock ? exportFeeKes : selectedPass.amountKes;

  const options = [
    ...plans.map((plan) => ({
      id: plan.id,
      title: formatPlanHeading(plan.days),
      badge: plan.days === 30 ? "Popular" : undefined,
      detail: `${plan.polishLimit} AI Polishes · All projects & study notes`,
      amountKes: plan.amountKes,
    })),
    {
      id: "export",
      title: "This Project Only",
      badge: undefined,
      detail: "40 AI Polishes · Lifetime .docx export",
      amountKes: exportFeeKes,
    },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d48806] bg-[#F5A000] px-2.5 sm:px-3 text-[11.5px] sm:text-xs font-semibold text-slate-950 shadow-2xs hover:bg-[#df9100] transition-colors cursor-pointer whitespace-nowrap"
      >
        <span>{triggerLabel}</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-access-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-xl border border-slate-200 bg-white shadow-xl pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 flex w-full">
              <div className="w-[60%] bg-blue-600" />
              <div className="w-[40%] bg-amber-400" />
            </div>

            <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
              <div>
                <h2
                  id="upgrade-access-title"
                  className="text-base font-semibold tracking-tight text-slate-900"
                >
                  Upgrade Plan
                </h2>
                <p className="mt-0.5 text-xs font-normal text-slate-500">
                  Unlock more AI Polishes and full Word (.docx) export.
                </p>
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

            <div className="px-5 pb-5 space-y-4">
              {/* Clean Single-List Plan Options */}
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {options.map((opt) => {
                  const active = selectedChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedChoice(opt.id)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors cursor-pointer ${
                        active ? "bg-indigo-50/70" : "bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? "border-indigo-600 bg-indigo-600"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-slate-900">
                              {opt.title}
                            </span>
                            {opt.badge && (
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                {opt.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] font-normal text-slate-500 leading-snug">
                            {opt.detail}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        KES {opt.amountKes.toLocaleString("en-KE")}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setCheckoutOpen(true);
                  }}
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-indigo-600 px-4 text-xs sm:text-sm font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  Continue · KES {checkoutAmountKes.toLocaleString("en-KE")}
                </button>
                <p className="text-center text-[11px] font-normal text-slate-400">
                  Or invite a classmate on Learning Hub for +15 AI Polishes
                </p>
              </div>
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
            : `Production Access (${formatPlanHeading(selectedPass.days)}): ${formatBriefTitle(businessTitle)}`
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
