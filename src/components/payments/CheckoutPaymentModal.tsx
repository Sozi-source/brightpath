"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  CreditCard,
  Smartphone,
  Copy,
  Check,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Clock,
} from "lucide-react";
import type { PublicTillConfig } from "@/lib/mpesaTill";

export interface CheckoutPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  amountKes: number;
  initialMethod?: "paystack" | "till";
  projectId?: string;
  projectIds?: string[];
  workspaceId?: string;
  onPaystackSuccess?: (reference?: string) => void;
  onTillSubmitted?: (reference: string) => void;
}

export function CheckoutPaymentModal(props: CheckoutPaymentModalProps) {
  if (!props.isOpen) return null;
  return <CheckoutPaymentModalBody key={props.initialMethod || "paystack"} {...props} />;
}

function CheckoutPaymentModalBody({
  onClose,
  title,
  amountKes,
  initialMethod = "paystack",
  projectId,
  projectIds,
  workspaceId,
  onPaystackSuccess,
  onTillSubmitted,
}: CheckoutPaymentModalProps) {
  const router = useRouter();
  const [method, setMethod] = useState<"paystack" | "till">(initialMethod);
  const [tillMode, setTillMode] = useState<"manual" | "stk">("manual");
  const [config, setConfig] = useState<PublicTillConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [isProcessingPaystack, setIsProcessingPaystack] = useState(false);
  const [paystackPopupOpen, setPaystackPopupOpen] = useState(false);
  const [isSubmittingTill, setIsSubmittingTill] = useState(false);
  const [copiedTill, setCopiedTill] = useState(false);

  const [phone, setPhone] = useState("");
  const [mpesaCode, setMpesaCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [stkWaitingMessage, setStkWaitingMessage] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/mpesa/config", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: PublicTillConfig) => {
        if (cancelled) return;
        setConfig(data);
        if (data.darajaEnabled) setTillMode("stk");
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

  const isBusy = isProcessingPaystack || isSubmittingTill || Boolean(stkWaitingMessage);

  async function handlePaystackCheckout() {
    setError(null);
    setIsProcessingPaystack(true);
    try {
      const payload = workspaceId
        ? { workspaceId }
        : projectIds && projectIds.length > 0
        ? { projectIds }
        : { projectId };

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
                  ? `/studio/${workspaceId}?reference=${encodeURIComponent(ref)}&unlocked=true`
                  : `/studio/${workspaceId}?unlocked=true`
              );
              router.refresh();
            } else {
              router.push(ref ? `/library?reference=${encodeURIComponent(ref)}` : "/library");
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

  async function handleCopyTill() {
    if (!config?.tillNumber) return;
    try {
      await navigator.clipboard.writeText(config.tillNumber);
      setCopiedTill(true);
      setTimeout(() => setCopiedTill(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleManualTillSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmittingTill(true);
    try {
      const payload = {
        ...(workspaceId ? { workspaceId } : projectIds?.length ? { projectIds } : { projectId }),
        mpesaCode: mpesaCode.trim().toUpperCase(),
        phone: phone.trim(),
      };

      const res = await fetch("/api/mpesa/till/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onClose();
        router.push("/login?message=Please sign in to submit your M-Pesa payment.");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not submit M-Pesa Till payment.");
      }

      if (data.alreadyUnlocked && workspaceId) {
        onClose();
        router.push(`/studio/${workspaceId}?unlocked=true`);
        router.refresh();
        return;
      }

      const ref = data.reference || `TILL-${mpesaCode.trim().toUpperCase()}`;
      setSubmittedRef(ref);
      onTillSubmitted?.(ref);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit Till payment.");
    } finally {
      setIsSubmittingTill(false);
    }
  }

  async function handleDarajaStkPush(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmittingTill(true);
    try {
      const payload = {
        ...(workspaceId ? { workspaceId } : projectIds?.length ? { projectIds } : { projectId }),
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
            ? `workspaceId=${encodeURIComponent(workspaceId)}`
            : `checkoutRequestId=${encodeURIComponent(checkoutId)}${
                orderIds.length ? `&orderIds=${encodeURIComponent(orderIds.join(","))}` : ""
              }`;
          const statusRes = await fetch(`/api/mpesa/status?${qs}`, { cache: "no-store" });
          const statusData = await statusRes.json();
          if (statusData.status === "paid") {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            setStkWaitingMessage(null);
            onClose();
            if (workspaceId) {
              router.push(`/studio/${workspaceId}?unlocked=true`);
            } else if (onPaystackSuccess) {
              onPaystackSuccess();
            } else {
              router.push("/library");
            }
            router.refresh();
          } else if (statusData.status === "failed" || attempts >= 24) {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            setStkWaitingMessage(null);
            setError(
              statusData.status === "failed"
                ? "M-Pesa payment was cancelled or failed. You can retry or enter your M-Pesa code."
                : "Still waiting for confirmation. If you completed payment, enter the M-Pesa code below."
            );
            setTillMode("manual");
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
        className="relative w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-slate-900"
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
              <h2 className="mt-0.5 text-base font-semibold text-slate-900 tracking-tight truncate">
                {title}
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

          {submittedRef ? (
            <div className="space-y-4 pt-1">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Till Payment Submitted</span>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Reference <strong className="font-mono">{submittedRef}</strong> is queued for verification. Access unlocks immediately once confirmed.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-lg bg-[#092B68] hover:bg-[#07204f] text-white py-2.5 text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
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
              ) : !config?.isConfigured ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1.5">
                  <div className="font-semibold">Lipa na Till not configured</div>
                  <p className="text-amber-800">
                    Set <code className="font-mono">NEXT_PUBLIC_MPESA_TILL_NUMBER</code> to enable Buy Goods Till payments, or use Paystack above.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {/* Till Number Summary Card */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                          Lipa na M-Pesa · Buy Goods
                        </div>
                        <div className="mt-0.5 flex items-baseline gap-2">
                          <span className="text-xs text-slate-600">Till No:</span>
                          <span className="font-mono text-lg font-semibold text-slate-900">
                            {config.tillNumber}
                          </span>
                        </div>
                        <div className="text-[11px] font-medium text-slate-600">
                          {config.tillName}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyTill}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        {copiedTill ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {config.darajaEnabled && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setTillMode("stk")}
                        className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                          tillMode === "stk"
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        Instant STK Prompt
                      </button>
                      <button
                        type="button"
                        onClick={() => setTillMode("manual")}
                        className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                          tillMode === "manual"
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        Enter M-Pesa Code
                      </button>
                    </div>
                  )}

                  {stkWaitingMessage ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center space-y-2">
                      <Clock className="h-5 w-5 text-emerald-600 mx-auto animate-pulse" />
                      <div className="text-xs font-semibold text-emerald-900">
                        Waiting for M-Pesa Confirmation
                      </div>
                      <p className="text-[11px] text-emerald-800">{stkWaitingMessage}</p>
                    </div>
                  ) : tillMode === "stk" && config.darajaEnabled ? (
                    <form onSubmit={handleDarajaStkPush} className="space-y-3">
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
                  ) : (
                    <form onSubmit={handleManualTillSubmit} className="space-y-3">
                      <ol className="text-[11px] text-slate-600 space-y-0.5 list-decimal list-inside">
                        <li>
                          M-Pesa &rarr; <strong>Buy Goods &amp; Services</strong> &rarr; Till{" "}
                          <strong className="font-mono text-slate-900">{config.tillNumber}</strong>
                        </li>
                        <li>
                          Pay exact amount:{" "}
                          <strong className="font-mono text-slate-900">
                            KES {Math.round(amountKes).toLocaleString()}
                          </strong>
                        </li>
                        <li>Enter your M-Pesa confirmation code and phone below</li>
                      </ol>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label className="grid gap-1 text-xs font-semibold text-slate-700">
                          M-Pesa Code
                          <input
                            type="text"
                            required
                            value={mpesaCode}
                            onChange={(e) => setMpesaCode(e.target.value.toUpperCase())}
                            placeholder="UA71K9M2P4"
                            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono uppercase text-slate-900"
                          />
                        </label>
                        <label className="grid gap-1 text-xs font-semibold text-slate-700">
                          Phone Number
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="0712 345 678"
                            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono text-slate-900"
                          />
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmittingTill}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {isSubmittingTill ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Submitting...</span>
                          </>
                        ) : (
                          <span>Submit Till Payment</span>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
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
