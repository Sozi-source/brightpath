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

type MotifKind = "business" | "books" | "science" | "health" | "exam" | "research" | "tech";

function resolveMotif(materialType?: string | null, title?: string, category?: string | null): MotifKind {
  const hay = `${title || ""} ${category || ""}`.toLowerCase();
  if (materialType === "past_paper") return "exam";
  if (materialType === "business_plan") return "business";
  if (materialType === "research_project") return "research";
  if (materialType === "technical_project") return "tech";
  if (hay.includes("biochem") || hay.includes("chemistry") || hay.includes("microbio") || hay.includes("lab")) {
    return "science";
  }
  if (hay.includes("health") || hay.includes("nursing") || hay.includes("epidemiology") || hay.includes("diet") || hay.includes("nutrition")) {
    return "health";
  }
  return "books";
}

function resolveTheme(materialType?: string | null, colorIndex = 0): CoverTheme {
  const idx = Math.abs(colorIndex);
  if (materialType === "past_paper") return PAST_PAPER_THEME;
  if (materialType === "research_project") return RESEARCH_THEME;
  if (materialType === "technical_project") return TECHNICAL_THEME;
  if (materialType === "business_plan") return BUSINESS_THEMES[idx % BUSINESS_THEMES.length];
  return NOTES_THEMES[idx % NOTES_THEMES.length];
}

