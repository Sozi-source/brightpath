"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Layers } from "lucide-react";
import { CheckoutPaymentModal } from "./CheckoutPaymentModal";
import { getReadPassPlans, type ReadPassPlan } from "@/lib/billing/readPassPlans";

interface ReadPassButtonsProps {
  projectId: string;
  title: string;
  singleNoteKes: number;
  fullNotesKes: number;
  durationHours: number;
  hasAccount: boolean;
}

export function ReadPassButtons({
  projectId,
  title,
  singleNoteKes,
  fullNotesKes,
  durationHours,
  hasAccount,
}: ReadPassButtonsProps) {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<ReadPassPlan | null>(null);
  const plans = getReadPassPlans({ singleNoteKes, fullNotesKes, durationHours });

  const openCheckout = (plan: ReadPassPlan) => {
    if (!hasAccount) {
      router.push(`/login?redirect=${encodeURIComponent(`/projects/${projectId}`)}`);
      return;
    }
    setSelectedPlan(plan);
  };

  const modalTitle =
    selectedPlan?.scope === "all_notes"
      ? `All Notes & Past Papers (${selectedPlan.durationLabel} Read Pass)`
      : `Read In-App (${plans.single.durationLabel}): ${title}`;

  return (
    <>
      <div className="space-y-2 border-t border-slate-100 pt-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="font-medium">Read in-app pass</span>
          <span className="font-mono text-[10.5px]">M-Pesa or Wallet</span>
        </div>

        <button
          type="button"
          onClick={() => openCheckout(plans.single)}
          className="inline-flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/80 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>This note ({plans.single.durationLabel})</span>
          </span>
          <span className="font-mono tabular-nums">KES {plans.single.amountKes.toLocaleString()}</span>
        </button>

        <div className="space-y-1">
          <div className="flex items-center gap-1 text-[10.5px] font-medium text-slate-500">
            <Layers className="h-3 w-3 text-amber-600" aria-hidden="true" />
            <span>All notes &amp; past papers</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {plans.allNotes.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => openCheckout(plan)}
                className="flex flex-col items-start rounded-lg border border-amber-200/90 bg-amber-50/70 px-2.5 py-1.5 text-left transition hover:border-amber-300 hover:bg-amber-100/80 cursor-pointer"
              >
                <span className="text-[10.5px] font-medium text-amber-900">{plan.durationLabel}</span>
                <span className="font-mono text-xs font-semibold text-amber-950 tabular-nums">
                  KES {plan.amountKes.toLocaleString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <CheckoutPaymentModal
        isOpen={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={modalTitle}
        amountKes={selectedPlan?.amountKes ?? singleNoteKes}
        projectId={projectId}
        readScope={selectedPlan?.scope}
        readPlanId={selectedPlan?.id}
        hasAccount={hasAccount}
        onPaystackSuccess={() => {
          setSelectedPlan(null);
          router.refresh();
        }}
      />
    </>
  );
}
