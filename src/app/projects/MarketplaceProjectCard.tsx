import Link from "next/link";
import type { Project } from "@/types/database";
import { formatBriefTitle } from "@/lib/marketplace";
import { BuyButton } from "@/components/BuyButton";
import { AddToCartButton } from "@/components/cart/AddToCartButton";

const SOLID_CARD_COLORS = [
  { bg: "#0f3554", hoverBorder: "hover:border-[#0f3554]" }, // Steel Navy
  { bg: "#0f766e", hoverBorder: "hover:border-[#0f766e]" }, // Deep Teal
  { bg: "#9f1239", hoverBorder: "hover:border-[#9f1239]" }, // Deep Burgundy
  { bg: "#3730a3", hoverBorder: "hover:border-[#3730a3]" }, // Royal Indigo
  { bg: "#166534", hoverBorder: "hover:border-[#166534]" }, // Forest Green
  { bg: "#b45309", hoverBorder: "hover:border-[#b45309]" }, // Warm Ochre
  { bg: "#6b21a8", hoverBorder: "hover:border-[#6b21a8]" }, // Royal Plum
  { bg: "#0369a1", hoverBorder: "hover:border-[#0369a1]" }, // Ocean Blue
  { bg: "#334155", hoverBorder: "hover:border-[#334155]" }, // Cool Slate
  { bg: "#0e7490", hoverBorder: "hover:border-[#0e7490]" }, // Deep Cyan
  { bg: "#9a3412", hoverBorder: "hover:border-[#9a3412]" }, // Deep Terracotta
  { bg: "#3f6212", hoverBorder: "hover:border-[#3f6212]" }, // Botanical Olive
  { bg: "#86198f", hoverBorder: "hover:border-[#86198f]" }, // Deep Mulberry
  { bg: "#1e3a8a", hoverBorder: "hover:border-[#1e3a8a]" }, // Cobalt Dusk
];

export function MarketplaceProjectCard({
  project,
  viewerId,
  viewerHasAccount,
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
  const palette =
    SOLID_CARD_COLORS[Math.abs(colorIndex) % SOLID_CARD_COLORS.length];
  const cardTitle = formatBriefTitle(project.title);
  const isOwner = viewerId === project.trainer_id;

  const currentPrice = Number(project.price_kes) || 0;
  const origPrice = Number(project.original_price_kes) || 0;
  const discountPct =
    origPrice > currentPrice && origPrice > 0
      ? Math.round(((origPrice - currentPrice) / origPrice) * 100)
      : 0;

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs ${palette.hoverBorder} hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 ${className}`}
    >
      {/* Solid Color Header Bearing Unit / Area Name Only */}
      <Link
        href={`/projects/${project.id}`}
        title={project.title}
        style={{ backgroundColor: palette.bg }}
        className="flex h-[104px] w-full shrink-0 items-center px-4 py-3.5 transition-opacity group-hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
      >
        <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-white line-clamp-2">
          {cardTitle}
        </h3>
      </Link>

      {/* Equal-Height Compact Single-Row Footer */}
      <div className="mt-auto flex min-h-[60px] flex-1 items-center justify-between gap-2 border-t border-slate-100 bg-white px-3 py-2.5">
        <div className="flex min-w-0 flex-col justify-center gap-0.5 leading-tight">
          <span className="whitespace-nowrap font-sans text-sm font-semibold tabular-nums text-[#0f1111]">
            <span className="mr-1 text-[10px] font-medium uppercase tracking-tight text-slate-600">
              KES
            </span>
            {currentPrice.toLocaleString()}
          </span>
          {discountPct > 0 && (
            <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 leading-none">
              <span className="whitespace-nowrap text-[10.5px] font-medium tabular-nums text-slate-500 line-through decoration-slate-400">
                KES {origPrice.toLocaleString()}
              </span>
              <span className="shrink-0 rounded bg-emerald-700 px-1 py-0.5 text-[9.5px] font-semibold leading-none text-white tabular-nums">
                -{discountPct}%
              </span>
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <AddToCartButton
            projectId={project.id}
            title={cardTitle}
            priceKes={currentPrice}
            materialType={project.material_type}
            compact
            disabled={isOwner}
          />
          <BuyButton
            projectId={project.id}
            title={cardTitle}
            priceKes={currentPrice}
            isOwner={isOwner}
            hasAccount={viewerHasAccount}
            compact
          />
        </div>
      </div>
    </article>
  );
}
