"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Eye, FileText, Star } from "lucide-react";
import type { Project } from "@/types/database";
import {
  formatBriefTitle,
  getMaterialTypeLabel,
  isPassIncludedMaterial,
  isReadableMaterialFile,
} from "@/lib/marketplace";
import { BuyButton } from "@/components/BuyButton";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { MarketplaceCoverArtwork } from "./MarketplaceCoverArtwork";

const TYPE_DESCRIPTORS: Record<string, string> = {
  business_plan: "5-Chapter KNEC · Financials",
  research_project: "5-Chapter KNEC · Data Analysis",
  past_paper: "KNEC Examination & Revision",
  lecture_notes: "TVET & KNEC Unit Notes",
  technical_project: "Guided Trade Documentation",
  study_guide: "Exam Revision Guide",
};

function resolveCardSubtitle(
  title: string,
  category: string | null | undefined,
  materialType: string | null | undefined,
  typeLabel: string
): string {
  const levelMatch = title.match(
    /\((Craft Certificate & Diploma|Craft Certificate|Diploma|Certificate)\)/i
  );
  const level = levelMatch ? levelMatch[1] : "";

  const cleanCat = (category || "").trim();
  const normCat = cleanCat.toLowerCase().replace(/s$/, "");
  const normType = typeLabel.toLowerCase().replace(/s$/, "");
  const hasDistinctCategory = Boolean(cleanCat) && normCat !== normType;

  if (hasDistinctCategory && level) {
    return `${level} · ${cleanCat}`;
  }
  if (hasDistinctCategory) {
    return cleanCat;
  }
  if (level) {
    if (materialType === "business_plan") return `${level} · KNEC Business Plan`;
    if (materialType === "research_project") return `${level} · KNEC Research Project`;
    return `${level} · ${typeLabel}`;
  }
  return TYPE_DESCRIPTORS[materialType || ""] || "Verified TVET Resource";
}

