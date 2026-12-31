"use client";

import { useState } from "react";
import { Check, Copy, Gift, Share2, Sparkles, Wallet } from "lucide-react";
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
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200/70">
            <Gift className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-900">
              <span>Invite Classmates</span>
              <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                Wallet: KES {summary.walletCreditsKes.toLocaleString("en-KE")}
              </span>
              {summary.bonusPolishCredits > 0 && (
                <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                  +{summary.bonusPolishCredits} AI Polishes
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Give friends KES {summary.rewardPerReferralKes} off · Earn KES {summary.rewardPerReferralKes} + {summary.polishesPerReferral} AI Polishes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => copyText(shareUrl, "link")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            {copied === "link" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied === "link" ? "Link Copied" : "Copy Invite Link"}</span>
          </button>
          <button
            type="button"
            onClick={shareInvite}
            aria-label="Share invite link"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-slate-500" />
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
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
              Student Referrals
            </p>
            <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-slate-900">
              Share &amp; Earn Credits
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Friends get KES {summary.rewardPerReferralKes} off; you earn KES {summary.rewardPerReferralKes} + {summary.polishesPerReferral} AI Polishes after their first paid order.
            </p>
          </div>
          {summary.pendingWelcomeDiscountKes > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              KES {summary.pendingWelcomeDiscountKes} friend discount ready
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 sm:p-3 flex items-center justify-between sm:block">
            <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Wallet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Wallet</span>
            </div>
            <div className="sm:mt-1 font-mono text-sm sm:text-lg font-semibold tracking-tight text-slate-900">
              KES {summary.walletCreditsKes.toLocaleString("en-KE")}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 sm:p-3 flex items-center justify-between sm:block">
            <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>Bonus Polishes</span>
            </div>
            <div className="sm:mt-1 font-mono text-sm sm:text-lg font-semibold tracking-tight text-slate-900">
              {summary.bonusPolishCredits}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 sm:p-3 flex items-center justify-between sm:block">
            <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Gift className="h-3.5 w-3.5 text-indigo-600" />
              <span>Invites</span>
            </div>
            <div className="sm:mt-1 font-mono text-sm sm:text-lg font-semibold tracking-tight text-slate-900">
              {summary.successfulReferrals}
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Invite Link
            </span>
            <button
              type="button"
              onClick={() => copyText(summary.referralCode, "code")}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <span>Code: {summary.referralCode}</span>
              {copied === "code" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Your personal referral link"
              onClick={(e) => e.currentTarget.select()}
              className="h-8 flex-1 rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 focus:outline-none"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={shareInvite}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </button>
              <button
                type="button"
                onClick={() => copyText(shareUrl, "link")}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                {copied === "link" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied === "link" ? "Link Copied" : "Copy Link"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
