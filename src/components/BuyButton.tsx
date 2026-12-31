"use client";

import { useState } from "react";
import { ShoppingBag, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { CheckoutPaymentModal } from "@/components/payments/CheckoutPaymentModal";
import { useCart } from "@/components/cart/CartProvider";
import { NoticeModal } from "@/components/ui/NoticeModal";

interface BuyButtonProps {
  projectId: string;
  title?: string;
  priceKes?: number;
  isOwner?: boolean;
  hasAccount?: boolean;
  compact?: boolean;
  responsiveLabel?: boolean;
  className?: string;
}

export function BuyButton({
  projectId,
  title = "Digital Resource",
  priceKes = 0,
  isOwner = false,
  hasAccount: hasAccountProp,
  compact = false,
  responsiveLabel = false,
  className = "",
}: BuyButtonProps) {
  const [loading, setLoading] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const router = useRouter();
  const { hasAccount: cartHasAccount, authResolved } = useCart();
  const effectiveHasAccount = typeof hasAccountProp === "boolean" ? hasAccountProp : cartHasAccount;
  const resolvedHasAccount = typeof hasAccountProp === "boolean" ? hasAccountProp : authResolved ? cartHasAccount : undefined;

  async function handleBuy() {
    if (priceKes > 0 || !effectiveHasAccount) {
      setCheckoutOpen(true);
      return;
    }

    // Free item (KES 0) for signed-in user: record order directly without payment modal
    setLoading(true);
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });

      if (res.status === 401) {
        router.push("/login?message=Please sign in to acquire this project.");
        return;
      }

      const data = await res.json();
      if (res.ok && data.authorization_url) {
        window.location.href = data.authorization_url;
      } else {
        setNoticeMessage(data.error || data.message || "Could not complete free item request.");
      }
    } catch {
      setNoticeMessage("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const accessibleLabel = isOwner
    ? "Your listing"
    : `Buy ${title}${priceKes > 0 ? ` — KES ${priceKes.toLocaleString()}` : ""}`;

  return (
    <>
      <button
        type="button"
        onClick={handleBuy}
        disabled={loading || isOwner}
        aria-label={accessibleLabel}
        title={accessibleLabel}
        className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-lg border font-sans font-semibold transition-all active:scale-[0.98] cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:opacity-100 ${
          compact
            ? "gap-1.5 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 border-indigo-600 hover:border-indigo-700 text-white shadow-2xs"
            : "gap-1.5 px-3.5 py-2 text-xs bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 border-indigo-600 hover:border-indigo-700 text-white shadow-2xs hover:shadow-xs"
        } ${className || (compact ? "h-9 px-3" : "")}`}
      >
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            {responsiveLabel ? (
              <span className="hidden @[205px]:inline">Wait...</span>
            ) : (
              <span>Processing...</span>
            )}
          </>
        ) : (
          <>
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            {responsiveLabel ? (
              isOwner ? (
                <span className="hidden @[205px]:inline">Owned</span>
              ) : (
                <>
                  <span className="hidden @[205px]:inline @[255px]:hidden">Buy</span>
                  <span className="hidden @[255px]:inline">Buy now</span>
                </>
              )
            ) : (
              <span>{isOwner ? "Your listing" : "Buy now"}</span>
            )}
          </>
        )}
      </button>

      <CheckoutPaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={title}
        amountKes={priceKes}
        projectId={projectId}
        hasAccount={resolvedHasAccount}
      />
      <NoticeModal
        open={Boolean(noticeMessage)}
        onClose={() => setNoticeMessage(null)}
        mode="alert"
        tone="warning"
        title="Request notice"
        message={noticeMessage || ""}
      />
    </>
  );
}
