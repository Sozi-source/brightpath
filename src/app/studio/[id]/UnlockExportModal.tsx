"use client";

import { useState } from "react";
import {
  Lock,
  Sparkles,
  CheckCircle2,
  CreditCard,
  Smartphone,
  ShieldCheck,
  X,
} from "lucide-react";
import { CheckoutPaymentModal } from "@/components/payments/CheckoutPaymentModal";
import { formatBriefTitle } from "@/lib/marketplace";

interface UnlockExportModalProps {
  workspaceId: string;
  businessTitle: string;
  amountKes?: number;
}

export function UnlockExportModal({ workspaceId, businessTitle, amountKes = 350 }: UnlockExportModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [preferredMethod, setPreferredMethod] = useState<"paystack" | "till">("paystack");

  const openCheckoutWith = (method: "paystack" | "till") => {
    setPreferredMethod(method);
    setIsOpen(false);
    setCheckoutOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-slate-950 shadow-xs transition-colors hover:bg-amber-600 cursor-pointer"
      >
        <Lock className="h-3.5 w-3.5" />
        <span>Unlock .docx · KES {amountKes.toLocaleString("en-KE")}</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-xl bg-white border border-slate-200 shadow-xl p-5 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] space-y-5 animate-in zoom-in-95 duration-150 text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#092B68] text-white border border-[#092B68] uppercase tracking-wider">
                <Sparkles className="h-3 w-3" />
                <span>One-Time Production Download</span>
              </span>
              <h2 className="text-xl font-semibold text-slate-900 tracking-tight leading-snug">
                Unlock Your Final Word Document
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pay once to create and download the complete Microsoft Word (.docx) copy of{" "}
                <span className="font-title font-normal text-slate-700">&ldquo;{formatBriefTitle(businessTitle)}&rdquo;</span> with all your personal and institutional details in place.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Included in Your Export Package
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Editable Microsoft Word (.docx) Copy:</strong> Standard TVET headings, margins, formal cover page, declaration, and financial tables.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Full Personal Details in Place:</strong> Stamped with your Candidate Name, Admission No., Institution, Supervisor, and Town/County.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Full Studio Editor &amp; Re-Downloads:</strong> Edit any section, rebuild, and re-download your Word (.docx) file anytime without paying again.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#087f8c] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">TVET Ready:</strong> Formatted specifically for Kenyan TVET colleges and guidelines.
                  </span>
                </li>
              </ul>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  One-Time Production Fee
                </span>
                <span className="text-xl font-semibold tracking-tight text-slate-950 font-mono">
                  KES {amountKes.toLocaleString("en-KE")}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => openCheckoutWith("paystack")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 px-4 py-2.5 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Pay via Paystack</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCheckoutWith("till")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <Smartphone className="h-4 w-4" />
                  <span>Pay via Lipa na Till</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <CheckoutPaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`Unlock Word Document: ${formatBriefTitle(businessTitle)}`}
        amountKes={amountKes}
        initialMethod={preferredMethod}
        workspaceId={workspaceId}
        hasAccount
      />
    </>
  );
}
