"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, CheckCircle2, Layers } from "lucide-react";
import { CheckoutPaymentModal } from "./CheckoutPaymentModal";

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
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const handleUnlockAllNotes = () => {
    if (!hasAccount) {
      router.push(`/login?redirect=${encodeURIComponent("/projects?type=lecture_notes")}`);
      return;
    }
    setCheckoutOpen(true);
  };

  const formattedExpiry =
    expiresAt && !Number.isNaN(Date.parse(expiresAt))
      ? new Intl.DateTimeFormat("en-KE", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Africa/Nairobi",
        }).format(new Date(expiresAt))
      : null;

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex h-1 w-full" aria-hidden="true">
          <div className="w-[60%] bg-blue-600" />
          <div className="w-[40%] bg-amber-400" />
        </div>

        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-[#092B68]">
              <BookOpen className="h-4.5 w-4.5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900">
                  Read Study Notes In-App
                </h2>
                {hasActivePass && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {activePassLabel || "Active"}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                {hasActivePass
                  ? formattedExpiry
                    ? `Active until ${formattedExpiry}. Open any note or past paper to read online.`
                    : "Open any study note or past paper to read online."
                  : `KES ${singleNoteKes.toLocaleString()} per note or KES ${fullNotesKes.toLocaleString()} for all notes (${durationHours}h).`}
              </p>
            </div>
          </div>

          {hasActivePass ? (
            <div className="shrink-0">
              <Link
                href="/projects?type=lecture_notes"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <span>Open Notes</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:flex sm:shrink-0 sm:items-center">
              <Link
                href="/projects?type=lecture_notes"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <span>Browse Notes (KES {singleNoteKes.toLocaleString()})</span>
              </Link>
              <button
                type="button"
                onClick={handleUnlockAllNotes}
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-4 text-xs font-semibold text-white hover:bg-[#07204f] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All Notes ({durationHours}h) · KES {fullNotesKes.toLocaleString()}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      <CheckoutPaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`All Notes & Past Papers (${durationHours}h Read Pass)`}
        amountKes={fullNotesKes}
        readScope="all_notes"
        hasAccount={hasAccount}
        onPaystackSuccess={() => {
          setCheckoutOpen(false);
          router.push("/projects?type=lecture_notes");
          router.refresh();
        }}
      />
    </>
  );
}
