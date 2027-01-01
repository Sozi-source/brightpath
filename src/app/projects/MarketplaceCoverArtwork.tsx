"use client";

import { type ReactNode } from "react";
import { FileText } from "lucide-react";

interface CoverTheme {
  bgFrom: string;
  bgTo: string;
  orb: string;
  pillBg: string;
  accent: string;
  accentSoft: string;
}

const BUSINESS_THEMES: CoverTheme[] = [
  {
    bgFrom: "#EEF2FF",
    bgTo: "#E0E7FF",
    orb: "#C7D2FE",
    pillBg: "bg-indigo-600 text-white",
    accent: "#4338CA",
    accentSoft: "#818CF8",
  },
  {
    bgFrom: "#ECFDF5",
    bgTo: "#D1FAE5",
    orb: "#A7F3D0",
    pillBg: "bg-emerald-700 text-white",
    accent: "#047857",
    accentSoft: "#34D399",
  },
  {
    bgFrom: "#F0F9FF",
    bgTo: "#E0F2FE",
    orb: "#BAE6FD",
    pillBg: "bg-sky-700 text-white",
    accent: "#0369A1",
    accentSoft: "#38BDF8",
  },
  {
    bgFrom: "#FFF7ED",
    bgTo: "#FFEDD5",
    orb: "#FED7AA",
    pillBg: "bg-amber-700 text-white",
    accent: "#B45309",
    accentSoft: "#FBBF24",
  },
];

const NOTES_THEMES: CoverTheme[] = [
  {
    bgFrom: "#F0FDFA",
    bgTo: "#CCFBF1",
    orb: "#99F6E4",
    pillBg: "bg-teal-700 text-white",
    accent: "#0F766E",
    accentSoft: "#2DD4BF",
  },
  {
    bgFrom: "#FFF7ED",
    bgTo: "#FFEDD5",
    orb: "#FED7AA",
    pillBg: "bg-orange-700 text-white",
    accent: "#C2410C",
    accentSoft: "#FB923C",
  },
  {
    bgFrom: "#EFF6FF",
    bgTo: "#DBEAFE",
    orb: "#BFDBFE",
    pillBg: "bg-blue-700 text-white",
    accent: "#1D4ED8",
    accentSoft: "#60A5FA",
  },
  {
    bgFrom: "#ECFDF5",
    bgTo: "#D1FAE5",
    orb: "#A7F3D0",
    pillBg: "bg-emerald-700 text-white",
    accent: "#047857",
    accentSoft: "#34D399",
  },
];

const PAST_PAPER_THEME: CoverTheme = {
  bgFrom: "#F5F3FF",
  bgTo: "#EDE9FE",
  orb: "#DDD6FE",
  pillBg: "bg-violet-700 text-white",
  accent: "#6D28D9",
  accentSoft: "#A78BFA",
};

const RESEARCH_THEME: CoverTheme = {
  bgFrom: "#F0FDFA",
  bgTo: "#CCFBF1",
  orb: "#99F6E4",
  pillBg: "bg-teal-700 text-white",
  accent: "#0F766E",
  accentSoft: "#2DD4BF",
};

const TECHNICAL_THEME: CoverTheme = {
  bgFrom: "#FFFBEB",
  bgTo: "#FEF3C7",
  orb: "#FDE68A",
  pillBg: "bg-amber-700 text-white",
  accent: "#B45309",
  accentSoft: "#F59E0B",
};

const TYPE_PILL_CLASSES: Record<string, string> = {
  business_plan: "bg-slate-800 text-white",
  lecture_notes: "bg-teal-700 text-white",
  research_project: "bg-[#092B68] text-white",
  past_paper: "bg-violet-700 text-white",
  technical_project: "bg-amber-700 text-white",
  study_guide: "bg-sky-700 text-white",
  reference_book: "bg-sky-700 text-white",
};

function resolveTheme(materialType?: string | null, colorIndex = 0): CoverTheme {
  const idx = Math.abs(colorIndex);
  const pillBg = TYPE_PILL_CLASSES[materialType || ""] || "bg-slate-700 text-white";
  let base: CoverTheme;
  if (materialType === "past_paper") base = PAST_PAPER_THEME;
  else if (materialType === "research_project") base = RESEARCH_THEME;
  else if (materialType === "technical_project") base = TECHNICAL_THEME;
  else if (materialType === "business_plan") base = BUSINESS_THEMES[idx % BUSINESS_THEMES.length];
  else base = NOTES_THEMES[idx % NOTES_THEMES.length];
  return { ...base, pillBg };
}