function CoverVectorGraphic({
  motif,
  theme,
  fileExt,
}: {
  motif: MotifKind;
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
      {/* Soft ambient background shapes */}
      <circle cx="256" cy="46" r="68" fill={theme.orb} fillOpacity="0.45" />
      <circle cx="64" cy="152" r="54" fill={theme.orb} fillOpacity="0.35" />

      {/* Left subject emblem */}
      {motif === "business" && (
        <g transform="translate(56, 52)">
          <rect x="0" y="14" width="96" height="76" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="14" y="54" width="14" height="24" rx="3" fill={theme.accentSoft} fillOpacity="0.5" />
          <rect x="34" y="42" width="14" height="36" rx="3" fill={theme.accentSoft} fillOpacity="0.75" />
          <rect x="54" y="30" width="14" height="48" rx="3" fill={theme.accent} />
          <path d="M16 44 L36 32 L56 20 L80 12" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="80" cy="12" r="4.5" fill="#F59E0B" />
        </g>
      )}

      {motif === "books" && (
        <g transform="translate(54, 62)">
          <rect x="4" y="56" width="92" height="20" rx="5" fill={theme.accent} />
          <rect x="12" y="61" width="52" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.35" />
          <rect x="10" y="34" width="84" height="20" rx="5" fill={theme.accentSoft} />
          <rect x="18" y="39" width="44" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.45" />
          <rect x="2" y="12" width="88" height="20" rx="5" fill="#1E293B" />
          <rect x="10" y="17" width="46" height="4" rx="2" fill="#F59E0B" />
        </g>
      )}

      {motif === "health" && (
        <g transform="translate(56, 52)">
          <circle cx="48" cy="48" r="40" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="48" cy="48" r="30" fill={theme.bgFrom} />
          <rect x="42" y="29" width="12" height="38" rx="3" fill={theme.accent} />
          <rect x="29" y="42" width="38" height="12" rx="3" fill={theme.accent} />
          <circle cx="76" cy="24" r="10" fill="#F59E0B" />
          <path d="M72 24 L75 27 L81 21" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {motif === "science" && (
        <g transform="translate(56, 48)">
          <path
            d="M36 16 H56 V38 L78 78 C81 84 77 90 70 90 H22 C15 90 11 84 14 78 L36 38 V16 Z"
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M24 62 H68 L74 75 C76 80 73 84 68 84 H24 C19 84 16 80 18 75 L24 62 Z"
            fill={theme.accent}
            fillOpacity="0.88"
          />
          <rect x="31" y="10" width="30" height="7" rx="3" fill={theme.accentSoft} />
          <circle cx="40" cy="72" r="3" fill="#FFFFFF" fillOpacity="0.7" />
          <circle cx="53" cy="68" r="4" fill="#FFFFFF" fillOpacity="0.55" />
        </g>
      )}

      {motif === "exam" && (
        <g transform="translate(58, 50)">
          <rect x="6" y="8" width="84" height="82" rx="9" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="20" y="22" width="44" height="6" rx="3" fill={theme.accent} fillOpacity="0.25" />
          <rect x="20" y="36" width="56" height="5" rx="2.5" fill="#CBD5E1" />
          <rect x="20" y="49" width="48" height="5" rx="2.5" fill="#CBD5E1" />
          <rect x="20" y="62" width="36" height="5" rx="2.5" fill="#CBD5E1" />
          <circle cx="76" cy="72" r="14" fill={theme.accent} />
          <path d="M70 72 L74 76 L83 67" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {motif === "research" && (
        <g transform="translate(54, 52)">
          <rect x="6" y="10" width="86" height="78" rx="9" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="18" y="24" width="38" height="6" rx="3" fill={theme.accent} />
          <rect x="18" y="38" width="60" height="5" rx="2.5" fill="#CBD5E1" />
          <rect x="18" y="50" width="52" height="5" rx="2.5" fill="#CBD5E1" />
          <circle cx="68" cy="68" r="16" fill={theme.bgFrom} stroke={theme.accent} strokeWidth="3" />
          <path d="M80 80 L90 90" stroke={theme.accent} strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {motif === "tech" && (
        <g transform="translate(52, 54)">
          <rect x="10" y="12" width="82" height="54" rx="7" fill="#1E293B" />
          <rect x="16" y="18" width="70" height="42" rx="4" fill="#FFFFFF" />
          <rect x="24" y="26" width="34" height="5" rx="2.5" fill={theme.accent} />
          <rect x="24" y="36" width="52" height="4" rx="2" fill="#CBD5E1" />
          <rect x="24" y="45" width="40" height="4" rx="2" fill="#CBD5E1" />
          <path d="M2 70 H100 L94 79 H8 L2 70 Z" fill="#64748B" />
        </g>
      )}

      {/* Right clean floating document card */}
      <g transform="translate(174, 42)">
        <rect x="6" y="8" width="84" height="104" rx="10" fill="#CBD5E1" fillOpacity="0.35" />
        <rect x="0" y="0" width="84" height="104" rx="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
        <path d="M58 0 H74 C79.5 0 84 4.5 84 10 V26 L58 0 Z" fill={theme.bgTo} />
        <rect x="14" y="20" width="34" height="5" rx="2.5" fill="#94A3B8" fillOpacity="0.55" />
        <rect x="14" y="32" width="56" height="4" rx="2" fill="#CBD5E1" />
        <rect x="14" y="42" width="50" height="4" rx="2" fill="#CBD5E1" />
        <rect x="14" y="52" width="42" height="4" rx="2" fill="#CBD5E1" />
        <rect x="14" y="68" width="56" height="22" rx="6" fill={theme.accent} />
        <text
          x="42"
          y="83"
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
  title,
  materialType,
  category,
  fileExt,
  typeLabel,
  discountPct = 0,
  colorIndex = 0,
  customMedia,
}: {
  title: string;
  materialType?: string | null;
  category?: string | null;
  fileExt: string;
  typeLabel: string;
  discountPct?: number;
  colorIndex?: number;
  customMedia?: ReactNode;
}) {
  const theme = resolveTheme(materialType, colorIndex);
  const motif = resolveMotif(materialType, title, category);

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
      {customMedia ?? <CoverVectorGraphic motif={motif} theme={theme} fileExt={fileExt} />}

      {/* Top-left resource type badge */}
      <span
        className={`absolute top-2.5 left-2.5 max-w-[62%] truncate rounded-md px-2 py-0.5 text-[10px] @[220px]:text-[10.5px] font-semibold tracking-tight shadow-2xs ${theme.pillBg}`}
      >
        {typeLabel}
      </span>

      {/* Top-right file format pill */}
      <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-white/95 px-1.5 py-0.5 font-mono text-[9.5px] @[220px]:text-[10px] font-semibold text-slate-800 shadow-2xs">
        <FileText className="h-2.5 w-2.5 text-slate-500" aria-hidden="true" />
        {fileExt}
      </span>

      {/* Optional bottom-right discount chip */}
      {discountPct > 0 && (
        <span className="absolute bottom-2 right-2.5 rounded-md bg-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white tabular-nums shadow-2xs">
          -{discountPct}%
        </span>
      )}
    </div>
  );
}
