"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, FileText, Star } from "lucide-react";
import type { Project } from "@/types/database";
import { formatBriefTitle, getMaterialTypeLabel } from "@/lib/marketplace";
import { BuyButton } from "@/components/BuyButton";
import { AddToCartButton } from "@/components/cart/AddToCartButton";

const SOLID_CARD_COLORS = [
  { bg: "#092B68", hoverBorder: "hover:border-[#092B68]/60" }, // BrightPath Navy
  { bg: "#0f766e", hoverBorder: "hover:border-[#0f766e]/60" }, // Deep Teal
  { bg: "#3730a3", hoverBorder: "hover:border-[#3730a3]/60" }, // Royal Indigo
  { bg: "#0369a1", hoverBorder: "hover:border-[#0369a1]/60" }, // Ocean Blue
  { bg: "#9f1239", hoverBorder: "hover:border-[#9f1239]/60" }, // Deep Burgundy
  { bg: "#166534", hoverBorder: "hover:border-[#166534]/60" }, // Forest Green
  { bg: "#b45309", hoverBorder: "hover:border-[#b45309]/60" }, // Warm Ochre
  { bg: "#1e3a8a", hoverBorder: "hover:border-[#1e3a8a]/60" }, // Cobalt Dusk
];

export function MarketplaceProjectCard({
  project,
  viewerId,
  viewerHasAccount,
  rating,
  colorIndex = 0,
  prioritizeImage = false,
  className = "w-full min-w-0",
}: {
  project: Project;
  viewerId?: string;
  viewerHasAccount?: boolean;
  rating?: { rating_average: number; review_count: number };
  colorIndex?: number;
  prioritizeImage?: boolean;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const palette =
    SOLID_CARD_COLORS[Math.abs(colorIndex) % SOLID_CARD_COLORS.length];
  const cardTitle = formatBriefTitle(project.title);
  const typeLabel = getMaterialTypeLabel(project.material_type);
  const isOwner = viewerId === project.trainer_id;

  const fileExt = project.file_path?.startsWith("workspace-export:")
    ? "DOCX"
    : project.file_path?.split(".").pop()?.toUpperCase() || "DOCX";
  const hasGeneratedPreview =
    ["business_plan", "research_project", "technical_project"].includes(
      project.material_type
    ) && Boolean(project.file_path?.startsWith("workspace-export:"));
  const hasPreview = Boolean(project.preview_path || hasGeneratedPreview);
  const showCoverImg = Boolean(project.cover_path) && !imgFailed;

  const reviewCount = Number(rating?.review_count || 0);
  const ratingAvg = Number(rating?.rating_average || 0);

  const currentPrice = Number(project.price_kes) || 0;
  const origPrice = Number(project.original_price_kes) || 0;
  const discountPct =
    origPrice > currentPrice && origPrice > 0
      ? Math.round(((origPrice - currentPrice) / origPrice) * 100)
      : 0;

  return (
    <article
      className={`@container group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs ${palette.hoverBorder} hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 ${className}`}
    >
      {/* Top Institutional Cover Banner: Bespoke cover_path image or Navy/Gold typographic cover */}
      <Link
        href={`/projects/${project.id}`}
        title={project.title}
        className="relative block aspect-[1200/520] w-full shrink-0 overflow-hidden border-b border-slate-100 bg-[#092B68] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
      >
        {showCoverImg ? (
          <img
            src={`/api/projects/${project.id}/cover`}
            alt={cardTitle}
            width={1200}
            height={520}
            loading={prioritizeImage ? "eager" : "lazy"}
            fetchPriority={prioritizeImage ? "high" : undefined}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            style={{ backgroundColor: palette.bg }}
            className="relative flex h-full w-full flex-col justify-between p-2.5 @[220px]:p-3.5 text-white"
          >
            {/* KEC Two-Tone Institutional Accent Stripe */}
            <div className="absolute inset-x-0 top-0 flex h-1" aria-hidden="true">
              <div className="w-[60%] bg-blue-500" />
              <div className="w-[40%] bg-[#F5A000]" />
            </div>

            <div className="mt-1 flex items-center justify-between gap-1.5">
              <span className="truncate rounded bg-[#F5A000] px-1.5 py-0.5 text-[8.5px] @[220px]:text-[9.5px] font-semibold uppercase tracking-wide text-[#092B68]">
                {typeLabel}
              </span>
              <span className="shrink-0 rounded border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono text-[8.5px] @[220px]:text-[9px] font-semibold text-white">
                {fileExt}
              </span>
            </div>

            <p className="my-auto pt-1 text-[12px] @[220px]:text-[13.5px] font-semibold leading-snug tracking-tight text-white line-clamp-2">
              {cardTitle}
            </p>
          </div>
        )}
      </Link>

      {/* Structured Institutional Card Body */}
      <div className="flex flex-1 flex-col gap-1.5 px-2.5 pt-2.5 pb-2 @[220px]:px-3.5 @[220px]:pt-3 @[220px]:pb-2.5">
        <div className="flex items-center justify-between gap-1.5 text-[10px] @[220px]:text-[10.5px]">
          <span className="truncate rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-[#092B68]">
            {typeLabel}
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[9.5px] font-semibold text-slate-500">
            <FileText className="h-2.5 w-2.5 text-slate-400" aria-hidden="true" />
            {fileExt}
          </span>
        </div>

        <Link
          href={`/projects/${project.id}`}
          title={project.title}
          className="text-[13px] font-semibold leading-snug tracking-tight text-slate-900 line-clamp-2 hover:text-[#092B68] @[220px]:text-[14.5px] transition-colors"
        >
          {cardTitle}
        </Link>

        {project.category && (
          <p className="truncate text-[11px] font-medium text-slate-500">
            {project.category}
          </p>
        )}

        {/* Rating / Verified & Quick Preview Link */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-[11px]">
          {reviewCount > 0 && ratingAvg > 0 ? (
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
              {ratingAvg.toFixed(1)}
              <span className="font-normal text-slate-500">({reviewCount})</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Verified</span>
            </span>
          )}

          {hasPreview && (
            <Link
              href={`/projects/${project.id}#preview`}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 hover:border-[#092B68] hover:bg-blue-50 hover:text-[#092B68] transition-colors"
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>Preview</span>
            </Link>
          )}
        </div>
      </div>

      {/* Adaptive Action Footer */}
      <footer className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-2.5 py-2 @[220px]:flex-row @[220px]:items-center @[220px]:px-3.5 @[220px]:py-2.5">
        <div className="flex min-w-0 flex-col justify-center gap-0.5 leading-tight">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="whitespace-nowrap font-sans text-[13.5px] font-semibold tabular-nums text-slate-900 @[220px]:text-sm">
              <span className="mr-0.5 text-[9.5px] font-medium uppercase tracking-tight text-slate-500 @[220px]:mr-1 @[220px]:text-[10px]">
                KES
              </span>
              {currentPrice.toLocaleString()}
            </span>
            {discountPct > 0 && (
              <span className="shrink-0 rounded bg-emerald-700 px-1 py-0.5 text-[9px] font-semibold leading-none text-white tabular-nums @[220px]:hidden">
                -{discountPct}%
              </span>
            )}
          </div>
          {discountPct > 0 && (
            <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 leading-none">
              <span className="whitespace-nowrap text-[10px] font-medium tabular-nums text-slate-500 line-through decoration-slate-400 @[220px]:text-[10.5px]">
                KES {origPrice.toLocaleString()}
              </span>
              <span className="hidden shrink-0 rounded bg-emerald-700 px-1 py-0.5 text-[9.5px] font-semibold leading-none text-white tabular-nums @[220px]:inline-block">
                -{discountPct}%
              </span>
            </span>
          )}
        </div>

        <div className="flex w-full shrink-0 items-center gap-1.5 @[220px]:w-auto">
          <AddToCartButton
            projectId={project.id}
            title={cardTitle}
            priceKes={currentPrice}
            materialType={project.material_type}
            compact
            disabled={isOwner}
            className="h-8 w-8 @[220px]:h-7 @[220px]:w-7"
          />
          <BuyButton
            projectId={project.id}
            title={cardTitle}
            priceKes={currentPrice}
            isOwner={isOwner}
            hasAccount={viewerHasAccount}
            compact
            className="h-8 flex-1 px-2 @[220px]:h-7 @[220px]:flex-none @[220px]:px-2.5"
          />
        </div>
      </footer>
    </article>
  );
}
