"use client";

import { useState } from "react";
import { Check, Copy, Share2, UserPlus, Users, Wallet, Zap } from "lucide-react";
import type { ReferralDashboardSummary } from "@/lib/billing/referrals";

interface ReferralInviteCardProps {
  summary: ReferralDashboardSummary;
  compact?: boolean;
}

export function ReferralInviteCard({ summary, compact = false }: ReferralInviteCardProps) {
  const [copied, setCopied] = useState<"link" | "code" | null>(null);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${summary.sharePath}`
      : `https://www.tvethub.co.ke${summary.sharePath}`;

  const copyText = async (value: string, kind: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2200);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const shareInvite = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "TVET Hub Invite",
          text: `Join TVET Hub with my invite link and get KES ${summary.rewardPerReferralKes} off your first order.`,
          url: shareUrl,
        });
        return;
      } catch {
        // User dismissed share sheet or unsupported desktop browser; fall back to copy
      }
    }
    await copyText(shareUrl, "link");
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700">
            <UserPlus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span className="text-xs font-semibold tracking-tight text-slate-900">
                Referrals
              </span>
              <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                Wallet KES {summary.walletCreditsKes.toLocaleString("en-KE")}
                {summary.bonusPolishCredits > 0 && ` · +${summary.bonusPolishCredits} polishes`}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
              Earn KES {summary.rewardPerReferralKes} and {summary.polishesPerReferral} AI Polishes per classmate.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => copyText(shareUrl, "link")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {copied === "link" ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{copied === "link" ? "Copied" : "Copy link"}</span>
          </button>
          <button
            type="button"
            onClick={shareInvite}
            aria-label="Share invite link"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.5} aria-hidden="true" />
            <span>Share</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex h-1 w-full" aria-hidden="true">
        <div className="w-[60%] bg-blue-600" />
        <div className="w-[40%] bg-amber-400" />
      </div>
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              Referrals &amp; Credits
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Friends receive KES {summary.rewardPerReferralKes} off; you earn KES {summary.rewardPerReferralKes} and {summary.polishesPerReferral} AI Polishes.
            </p>
          </div>
          {summary.pendingWelcomeDiscountKes > 0 && (
            <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700">
              KES {summary.pendingWelcomeDiscountKes} discount ready
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-slate-50/50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center justify-between px-3.5 py-2.5 sm:block sm:py-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Wallet className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.5} aria-hidden="true" />
              <span>Wallet</span>
            </div>
            <div className="font-mono text-sm font-semibold tracking-tight text-slate-900 tabular-nums sm:mt-1 sm:text-base">
              KES {summary.walletCreditsKes.toLocaleString("en-KE")}
            </div>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 sm:block sm:py-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Zap className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.5} aria-hidden="true" />
              <span>Polishes</span>
            </div>
            <div className="font-mono text-sm font-semibold tracking-tight text-slate-900 tabular-nums sm:mt-1 sm:text-base">
              {summary.bonusPolishCredits}
            </div>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 sm:block sm:py-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Users className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.5} aria-hidden="true" />
              <span>Invited</span>
            </div>
            <div className="font-mono text-sm font-semibold tracking-tight text-slate-900 tabular-nums sm:mt-1 sm:text-base">
              {summary.successfulReferrals}
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Invite Link
            </span>
            <button
              type="button"
              onClick={() => copyText(summary.referralCode, "code")}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <span>Code: {summary.referralCode}</span>
              {copied === "code" ? (
                <Check className="h-3 w-3 text-emerald-600" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Your personal referral link"
              onClick={(e) => e.currentTarget.select()}
              className="h-8 flex-1 rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={shareInvite}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.5} aria-hidden="true" />
                <span>Share</span>
              </button>
              <button
                type="button"
                onClick={() => copyText(shareUrl, "link")}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                {copied === "link" ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>{copied === "link" ? "Copied" : "Copy link"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
