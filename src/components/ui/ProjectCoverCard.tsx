import { formatBriefTitle, getMaterialTypeLabel } from "@/lib/marketplace";
import { getCanvasPalette } from "@/lib/canvasTheme";

export function getStandardCoverHex(params: {
  title: string;
  id?: string;
  materialType?: string | null;
  category?: string | null;
  filePath?: string | null;
}): string {
  const mt = params.materialType || "";
  if (mt === "research_project") return "#0f766e"; // Deep Teal
  if (mt === "technical_project") return "#0369a1"; // Ocean Blue
  const isBusinessPlan =
    mt === "business_plan" ||
    (params.category || "").toLowerCase().includes("business") ||
    Boolean(params.filePath?.startsWith("workspace-export:"));
  if (isBusinessPlan) return "#3730a3"; // Royal Indigo
  return getCanvasPalette(params.title || params.id || "default").accentHex;
}

export function getStandardCoverLabel(params: {
  materialType?: string | null;
  category?: string | null;
  filePath?: string | null;
}): string {
  const mt = params.materialType || "";
  if (mt === "research_project") return "Research Project";
  if (mt === "technical_project") return "Trade Project";
  const isBusinessPlan =
    mt === "business_plan" ||
    (params.category || "").toLowerCase().includes("business") ||
    Boolean(params.filePath?.startsWith("workspace-export:"));
  if (isBusinessPlan) return "Business Plan";
  return getMaterialTypeLabel(mt);
}

interface ProjectCoverCardProps {
  id?: string;
  title: string;
  materialType?: string | null;
  category?: string | null;
  filePath?: string | null;
  formatLabel?: string;
  levelLabel?: string | null;
  compact?: boolean;
  className?: string;
}

export function ProjectCoverCard({
  id,
  title,
  materialType,
  category,
  filePath,
  formatLabel,
  levelLabel,
  compact = false,
  className = "",
}: ProjectCoverCardProps) {
  const bgHex = getStandardCoverHex({ title, id, materialType, category, filePath });
  const typeLabel = getStandardCoverLabel({ materialType, category, filePath });
  const briefTitle = formatBriefTitle(title || typeLabel);
  const resolvedFormat =
    formatLabel ||
    (filePath?.startsWith("workspace-export:")
      ? "DOCX"
      : filePath?.split(".").pop()?.toUpperCase() || "DOCX");
  const showLevel =
    Boolean(levelLabel) &&
    ["Research Project", "Trade Project", "Business Plan"].includes(typeLabel);

  return (
    <div
      style={{ backgroundColor: bgHex }}
      className={`relative flex aspect-[3/4] shrink-0 flex-col justify-between overflow-hidden rounded-lg border border-slate-200/80 text-white select-none shadow-xs ${
        compact ? "p-3.5" : "p-5"
      } ${className}`}
    >
      <div
        className={`pointer-events-none absolute rounded-md border border-white/20 ${
          compact ? "inset-2" : "inset-2.5"
        }`}
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          className={`font-semibold uppercase text-white/85 ${
            compact
              ? "text-[8.5px] tracking-[0.18em]"
              : "text-[9.5px] tracking-[0.2em]"
          }`}
        >
          {typeLabel}
        </span>
      </div>

      <div className="relative z-10 my-auto py-2">
        <p
          className={`font-semibold leading-snug tracking-tight text-white line-clamp-4 ${
            compact ? "text-[14px]" : "text-[17px]"
          }`}
        >
          {briefTitle}
        </p>
        {showLevel && (
          <span
            className={`inline-block rounded bg-white/15 px-2 py-0.5 font-medium tracking-wide text-white/95 ${
              compact ? "mt-2 text-[9px]" : "mt-2.5 text-[10px]"
            }`}
          >
            {levelLabel}
          </span>
        )}
      </div>

      <div
        className={`relative z-10 flex items-center justify-between border-t border-white/20 font-mono font-semibold uppercase tracking-wider text-white/85 ${
          compact ? "pt-2 text-[8.5px]" : "pt-2.5 text-[9.5px]"
        }`}
      >
        <span>{resolvedFormat}</span>
        <span>Verified</span>
      </div>
    </div>
  );
}