function MinimalDocumentFallback({
  theme,
  fileExt,
}: {
  theme: CoverTheme;
  fileExt: string;
}) {
  return (
    <svg
      viewBox="0 0 320 180"
      aria-hidden="true"
      className="h-full w-full select-none"
      fill="none"
    >
      {/* Subtle soft pastel radial orbs */}
      <circle cx="258" cy="44" r="72" fill={theme.orb} fillOpacity="0.45" />
      <circle cx="62" cy="154" r="58" fill={theme.orb} fillOpacity="0.35" />

      {/* Back stacked manuscript sheet */}
      <g transform="translate(102, 46) rotate(-4 58 58)">
        <rect
          x="0"
          y="0"
          width="112"
          height="112"
          rx="10"
          fill="#FFFFFF"
          fillOpacity="0.72"
          stroke="#CBD5E1"
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
      </g>

      {/* Primary centered crisp manuscript card */}
      <g transform="translate(108, 38)">
        <rect
          x="4"
          y="8"
          width="104"
          height="112"
          rx="10"
          fill="#94A3B8"
          fillOpacity="0.16"
        />
        <rect
          x="0"
          y="0"
          width="104"
          height="112"
          rx="10"
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth="1.5"
        />
        {/* Dog-ear corner & top accent rule */}
        <path d="M78 0 H94 C99.5 0 104 4.5 104 10 V26 L78 0 Z" fill={theme.bgTo} />
        <rect x="16" y="18" width="44" height="5" rx="2.5" fill={theme.accent} fillOpacity="0.85" />
        <rect x="16" y="31" width="70" height="4" rx="2" fill="#CBD5E1" />
        <rect x="16" y="41" width="62" height="4" rx="2" fill="#CBD5E1" />
        <rect x="16" y="51" width="54" height="4" rx="2" fill="#CBD5E1" />
        <rect x="16" y="61" width="66" height="4" rx="2" fill="#E2E8F0" />

        {/* Format seal */}
        <rect x="16" y="77" width="72" height="22" rx="6" fill={theme.accent} />
        <text
          x="52"
          y="92"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11"
          fontWeight="700"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          {fileExt}
        </text>
      </g>
    </svg>
  );
}

export function MarketplaceCoverArtwork({
  materialType,
  fileExt,
  typeLabel,
  discountPct = 0,
  colorIndex = 0,
  customMedia,
}: {
  title?: string;
  materialType?: string | null;
  category?: string | null;
  fileExt: string;
  typeLabel: string;
  discountPct?: number;
  colorIndex?: number;
  customMedia?: ReactNode;
}) {
  const theme = resolveTheme(materialType, colorIndex);

  return (
    <div
      style={
        customMedia
          ? undefined
          : {
              background: `linear-gradient(135deg, ${theme.bgFrom} 0%, ${theme.bgTo} 100%)`,
            }
      }
      className="relative aspect-[16/9] w-full overflow-clip rounded-lg border border-slate-200/70 bg-slate-100"
    >
      {customMedia ?? <MinimalDocumentFallback theme={theme} fileExt={fileExt} />}

      {!customMedia && (
        <>
          <span
            className={`absolute top-2.5 left-2.5 max-w-[62%] truncate rounded-md px-2 py-0.5 text-[10px] @[220px]:text-[10.5px] font-semibold tracking-tight shadow-2xs ${theme.pillBg}`}
          >
            {typeLabel}
          </span>
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-white/95 px-1.5 py-0.5 font-mono text-[9.5px] @[220px]:text-[10px] font-semibold text-slate-800 shadow-2xs">
            <FileText className="h-2.5 w-2.5 text-slate-500" aria-hidden="true" />
            {fileExt}
          </span>
        </>
      )}

      {/* Optional bottom-right discount chip */}
      {discountPct > 0 && (
        <span className="absolute bottom-2 right-2.5 rounded-md bg-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white tabular-nums shadow-2xs">
          -{discountPct}%
        </span>
      )}
    </div>
  );
}
