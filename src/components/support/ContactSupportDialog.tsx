"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Headphones,
  Mail,
  MessageSquare,
  Phone,
  X,
} from "lucide-react";
import {
  SUPPORT_EMAIL,
  SUPPORT_MAILTO_URL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_TEL_URL,
  SUPPORT_WHATSAPP_URL,
} from "@/lib/support";

interface ContactSupportButtonProps {
  label?: string;
  variant?: "primary" | "outline" | "footer";
  className?: string;
}

export function ContactSupportButton({
  label = "Contact Support",
  variant = "primary",
  className = "",
}: ContactSupportButtonProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copiedKey, setCopiedKey] = useState<"phone" | "email" | null>(null);

  const copyContact = async (value: string, key: "phone" | "email") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const closeAfterNavigate = () => {
    window.setTimeout(() => {
      dialogRef.current?.close();
    }, 200);
  };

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

  const triggerClass =
    variant === "footer"
      ? "inline-flex items-center gap-1 transition-colors hover:text-indigo-700 cursor-pointer"
      : variant === "outline"
      ? "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
      : "inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          const dialog = dialogRef.current;
          if (dialog && !dialog.open) dialog.showModal();
        }}
        className={`${triggerClass} ${className}`.trim()}
      >
        {variant === "primary" ? (
          <>
            <span>{label}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </>
        ) : variant === "outline" ? (
          <>
            <Headphones className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span>{label}</span>
          </>
        ) : (
          <span>{label}</span>
        )}
      </button>

      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby={headingId}
        className="m-auto w-[min(92vw,420px)] overflow-hidden rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl"
      >
        <div className="flex h-1 w-full" aria-hidden="true">
          <div className="w-[60%] bg-blue-600" />
          <div className="w-[40%] bg-amber-400" />
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700">
              <Headphones className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <h1 id={headingId} className="text-sm font-semibold tracking-tight text-slate-900">
              Contact Support
            </h1>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label="Close contact support"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2 p-4 sm:p-5">
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeAfterNavigate}
            className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 transition-colors hover:border-indigo-300 hover:bg-slate-50/80"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 group-hover:border-indigo-200 group-hover:bg-indigo-50/70 group-hover:text-indigo-700 transition-colors">
                <MessageSquare className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">WhatsApp Chat</p>
                <p className="font-mono text-[11px] text-slate-500">{SUPPORT_PHONE_DISPLAY}</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-indigo-700" strokeWidth={1.5} aria-hidden="true" />
          </a>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white pr-2 transition-colors hover:border-indigo-300 hover:bg-slate-50/80">
            <a
              href={SUPPORT_TEL_URL}
              onClick={closeAfterNavigate}
              className="group flex min-w-0 flex-1 items-center justify-between gap-3 px-3.5 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 group-hover:border-indigo-200 group-hover:bg-indigo-50/70 group-hover:text-indigo-700 transition-colors">
                  <Phone className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">Direct Call</p>
                  <p className="font-mono text-[11px] text-slate-500">{SUPPORT_PHONE_DISPLAY}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-indigo-700" strokeWidth={1.5} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => copyContact(SUPPORT_PHONE_DISPLAY, "phone")}
              aria-label="Copy phone number"
              title="Copy number"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              {copiedKey === "phone" ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white pr-2 transition-colors hover:border-indigo-300 hover:bg-slate-50/80">
            <a
              href={SUPPORT_MAILTO_URL}
              onClick={closeAfterNavigate}
              className="group flex min-w-0 flex-1 items-center justify-between gap-3 px-3.5 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 group-hover:border-indigo-200 group-hover:bg-indigo-50/70 group-hover:text-indigo-700 transition-colors">
                  <Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">Email Support</p>
                  <p className="truncate font-mono text-[11px] text-slate-500">{SUPPORT_EMAIL}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-indigo-700" strokeWidth={1.5} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => copyContact(SUPPORT_EMAIL, "email")}
              aria-label="Copy support email"
              title="Copy email"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              {copiedKey === "email" ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
