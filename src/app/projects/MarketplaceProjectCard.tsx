import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import type { Project } from "@/types/database";
import { getMaterialTypeLabel, formatBriefTitle } from "@/lib/marketplace";
import { BuyButton } from "@/components/BuyButton";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { AmazonPrice } from "@/components/ui/AmazonPrice";
import { getCanvasPalette } from "@/lib/canvasTheme";

const MATERIAL_THEMES: Record<
  string,
  { accent: string; badge: string; hoverBorder: string; hoverTitle: string }
> = {
  business_plan: {
    accent: "border-t-amber-400",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    hoverBorder: "hover:border-amber-300",
    hoverTitle: "group-hover:text-[#092B68]",
  },
  lecture_notes: {
    accent: "border-t-sky-500",
    badge: "border-sky-200 bg-sky-50 text-sky-800",
    hoverBorder: "hover:border-sky-300",
    hoverTitle: "group-hover:text-[#092B68]",
  },
  past_paper: {
    accent: "border-t-amber-400",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    hoverBorder: "hover:border-amber-300",
    hoverTitle: "group-hover:text-[#092B68]",
  },
  study_guide: {
    accent: "border-t-emerald-500",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
    hoverBorder: "hover:border-emerald-300",
    hoverTitle: "group-hover:text-[#092B68]",
  },
  reference_book: {
    accent: "border-t-emerald-500",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
    hoverBorder: "hover:border-emerald-300",
    hoverTitle: "group-hover:text-[#092B68]",
  },
  technical_project: {
    accent: "border-t-blue-600",
    badge: "border-blue-200 bg-blue-50 text-blue-800",
    hoverBorder: "hover:border-blue-300",
    hoverTitle: "group-hover:text-[#092B68]",
  },
  research_project: {
    accent: "border-t-rose-500",
    badge: "border-rose-200 bg-rose-50 text-rose-800",
    hoverBorder: "hover:border-rose-300",
    hoverTitle: "group-hover:text-[#092B68]",
  },
};

const DEFAULT_THEME = {
  accent: "border-t-slate-500",
  badge: "border-slate-200 bg-slate-50 text-slate-700",
  hoverBorder: "hover:border-slate-400",
  hoverTitle: "group-hover:text-slate-900",
};

export function MarketplaceProjectCard({
  project,
  viewerId,
  viewerHasAccount,
  rating,
  colorIndex = 0,
  className = "w-full min-w-0",
}: {
  project: Project;
  viewerId?: string;
  viewerHasAccount?: boolean;
  rating?: { rating_average: number; review_count: number };
  colorIndex?: number;
  className?: string;
}) {
  const reviewCount = Number(rating?.review_count || 0);
  const average = Number(rating?.rating_average || 0);

  const isResearchProject = project.material_type === "research_project";
  const isBusinessPlan =
    !isResearchProject &&
    (project.material_type === "business_plan" ||
      (project.category || "").toLowerCase().includes("business") ||
      project.file_path.startsWith("workspace-export:"));

  const canvasPalette = getCanvasPalette(project.title || project.id, colorIndex);
  const materialTheme = isBusinessPlan
    ? MATERIAL_THEMES.business_plan
    : MATERIAL_THEMES[project.material_type] || DEFAULT_THEME;
  const theme = {
    ...materialTheme,
    badge: `border-white/30 ${canvasPalette.badgeBg}`,
    hoverBorder: canvasPalette.hoverBorder,
  };

  const badgeLabel = isBusinessPlan
    ? "Business Plan"
    : getMaterialTypeLabel(project.material_type);

  const formatLabel = project.file_path.startsWith("workspace-export:")
    ? "Word (.docx)"
    : project.file_path.split(".").pop()?.toUpperCase() || "Digital";

  const subtitleLabel = isBusinessPlan
    ? project.category && project.category !== "Business Plan"
      ? project.category
      : ""
    : isResearchProject
    ? "Research Project"
    : project.category || "Study Resource";

  const cardTitle = formatBriefTitle(project.title);

  const currentPrice = Number(project.price_kes) || 0;
  const origPrice = Number(project.original_price_kes) || 0;
  const discountPct =
    origPrice > currentPrice && origPrice > 0
      ? Math.round(((origPrice - currentPrice) / origPrice) * 100)
      : 0;

  return (
    <article
      className={`group flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs ${theme.hoverBorder} hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 overflow-hidden ${className}`}
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: canvasPalette.accentHex }} />
      <div className="p-3.5">
        {/* Zone 1: Header (Category Pill + Rating or Format) */}
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-semibold tracking-tight truncate ${theme.badge}`}
            >
              {badgeLabel}
            </span>

            {reviewCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 shrink-0 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                {average.toFixed(1)}
              </span>
            ) : (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-slate-600 shrink-0">
                {formatLabel}
              </span>
            )}
          </div>

          {/* Zone 2: Body (Cover + Title + Scannable Metadata) */}
          <Link
            href={`/projects/${project.id}`}
            className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f8c] rounded"
          >
            {project.cover_path && (
              <div className="relative mb-3 h-28 w-full overflow-hidden rounded-lg border border-slate-100 bg-slate-100">
                <Image
                  src={`/api/projects/${project.id}/cover`}
                  alt={`${cardTitle} cover`}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
            )}
            <h3
              title={project.title}
              className={`bp-project-title text-sm font-semibold tracking-tight leading-snug ${theme.hoverTitle} line-clamp-2 transition-colors min-h-[36px]`}
            >
              {cardTitle}
            </h3>
            {subtitleLabel && (
              <p className="mt-1 truncate text-xs text-slate-600">{subtitleLabel}</p>
            )}
          </Link>
        </div>

        {/* Zone 3: Footer (Symmetrical Pricing + Equal-Width Action Buttons) */}
        <div className="mt-3.5 flex flex-col gap-2 border-t border-slate-100 pt-3">
          <div className="flex min-h-[24px] flex-wrap items-center justify-between gap-1.5">
            <AmazonPrice
              amount={project.price_kes}
              originalAmount={project.original_price_kes}
              size="sm"
            />
            {discountPct > 0 && (
              <span className="rounded border border-emerald-700 bg-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                -{discountPct}%
              </span>
            )}
          </div>
          <div
            className={`grid gap-2 ${
              viewerId === project.trainer_id ? "grid-cols-1" : "grid-cols-2"
            }`}
          >
            <AddToCartButton
              projectId={project.id}
              title={cardTitle}
              priceKes={Number(project.price_kes || 0)}
              materialType={project.material_type}
              disabled={viewerId === project.trainer_id}
              className="w-full min-w-0 px-2 py-1.5 text-[11px] h-8 gap-1"
            />
            <BuyButton
              projectId={project.id}
              title={cardTitle}
              priceKes={Number(project.price_kes || 0)}
              isOwner={viewerId === project.trainer_id}
              hasAccount={viewerHasAccount}
              className="w-full min-w-0 px-2 py-1.5 text-[11px] h-8 gap-1"
            />
          </div>
        </div>
      </div>
    </article>
  );
}
