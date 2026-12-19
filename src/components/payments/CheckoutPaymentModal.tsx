"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  CreditCard,
  Smartphone,
  Loader2,
  AlertCircle,
  ArrowRight,
  Clock,
} from "lucide-react";
import type { PublicTillConfig } from "@/lib/mpesaTill";
import { useCart } from "@/components/cart/CartProvider";
import { formatBriefTitle } from "@/lib/marketplace";

export interface CheckoutPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  amountKes: number;
  initialMethod?: "paystack" | "till";
  projectId?: string;
  projectIds?: string[];
  workspaceId?: string;
  workspaceAccess?: "production_pass";
  workspacePassDays?: number;
  hasAccount?: boolean;
  onPaystackSuccess?: (reference?: string) => void;
}

export function CheckoutPaymentModal(props: CheckoutPaymentModalProps) {
  if (!props.isOpen || typeof document === "undefined") return null;
  return createPortal(
    <CheckoutPaymentModalBody key={props.initialMethod || "paystack"} {...props} />,
    document.body,
  );
}

function CheckoutPaymentModalBody({
  onClose,
  title,
  amountKes,
  initialMethod = "paystack",
  projectId,
  projectIds,
  workspaceId,
  workspaceAccess,
  workspacePassDays,
  hasAccount: hasAccountProp,
  onPaystackSuccess,
}: CheckoutPaymentModalProps) {
  const router = useRouter();
  const { hasAccount: cartHasAccount, authResolved } = useCart();
  const hasAccount = typeof hasAccountProp === "boolean" ? hasAccountProp : cartHasAccount;
  const isAuthChecking = typeof hasAccountProp !== "boolean" && !authResolved;
  const needsGuestEmail = !isAuthChecking && !hasAccount;

  const [method, setMethod] = useState<"paystack" | "till">(initialMethod);
  const [config, setConfig] = useState<PublicTillConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [isProcessingPaystack, setIsProcessingPaystack] = useState(false);
  const [paystackPopupOpen, setPaystackPopupOpen] = useState(false);
  const [isSubmittingTill, setIsSubmittingTill] = useState(false);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stkWaitingMessage, setStkWaitingMessage] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/mpesa/config", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: PublicTillConfig) => {
        if (cancelled) return;
        setConfig(data);
      })
      .catch(() => {
        if (!cancelled) {
          setConfig({
            tillNumber: "",
            tillName: "BrightPath TVET Hub",
            isConfigured: false,
            darajaEnabled: false,
            missingDarajaConfig: [],
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingConfig(false);
      });

    return () => {
      cancelled = true;
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, []);

  const displayTitle = /^cart\s+checkout\b/i.test(title)
    ? title
    : /^unlock\s+word\s+export\s*:\s*/i.test(title)
    ? `Unlock Word Export: ${formatBriefTitle(title.replace(/^unlock\s+word\s+export\s*:\s*/i, ""))}`
    : formatBriefTitle(title);

  const isBusy = isProcessingPaystack || isSubmittingTill || Boolean(stkWaitingMessage);

  async function handlePaystackCheckout() {
    setError(null);
    const trimmedEmail = email.trim();
    if (needsGuestEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address to receive your purchase access.");
      return;
    }
    setIsProcessingPaystack(true);
    try {
      const targetPayload = workspaceId
        ? { workspaceId, ...(workspaceAccess ? { workspaceAccess, workspacePassDays } : {}) }
        : projectIds && projectIds.length > 0
        ? { projectIds }
        : { projectId };
      const payload = needsGuestEmail
        ? { ...targetPayload, email: trimmedEmail }
        : targetPayload;

      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onClose();
        router.push("/login?message=Please sign in to complete your payment.");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to initialize Paystack.");
      }

      if (data.access_code) {
        const PaystackPop = (await import("@paystack/inline-js")).default;
        const popup = new PaystackPop();
        setPaystackPopupOpen(true);
        popup.resumeTransaction(data.access_code, {
          onSuccess: (trx) => {
            const ref = trx?.reference || data.reference;
            setPaystackPopupOpen(false);
            setIsProcessingPaystack(false);
            onClose();
            if (onPaystackSuccess) {
              onPaystackSuccess(ref);
            } else if (workspaceId) {
              router.push(
                ref
                  ? `/studio/${workspaceId}?reference=${encodeURIComponent(ref)}&${workspaceAccess === "production_pass" ? "production=true" : "unlocked=true"}`
                  : `/studio/${workspaceId}?${workspaceAccess === "production_pass" ? "production=true" : "unlocked=true"}`
              );
              router.refresh();
            } else {
              router.push(ref ? `/checkout/success?reference=${encodeURIComponent(ref)}` : "/checkout/success");
              router.refresh();
            }
          },
          onCancel: () => {
            setPaystackPopupOpen(false);
            setIsProcessingPaystack(false);
          },
          onError: (err) => {
            setPaystackPopupOpen(false);
            setIsProcessingPaystack(false);
            setError(err?.message || "Paystack payment failed. Please try again.");
          },
        });
        return;
      }

      if (data.authorization_url) {
        if (onPaystackSuccess) onPaystackSuccess(data.reference);
        window.location.href = data.authorization_url;
        return;
      }

      throw new Error("No payment authorization returned from Paystack.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect to Paystack.");
      setIsProcessingPaystack(false);
    }
  }

  async function handleDarajaStkPush(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedEmail = email.trim();
    if (needsGuestEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address to receive your purchase access.");
      return;
    }
    setIsSubmittingTill(true);
    try {
      const targetPayload = workspaceId
        ? { workspaceId, ...(workspaceAccess ? { workspaceAccess, workspacePassDays } : {}) }
        : projectIds?.length
        ? { projectIds }
        : { projectId };
      const payload = {
        ...targetPayload,
        ...(needsGuestEmail ? { email: trimmedEmail } : {}),
        phone: phone.trim(),
      };
      const res = await fetch("/api/mpesa/till/stk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onClose();
        router.push("/login?message=Please sign in to complete your payment.");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to send M-Pesa prompt.");
      }

      if (data.alreadyUnlocked && workspaceId) {
        onClose();
        router.push(`/studio/${workspaceId}?unlocked=true`);
        router.refresh();
        return;
      }

      setStkWaitingMessage(data.customerMessage || "Enter your M-Pesa PIN on your phone.");
      const checkoutId = data.checkoutRequestId as string;
      const orderIds = Array.isArray(data.orderIds) ? (data.orderIds as string[]) : [];

      let attempts = 0;
      pollTimerRef.current = setInterval(async () => {
        attempts += 1;
        try {
          const qs = workspaceId
            ? `workspaceId=${encodeURIComponent(workspaceId)}${workspaceAccess ? `&workspaceAccess=${encodeURIComponent(workspaceAccess)}${workspacePassDays ? `&workspacePassDays=${workspacePassDays}` : ""}` : ""}`
            : `checkoutRequestId=${encodeURIComponent(checkoutId)}${
                orderIds.length ? `&orderIds=${encodeURIComponent(orderIds.join(","))}` : ""
              }${needsGuestEmail ? `&email=${encodeURIComponent(trimmedEmail)}` : ""}`;
          const statusRes = await fetch(`/api/mpesa/status?${qs}`, { cache: "no-store" });
          const statusData = await statusRes.json();
          if (statusData.status === "paid") {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            setStkWaitingMessage(null);
            onClose();
            if (workspaceId) {
              router.push(`/studio/${workspaceId}?${workspaceAccess === "production_pass" ? "production=true" : "unlocked=true"}`);
            } else if (onPaystackSuccess) {
              onPaystackSuccess(`MPESA_STK_${checkoutId}`);
            } else {
              router.push(`/checkout/success?reference=MPESA_STK_${encodeURIComponent(checkoutId)}`);
            }
            router.refresh();
          } else if (statusData.status === "failed" || attempts >= 24) {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            setStkWaitingMessage(null);
            setError(
              statusData.status === "failed"
                ? "M-Pesa payment was cancelled or failed. You can retry or use Paystack."
                : "Still waiting for confirmation. Please retry or use Paystack."
            );
          }
        } catch {
          // continue polling until timeout
        }
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send STK prompt.");
    } finally {
      setIsSubmittingTill(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={
        paystackPopupOpen
          ? "hidden"
          : "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      }
      onClick={() => !isBusy && onClose()}
    >
      <div
        className="relative w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex h-1 w-full">
          <div className="w-[60%] bg-[#092B68]" />
          <div className="w-[40%] bg-[#F5A000]" />
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Checkout
              </div>
              <h2 className="bp-project-title mt-0.5 text-base truncate" title={title}>
                {displayTitle}
              </h2>
              <div className="mt-1 font-mono text-lg font-semibold text-[#092B68]">
                KES {Math.round(amountKes).toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={() => !isBusy && onClose()}
              disabled={isBusy}
              aria-label="Close checkout"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {isAuthChecking ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-500 gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Checking account session...</span>
            </div>
          ) : amountKes <= 0 ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handlePaystackCheckout();
              }}
              className="space-y-4"
            >
              {needsGuestEmail && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="guest-free-email" className="font-semibold text-slate-700">
                      Email for access
                    </label>
                    <Link href="/login" onClick={onClose} className="font-semibold text-[#092B68] hover:underline">
                      Have an account? Sign in
                    </Link>
                  </div>
                  <input
                    id="guest-free-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={isProcessingPaystack}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#092B68] hover:bg-[#07204f] text-white py-2.5 text-xs font-semibold shadow-2xs cursor-pointer disabled:opacity-60"
              >
                {isProcessingPaystack ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <span>Claim Free Resource</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white px-3 py-2 text-xs text-rose-800 shadow-2xs">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-700 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </form>
          ) : (
          <>
              {/* Payment Method Tabs */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setMethod("paystack");
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    method === "paystack"
                      ? "bg-white text-[#092B68] shadow-xs border border-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>Paystack</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setMethod("till");
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    method === "till"
                      ? "bg-white text-emerald-700 shadow-xs border border-emerald-200"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Lipa na Till</span>
                </button>
              </div>

              {method === "paystack" ? (
                <div className="space-y-4">
                  {needsGuestEmail && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="guest-paystack-email" className="font-semibold text-slate-700">
                          Email for access
                        </label>
                        <Link href="/login" onClick={onClose} className="font-semibold text-[#092B68] hover:underline">
                          Have an account? Sign in
                        </Link>
                      </div>
                      <input
                        id="guest-paystack-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                      />
                    </div>
                  )}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600">
                    Instant checkout via M-Pesa STK Push or Visa/Mastercard powered by Paystack.
                  </div>
                  <button
                    type="button"
                    onClick={handlePaystackCheckout}
                    disabled={isProcessingPaystack}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-[#0f1111] py-2.5 text-xs font-semibold shadow-2xs cursor-pointer disabled:opacity-60"
                  >
                    {isProcessingPaystack ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Opening Paystack...</span>
                      </>
                    ) : (
                      <>
                        <span>Pay KES {Math.round(amountKes).toLocaleString()} with Paystack</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              ) : loadingConfig ? (
                <div className="flex items-center justify-center py-8 text-xs text-slate-500 gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading Till details...</span>
                </div>
              ) : !config?.darajaEnabled ? (
                <div className="rounded-xl border border-slate-200 border-l-4 border-l-[#F5A000] bg-white p-4 text-xs text-slate-800 space-y-1.5 shadow-2xs">
                  <div className="font-semibold text-slate-900">M-Pesa STK unavailable</div>
                  <p className="text-slate-600">
                    Use Paystack above while M-Pesa STK Push is being configured.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {stkWaitingMessage ? (
                    <div className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-700 bg-white p-4 text-center space-y-2 shadow-2xs">
                      <Clock className="h-5 w-5 text-emerald-700 mx-auto animate-pulse" />
                      <div className="text-xs font-semibold text-emerald-800">
                        Waiting for M-Pesa Confirmation
                      </div>
                      <p className="text-[11px] text-slate-700">{stkWaitingMessage}</p>
                    </div>
                  ) : (
                    <form onSubmit={handleDarajaStkPush} className="space-y-3">
                      {needsGuestEmail && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <label htmlFor="guest-till-email" className="font-semibold text-slate-700">
                              Email for access
                            </label>
                            <Link href="/login" onClick={onClose} className="font-semibold text-[#092B68] hover:underline">
                              Have an account? Sign in
                            </Link>
                          </div>
                          <input
                            id="guest-till-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                          />
                        </div>
                      )}
                      <label className="grid gap-1 text-xs font-semibold text-slate-700">
                        M-Pesa Phone Number
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0712 345 678"
                          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono text-slate-900"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={isSubmittingTill}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {isSubmittingTill ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Sending Prompt...</span>
                          </>
                        ) : (
                          <span>Send KES {Math.round(amountKes).toLocaleString()} Prompt</span>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white px-3 py-2 text-xs text-rose-800 shadow-2xs">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-700 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
          </>
          )}
        </div>
      </div>
    </div>
  );
}