export function MarketplaceProjectCard({
  project,
  viewerId,
  viewerHasAccount,
  rating,
  thumbnailUrl,
  colorIndex = 0,
  prioritizeImage = false,
  className = "w-full min-w-0",
}: {
  project: Project;
  viewerId?: string;
  viewerHasAccount?: boolean;
  rating?: { rating_average: number; review_count: number };
  thumbnailUrl?: string;
  colorIndex?: number;
  prioritizeImage?: boolean;
  className?: string;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);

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
  const isReadable =
    isPassIncludedMaterial(project.material_type) &&
    isReadableMaterialFile(project.file_path);
  const hasPreview = Boolean(project.preview_path || hasGeneratedPreview);
  const showThumbImg = Boolean(project.thumbnail_path) && !thumbFailed;

  const pageCount =
    project.page_count != null && Number(project.page_count) > 0
      ? Number(project.page_count)
      : null;

  const reviewCount = Number(rating?.review_count || 0);
  const ratingAvg = Number(rating?.rating_average || 0);

  const currentPrice = Number(project.price_kes) || 0;
  const origPrice = Number(project.original_price_kes) || 0;
  const discountPct =
    origPrice > currentPrice && origPrice > 0
      ? Math.round(((origPrice - currentPrice) / origPrice) * 100)
      : 0;

  const subtitle = resolveCardSubtitle(
    project.title,
    project.category,
    project.material_type,
    typeLabel
  );

  return (
    <article
      className={`@container group flex h-full flex-col overflow-clip rounded-xl border border-slate-200/90 bg-white p-2.5 @[210px]:p-3.5 shadow-xs hover:border-indigo-300 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 ${className}`}
    >
      {/* Media: Generated product thumbnail (thumbnail_path) or pastel vector fallback */}
      <Link
        href={`/projects/${project.id}`}
        title={project.title}
        className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
      >
        <MarketplaceCoverArtwork
          title={cardTitle}
          materialType={project.material_type}
          category={project.category}
          fileExt={fileExt}
          typeLabel={typeLabel}
          discountPct={discountPct}
          colorIndex={colorIndex}
          customMedia={
            showThumbImg ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={thumbnailUrl || `/api/projects/${project.id}/thumbnail`}
                alt={cardTitle}
                width={720}
                height={405}
                loading={prioritizeImage ? "eager" : "lazy"}
                fetchPriority={prioritizeImage ? "high" : undefined}
                decoding="async"
                onError={() => setThumbFailed(true)}
                className="block h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            ) : undefined
          }
        />
      </Link>

      {/* Header: Title & concise non-redundant descriptor */}
      <header className="mt-2.5 flex flex-col gap-0.5">
        <h3 className="text-[13px] @[210px]:text-[14px] font-semibold leading-snug tracking-tight text-slate-900">
          <Link
            href={`/projects/${project.id}`}
            title={project.title}
            className="hover:text-indigo-700 transition-colors"
          >
            {cardTitle}
          </Link>
        </h3>
        <p className="text-[11px] @[210px]:text-[11.5px] font-normal leading-snug text-slate-500">
          {subtitle}
        </p>
      </header>

      {/* Optional Format + Page Count row */}
      {pageCount && (
        <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-600 tabular-nums">
          <span className="inline-flex items-center gap-1 font-medium">
            <FileText className="h-3 w-3 text-slate-400" aria-hidden="true" />
            {fileExt}
          </span>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <span className="inline-flex items-center gap-1 font-medium">
            <BookOpen className="h-3 w-3 text-slate-400" aria-hidden="true" />
            {pageCount} Pages
          </span>
        </div>
      )}

      {/* Meta + Single-Line Price Row */}
      <div className={`mt-auto flex items-baseline justify-between gap-2 ${pageCount ? "pt-1.5" : "pt-3"}`}>
        {reviewCount > 0 && ratingAvg > 0 ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 tabular-nums">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
            <span>{ratingAvg.toFixed(1)}</span>
            <span className="font-normal text-slate-500">({reviewCount})</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Verified</span>
          </span>
        )}

        <div className="flex items-baseline gap-1.5 whitespace-nowrap tabular-nums">
          {discountPct > 0 && (
            <span className="text-[10.5px] @[210px]:text-[11px] font-medium text-slate-400 line-through">
              KES {origPrice.toLocaleString()}
            </span>
          )}
          <span className="text-[14.5px] @[210px]:text-[15.5px] font-semibold tracking-tight text-[#F5A000]">
            <span className="mr-0.5 text-[10px] font-semibold uppercase">
              KES
            </span>
            {currentPrice.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Footer: Single-row primary action + Buy + compact icon Add to Cart */}
      <footer className="mt-2.5 border-t border-slate-100 pt-2.5">
        <div className="flex items-center gap-1.5">
          {isReadable ? (
            <Link
              href={`/projects/${project.id}#reader`}
              aria-label={`Read ${cardTitle}`}
              title={`Read ${cardTitle}`}
              className="inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 text-xs font-semibold text-emerald-800 hover:border-emerald-400 hover:bg-emerald-100/70 hover:text-emerald-900 transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Read</span>
            </Link>
          ) : (
            <Link
              href={hasPreview ? `/projects/${project.id}#preview` : `/projects/${project.id}`}
              aria-label={`${hasPreview ? "Preview" : "View"} ${cardTitle}`}
              title={hasPreview ? "Preview" : "View details"}
              className="inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 transition-colors"
            >
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{hasPreview ? "Preview" : "View"}</span>
            </Link>
          )}

          <BuyButton
            projectId={project.id}
            title={cardTitle}
            priceKes={currentPrice}
            isOwner={isOwner}
            hasAccount={viewerHasAccount}
            compact
            responsiveLabel
            className="h-9 w-9 @[205px]:w-auto @[205px]:flex-1 px-0 @[205px]:px-2.5"
          />

          <AddToCartButton
            projectId={project.id}
            title={cardTitle}
            priceKes={currentPrice}
            materialType={project.material_type}
            disabled={isOwner}
            compact
            className="h-9 w-9 shrink-0"
          />
        </div>
      </footer>
    </article>
  );
}
