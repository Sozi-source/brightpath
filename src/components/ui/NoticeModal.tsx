"use client";

import { useEffect, useId, useRef } from "react";
import { AlertCircle, AlertTriangle, Info, Trash2 } from "lucide-react";

export interface NoticeModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  tone?: "danger" | "warning" | "info";
  mode?: "confirm" | "alert";
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm?: () => void;
}

export function NoticeModal({
  open,
  onClose,
  title,
  message,
  tone = "info",
  mode = "alert",
  confirmLabel = mode === "confirm" ? "Continue" : "OK",
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
}: NoticeModalProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!busy && pressedOutside && isOutside(e)) {
        onClose();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [busy, onClose]);

  if (!open) return null;

  const Icon =
    tone === "danger"
      ? Trash2
      : tone === "warning"
      ? AlertTriangle
      : mode === "alert"
      ? AlertCircle
      : Info;

  const iconTone =
    tone === "danger"
      ? "bg-rose-50 text-rose-700 border-rose-200/80"
      : tone === "warning"
      ? "bg-amber-50 text-amber-700 border-amber-200/80"
      : "bg-blue-50 text-[#092B68] border-blue-200/80";

  const confirmTone =
    tone === "danger"
      ? "bg-rose-700 hover:bg-rose-800 text-white"
      : tone === "warning"
      ? "bg-amber-600 hover:bg-amber-700 text-white"
      : "bg-indigo-600 hover:bg-indigo-700 text-white";

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: busy ? "none" : "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      className="m-auto w-[min(92vw,420px)] overflow-hidden rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl"
    >
      <div className="flex h-1 w-full" aria-hidden="true">
        <div className="w-[60%] bg-blue-600" />
        <div className="w-[40%] bg-amber-400" />
      </div>

      <div className="p-5">
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${iconTone}`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 id={titleId} className="text-sm font-semibold tracking-tight text-slate-900">
              {title}
            </h1>
            <p id={descId} className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          {mode === "confirm" ? (
            <>
              <button
                type="button"
                autoFocus={tone === "danger"}
                disabled={busy}
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                autoFocus={tone !== "danger"}
                disabled={busy}
                onClick={() => onConfirm?.()}
                className={`inline-flex h-9 items-center justify-center rounded-lg px-4 text-xs font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-60 ${confirmTone}`}
              >
                {busy ? "Working..." : confirmLabel}
              </button>
            </>
          ) : (
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#092B68] px-4 text-xs font-semibold text-white hover:bg-[#07204f] transition-colors cursor-pointer"
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
