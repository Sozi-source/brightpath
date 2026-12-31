"use client";

import { useState } from "react";
import { CheckCircle2, Clock3, CreditCard, X } from "lucide-react";
import { CheckoutPaymentModal } from "@/components/payments/CheckoutPaymentModal";
import type { ProductionPassPlan } from "@/lib/billing/productionPassPlans";
import { formatBriefTitle } from "@/lib/marketplace";

interface ProductionPassModalProps {
  workspaceId: string;
  businessTitle: string;
  plans: ProductionPassPlan[];
  hasActivePass?: boolean;
}

export function ProductionPassModal({
  workspaceId,
  businessTitle,
  plans,
  hasActivePass = false,
}: ProductionPassModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState(plans[1]?.id || plans[0]?.id || "production_30d");

  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) || plans[0];
  if (!selectedPlan) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <Clock3 className="h-3.5 w-3.5" />
        <span>{hasActivePass ? "Extend Plan" : "Upgrade Plan"}</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-xl border border-slate-200 bg-white shadow-xl pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="h-1 flex w-full"><div className="w-[60%] bg-blue-700" /><div className="w-[40%] bg-amber-500" /></div>
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:p-5">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-indigo-700">Paid workspace access</p>
                <h2 className="mt-0.5 text-base sm:text-lg font-semibold tracking-tight text-slate-900">Upgrade to Production</h2>
                <p className="mt-0.5 text-[11.5px] text-slate-600">More AI polishes, editing, and Word export while active.</p>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 px-4 py-4 sm:p-5">
              <div className="grid grid-cols-3 gap-2">
                {plans.map((plan) => {
                  const active = plan.id === selectedPlan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`rounded-lg border p-2.5 sm:p-3 text-left transition cursor-pointer ${active ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-100" : "border-slate-200 bg-white hover:border-indigo-300"}`}
                    >
                      <span className="block text-[11.5px] sm:text-xs font-semibold text-slate-900">{plan.label}</span>
                      <span className="mt-1 block font-mono text-xs sm:text-sm font-semibold text-indigo-700">KES {plan.amountKes.toLocaleString("en-KE")}</span>
                      <span className="mt-0.5 block text-[10.5px] sm:text-[11px] text-slate-500 leading-tight">{plan.polishLimit} polishes</span>
                      {active && <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700"><CheckCircle2 className="h-3 w-3 shrink-0" /> Selected</span>}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11.5px] sm:text-xs text-slate-700">
                <p className="font-semibold text-slate-900">Included in {selectedPlan.label}</p>
                <ul className="mt-1.5 space-y-1.5 leading-snug">
                  <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /><span><strong>{selectedPlan.polishLimit} AI Polishes</strong> and unlimited rebuilds across your workspaces</span></li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /><span>Full editing and Word (.docx) export while active</span></li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /><span>Online study access to eligible lecture notes &amp; past papers</span></li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => { setIsOpen(false); setCheckoutOpen(true); }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
              >
                <CreditCard className="h-4 w-4 shrink-0" />
                <span>Upgrade with {selectedPlan.label} · KES {selectedPlan.amountKes.toLocaleString("en-KE")}</span>
              </button>
              <p className="text-[11px] text-slate-500 leading-snug">Workspace: {formatBriefTitle(businessTitle)}</p>
            </div>
          </div>
        </div>
      )}

      <CheckoutPaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`Production Access: ${formatBriefTitle(businessTitle)}`}
        amountKes={selectedPlan.amountKes}
        workspaceId={workspaceId}
        workspaceAccess="production_pass"
        workspacePassDays={selectedPlan.days}
        hasAccount
      />
    </>
  );
}
