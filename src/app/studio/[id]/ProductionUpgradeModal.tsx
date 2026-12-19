"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, ShieldCheck, Smartphone, X } from "lucide-react";
import { CheckoutPaymentModal } from "@/components/payments/CheckoutPaymentModal";
import { PRODUCTION_PASS_PLANS, type ProductionPassPlan } from "@/lib/productionPassPlans";

interface ProductionUpgradeModalProps {
  workspaceId: string;
}

export function ProductionUpgradeModal({ workspaceId }: ProductionUpgradeModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ProductionPassPlan>(PRODUCTION_PASS_PLANS[1]);
  const [preferredMethod, setPreferredMethod] = useState<"paystack" | "till">("paystack");

  const openCheckout = (method: "paystack" | "till") => {
    setPreferredMethod(method);
    setIsOpen(false);
    setCheckoutOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-900 shadow-xs hover:bg-amber-100"
      >
        Upgrade to Production
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex h-1 w-full">
              <div className="w-[60%] bg-blue-600" />
              <div className="w-[40%] bg-amber-400" />
            </div>
            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Production access</p>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">Choose a pass</h2>
                  <p className="mt-1 text-xs text-slate-600">Your Sandbox work stays preserved.</p>
                </div>
                <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close upgrade options">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {PRODUCTION_PASS_PLANS.map((plan) => {
                  const selected = selectedPlan.id === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlan(plan)}
                      className={`rounded-lg border p-3 text-left ${selected ? "border-amber-500 bg-amber-50 ring-2 ring-amber-100" : "border-slate-200 bg-white hover:border-amber-300"}`}
                    >
                      <div className="text-xs font-semibold text-slate-900">{plan.label}</div>
                      <div className="mt-1 font-mono text-base font-semibold text-slate-950">KES {plan.amountKes.toLocaleString("en-KE")}</div>
                      {selected && <CheckCircle2 className="mt-2 h-4 w-4 text-amber-700" />}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>Production access includes structured review and permitted Word/PDF export features for the selected period.</span>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => openCheckout("paystack")} className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-amber-500">
                  <CreditCard className="h-4 w-4" /> Pay via Paystack
                </button>
                <button type="button" onClick={() => openCheckout("till")} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700">
                  <Smartphone className="h-4 w-4" /> Pay via M-Pesa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <CheckoutPaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Production access pass"
        amountKes={selectedPlan.amountKes}
        initialMethod={preferredMethod}
        workspaceId={workspaceId}
        workspaceAccess="production_pass"
        workspacePassDays={selectedPlan.days}
        hasAccount
      />
    </>
  );
}
