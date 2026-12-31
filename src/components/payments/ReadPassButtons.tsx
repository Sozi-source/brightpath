"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Layers } from "lucide-react";
import { CheckoutPaymentModal } from "./CheckoutPaymentModal";
import type { ReadPassScope } from "@/lib/billing/readingPasses";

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
  const [selectedScope, setSelectedScope] = useState<ReadPassScope | null>(null);

  const openCheckout = (scope: ReadPassScope) => {
    if (!hasAccount) {
      router.push(`/login?redirect=${encodeURIComponent(`/projects/${projectId}`)}`);
      return;
    }
    setSelectedScope(scope);
  };

  const modalAmount = selectedScope === "all_notes" ? fullNotesKes : singleNoteKes;
  const modalTitle =
    selectedScope === "all_notes"
      ? `All Notes & Past Papers (${durationHours}h Read Pass)`
      : `Read In-App (${durationHours}h): ${title}`;

  return (
    <>
      <div className="space-y-2 border-t border-slate-100 pt-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="font-medium">Read in-app ({durationHours}h pass)</span>
          <span className="font-mono text-[10.5px]">M-Pesa or Wallet</span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => openCheckout("single")}
            className="inline-flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/80 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>This resource</span>
            </span>
            <span className="font-mono tabular-nums">KES {singleNoteKes.toLocaleString()}</span>
          </button>

          <button
            type="button"
            onClick={() => openCheckout("all_notes")}
            className="inline-flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>All notes</span>
            </span>
            <span className="font-mono tabular-nums">KES {fullNotesKes.toLocaleString()}</span>
          </button>
        </div>
      </div>

      <CheckoutPaymentModal
        isOpen={Boolean(selectedScope)}
        onClose={() => setSelectedScope(null)}
        title={modalTitle}
        amountKes={modalAmount}
        projectId={projectId}
        readScope={selectedScope || undefined}
        hasAccount={hasAccount}
        onPaystackSuccess={() => {
          setSelectedScope(null);
          router.refresh();
        }}
      />
    </>
  );
}
