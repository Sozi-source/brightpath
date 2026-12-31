"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, X } from "lucide-react";
import { ReadPassButtons } from "@/components/payments/ReadPassButtons";
import { BuyButton } from "@/components/BuyButton";

interface ReadUnlockDialogButtonProps {
  projectId: string;
  title: string;
  priceKes: number;
  singleNoteKes: number;
  fullNotesKes: number;
  durationHours: number;
  hasAccount: boolean;
}

export function ReadUnlockDialogButton({
  projectId,
  title,
  priceKes,
  singleNoteKes,
  fullNotesKes,
  durationHours,
  hasAccount,
}: ReadUnlockDialogButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#092B68] px-3 text-xs font-semibold text-white shadow-2xs hover:bg-[#07204f] transition-colors cursor-pointer whitespace-nowrap"
      >
        <Lock className="h-3 w-3" aria-hidden="true" />
        <span>Unlock Full</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="unlock-reader-title"
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setOpen(false);
        }}
        className="m-0 mt-auto w-full max-w-full overflow-hidden rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl sm:m-auto sm:max-w-md sm:rounded-xl"
      >
        <div className="flex h-1 w-full" aria-hidden="true">
          <div className="w-[60%] bg-blue-600" />
          <div className="w-[40%] bg-amber-400" />
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 id="unlock-reader-title" className="text-sm font-semibold tracking-tight text-slate-900">
                Unlock Full Study Notes
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{title}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close unlock dialog"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <ReadPassButtons
            projectId={projectId}
            title={title}
            singleNoteKes={singleNoteKes}
            fullNotesKes={fullNotesKes}
            durationHours={durationHours}
            hasAccount={hasAccount}
          />

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="text-xs">
              <span className="block font-semibold text-slate-900">Lifetime Download</span>
              <span className="font-mono text-[11px] text-slate-500">
                KES {priceKes.toLocaleString()}
              </span>
            </div>
            <BuyButton
              projectId={projectId}
              title={title}
              priceKes={priceKes}
              hasAccount={hasAccount}
              className="px-4 py-2"
            />
          </div>
        </div>
      </dialog>
    </>
  );
}
