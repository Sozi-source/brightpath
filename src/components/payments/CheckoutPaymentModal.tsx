"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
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
  Lock,
  RefreshCw,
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

const CONFIG_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedConfig: { data: PublicTillConfig; fetchedAt: number } | null = null;

function readCachedConfig(): PublicTillConfig | null {
  if (!cachedConfig) return null;
  if (Date.now() - cachedConfig.fetchedAt > CONFIG_CACHE_TTL_MS) {
    cachedConfig = null;
    return null;
  }
  return cachedConfig.data;
}

const FALLBACK_CONFIG: PublicTillConfig = {
  tillNumber: "",
  tillName: "BrightPath TVET Hub",
  isConfigured: false,
  darajaEnabled: false,
  missingDarajaConfig: [],
};

function GuestEmailField({
  id,
  value,
  onChange,
  onSignInClick,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSignInClick: () => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-semibold text-slate-700">
          Email for access
        </label>
        <Link
          href="/login"
          onClick={onSignInClick}
          className="font-semibold text-indigo-700 hover:underline whitespace-nowrap"
        >
          Sign in
        </Link>
      </div>
      <input
        id={id}
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="you@example.com"
        className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
      />
    </div>
  );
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const emailFieldId = useId();
  const { hasAccount: cartHasAccount, authResolved } = useCart();
  const hasAccount = typeof hasAccountProp === "boolean" ? hasAccountProp : cartHasAccount;
  const isAuthChecking = typeof hasAccountProp !== "boolean" && !authResolved;
  const needsGuestEmail = !isAuthChecking && !hasAccount;

  const initialCached = readCachedConfig();
  const [method, setMethod] = useState<"paystack" | "till">(initialMethod);
  const [config, setConfig] = useState<PublicTillConfig | null>(initialCached);
  const [loadingConfig, setLoadingConfig] = useState(!initialCached);

  const [isProcessingPaystack, setIsProcessingPaystack] = useState(false);
  const [paystackPopupOpen, setPaystackPopupOpen] = useState(false);
  const [isSubmittingTill, setIsSubmittingTill] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stkWaitingMessage, setStkWaitingMessage] = useState<string | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeStkRef = useRef<{
    checkoutId: string;
    orderIds: string[];
    guestEmail: string;
  } | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  // Keep native <dialog> in the top layer, but temporarily close it while Paystack's inline iframe is open
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (paystackPopupOpen) {
      if (dialog.open) dialog.close();
    } else if (!dialog.open) {
      dialog.showModal();
    }
  }, [paystackPopupOpen]);

  useEffect(() => {
    let cancelled = false;
    const hit = readCachedConfig();

    if (!hit) {
      fetch("/api/mpesa/config", { cache: "no-store" })
        .then((res) => res.json())
        .then((data: PublicTillConfig) => {
          if (cancelled) return;
          cachedConfig = { data, fetchedAt: Date.now() };
          setConfig(data);
        })
        .catch(() => {
          if (!cancelled) {
            setConfig(FALLBACK_CONFIG);
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingConfig(false);
        });
    }

    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [stopPolling]);

  const displayTitle = /^cart\s+checkout\b/i.test(title)
    ? title
    : /^unlock\s+word\s+export\s*:\s*/i.test(title)
    ? `Unlock Word Export: ${formatBriefTitle(title.replace(/^unlock\s+word\s+export\s*:\s*/i, ""))}`
    : formatBriefTitle(title);

  const formattedAmount = Math.round(amountKes).toLocaleString();
  const isBusy = isProcessingPaystack || isSubmittingTill || Boolean(stkWaitingMessage);
  const showTillTab = Boolean(config?.darajaEnabled) || initialMethod === "till";
  const activeMethod: "paystack" | "till" = showTillTab ? method : "paystack";

  function handleSafeClose() {
    if (isBusy) return;
    stopPolling();
    onClose();
  }

  function handleCancelStkWait() {
    stopPolling();
    activeStkRef.current = null;
    setStkWaitingMessage(null);
    setError(null);
  }

  const checkStkStatus = useCallback(async (isManual = false): Promise<"paid" | "failed" | "pending"> => {
    const active = activeStkRef.current;
    if (!active) return "pending";
    if (isManual) setIsCheckingStatus(true);
    try {
      const qs = workspaceId
        ? `workspaceId=${encodeURIComponent(workspaceId)}${workspaceAccess ? `&workspaceAccess=${encodeURIComponent(workspaceAccess)}${workspacePassDays ? `&workspacePassDays=${workspacePassDays}` : ""}` : ""}`
        : `checkoutRequestId=${encodeURIComponent(active.checkoutId)}${
            active.orderIds.length ? `&orderIds=${encodeURIComponent(active.orderIds.join(","))}` : ""
          }${needsGuestEmail ? `&email=${encodeURIComponent(active.guestEmail)}` : ""}`;
      const statusRes = await fetch(`/api/mpesa/status?${qs}`, { cache: "no-store" });
      const statusData = await statusRes.json();

      if (statusData.status === "paid") {
        stopPolling();
        activeStkRef.current = null;
        setStkWaitingMessage(null);
        onClose();
        if (workspaceId) {
          router.push(`/studio/${workspaceId}?${workspaceAccess === "production_pass" ? "production=true" : "unlocked=true"}`);
        } else if (onPaystackSuccess) {
          onPaystackSuccess(`MPESA_STK_${active.checkoutId}`);
        } else {
          router.push(`/checkout/success?reference=MPESA_STK_${encodeURIComponent(active.checkoutId)}`);
        }
        router.refresh();
        return "paid";
      }

      if (statusData.status === "failed") {
        stopPolling();
        activeStkRef.current = null;
        setStkWaitingMessage(null);
        setError("M-Pesa payment was cancelled or failed. You can retry or use M-Pesa / Card.");
        return "failed";
      }

      if (isManual) {
        setStkWaitingMessage("Payment not confirmed yet. Complete the PIN prompt on your phone.");
      }
      return "pending";
    } catch {
      return "pending";
    } finally {
      if (isManual) setIsCheckingStatus(false);
    }
  }, [needsGuestEmail, onClose, onPaystackSuccess, router, stopPolling, workspaceAccess, workspaceId, workspacePassDays]);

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
            setError(err?.message || "Payment failed. Please try again.");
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
      setError(err instanceof Error ? err.message : "Could not connect to payment gateway.");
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

      const checkoutId = data.checkoutRequestId as string;
      const orderIds = Array.isArray(data.orderIds) ? (data.orderIds as string[]) : [];
      activeStkRef.current = { checkoutId, orderIds, guestEmail: trimmedEmail };
      setStkWaitingMessage(data.customerMessage || "Enter your M-Pesa PIN on your phone.");

      let attempts = 0;
      stopPolling();
      pollTimerRef.current = setInterval(async () => {
        attempts += 1;
        const result = await checkStkStatus(false);
        if (result === "pending" && attempts >= 24) {
          stopPolling();
          activeStkRef.current = null;
          setStkWaitingMessage(null);
          setError("Still waiting for confirmation. Please retry or use M-Pesa / Card.");
        }
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send STK prompt.");
    } finally {
      setIsSubmittingTill(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="checkout-dialog-title"
      onCancel={(e) => {
        if (isBusy) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        handleSafeClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          handleSafeClose();
        }
      }}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-full overflow-hidden rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl sm:m-auto sm:max-w-md sm:rounded-xl"
    >
      {/* Signature Two-Tone Institutional Accent Stripe */}
      <div className="flex h-1 w-full" aria-hidden="true">
        <div className="w-[60%] bg-blue-600" />
        <div className="w-[40%] bg-amber-400" />
      </div>

      <div className="max-h-[calc(90dvh-4px)] overflow-y-auto px-4 pt-2 pb-[max(1.125rem,env(safe-area-inset-bottom,0px))] sm:p-5 space-y-4">
        {/* Mobile Drag Handle */}
        <div className="mx-auto h-1 w-10 rounded-full bg-slate-300 sm:hidden" aria-hidden="true" />

        {/* Modal Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Checkout
          </span>
          <button
            type="button"
            onClick={handleSafeClose}
            disabled={isBusy}
            aria-label="Close checkout"
            className="inline-flex h-9 w-9 -mr-1.5 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Structured Order Summary Row */}
        <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200/90 bg-slate-50/80 px-3.5 py-3">
          <h2
            id="checkout-dialog-title"
            className="bp-project-title min-w-0 flex-1 text-sm font-semibold leading-snug text-slate-900 line-clamp-2"
            title={title}
          >
            {displayTitle}
          </h2>
          <div className="shrink-0 text-right leading-none pt-0.5">
            <span className="whitespace-nowrap font-sans text-base font-semibold tabular-nums text-[#092B68]">
              <span className="mr-1 text-[10px] font-medium uppercase tracking-tight text-slate-500">
                KES
              </span>
              {formattedAmount}
            </span>
          </div>
        </div>

        {isAuthChecking ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Checking account session...</span>
          </div>
        ) : amountKes <= 0 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlePaystackCheckout();
            }}
            className="space-y-3.5"
          >
            {needsGuestEmail && (
              <GuestEmailField
                id={emailFieldId}
                value={email}
                onChange={setEmail}
                onSignInClick={handleSafeClose}
              />
            )}
            <button
              type="submit"
              disabled={isProcessingPaystack}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 cursor-pointer disabled:opacity-60"
            >
              {isProcessingPaystack ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Claim Free Resource</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}
          </form>
        ) : (
          <>
            {/* Payment Method Tabs (shown only when Till is enabled or explicitly requested) */}
            {showTillTab && (
              <div
                role="tablist"
                aria-label="Payment method"
                className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeMethod === "paystack"}
                  disabled={isBusy}
                  onClick={() => {
                    setMethod("paystack");
                    setError(null);
                  }}
                  className={`flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    activeMethod === "paystack"
                      ? "bg-white text-indigo-700 shadow-xs border border-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>M-Pesa / Card</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeMethod === "till"}
                  disabled={isBusy}
                  onClick={() => {
                    setMethod("till");
                    setError(null);
                  }}
                  className={`flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    activeMethod === "till"
                      ? "bg-white text-emerald-700 shadow-xs border border-emerald-200"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>M-Pesa Till</span>
                </button>
              </div>
            )}

            {activeMethod === "paystack" ? (
              <div className="space-y-3.5">
                {needsGuestEmail && (
                  <GuestEmailField
                    id={emailFieldId}
                    value={email}
                    onChange={setEmail}
                    onSignInClick={handleSafeClose}
                  />
                )}

                {/* Compact Payment Method Badges */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800">
                      M-Pesa
                    </span>
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-slate-700">
                      Visa
                    </span>
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-slate-700">
                      Mastercard
                    </span>
                  </div>
                  <span className="text-[10.5px] font-medium text-slate-500">
                    via Paystack
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handlePaystackCheckout}
                  disabled={isProcessingPaystack}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 active:bg-indigo-800 cursor-pointer disabled:opacity-60"
                >
                  {isProcessingPaystack ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Opening Checkout...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue to Pay · KES {formattedAmount}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Secured checkout · Instant access after payment</span>
                </p>
              </div>
            ) : loadingConfig ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading M-Pesa Till...</span>
              </div>
            ) : !config?.darajaEnabled ? (
              <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-slate-800">
                <div className="font-semibold text-slate-900">M-Pesa Till prompt unavailable</div>
                <p className="text-slate-600">
                  Complete your payment instantly using M-Pesa or card checkout instead.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMethod("paystack");
                    setError(null);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <span>Switch to M-Pesa / Card</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {stkWaitingMessage ? (
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-center">
                    <Clock className="mx-auto h-5 w-5 animate-pulse text-emerald-700" aria-hidden="true" />
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-emerald-900">
                        Waiting for M-Pesa Confirmation
                      </div>
                      <p className="text-[11px] text-slate-700">{stkWaitingMessage}</p>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => checkStkStatus(true)}
                        disabled={isCheckingStatus}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${isCheckingStatus ? "animate-spin" : ""}`} />
                        <span>{isCheckingStatus ? "Checking..." : "I've paid — check now"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelStkWait}
                        className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleDarajaStkPush} className="space-y-3">
                    {needsGuestEmail && (
                      <GuestEmailField
                        id={emailFieldId}
                        value={email}
                        onChange={setEmail}
                        onSignInClick={handleSafeClose}
                      />
                    )}
                    <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                      M-Pesa Phone Number
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0712 345 678"
                        className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={isSubmittingTill}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
                    >
                      {isSubmittingTill ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Sending Prompt...</span>
                        </>
                      ) : (
                        <span>Send KES {formattedAmount} Prompt</span>
                      )}
                    </button>
                    <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                      <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>M-Pesa STK prompt · Instant access after payment</span>
                    </p>
                  </form>
                )}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
