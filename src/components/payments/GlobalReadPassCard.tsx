"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Layers,
  X,
} from "lucide-react";
import { CheckoutPaymentModal } from "./CheckoutPaymentModal";
import { getReadPassPlans, type ReadPassPlan } from "@/lib/billing/readPassPlans";

interface GlobalReadPassCardProps {
  singleNoteKes: number;
  fullNotesKes: number;
  durationHours: number;
  hasAccount: boolean;
  hasActivePass?: boolean;
  activePassLabel?: string | null;
  expiresAt?: string | null;
}

export function GlobalReadPassCard({
  singleNoteKes,
  fullNotesKes,
  durationHours,
  hasAccount,
  hasActivePass = false,
  activePassLabel,
  expiresAt,
}: GlobalReadPassCardProps) {
  const router = useRouter();
  const pickerRef = useRef<HTMLDialogElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ReadPassPlan | null>(null);

  const plans = getReadPassPlans({ singleNoteKes, fullNotesKes, durationHours });

  useEffect(() => {
    const dialog = pickerRef.current;
    if (!dialog) return;
    if (pickerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!pickerOpen && dialog.open) {
      dialog.close();
    }
  }, [pickerOpen]);

  const handleSelectAllNotesPlan = (plan: ReadPassPlan) => {
    setPickerOpen(false);
    if (!hasAccount) {
      router.push(`/login?redirect=${encodeURIComponent("/projects?type=lecture_notes")}`);
      return;
    }
    setSelectedPlan(plan);
  };

  const handleBrowseSingleNote = () => {
    setPickerOpen(false);
    router.push("/projects?type=lecture_notes");
  };

  const formattedExpiry =
    expiresAt && !Number.isNaN(Date.parse(expiresAt))
      ? new Intl.DateTimeFormat("en-KE", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Africa/Nairobi",
        }).format(new Date(expiresAt))
      : null;

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex h-0.5 w-full" aria-hidden="true">
          <div className="w-[60%] bg-blue-600" />
          <div className="w-[40%] bg-amber-400" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-blue-50 text-[#092B68]">
              <BookOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="text-xs sm:text-sm font-semibold tracking-tight text-slate-900 truncate">
                Read Notes In-App
              </h2>
              {hasActivePass ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {activePassLabel || "Active"}
                  {formattedExpiry ? ` · until ${formattedExpiry}` : ""}
                </span>
              ) : (
                <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                  From KES {plans.single.amountKes.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {hasActivePass ? (
            <Link
              href="/projects?type=lecture_notes"
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              <span>Open Notes</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/projects?type=lecture_notes"
                className="hidden sm:inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Browse
              </Link>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-3 text-xs font-semibold text-white hover:bg-[#07204f] transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pay &amp; Read</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>

      <dialog
        ref={pickerRef}
        aria-labelledby="read-pass-picker-title"
        onCancel={(e) => {
          e.preventDefault();
          setPickerOpen(false);
        }}
        onClick={(e) => {
          if (e.target === pickerRef.current) setPickerOpen(false);
        }}
        className="m-0 mt-auto w-full max-w-full overflow-hidden rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl sm:m-auto sm:max-w-md sm:rounded-xl"
      >
        <div className="flex h-1 w-full" aria-hidden="true">
          <div className="w-[60%] bg-blue-600" />
          <div className="w-[40%] bg-amber-400" />
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 id="read-pass-picker-title" className="text-sm font-semibold tracking-tight text-slate-900">
                Choose Reading Pass
              </h3>
              <p className="text-[11px] text-slate-500">Instant in-app access via M-Pesa or Wallet</p>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              aria-label="Close package selector"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {plans.allNotes.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => handleSelectAllNotesPlan(plan)}
                className="group flex flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 cursor-pointer"
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-900">
                    {plan.durationLabel}
                  </span>
                  {plan.badge && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      {plan.badge}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex w-full items-baseline justify-between gap-1">
                  <span className="text-[11px] text-slate-500">All notes</span>
                  <span className="font-mono text-sm font-semibold text-[#092B68] tabular-nums">
                    KES {plan.amountKes.toLocaleString()}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleBrowseSingleNote}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5 text-[#092B68]" aria-hidden="true" />
              <span>Single note only ({plans.single.durationLabel})</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900">
              KES {plans.single.amountKes.toLocaleString()}
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </span>
          </button>
        </div>
      </dialog>

      <CheckoutPaymentModal
        isOpen={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={
          selectedPlan
            ? `All Notes & Past Papers (${selectedPlan.durationLabel} Read Pass)`
            : `All Notes & Past Papers (${durationHours}h Read Pass)`
        }
        amountKes={selectedPlan?.amountKes ?? fullNotesKes}
        readScope="all_notes"
        readPlanId={selectedPlan?.id}
        hasAccount={hasAccount}
        onPaystackSuccess={() => {
          setSelectedPlan(null);
          router.push("/projects?type=lecture_notes");
          router.refresh();
        }}
      />
    </>
  );
}
