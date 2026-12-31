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
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <span className="text-[11px] font-medium text-slate-500">Or read in-app ({durationHours}h):</span>
        <button
          type="button"
          onClick={() => openCheckout("single")}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/80 transition-colors cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>This resource · KES {singleNoteKes.toLocaleString()}</span>
        </button>
        <button
          type="button"
          onClick={() => openCheckout("all_notes")}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All notes · KES {fullNotesKes.toLocaleString()}</span>
        </button>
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
