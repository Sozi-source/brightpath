"use client";

import { useEffect, useId, useRef, useState } from "react";
import { KeyRound, X } from "lucide-react";
import { AdminUserPasswordPanel } from "./AdminUserPasswordPanel";

interface AdminResetPasswordDialogProps {
  userId: string;
  userName: string;
}

export function AdminResetPasswordDialog({
  userId,
  userName,
}: AdminResetPasswordDialogProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [sessionKey, setSessionKey] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // Fallback for browsers without <dialog closedby="any"> support
    if ("closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const openModal = () => {
    setSessionKey((k) => k + 1);
    dialogRef.current?.showModal();
  };

  const closeModal = () => {
    dialogRef.current?.close();
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#092B68] transition-colors cursor-pointer whitespace-nowrap"
      >
        <KeyRound className="h-3 w-3" />
        <span>Reset Password</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
        onClose={() => setSessionKey((k) => k + 1)}
        {...({ closedby: "any" } as Record<string, unknown>)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-0 text-left shadow-xl"
      >
        <div className="flex h-1.5 w-full">
          <div className="h-full w-3/5 bg-[#092B68]" />
          <div className="h-full w-2/5 bg-[#F5A000]" />
        </div>

        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#092B68]">
              <KeyRound className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h1 id={headingId} className="truncate text-sm font-semibold text-slate-900">
                Reset Password
              </h1>
              <p className="truncate text-[11px] text-slate-500">{userName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <AdminUserPasswordPanel
            key={sessionKey}
            userId={userId}
            autoFocusPassword
          />
        </div>
      </dialog>
    </>
  );
}
