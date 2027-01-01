"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookMarked,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Eye,
  EyeOff,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  List,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  PanelLeft,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Sun,
  Target,
  Type,
  Volume2,
  X,
  ZoomIn,
} from "lucide-react";
import { ReadPassButtons } from "@/components/payments/ReadPassButtons";
import { useStudySpeech } from "@/components/reader/useStudySpeech";
import {
  useReadingWorkspace,
  type ReaderSurfaceTheme,
} from "@/components/reader/ProductReadingWorkspace";
import type {
  CalloutVariant,
  ReaderBlock,
  ReaderInlineSpan,
  ReaderSection,
  StructuredStudyDocument,
} from "@/lib/billing/docxReaderHtml";

export interface ReaderProgressSnapshot {
  synced?: boolean;
  lastSectionIndex?: number;
  visitedSections?: number[];
  bookmarkedSections?: number[];
}

interface WebStudyReaderProps {
  projectId: string;
  title: string;
  previewMode?: boolean;
  fullViewport?: boolean;
  priceKes?: number;
  singleNoteKes?: number;
  fullNotesKes?: number;
  durationHours?: number;
  hasAccount?: boolean;
  reviewToken?: string | null;
  coverImageUrl?: string | null;
  initialDoc?: StructuredStudyDocument | null;
  initialProgress?: ReaderProgressSnapshot | null;
}

type FontScale = "sm" | "md" | "lg";
type FontStyleChoice = "study" | "serif" | "sans";
type TopicFilter = "all" | "saved";

const FONT_STYLE_KEY = "bp_reader_font_style";
const FONT_SCALE_KEY = "bp_reader_font_scale";
const READER_THEME_KEY = "bp_reader_theme";

function stripTopicPrefix(rawTitle: string): string {
  return rawTitle.replace(/^topic\s+\d+\s*(?:[:.\-–—]\s*)?/i, "").trim() || rawTitle;
}

interface SearchHit {
  key: string;
  sectionIndex: number;
  sectionTitle: string;
  blockIndex: number;
  subheading?: string;
  snippet: string;
}

function normalizeQueryTokens(query: string): string[] {
  return Array.from(
    new Set(
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length >= 1)
    )
  );
}

function blockPlainText(block: ReaderBlock): string {
  if (block.kind === "heading") return block.text;
  if (block.kind === "paragraph" || block.kind === "answer") {
    return block.spans.map((s) => s.text).join("");
  }
  if (block.kind === "objectives") {
    return [block.label, block.lead || "", ...block.items].join(" ");
  }
  if (block.kind === "callout") {
    const body =
      block.lines && block.lines.length > 0
        ? block.lines.map((line) => line.map((s) => s.text).join("")).join(" ")
        : block.spans.map((s) => s.text).join("");
    return `${block.label} ${body}`.trim();
  }
  if (block.kind === "list") {
    return block.items.map((row) => row.map((s) => s.text).join("")).join(" ");
  }
  if (block.kind === "table") {
    return [...block.headers, ...block.rows.flat()].join(" ");
  }
  return block.alt;
}

function textMatchesTokens(text: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const lower = text.toLowerCase();
  return tokens.every((tok) => lower.includes(tok));
}

function buildExcerptSnippet(rawText: string, tokens: string[]): string {
  const clean = rawText.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= 135) return clean;
  const lower = clean.toLowerCase();
  let firstIdx = -1;
  for (const tok of tokens) {
    const idx = lower.indexOf(tok);
    if (idx >= 0 && (firstIdx < 0 || idx < firstIdx)) {
      firstIdx = idx;
    }
  }
  if (firstIdx < 0) return `${clean.slice(0, 132)}...`;
  const start = Math.max(0, firstIdx - 42);
  const end = Math.min(clean.length, start + 135);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < clean.length ? "..." : "";
  return `${prefix}${clean.slice(start, end).trim()}${suffix}`;
}

function sectionMatchesTokens(section: ReaderSection, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const joined = [
    section.title,
    ...section.blocks.map((b) => blockPlainText(b)),
  ].join(" ");
  return textMatchesTokens(joined, tokens);
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const tokens = useMemo(() => {
    const raw = normalizeQueryTokens(query);
    return raw.filter((t) => t.length >= 2 || raw.length === 1);
  }, [query]);

  if (tokens.length === 0) return <>{text}</>;
  const sorted = [...tokens].sort((a, b) => b.length - a.length);
  const escaped = sorted.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const tokenSet = new Set(tokens);
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        tokenSet.has(part.toLowerCase()) ? (
          <mark key={i} className="rounded px-0.5">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

function RenderSpans({
  spans,
  query,
  isDark,
}: {
  spans: ReaderInlineSpan[];
  query: string;
  isDark: boolean;
}) {
  return (
    <>
      {spans.map((span, idx) => {
        const lines = span.text.split("\n");
        const content = lines.map((line, lineIdx) => (
          <span key={lineIdx}>
            {lineIdx > 0 && <br />}
            <HighlightText text={line} query={query} />
          </span>
        ));
        if (span.bold && span.italic) {
          return (
            <strong
              key={idx}
              className={`font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
            >
              <em>{content}</em>
            </strong>
          );
        }
        if (span.bold) {
          return (
            <strong
              key={idx}
              className={`font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
            >
              {content}
            </strong>
          );
        }
        if (span.italic) {
          return <em key={idx}>{content}</em>;
        }
        return <span key={idx}>{content}</span>;
      })}
    </>
  );
}

const CALLOUT_STYLES: Record<
  CalloutVariant,
  {
    lightWrap: string;
    darkWrap: string;
    lightLabel: string;
    darkLabel: string;
    Icon: typeof Lightbulb;
  }
> = {
  definition: {
    lightWrap: "border-indigo-500 bg-indigo-50/70 border-slate-200/80",
    darkWrap: "border-l-indigo-400 bg-indigo-950/35 border-[#2b3750]",
    lightLabel: "text-indigo-800",
    darkLabel: "text-indigo-300",
    Icon: BookMarked,
  },
  tip: {
    lightWrap: "border-amber-500 bg-amber-50/70 border-slate-200/80",
    darkWrap: "border-l-amber-400 bg-amber-950/30 border-[#3d3320]",
    lightLabel: "text-amber-800",
    darkLabel: "text-amber-300",
    Icon: Lightbulb,
  },
  example: {
    lightWrap: "border-blue-500 bg-blue-50/70 border-slate-200/80",
    darkWrap: "border-l-blue-400 bg-blue-950/35 border-[#253752]",
    lightLabel: "text-blue-800",
    darkLabel: "text-blue-300",
    Icon: FlaskConical,
  },
  activity: {
    lightWrap: "border-emerald-500 bg-emerald-50/70 border-slate-200/80",
    darkWrap: "border-l-emerald-400 bg-emerald-950/30 border-[#223d34]",
    lightLabel: "text-emerald-800",
    darkLabel: "text-emerald-300",
    Icon: ClipboardList,
  },
  objectives: {
    lightWrap: "border-[#092B68] bg-blue-50/60 border-slate-200/80",
    darkWrap: "border-l-blue-400 bg-slate-800/70 border-[#2a384f]",
    lightLabel: "text-[#092B68]",
    darkLabel: "text-blue-300",
    Icon: Target,
  },
  review: {
    lightWrap: "border-amber-500 bg-amber-50/60 border-slate-200/80",
    darkWrap: "border-l-amber-400 bg-amber-950/25 border-[#3d3320]",
    lightLabel: "text-amber-800",
    darkLabel: "text-amber-300",
    Icon: HelpCircle,
  },
};

function ConceptualFrameworkCard({
  src,
  alt,
  isDark,
  isWarm,
  onOpenZoom,
}: {
  src: string;
  alt: string;
  isDark: boolean;
  isWarm: boolean;
  onOpenZoom: () => void;
}) {
  const [viewMode, setViewMode] = useState<"responsive" | "image">("responsive");
  const svgSeed = useId().replace(/:/g, "");

  const cardSurface = isDark
    ? "border-[#2a384f] bg-[#141c2b] text-slate-100"
    : isWarm
    ? "border-[#d8c9aa] bg-[#fcf8ee] text-stone-900"
    : "border-slate-300 bg-white text-slate-900";
  const headerBar = isDark
    ? "border-[#263244] bg-[#101622]"
    : isWarm
    ? "border-[#e2d6bc] bg-[#f4ecda]"
    : "border-slate-200 bg-slate-50";
  const toggleBg = isDark
    ? "border-slate-700 bg-slate-900"
    : isWarm
    ? "border-[#d8c9aa] bg-[#efe5cf]"
    : "border-slate-200 bg-slate-100";
  const activeTab = isDark
    ? "bg-slate-700 text-white font-semibold"
    : "bg-white text-slate-900 font-semibold shadow-2xs";
  const idleTab = isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900";

  return (
    <figure
      className={`my-5 -mx-1 sm:mx-auto w-[calc(100%+0.5rem)] sm:w-full sm:max-w-[580px] md:max-w-[700px] lg:max-w-[840px] overflow-hidden rounded-xl border-2 shadow-xs ${cardSurface}`}
    >
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${headerBar}`}>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            UNICEF Causal Model
          </div>
          <div className="truncate text-xs font-semibold sm:text-sm">
            Conceptual Framework of Malnutrition
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className={`inline-flex rounded-lg border p-0.5 text-[11px] ${toggleBg}`}>
            <button
              type="button"
              onClick={() => setViewMode("responsive")}
              className={`rounded-md px-2 py-0.5 cursor-pointer ${viewMode === "responsive" ? activeTab : idleTab}`}
            >
              Adaptive
            </button>
            <button
              type="button"
              onClick={() => setViewMode("image")}
              className={`rounded-md px-2 py-0.5 cursor-pointer ${viewMode === "image" ? activeTab : idleTab}`}
            >
              Diagram
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenZoom}
            aria-label="Zoom conceptual framework diagram"
            title="Open fullscreen zoom view"
            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium cursor-pointer ${
              isDark
                ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Maximize2 className="h-3 w-3" />
            <span className="hidden sm:inline">Zoom</span>
          </button>
        </div>
      </div>

      {viewMode === "image" ? (
        <div className="bg-white p-2 sm:p-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            onClick={onOpenZoom}
            className="mx-auto w-full h-auto max-h-[76vh] sm:max-h-[520px] lg:max-h-[620px] rounded-lg object-contain cursor-zoom-in"
          />
        </div>
      ) : (
        <div className="p-2.5 sm:p-4 md:p-5 space-y-2.5 sm:space-y-3 text-left">
          {/* Tier 1: Manifestation */}
          <div
            className={`rounded-xl border-2 p-3 sm:p-3.5 text-center ${
              isDark
                ? "border-rose-500/70 bg-rose-950/45"
                : "border-rose-600 bg-rose-50"
            }`}
          >
            <span className="inline-block rounded-md bg-rose-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              Tier 1 · Outcome
            </span>
            <h4
              className={`mt-1.5 text-sm sm:text-base lg:text-lg font-semibold tracking-tight ${
                isDark ? "text-rose-200" : "text-rose-900"
              }`}
            >
              Malnutrition, Morbidity &amp; Mortality
            </h4>
            <p className={`mt-0.5 text-xs sm:text-[13px] ${isDark ? "text-rose-100/90" : "text-slate-800"}`}>
              Wasting, stunting, underweight &amp; micronutrient deficiencies
            </p>
          </div>

          {/* Connector: Immediate Causes -> Manifestation (+ Care <-> Malnutrition cycle) */}
          <div className="my-0.5">
            <svg
              viewBox="0 0 600 44"
              className="hidden sm:block h-11 w-full"
              aria-hidden="true"
            >
              <defs>
                <marker id={`${svgSeed}-up-rose`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 1 1 L 9 5 L 1 9 z" fill={isDark ? "#fda4af" : "#be123c"} />
                </marker>
                <marker id={`${svgSeed}-down-rose`} viewBox="0 0 10 10" refX="2" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 9 1 L 1 5 L 9 9 z" fill={isDark ? "#fda4af" : "#be123c"} />
                </marker>
              </defs>
              {/* Dietary Intake -> Malnutrition */}
              <line x1="135" y1="40" x2="255" y2="6" stroke={isDark ? "#fda4af" : "#be123c"} strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-rose)`} />
              {/* Malnutrition <-> Care (central vertical bidirectional link) */}
              <line x1="300" y1="40" x2="300" y2="6" stroke={isDark ? "#fda4af" : "#be123c"} strokeWidth="2.4" strokeLinecap="round" markerStart={`url(#${svgSeed}-down-rose)`} markerEnd={`url(#${svgSeed}-up-rose)`} />
              {/* Infectious Disease -> Malnutrition */}
              <line x1="465" y1="40" x2="345" y2="6" stroke={isDark ? "#fda4af" : "#be123c"} strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-rose)`} />
            </svg>
            <div className="flex sm:hidden items-center justify-center gap-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
              <span>↗ Intake</span>
              <span>·</span>
              <span>↕ Care</span>
              <span>·</span>
              <span>↖ Disease</span>
            </div>
          </div>

          {/* Tier 2: Immediate Causes */}
          <div className="space-y-1.5">
            <div className="inline-block rounded-md bg-amber-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              Tier 2 · Immediate Causes (Individual)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch gap-2">
              <div
                className={`rounded-xl border-2 p-3 ${
                  isDark ? "border-amber-500/60 bg-amber-950/35" : "border-amber-600 bg-amber-50"
                }`}
              >
                <div className={`text-sm font-semibold ${isDark ? "text-amber-200" : "text-amber-900"}`}>
                  Inadequate Dietary Intake
                </div>
                <p className={`mt-1 text-xs sm:text-[13px] leading-snug ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  Insufficient energy, protein, micronutrients &amp; low meal frequency
                </p>
              </div>

              <div className="flex flex-col items-center justify-center gap-1 py-0.5 sm:px-2">
                <svg viewBox="0 0 88 26" className="hidden sm:block h-6 w-20" aria-hidden="true">
                  <defs>
                    <marker id={`${svgSeed}-cycle`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">
                      <path d="M 1 1 L 9 5 L 1 9 z" fill={isDark ? "#fcd34d" : "#b45309"} />
                    </marker>
                  </defs>
                  {/* Vertical pass-through indicator between Care & Malnutrition */}
                  <line x1="44" y1="25" x2="44" y2="1" stroke={isDark ? "#475569" : "#cbd5e1"} strokeWidth="2" strokeDasharray="3 2" />
                  {/* Top: Disease -> Intake (left-pointing) */}
                  <line x1="80" y1="8" x2="8" y2="8" stroke={isDark ? "#fcd34d" : "#b45309"} strokeWidth="2.2" strokeLinecap="round" markerEnd={`url(#${svgSeed}-cycle)`} />
                  {/* Bottom: Intake -> Disease (right-pointing) */}
                  <line x1="8" y1="18" x2="80" y2="18" stroke={isDark ? "#fcd34d" : "#b45309"} strokeWidth="2.2" strokeLinecap="round" markerEnd={`url(#${svgSeed}-cycle)`} />
                </svg>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    isDark
                      ? "border-amber-500/60 bg-amber-950/60 text-amber-200"
                      : "border-amber-600 bg-white text-amber-900"
                  }`}
                >
                  <span className="sm:hidden">↕</span> Synergistic Cycle
                </span>
              </div>

              <div
                className={`rounded-xl border-2 p-3 ${
                  isDark ? "border-amber-500/60 bg-amber-950/35" : "border-amber-600 bg-amber-50"
                }`}
              >
                <div className={`text-sm font-semibold ${isDark ? "text-amber-200" : "text-amber-900"}`}>
                  Infectious Disease
                </div>
                <p className={`mt-1 text-xs sm:text-[13px] leading-snug ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  Diarrhoea, malaria, measles, ARI &amp; intestinal parasites
                </p>
              </div>
            </div>
          </div>

          {/* Connector: Underlying Causes -> Immediate Causes */}
          <div className="my-0.5">
            <svg
              viewBox="0 0 600 46"
              className="hidden sm:block h-11 w-full"
              aria-hidden="true"
            >
              <defs>
                <marker id={`${svgSeed}-up-blue`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 1 1 L 9 5 L 1 9 z" fill={isDark ? "#93c5fd" : "#092B68"} />
                </marker>
                <marker id={`${svgSeed}-up-care`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 1 1 L 9 5 L 1 9 z" fill={isDark ? "#fda4af" : "#be123c"} />
                </marker>
                <marker id={`${svgSeed}-down-care`} viewBox="0 0 10 10" refX="2" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 9 1 L 1 5 L 9 9 z" fill={isDark ? "#fda4af" : "#be123c"} />
                </marker>
              </defs>
              {/* Food Security -> Inadequate Dietary Intake */}
              <line x1="100" y1="42" x2="120" y2="6" stroke={isDark ? "#93c5fd" : "#092B68"} strokeWidth="2.3" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-blue)`} />
              {/* Inadequate Care -> Inadequate Dietary Intake */}
              <line x1="278" y1="42" x2="155" y2="6" stroke={isDark ? "#93c5fd" : "#092B68"} strokeWidth="2.3" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-blue)`} />
              {/* Inadequate Care <-> Malnutrition direct vertical continuation */}
              <line x1="300" y1="41" x2="300" y2="5" stroke={isDark ? "#fda4af" : "#be123c"} strokeWidth="2.2" strokeLinecap="round" markerStart={`url(#${svgSeed}-down-care)`} markerEnd={`url(#${svgSeed}-up-care)`} />
              {/* Inadequate Care -> Infectious Disease */}
              <line x1="322" y1="42" x2="445" y2="6" stroke={isDark ? "#93c5fd" : "#092B68"} strokeWidth="2.3" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-blue)`} />
              {/* Health & Environment -> Infectious Disease */}
              <line x1="500" y1="42" x2="480" y2="6" stroke={isDark ? "#93c5fd" : "#092B68"} strokeWidth="2.3" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-blue)`} />
            </svg>
            <div className="flex sm:hidden flex-wrap items-center justify-center gap-x-2 gap-y-0.5 py-0.5 text-[10.5px] font-semibold text-[#092B68] dark:text-blue-300">
              <span>Food ↑ Intake</span>
              <span>·</span>
              <span>Care ↗ Intake &amp; Disease</span>
              <span>·</span>
              <span>WASH ↑ Disease</span>
            </div>
          </div>

          {/* Tier 3: Underlying Causes */}
          <div className="space-y-1.5">
            <div className="inline-block rounded-md bg-[#092B68] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              Tier 3 · Underlying Causes (Household &amp; Community)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <div
                className={`rounded-xl border-2 p-3 ${
                  isDark ? "border-blue-500/60 bg-blue-950/35" : "border-[#092B68] bg-blue-50/90"
                }`}
              >
                <div className={`text-[13.5px] font-semibold ${isDark ? "text-blue-200" : "text-[#092B68]"}`}>
                  Household Food Insecurity
                </div>
                <p className={`mt-1 text-xs sm:text-[13px] leading-snug ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  Low production, poverty, poor access &amp; food-price shocks
                </p>
              </div>

              <div
                className={`rounded-xl border-2 p-3 ${
                  isDark ? "border-blue-500/60 bg-blue-950/35" : "border-[#092B68] bg-blue-50/90"
                }`}
              >
                <div className={`text-[13.5px] font-semibold ${isDark ? "text-blue-200" : "text-[#092B68]"}`}>
                  Inadequate Care &amp; Feeding
                </div>
                <p className={`mt-1 text-xs sm:text-[13px] leading-snug ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  Suboptimal breastfeeding, weaning, hygiene &amp; caregiver workload
                </p>
              </div>

              <div
                className={`rounded-xl border-2 p-3 ${
                  isDark ? "border-blue-500/60 bg-blue-950/35" : "border-[#092B68] bg-blue-50/90"
                }`}
              >
                <div className={`text-[13.5px] font-semibold ${isDark ? "text-blue-200" : "text-[#092B68]"}`}>
                  Poor Health &amp; Environment
                </div>
                <p className={`mt-1 text-xs sm:text-[13px] leading-snug ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  Unsafe water, poor sanitation (WASH) &amp; weak clinic access
                </p>
              </div>
            </div>
          </div>

          {/* Connector: Basic Causes -> Underlying Causes */}
          <div className="my-0.5">
            <svg
              viewBox="0 0 600 48"
              className="hidden sm:block h-12 w-full"
              aria-hidden="true"
            >
              <defs>
                <marker id={`${svgSeed}-up-slate`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 1 1 L 9 5 L 1 9 z" fill={isDark ? "#cbd5e1" : "#475569"} />
                </marker>
              </defs>
              {/* Basic Causes -> Household Food Security */}
              <line x1="175" y1="44" x2="105" y2="6" stroke={isDark ? "#cbd5e1" : "#475569"} strokeWidth="2.3" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-slate)`} />
              {/* Basic Causes -> Inadequate Care & Feeding (via Inadequate Education) */}
              <line x1="300" y1="44" x2="300" y2="6" stroke={isDark ? "#cbd5e1" : "#475569"} strokeWidth="2.3" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-slate)`} />
              <rect
                x="232"
                y="17"
                width="136"
                height="16"
                rx="5"
                fill={isDark ? "#1e293b" : isWarm ? "#f4ecda" : "#f8fafc"}
                stroke={isDark ? "#475569" : "#cbd5e1"}
                strokeWidth="1"
              />
              <text
                x="300"
                y="28"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fill={isDark ? "#e2e8f0" : "#334155"}
              >
                Inadequate Education
              </text>
              {/* Basic Causes -> Poor Health & Environment */}
              <line x1="425" y1="44" x2="495" y2="6" stroke={isDark ? "#cbd5e1" : "#475569"} strokeWidth="2.3" strokeLinecap="round" markerEnd={`url(#${svgSeed}-up-slate)`} />
            </svg>
            <div className="flex sm:hidden items-center justify-center gap-1.5 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
              <span>↖ Food</span>
              <span>·</span>
              <span>↑ Care (Education)</span>
              <span>·</span>
              <span>↗ Health</span>
            </div>
          </div>

          {/* Tier 4: Basic Causes */}
          <div className="space-y-1.5">
            <div className="inline-block rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              Tier 4 · Basic Causes (Societal &amp; Structural)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div
                className={`rounded-xl border-2 p-3 ${
                  isDark ? "border-slate-600 bg-slate-800/70" : "border-slate-500 bg-slate-100"
                }`}
              >
                <div className="text-[13.5px] font-semibold">
                  Resource Control &amp; Education
                </div>
                <p className={`mt-1 text-xs sm:text-[13px] leading-snug ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                  Human, economic &amp; organizational control, literacy &amp; governance
                </p>
              </div>
              <div
                className={`rounded-xl border-2 p-3 ${
                  isDark ? "border-slate-600 bg-slate-800/90" : "border-slate-600 bg-slate-200/80"
                }`}
              >
                <div className="text-[13.5px] font-semibold">
                  Potential Resources &amp; Context
                </div>
                <p className={`mt-1 text-xs sm:text-[13px] leading-snug ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                  Political, economic, market, cultural norms &amp; climate shocks
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {alt && alt !== "Diagram" && (
        <figcaption
          className={`border-t px-3 py-2 text-xs italic ${
            isDark ? "border-[#263244] text-slate-300" : "border-slate-200 text-slate-600"
          }`}
        >
          {alt}
        </figcaption>
      )}
    </figure>
  );
}

function AnswerRevealBlock({
  label,
  spans,
  query,
  isDark,
}: {
  label: string;
  spans: ReaderInlineSpan[];
  query: string;
  isDark: boolean;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div
      className={`my-4 rounded-xl border p-4 ${
        isDark
          ? "border-[#263244] bg-[#1b2230]"
          : "border-slate-200 bg-slate-50/80"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-semibold uppercase tracking-wider ${
            isDark ? "text-slate-300" : "text-slate-600"
          }`}
        >
          {label}
        </span>
        <button
          type="button"
          onClick={() => setRevealed((r) => !r)}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
            isDark
              ? "border-slate-600 bg-slate-800 text-indigo-300 hover:bg-slate-700"
              : "border-slate-200 bg-white text-indigo-700 hover:bg-indigo-50"
          }`}
        >
          {revealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          <span>{revealed ? "Hide answer" : "Tap to reveal"}</span>
        </button>
      </div>
      {revealed && (
        <div
          className={`mt-2.5 border-t pt-2.5 ${
            isDark
              ? "border-slate-700 text-slate-200"
              : "border-slate-200/80 text-slate-800"
          }`}
        >
          <RenderSpans spans={spans} query={query} isDark={isDark} />
        </div>
      )}
    </div>
  );
}

export function WebStudyReader({
  projectId,
  title,
  previewMode = false,
  fullViewport = false,
  priceKes,
  singleNoteKes,
  fullNotesKes,
  durationHours = 24,
  hasAccount = false,
  reviewToken = null,
  coverImageUrl = null,
  initialDoc = null,
  initialProgress = null,
}: WebStudyReaderProps) {
  const workspace = useReadingWorkspace();
  const [doc, setDoc] = useState<StructuredStudyDocument | null>(initialDoc);
  const [error, setError] = useState<string | null>(null);
  // pageIdx: 0 = Cover Page, 1..sections.length = Topics 0..sections.length-1
  const [pageIdx, setPageIdx] = useState(0);
  const [resumeTopicIdx, setResumeTopicIdx] = useState<number | null>(null);
  const [visited, setVisited] = useState<number[]>([]);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [topicFilter, setTopicFilter] = useState<TopicFilter>("all");
  const [query, setQuery] = useState("");
  const [searchPanelOpen, setSearchPanelOpen] = useState(false);
  const [activeHitIdx, setActiveHitIdx] = useState(0);
  const [activeBlockKey, setActiveBlockKey] = useState<string | null>(null);
  const [pendingScrollKey, setPendingScrollKey] = useState<{
    key: string;
    seq: number;
  } | null>(null);
  const [topicMenuOpen, setTopicMenuOpen] = useState(false);
  const [desktopRailOpen, setDesktopRailOpen] = useState(true);
  const [fontScale, setFontScaleState] = useState<FontScale>("md");
  const [fontStyle, setFontStyleState] = useState<FontStyleChoice>("study");
  const [localTheme, setLocalTheme] = useState<ReaderSurfaceTheme>("white");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [appearanceMenuOpen, setAppearanceMenuOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [sampleEndModalOpen, setSampleEndModalOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState<1 | 1.5 | 2>(1);

  const theme = workspace ? workspace.readerTheme : localTheme;
  const setTheme = useCallback(
    (next: ReaderSurfaceTheme) => {
      if (workspace) {
        workspace.setReaderTheme(next);
      } else {
        setLocalTheme(next);
        try {
          window.localStorage.setItem(READER_THEME_KEY, next);
        } catch {
          // Ignore storage failures
        }
      }
    },
    [workspace]
  );

  const isDark = theme === "dark";
  const isWarm = theme === "warm";

  const scrollPaneRef = useRef<HTMLDivElement>(null);
  const sampleModalRef = useRef<HTMLDialogElement>(null);
  const lightboxModalRef = useRef<HTMLDialogElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const topicMenuRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const appearanceWrapRef = useRef<HTMLDivElement>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingAutoPlaySectionIdRef = useRef<string | null>(null);

  const storageKey = previewMode ? `bp_web_preview_${projectId}` : `bp_web_reader_${projectId}`;

  // Hydrate saved student font style & scale preferences cleanly
  useEffect(() => {
    let cancelled = false;
    try {
      const savedStyle = window.localStorage.getItem(FONT_STYLE_KEY);
      const savedScale = window.localStorage.getItem(FONT_SCALE_KEY);
      const savedTheme = window.localStorage.getItem(READER_THEME_KEY);
      queueMicrotask(() => {
        if (cancelled) return;
        if (savedStyle === "study" || savedStyle === "serif" || savedStyle === "sans") {
          setFontStyleState(savedStyle);
        }
        if (savedScale === "sm" || savedScale === "md" || savedScale === "lg") {
          setFontScaleState(savedScale);
        }
        if (!workspace && (savedTheme === "white" || savedTheme === "warm" || savedTheme === "dark")) {
          setLocalTheme(savedTheme);
        }
      });
    } catch {
      // Ignore storage failures
    }
    return () => {
      cancelled = true;
    };
  }, [workspace]);

  const setFontStyle = useCallback((next: FontStyleChoice) => {
    setFontStyleState(next);
    try {
      window.localStorage.setItem(FONT_STYLE_KEY, next);
    } catch {
      // Ignore storage error
    }
  }, []);

  const setFontScale = useCallback((next: FontScale) => {
    setFontScaleState(next);
    try {
      window.localStorage.setItem(FONT_SCALE_KEY, next);
    } catch {
      // Ignore storage error
    }
  }, []);

  const persistState = useCallback(
    (idx: number, nextVisited: number[], nextBookmarks: number[]) => {
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ idx, visited: nextVisited, bookmarks: nextBookmarks })
        );
      } catch {
        // Ignore storage error
      }

      if (previewMode) return;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        fetch(`/api/projects/${projectId}/progress`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lastSectionIndex: idx,
            visitedSections: nextVisited,
            bookmarkedSections: nextBookmarks,
          }),
        }).catch(() => {});
      }, 450);
    },
    [previewMode, projectId, storageKey]
  );

  useEffect(() => {
    let cancelled = false;

    const applyLoadedDoc = async (
      loaded: StructuredStudyDocument,
      preloadedProgress?: ReaderProgressSnapshot | null
    ) => {
      if (cancelled) return;
      setDoc(loaded);

      let localIdx = 0;
      let localVisited: number[] = [0];
      let localBookmarks: number[] = [];
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const saved = JSON.parse(raw) as {
            idx?: number;
            visited?: number[];
            bookmarks?: number[];
          };
          if (typeof saved.idx === "number" && saved.idx >= 0 && saved.idx < loaded.sections.length) {
            localIdx = saved.idx;
          }
          if (Array.isArray(saved.visited)) localVisited = saved.visited;
          if (Array.isArray(saved.bookmarks)) localBookmarks = saved.bookmarks;
        }
      } catch {
        // Ignore storage error
      }

      if (preloadedProgress?.synced) {
        if (
          typeof preloadedProgress.lastSectionIndex === "number" &&
          preloadedProgress.lastSectionIndex >= 0 &&
          preloadedProgress.lastSectionIndex < loaded.sections.length
        ) {
          localIdx = preloadedProgress.lastSectionIndex;
        }
        if (Array.isArray(preloadedProgress.visitedSections) && preloadedProgress.visitedSections.length > 0) {
          localVisited = Array.from(new Set([...localVisited, ...preloadedProgress.visitedSections]));
        }
        if (Array.isArray(preloadedProgress.bookmarkedSections)) {
          localBookmarks = Array.from(
            new Set([...localBookmarks, ...preloadedProgress.bookmarkedSections])
          );
        }
      }

      if (cancelled) return;
      if (localIdx > 0 && !loaded.sections[localIdx]?.locked) {
        setResumeTopicIdx(localIdx);
        setPageIdx(localIdx + 1);
      } else {
        setResumeTopicIdx(null);
        setPageIdx(0);
      }
      setVisited(localVisited);
      setBookmarks(localBookmarks);
    };

    if (initialDoc) {
      queueMicrotask(() => {
        void applyLoadedDoc(initialDoc, initialProgress);
      });
      return () => {
        cancelled = true;
        if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      };
    }

    const reviewSuffix = reviewToken ? `&review=${encodeURIComponent(reviewToken)}` : "";
    const endpoint = previewMode
      ? `/api/projects/${projectId}/preview?format=json${reviewSuffix}`
      : `/api/projects/${projectId}/read?format=json${reviewSuffix}`;

    const docPromise = fetch(endpoint, {
      headers: { "x-brightpath-viewer": "1" },
      cache: "no-store",
    }).then(async (res) => {
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Unable to open reader.");
      }
      return (await res.json()) as StructuredStudyDocument;
    });

    const progressPromise: Promise<ReaderProgressSnapshot | null> = !previewMode
      ? fetch(`/api/projects/${projectId}/progress`, { cache: "no-store" })
          .then(async (res) => (res.ok ? ((await res.json()) as ReaderProgressSnapshot) : null))
          .catch(() => null)
      : Promise.resolve(null);

    Promise.all([docPromise, progressPromise])
      .then(([loaded, remote]) => applyLoadedDoc(loaded, remote))
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load resource.");
        }
      });

    return () => {
      cancelled = true;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [initialDoc, initialProgress, previewMode, projectId, storageKey]);

  const sections = useMemo(() => doc?.sections ?? [], [doc]);
  const totalPages = sections.length + 1;
  const activeTopicIdx = pageIdx > 0 ? pageIdx - 1 : -1;

  const selectPage = useCallback(
    (nextPageIdx: number, opts?: { skipScrollTop?: boolean; fromNavigation?: boolean }) => {
      const clamped = Math.max(0, Math.min(sections.length, nextPageIdx));
      setPageIdx(clamped);
      setDrawerOpen(false);
      setTopicMenuOpen(false);
      if (clamped > 0) {
        if (opts?.fromNavigation !== false && workspace && !workspace.isReadingMode) {
          workspace.enterReadingMode();
        }
        const topicIdx = clamped - 1;
        if (previewMode && sections[topicIdx]?.locked) {
          setSampleEndModalOpen(true);
        } else {
          setResumeTopicIdx(topicIdx);
          setVisited((prev) => {
            const next = prev.includes(topicIdx) ? prev : [...prev, topicIdx];
            persistState(topicIdx, next, bookmarks);
            return next;
          });
        }
      }
      if (!opts?.skipScrollTop) {
        scrollPaneRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [bookmarks, persistState, previewMode, sections, workspace]
  );

  useEffect(() => {
    const dialog = sampleModalRef.current;
    if (!dialog) return;
    if (sampleEndModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!sampleEndModalOpen && dialog.open) {
      dialog.close();
    }
  }, [sampleEndModalOpen]);

  useEffect(() => {
    const dialog = lightboxModalRef.current;
    if (!dialog) return;
    if (lightboxImage && !dialog.open) {
      dialog.showModal();
    } else if (!lightboxImage && dialog.open) {
      dialog.close();
    }
  }, [lightboxImage]);

  const openImageLightbox = useCallback((src: string, alt: string) => {
    setLightboxZoom(1);
    setLightboxImage({ src, alt });
  }, []);

  const jumpToBlock = useCallback(
    (sectionIndex: number, blockKey: string) => {
      setActiveBlockKey(blockKey);
      setPendingScrollKey({ key: blockKey, seq: Date.now() });
      selectPage(sectionIndex + 1, { skipScrollTop: true });
    },
    [selectPage]
  );

  useEffect(() => {
    if (!pendingScrollKey) return;
    const { key } = pendingScrollKey;
    const frame = requestAnimationFrame(() => {
      const container = scrollPaneRef.current;
      if (!container) return;
      const target = container.querySelector<HTMLElement>(`[data-block-key="${key}"]`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingScrollKey, pageIdx]);

  // Dismiss dropdowns on outside click
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (topicMenuOpen && topicMenuRef.current && target && !topicMenuRef.current.contains(target)) {
        setTopicMenuOpen(false);
      }
      if (searchPanelOpen && searchWrapRef.current && target && !searchWrapRef.current.contains(target)) {
        setSearchPanelOpen(false);
      }
      if (appearanceMenuOpen && appearanceWrapRef.current && target && !appearanceWrapRef.current.contains(target)) {
        setAppearanceMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [appearanceMenuOpen, searchPanelOpen, topicMenuOpen]);

  const toggleBookmark = (topicIdx: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(topicIdx) ? prev.filter((i) => i !== topicIdx) : [...prev, topicIdx];
      persistState(Math.max(0, activeTopicIdx), visited, next);
      return next;
    });
  };

  const searchTokens = useMemo(() => normalizeQueryTokens(query), [query]);
  const hasActiveSearch = query.trim().length >= 2 && searchTokens.length > 0;

  const searchHits = useMemo<SearchHit[]>(() => {
    if (!hasActiveSearch) return [];
    const hits: SearchHit[] = [];

    for (const sec of sections) {
      if (sec.locked) continue;

      if (textMatchesTokens(sec.title, searchTokens)) {
        hits.push({
          key: `s${sec.index}-title`,
          sectionIndex: sec.index,
          sectionTitle: sec.title,
          blockIndex: -1,
          snippet: sec.title,
        });
      }

      let currentSubheading: string | undefined;
      sec.blocks.forEach((block, bIdx) => {
        if (block.kind === "heading" && block.level === 2) {
          currentSubheading = block.text;
        }
        const plain = blockPlainText(block);
        if (!plain) return;
        if (textMatchesTokens(plain, searchTokens)) {
          hits.push({
            key: `s${sec.index}-b${bIdx}`,
            sectionIndex: sec.index,
            sectionTitle: sec.title,
            blockIndex: bIdx,
            subheading:
              block.kind === "heading" && block.level === 2 ? undefined : currentSubheading,
            snippet: buildExcerptSnippet(plain, searchTokens),
          });
        }
      });
    }

    return hits;
  }, [hasActiveSearch, searchTokens, sections]);

  const safeActiveHitIdx =
    searchHits.length === 0 || activeHitIdx >= searchHits.length ? 0 : activeHitIdx;

  const navigateSearchHit = useCallback(
    (nextIdx: number) => {
      if (searchHits.length === 0) return;
      const wrapped = ((nextIdx % searchHits.length) + searchHits.length) % searchHits.length;
      setActiveHitIdx(wrapped);
      const hit = searchHits[wrapped];
      jumpToBlock(hit.sectionIndex, hit.key);
    },
    [jumpToBlock, searchHits]
  );

  // Keyboard shortcuts: ArrowLeft / ArrowRight for page nav, '/' to focus search
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || sections.length === 0) return;

      if (event.key === "/") {
        event.preventDefault();
        searchInputRef.current?.focus();
        if (hasActiveSearch) setSearchPanelOpen(true);
        return;
      }
      if (event.key === "ArrowRight" && pageIdx < totalPages - 1) {
        selectPage(pageIdx + 1);
      } else if (event.key === "ArrowLeft" && pageIdx > 0) {
        selectPage(pageIdx - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasActiveSearch, pageIdx, sections.length, selectPage, totalPages]);

  const filteredSections = useMemo(
    () =>
      sections.filter((s) => {
        if (topicFilter === "saved" && !bookmarks.includes(s.index)) return false;
        return sectionMatchesTokens(s, searchTokens);
      }),
    [bookmarks, searchTokens, sections, topicFilter]
  );

  const currentSection = activeTopicIdx >= 0 ? sections[activeTopicIdx] || null : null;
  const isCoverPage = pageIdx === 0;
  const [listenBarOpen, setListenBarOpen] = useState(false);

  const handleSectionSpeechComplete = useCallback(() => {
    if (activeTopicIdx < 0) return;
    const nextTopicIdx = activeTopicIdx + 1;
    if (nextTopicIdx >= sections.length) return;
    const nextSec = sections[nextTopicIdx];
    if (!nextSec) return;
    if (previewMode && nextSec.locked) {
      setSampleEndModalOpen(true);
      return;
    }
    pendingAutoPlaySectionIdRef.current = nextSec.id;
    setListenBarOpen(true);
    selectPage(nextTopicIdx + 1);
  }, [activeTopicIdx, previewMode, sections, selectPage]);

  const speech = useStudySpeech(currentSection, {
    onSectionComplete: handleSectionSpeechComplete,
  });

  useEffect(() => {
    if (!currentSection || currentSection.locked) return;
    if (pendingAutoPlaySectionIdRef.current === currentSection.id) {
      pendingAutoPlaySectionIdRef.current = null;
      speech.speakFromStart();
    }
  }, [currentSection, speech]);

  const startReadingFromBlock = useCallback(
    (blockKey: string) => {
      if (!speech.canListen) return;
      setListenBarOpen(true);
      speech.speakFromBlock(blockKey);
    },
    [speech]
  );

  useEffect(() => {
    const key = speech.activeSpokenBlockKey;
    if (!key) return;
    const frame = requestAnimationFrame(() => {
      const container = scrollPaneRef.current;
      if (!container) return;
      const target = container.querySelector<HTMLElement>(`[data-block-key="${key}"]`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [speech.activeSpokenBlockKey]);

  const reviewBlockKey = useMemo(() => {
    if (!currentSection || currentSection.locked) return null;
    for (let bIdx = 0; bIdx < currentSection.blocks.length; bIdx += 1) {
      const block = currentSection.blocks[bIdx];
      if (
        (block.kind === "callout" && block.variant === "review") ||
        (block.kind === "heading" && /review\s+questions/i.test(block.text))
      ) {
        return `s${currentSection.index}-b${bIdx}`;
      }
    }
    return null;
  }, [currentSection]);

  const currentSubheadings = useMemo(() => {
    if (!currentSection || currentSection.locked) return [];
    const list: Array<{ blockIndex: number; key: string; text: string }> = [];
    currentSection.blocks.forEach((block, bIdx) => {
      if (block.kind === "heading" && block.level === 2) {
        const key = `s${currentSection.index}-b${bIdx}`;
        if (key !== reviewBlockKey) {
          list.push({
            blockIndex: bIdx,
            key,
            text: block.text,
          });
        }
      }
    });
    return list;
  }, [currentSection, reviewBlockKey]);

  const textSizeClass =
    fontScale === "sm"
      ? "text-[0.9375rem] leading-[1.7]"
      : fontScale === "lg"
      ? "text-[1.125rem] leading-[1.8]"
      : "text-[1.03125rem] leading-[1.76]";

  const fontFamilyClass =
    fontStyle === "serif"
      ? "font-[family-name:var(--font-reader-serif)]"
      : fontStyle === "study"
      ? "font-[family-name:var(--font-reader-study)]"
      : "font-sans";

  if (error) {
    return (
      <div
        data-reader-theme={theme}
        className="flex min-h-[260px] flex-col items-center justify-center gap-2 p-6 text-center"
      >
        <AlertCircle className="h-6 w-6 text-rose-500" />
        <p className="text-xs font-medium opacity-85">{error}</p>
      </div>
    );
  }

  if (!doc || (!isCoverPage && !currentSection)) {
    return (
      <div
        data-reader-theme={theme}
        className="flex min-h-[340px] flex-col items-center justify-center gap-2.5 p-6 text-xs opacity-75"
      >
        <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
        <span>Preparing interactive study reader...</span>
      </div>
    );
  }

  const total = sections.length;
  const currentPageNumber = pageIdx + 1;
  const progressPct = totalPages > 0 ? Math.round((currentPageNumber / totalPages) * 100) : 100;
  const isBookmarked = currentSection ? bookmarks.includes(currentSection.index) : false;
  const unlockedCount = sections.filter((s) => !s.locked).length;
  const prevPageTitle =
    pageIdx === 1
      ? "Cover Page"
      : pageIdx > 1
      ? stripTopicPrefix(sections[pageIdx - 2]?.title ?? "")
      : null;
  const nextSection = pageIdx < totalPages - 1 ? sections[pageIdx] ?? null : null;
  const nextPageTitle = nextSection ? stripTopicPrefix(nextSection.title) : null;
  const nextSectionLocked = Boolean(nextSection?.locked);

  const heightClass = fullscreen
    ? "fixed inset-0 z-50 flex flex-col"
    : fullViewport || workspace?.isReadingMode
    ? "relative flex h-full min-h-0 flex-1 flex-col"
    : `relative flex ${previewMode ? "h-[580px]" : "h-[680px]"} flex-col`;

  const chromeBorder = isDark
    ? "border-[#263244]"
    : isWarm
    ? "border-[#e2d6bc]"
    : "border-slate-200";
  const chromeBg = isDark
    ? "bg-[#0f141d] text-slate-100"
    : isWarm
    ? "bg-[#f6efe0] text-stone-900"
    : "bg-white text-slate-800";
  const controlBtn = isDark
    ? "border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800"
    : isWarm
    ? "border-[#d8c9aa] bg-[#fbf7ec] text-stone-800 hover:bg-[#f0e5ce]"
    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50";
  const pillGroupBg = isDark
    ? "border-slate-700 bg-slate-900/90"
    : isWarm
    ? "border-[#d8c9aa] bg-[#efe5cf]"
    : "border-slate-200 bg-slate-50";
  const activeSeg = isDark
    ? "bg-slate-700 font-semibold text-white shadow-2xs"
    : "bg-white font-semibold text-slate-900 shadow-2xs";
  const idleSeg = isDark
    ? "text-slate-400 hover:text-slate-200"
    : "text-slate-500 hover:text-slate-800";

  return (
    <div data-reader-theme={theme} className={`${heightClass} transition-colors`}>
      {/* Reader Control Bar */}
      <div
        ref={searchWrapRef}
        className={`relative z-40 border-b px-3 py-2.5 sm:px-4 ${chromeBorder} ${chromeBg}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Topic Rail Toggle + Visible Topic Selector Dropdown */}
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer button */}
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label="Toggle contents sidebar"
              className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium md:hidden cursor-pointer ${controlBtn}`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Outline</span>
            </button>

            {/* Desktop rail collapse/expand button */}
            <button
              type="button"
              onClick={() => setDesktopRailOpen((v) => !v)}
              aria-label={desktopRailOpen ? "Hide outline sidebar" : "Show outline sidebar"}
              title={desktopRailOpen ? "Hide outline sidebar" : "Show outline sidebar"}
              className={`hidden min-h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium md:inline-flex cursor-pointer ${controlBtn}`}
            >
              <PanelLeft className="h-3.5 w-3.5 opacity-80" />
              <span>Outline</span>
            </button>

            {/* Quick Topic Selector Dropdown (only shown when sidebar rail is hidden/collapsed) */}
            <div
              ref={topicMenuRef}
              className={`relative min-w-0 ${desktopRailOpen ? "md:hidden" : ""}`}
            >
              <button
                type="button"
                onClick={() => setTopicMenuOpen((v) => !v)}
                aria-expanded={topicMenuOpen}
                aria-haspopup="listbox"
                className={`inline-flex min-h-8 max-w-[190px] sm:max-w-[270px] items-center justify-between gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  isDark
                    ? "border-slate-700 bg-slate-800/90 text-slate-100 hover:border-indigo-400"
                    : isWarm
                    ? "border-[#d8c9aa] bg-[#fbf7ec] text-stone-900 hover:border-indigo-400"
                    : "border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300 hover:bg-white"
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={`font-mono text-[11px] font-semibold shrink-0 tabular-nums ${
                      isDark ? "text-indigo-300" : "text-indigo-700"
                    }`}
                  >
                    {isCoverPage
                      ? "00"
                      : `${String(activeTopicIdx + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`}
                  </span>
                  <span className="truncate text-[11.5px]">
                    {isCoverPage
                      ? "Cover & Contents"
                      : currentSection
                      ? stripTopicPrefix(currentSection.title)
                      : `Section ${activeTopicIdx + 1}`}
                  </span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${
                    topicMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {topicMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Jump to topic"
                  className={`reader-scroller font-sans font-light absolute left-0 top-full z-50 mt-1.5 max-h-80 w-60 sm:w-64 overflow-y-auto rounded-xl border p-1 shadow-xl ${
                    isDark
                      ? "border-slate-700 bg-[#141a25] text-slate-100"
                      : isWarm
                      ? "border-[#d8c9aa] bg-[#fbf7ec] text-stone-900"
                      : "border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectPage(0)}
                    className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-left text-[10.5px] transition-colors cursor-pointer ${
                      isCoverPage
                        ? "bg-indigo-600 font-medium text-white"
                        : isDark
                        ? "text-slate-200 hover:bg-slate-800"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className={`font-mono text-[9.5px] shrink-0 tabular-nums ${
                        isCoverPage ? "text-white/90" : "opacity-60"
                      }`}
                    >
                      00
                    </span>
                    <span className="flex-1 truncate leading-[1.3]">Cover Page & Contents</span>
                  </button>
                  <div className={`my-1 border-t ${chromeBorder}`} />
                  {sections.map((sec) => {
                    const isActive = sec.index === activeTopicIdx;
                    const isSaved = bookmarks.includes(sec.index);
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => selectPage(sec.index + 1)}
                        className={`flex w-full items-start gap-1.5 rounded-lg px-2 py-1 text-left text-[10.5px] transition-colors cursor-pointer ${
                          isActive
                            ? "bg-indigo-600 font-medium text-white"
                            : sec.locked
                            ? "opacity-60 hover:opacity-85"
                            : isDark
                            ? "text-slate-200 hover:bg-slate-800"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span
                          className={`mt-0.5 font-mono text-[9.5px] shrink-0 tabular-nums ${
                            isActive ? "text-white/90" : "opacity-60"
                          }`}
                        >
                          {String(sec.index + 1).padStart(2, "0")}
                        </span>
                        <span className="flex-1 leading-[1.3]">{stripTopicPrefix(sec.title)}</span>
                        {sec.locked ? (
                          <Lock className="mt-0.5 h-3 w-3 shrink-0 opacity-70" />
                        ) : isSaved ? (
                          <Bookmark
                            className={`mt-0.5 h-3 w-3 shrink-0 ${
                              isActive ? "fill-white text-white" : "fill-amber-400 text-amber-500"
                            }`}
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {previewMode && !fullViewport && (
              <span
                className={`hidden xl:inline-flex rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  isDark
                    ? "border-amber-500/30 bg-amber-950/50 text-amber-300"
                    : "border-amber-200/80 bg-amber-50 text-amber-800"
                }`}
              >
                Sample ({unlockedCount}/{total})
              </span>
            )}

            <div
              className={`hidden 2xl:block h-1.5 w-16 overflow-hidden rounded-full ${
                isDark ? "bg-slate-800" : "bg-slate-200/80"
              }`}
            >
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Right: Search + Typography + Reading Themes + Fullscreen */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Search input + clear */}
            <div className="relative flex items-center">
              <div className="relative w-36 sm:w-48">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-50" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onFocus={() => {
                    if (query.trim().length >= 2) setSearchPanelOpen(true);
                  }}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQuery(next);
                    setActiveHitIdx(0);
                    setSearchPanelOpen(next.trim().length >= 2);
                    if (next.trim().length >= 2 && workspace && !workspace.isReadingMode) {
                      workspace.enterReadingMode();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchHits.length > 0) {
                      e.preventDefault();
                      navigateSearchHit(e.shiftKey ? safeActiveHitIdx - 1 : safeActiveHitIdx + 1);
                      setSearchPanelOpen(false);
                    } else if (e.key === "Escape") {
                      setSearchPanelOpen(false);
                    }
                  }}
                  placeholder="Find in notes (/)"
                  aria-label="Search inside notes"
                  className={`h-8 w-full rounded-lg border pl-7 pr-7 text-xs focus:outline-none ${
                    isDark
                      ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:border-indigo-400"
                      : isWarm
                      ? "border-[#d8c9aa] bg-[#fbf7ec] text-stone-900 placeholder:text-stone-500 focus:border-indigo-500"
                      : "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white"
                  }`}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setSearchPanelOpen(false);
                      setActiveBlockKey(null);
                      setActiveHitIdx(0);
                    }}
                    aria-label="Clear search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {hasActiveSearch && (
                <div
                  className={`ml-1 inline-flex min-h-8 items-center gap-0.5 rounded-lg border px-1 text-[11px] font-medium ${pillGroupBg}`}
                >
                  <button
                    type="button"
                    onClick={() => setSearchPanelOpen((o) => !o)}
                    title="View all search matches"
                    className={`px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums hover:underline cursor-pointer ${
                      isDark ? "text-indigo-300" : "text-indigo-700"
                    }`}
                  >
                    {searchHits.length > 0
                      ? `${safeActiveHitIdx + 1}/${searchHits.length}`
                      : "0"}
                  </button>
                  <button
                    type="button"
                    disabled={searchHits.length === 0}
                    onClick={() => navigateSearchHit(safeActiveHitIdx - 1)}
                    aria-label="Previous search match"
                    title="Previous match (Shift+Enter)"
                    className="rounded p-1 hover:bg-black/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={searchHits.length === 0}
                    onClick={() => navigateSearchHit(safeActiveHitIdx + 1)}
                    aria-label="Next search match"
                    title="Next match (Enter)"
                    className="rounded p-1 hover:bg-black/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronDown className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {speech.canListen && (
              <button
                type="button"
                aria-pressed={listenBarOpen || speech.status !== "idle"}
                onClick={() => {
                  if (speech.status !== "idle") {
                    speech.playOrPause();
                    setListenBarOpen(true);
                  } else if (!listenBarOpen) {
                    setListenBarOpen(true);
                    speech.playOrPause();
                  } else {
                    setListenBarOpen(false);
                  }
                }}
                title="Read aloud"
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  speech.status !== "idle" || listenBarOpen
                    ? "border-indigo-500 bg-indigo-600 text-white"
                    : controlBtn
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {speech.status === "playing"
                    ? "Pause"
                    : speech.status === "paused"
                    ? "Resume"
                    : "Listen"}
                </span>
              </button>
            )}

            {!previewMode && currentSection && (
              <button
                type="button"
                onClick={() => toggleBookmark(currentSection.index)}
                aria-label={isBookmarked ? "Remove topic bookmark" : "Bookmark topic"}
                title={isBookmarked ? "Saved bookmark" : "Bookmark this topic"}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
                  isBookmarked
                    ? isDark
                      ? "border-amber-500/40 bg-amber-950/50 text-amber-300"
                      : "border-amber-300 bg-amber-50 text-amber-700"
                    : controlBtn
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? "fill-amber-500" : ""}`} />
              </button>
            )}

            {/* Desktop Font Style Selector (Study Lexend / Serif Literata / Clean Geist) */}
            <div
              role="group"
              aria-label="Reading font style"
              title="Switch study font style"
              className={`hidden md:inline-flex min-h-8 items-center rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}
            >
              <Type className="mx-1.5 h-3 w-3 opacity-60" aria-hidden="true" />
              {(
                [
                  { id: "study", label: "Study", tip: "Lexend — designed for student reading fluency" },
                  { id: "serif", label: "Serif", tip: "Literata — textbook serif for long sessions" },
                  { id: "sans", label: "Clean", tip: "Geist — crisp geometric sans" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.tip}
                  aria-pressed={fontStyle === opt.id}
                  onClick={() => setFontStyle(opt.id)}
                  className={`rounded-md px-2 py-0.5 cursor-pointer transition-colors ${
                    fontStyle === opt.id ? activeSeg : idleSeg
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Desktop Font Scale Selector */}
            <div
              role="group"
              aria-label="Font size"
              className={`hidden md:inline-flex min-h-8 items-center rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}
            >
              {(["sm", "md", "lg"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  aria-pressed={fontScale === sz}
                  onClick={() => setFontScale(sz)}
                  aria-label={`Font size ${sz}`}
                  className={`rounded-md px-2 py-0.5 uppercase cursor-pointer ${
                    fontScale === sz ? activeSeg : idleSeg
                  }`}
                >
                  {sz === "sm" ? "A-" : sz === "md" ? "A" : "A+"}
                </button>
              ))}
            </div>

            {/* Desktop 3-Mode Reading Theme Toggle: Light / Warm / Dark */}
            <div
              role="group"
              aria-label="Reading theme"
              className={`hidden md:inline-flex min-h-8 items-center rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}
            >
              <button
                type="button"
                aria-pressed={theme === "white"}
                onClick={() => setTheme("white")}
                title="Light theme"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 cursor-pointer ${
                  theme === "white" ? activeSeg : idleSeg
                }`}
              >
                <Sun className="h-3 w-3 text-sky-600" />
                <span className="hidden lg:inline">Light</span>
              </button>
              <button
                type="button"
                aria-pressed={theme === "warm"}
                onClick={() => setTheme("warm")}
                title="Warm sepia paper theme"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 cursor-pointer ${
                  theme === "warm" ? activeSeg : idleSeg
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300 border border-amber-500/60" aria-hidden="true" />
                <span className="hidden lg:inline">Warm</span>
              </button>
              <button
                type="button"
                aria-pressed={theme === "dark"}
                onClick={() => setTheme("dark")}
                title="Dark night-study theme"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 cursor-pointer ${
                  theme === "dark" ? activeSeg : idleSeg
                }`}
              >
                <Moon className="h-3 w-3 text-indigo-400" />
                <span className="hidden lg:inline">Dark</span>
              </button>
            </div>

            {/* Mobile Consolidated Aa Appearance Dropdown */}
            <div ref={appearanceWrapRef} className="relative md:hidden">
              <button
                type="button"
                aria-expanded={appearanceMenuOpen}
                aria-label="Reading appearance"
                onClick={() => setAppearanceMenuOpen((prev) => !prev)}
                className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2 text-xs font-medium cursor-pointer ${
                  appearanceMenuOpen ? "border-indigo-500 bg-indigo-600 text-white" : controlBtn
                }`}
              >
                <Type className="h-3.5 w-3.5" />
                <span>Aa</span>
              </button>

              {appearanceMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Appearance settings"
                  className={`absolute right-0 top-full z-50 mt-1.5 w-64 rounded-xl border p-3 shadow-xl space-y-3 ${
                    isDark
                      ? "border-slate-700 bg-[#141a25] text-slate-100"
                      : isWarm
                      ? "border-[#d8c9aa] bg-[#fbf7ec] text-stone-900"
                      : "border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                      Font
                    </div>
                    <div className={`grid grid-cols-3 rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}>
                      {(
                        [
                          { id: "study", label: "Study" },
                          { id: "serif", label: "Serif" },
                          { id: "sans", label: "Clean" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={fontStyle === opt.id}
                          onClick={() => setFontStyle(opt.id)}
                          className={`rounded-md py-1 cursor-pointer transition-colors ${
                            fontStyle === opt.id ? activeSeg : idleSeg
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                      Size
                    </div>
                    <div className={`grid grid-cols-3 rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}>
                      {(["sm", "md", "lg"] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          aria-pressed={fontScale === sz}
                          onClick={() => setFontScale(sz)}
                          className={`rounded-md py-1 uppercase cursor-pointer ${
                            fontScale === sz ? activeSeg : idleSeg
                          }`}
                        >
                          {sz === "sm" ? "A-" : sz === "md" ? "A" : "A+"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                      Theme
                    </div>
                    <div className={`grid grid-cols-3 rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}>
                      <button
                        type="button"
                        aria-pressed={theme === "white"}
                        onClick={() => setTheme("white")}
                        className={`inline-flex items-center justify-center gap-1 rounded-md py-1 cursor-pointer ${
                          theme === "white" ? activeSeg : idleSeg
                        }`}
                      >
                        <Sun className="h-3 w-3 text-sky-600" />
                        <span>Light</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={theme === "warm"}
                        onClick={() => setTheme("warm")}
                        className={`inline-flex items-center justify-center gap-1 rounded-md py-1 cursor-pointer ${
                          theme === "warm" ? activeSeg : idleSeg
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-300 border border-amber-500/60" aria-hidden="true" />
                        <span>Warm</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={theme === "dark"}
                        onClick={() => setTheme("dark")}
                        className={`inline-flex items-center justify-center gap-1 rounded-md py-1 cursor-pointer ${
                          theme === "dark" ? activeSeg : idleSeg
                        }`}
                      >
                        <Moon className="h-3 w-3 text-indigo-400" />
                        <span>Dark</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {!fullViewport && (
              <button
                type="button"
                onClick={() => setFullscreen((f) => !f)}
                aria-label={fullscreen ? "Exit fullscreen reader" : "Fullscreen reader"}
                title={fullscreen ? "Exit fullscreen" : "Expand reader"}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${controlBtn}`}
              >
                {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        </div>

        {/* Simple Read-Aloud Audio Bar (Female / Male Voices) */}
        {speech.canListen && (listenBarOpen || speech.status !== "idle") && (
          <div
            role="region"
            aria-label="Read aloud player"
            className={`mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-2 ${chromeBorder}`}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={speech.playOrPause}
                className="inline-flex min-h-7 items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                {speech.status === "playing" ? (
                  <>
                    <Pause className="h-3 w-3" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" />
                    <span>{speech.status === "paused" ? "Resume" : "Read Aloud"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => speech.stepSegment(-1)}
                disabled={speech.segmentIdx <= 0}
                aria-label="Previous sentence"
                title="Previous part"
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${controlBtn}`}
              >
                <SkipBack className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => speech.stepSegment(1)}
                disabled={speech.segmentIdx >= speech.totalSegments - 1}
                aria-label="Next sentence"
                title="Next part"
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${controlBtn}`}
              >
                <SkipForward className="h-3 w-3" />
              </button>

              {speech.status !== "idle" && (
                <button
                  type="button"
                  onClick={speech.stop}
                  aria-label="Stop reading aloud"
                  title="Stop"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer ${controlBtn}`}
                >
                  <Square className="h-3 w-3" />
                </button>
              )}

              <span className="ml-1 font-mono text-[10.5px] opacity-65 tabular-nums">
                {speech.segmentIdx + 1}/{speech.totalSegments}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Female / Male Voice Switcher */}
              <div
                role="group"
                aria-label="Voice gender"
                title={speech.activeVoiceName ? `Active voice: ${speech.activeVoiceName}` : "Select voice gender"}
                className={`inline-flex min-h-7 items-center rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}
              >
                {(
                  [
                    { id: "female", label: "Female" },
                    { id: "male", label: "Male" },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={speech.gender === v.id}
                    onClick={() => speech.setGender(v.id)}
                    className={`rounded-md px-2 py-0.5 cursor-pointer transition-colors ${
                      speech.gender === v.id
                        ? "bg-indigo-600 font-semibold text-white shadow-2xs"
                        : idleSeg
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              {/* Speed Pills */}
              <div
                role="group"
                aria-label="Reading speed"
                className={`inline-flex min-h-7 items-center rounded-lg border p-0.5 text-[10.5px] font-mono ${pillGroupBg}`}
              >
                {[0.9, 1, 1.2].map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={speech.rate === r}
                    onClick={() => speech.setRate(r)}
                    className={`rounded-md px-1.5 py-0.5 cursor-pointer ${
                      speech.rate === r ? activeSeg : idleSeg
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-pressed={speech.autoAdvance}
                onClick={() => speech.setAutoAdvance(!speech.autoAdvance)}
                title="Automatically continue reading into the next section"
                className={`inline-flex min-h-7 items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer ${
                  speech.autoAdvance
                    ? "border-emerald-500/40 bg-emerald-600 text-white"
                    : controlBtn
                }`}
              >
                <span>Auto-next</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  speech.stop();
                  setListenBarOpen(false);
                }}
                aria-label="Close audio bar"
                className="rounded p-1 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Cross-Topic Search Results Dropdown */}
        {hasActiveSearch && searchPanelOpen && (
          <div
            className={`absolute right-3 sm:right-4 top-full z-40 mt-1.5 w-[min(92vw,440px)] overflow-hidden rounded-xl border shadow-xl ${
              isDark
                ? "border-slate-700 bg-[#141a25] text-slate-100"
                : isWarm
                ? "border-[#d8c9aa] bg-[#fbf7ec] text-stone-900"
                : "border-slate-200 bg-white text-slate-800"
            }`}
          >
            <div
              className={`flex items-center justify-between border-b px-3.5 py-2 ${chromeBorder} ${
                isDark ? "bg-[#0f141d]" : isWarm ? "bg-[#f4ecda]" : "bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold">
                  {searchHits.length} {searchHits.length === 1 ? "match" : "matches"}
                </span>
                {previewMode && !fullViewport && (
                  <span className={`text-[11px] ${isDark ? "text-amber-300" : "text-amber-700"}`}>
                    in unlocked preview
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSearchPanelOpen(false)}
                className="rounded p-1 opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Close search results"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {searchHits.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs opacity-70">
                No matching sections found for &ldquo;{query.trim()}&rdquo;.
              </div>
            ) : (
              <div className={`reader-scroller max-h-80 divide-y overflow-y-auto ${isDark ? "divide-slate-800" : "divide-slate-100"}`}>
                {searchHits.slice(0, 40).map((hit, idx) => {
                  const isCurrent = idx === safeActiveHitIdx;
                  return (
                    <button
                      key={hit.key}
                      type="button"
                      onClick={() => {
                        setActiveHitIdx(idx);
                        setSearchPanelOpen(false);
                        jumpToBlock(hit.sectionIndex, hit.key);
                      }}
                      className={`block w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        isCurrent
                          ? isDark
                            ? "bg-indigo-950/60"
                            : "bg-indigo-50/70"
                          : isDark
                          ? "hover:bg-slate-800/70"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono font-semibold ${
                            isDark
                              ? "bg-indigo-900/70 text-indigo-300"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {String(hit.sectionIndex + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate font-semibold max-w-[240px]">
                          {stripTopicPrefix(hit.sectionTitle)}
                        </span>
                        {hit.subheading && (
                          <span className="truncate opacity-65">
                            · {hit.subheading}
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed opacity-85">
                        <HighlightText text={hit.snippet} query={query} />
                      </p>
                    </button>
                  );
                })}
                {searchHits.length > 40 && (
                  <div className="px-3.5 py-2 text-center text-[11px] opacity-65">
                    Showing first 40 of {searchHits.length} matches. Refine keywords to narrow down.
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Split Reader Shell */}
      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
        {/* Mobile Backdrop */}
        {drawerOpen && (
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-20 bg-slate-900/50 md:hidden"
          />
        )}

        {/* Contents Outline Rail */}
        <aside
          aria-label="Content outline"
          className={`font-sans font-normal ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          } ${
            desktopRailOpen ? "md:static md:z-auto md:translate-x-0 md:transform-none" : "md:hidden"
          } absolute inset-y-0 left-0 z-30 flex w-56 shrink-0 flex-col border-r transition-transform duration-150 ${chromeBorder} ${
            drawerOpen ? "shadow-xl" : "shadow-none"
          } ${
            isDark
              ? "bg-[#0d1118] text-slate-100"
              : isWarm
              ? "bg-[#f6eedb] text-stone-900"
              : "bg-white text-slate-900"
          }`}
        >
          <div className={`flex items-center justify-between border-b px-3 py-2 ${chromeBorder}`}>
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                isDark ? "text-slate-400" : isWarm ? "text-stone-600" : "text-slate-600"
              }`}
            >
              Contents ({filteredSections.length})
            </span>
            {!previewMode && bookmarks.length > 0 && (
              <div className={`inline-flex rounded-md border p-0.5 text-[9.5px] font-medium ${pillGroupBg}`}>
                <button
                  type="button"
                  onClick={() => setTopicFilter("all")}
                  className={`rounded px-1.5 py-0.5 cursor-pointer ${
                    topicFilter === "all" ? "bg-indigo-600 text-white" : idleSeg
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setTopicFilter("saved")}
                  className={`rounded px-1.5 py-0.5 cursor-pointer ${
                    topicFilter === "saved" ? "bg-amber-500 text-white" : idleSeg
                  }`}
                >
                  Saved ({bookmarks.length})
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded p-1 opacity-70 hover:opacity-100 md:hidden cursor-pointer"
              aria-label="Close topics"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <nav className="reader-scroller flex-1 space-y-0.5 overflow-y-auto p-1.5">
            <button
              type="button"
              onClick={() => selectPage(0, { fromNavigation: false })}
              className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[11px] font-normal transition-colors cursor-pointer ${
                isCoverPage
                  ? "bg-indigo-600 font-medium text-white shadow-2xs"
                  : isDark
                  ? "text-slate-100 hover:bg-slate-800 hover:text-white"
                  : isWarm
                  ? "text-stone-900 hover:bg-stone-900/5"
                  : "text-slate-900 hover:bg-slate-100"
              }`}
            >
              <span
                className={`font-mono text-[10px] shrink-0 tabular-nums ${
                  isCoverPage
                    ? "text-white/90"
                    : isDark
                    ? "text-slate-400"
                    : isWarm
                    ? "text-stone-500"
                    : "text-slate-500"
                }`}
              >
                00
              </span>
              <span className={`flex-1 leading-[1.35] ${isCoverPage ? "font-medium" : "font-normal"}`}>
                Cover Page
              </span>
            </button>
            {filteredSections.map((sec) => {
              const isActive = sec.index === activeTopicIdx;
              const isDone = visited.includes(sec.index) && !isActive && !sec.locked;
              const isSaved = bookmarks.includes(sec.index);
              const cleanTitle = stripTopicPrefix(sec.title);
              return (
                <div key={sec.id}>
                  <button
                    type="button"
                    onClick={() => selectPage(sec.index + 1)}
                    className={`flex w-full items-start gap-1.5 rounded-lg px-2 py-1.5 text-left text-[11px] font-normal transition-colors cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 font-medium text-white shadow-2xs"
                        : sec.locked
                        ? isDark
                          ? "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
                          : isWarm
                          ? "text-stone-600 hover:bg-stone-900/5 hover:text-stone-900"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        : isDark
                        ? "text-slate-100 hover:bg-slate-800 hover:text-white"
                        : isWarm
                        ? "text-stone-900 hover:bg-stone-900/5"
                        : "text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className={`mt-0.5 font-mono text-[10px] shrink-0 tabular-nums ${
                        isActive
                          ? "text-white/90"
                          : isDark
                          ? "text-slate-500"
                          : isWarm
                          ? "text-stone-500"
                          : "text-slate-500"
                      }`}
                    >
                      {String(sec.index + 1).padStart(2, "0")}
                    </span>
                    <span className={`flex-1 leading-[1.35] ${isActive ? "font-medium" : "font-normal"}`}>
                      {cleanTitle}
                    </span>
                    {sec.locked ? (
                      <Lock
                        className={`mt-0.5 h-3 w-3 shrink-0 ${
                          isActive
                            ? "text-white/85"
                            : isDark
                            ? "text-slate-500"
                            : "text-slate-400"
                        }`}
                        aria-hidden="true"
                      />
                    ) : isSaved ? (
                      <Bookmark
                        className={`mt-0.5 h-3 w-3 shrink-0 ${
                          isActive ? "fill-white text-white" : "fill-amber-400 text-amber-500"
                        }`}
                        aria-hidden="true"
                      />
                    ) : isDone ? (
                      <CheckCircle2
                        className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>

                  {/* Nested H2 Subheadings under Active Section */}
                  {isActive && currentSubheadings.length > 0 && (
                    <div
                      className={`ml-3.5 mt-0.5 mb-1 space-y-0.5 border-l pl-2 ${
                        isDark ? "border-indigo-400/35" : "border-indigo-200"
                      }`}
                    >
                      {currentSubheadings.map((sub) => (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => jumpToBlock(sec.index, sub.key)}
                          className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10.5px] font-normal transition-colors cursor-pointer ${
                            activeBlockKey === sub.key
                              ? isDark
                                ? "bg-indigo-950/80 font-medium text-indigo-300"
                                : "bg-indigo-50 font-medium text-indigo-700"
                              : isDark
                              ? "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                              : isWarm
                              ? "text-stone-700 hover:bg-stone-900/5 hover:text-stone-950"
                              : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                          }`}
                          title={sub.text}
                        >
                          {sub.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {filteredSections.length === 0 && (
              <p className="px-2 py-4 text-center text-[11px] opacity-65">
                No matching sections
              </p>
            )}
          </nav>
        </aside>

        {/* Scrollable Protected Study Pane */}
        <div
          ref={scrollPaneRef}
          onContextMenu={(e) => e.preventDefault()}
          onCopy={(e) => e.preventDefault()}
          className={`reader-scroller flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6 lg:px-8 select-none transition-colors ${
            isDark
              ? "bg-[#131923] text-slate-200"
              : isWarm
              ? "bg-[#fbf7ec] text-stone-800"
              : "bg-white text-slate-800"
          } ${fontFamilyClass}`}
        >
          <article className="bp-study-article mx-auto w-full">
            {isCoverPage ? (
              <div
                className={`overflow-hidden rounded-xl border shadow-xs ${
                  isDark
                    ? "border-[#263244] bg-[#171e2b]"
                    : isWarm
                    ? "border-[#e2d6bc] bg-[#fdfaf2]"
                    : "border-slate-200 bg-white"
                }`}
              >
                {/* Institutional Blue + Kenyan Gold Accent Stripe */}
                <div className="flex h-1.5 w-full" aria-hidden="true">
                  <div className="w-[60%] bg-[#092B68]" />
                  <div className="w-[40%] bg-amber-400" />
                </div>

                <div className="px-5 py-7 sm:px-9 sm:py-9">
                  {/* Top Brand Strip */}
                  <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${chromeBorder}`}>
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/logo/brightpath-mark.svg"
                        alt="BrightPath logo"
                        width={28}
                        height={28}
                        className="h-7 w-7 shrink-0"
                      />
                      <div className="leading-tight">
                        <span
                          className={`block text-xs font-semibold tracking-tight ${
                            isDark ? "text-blue-200" : "text-[#092B68]"
                          }`}
                        >
                          BrightPath Learning Portal
                        </span>
                        <span className="block font-mono text-[10px] opacity-60">
                          www.tvethub.co.ke
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-md border px-2.5 py-1 text-[10.5px] font-semibold ${
                        isDark
                          ? "border-blue-500/30 bg-blue-950/50 text-blue-200"
                          : "border-blue-200/80 bg-blue-50 text-[#092B68]"
                      }`}
                    >
                      {doc.cover?.programLabel || "Kenya TVET Study Notes"}
                    </span>
                  </div>

                  {/* Center Cover Showcase */}
                  <div className="py-7 text-center sm:py-9">
                    {coverImageUrl && (
                      <div className="mx-auto mb-5 w-44 sm:w-52 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverImageUrl}
                          alt={title}
                          className="block w-full aspect-[2/3] object-cover"
                        />
                      </div>
                    )}
                    {doc.cover?.unitLabel && (
                      <p
                        className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${
                          isDark ? "text-amber-300" : "text-amber-700"
                        }`}
                      >
                        {doc.cover.unitLabel}
                      </p>
                    )}
                    <h2
                      className={`mt-2 text-2xl sm:text-3xl font-semibold tracking-tight leading-snug ${
                        isDark ? "text-slate-50" : "text-[#092B68]"
                      }`}
                    >
                      {title}
                    </h2>
                    <div className="mx-auto my-4 h-1 w-14 rounded-full bg-amber-400" aria-hidden="true" />
                    {doc.cover?.subtitle && (
                      <p className="mx-auto max-w-md text-xs sm:text-sm font-medium opacity-80">
                        {doc.cover.subtitle}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => selectPage(1)}
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#092B68] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#07204f] transition-colors cursor-pointer"
                      >
                        <span>Start Reading</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      {resumeTopicIdx !== null && resumeTopicIdx > 0 && resumeTopicIdx < sections.length && (
                        <button
                          type="button"
                          onClick={() => selectPage(resumeTopicIdx + 1)}
                          className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            isDark
                              ? "border-indigo-500/40 bg-indigo-950/60 text-indigo-300 hover:bg-indigo-900/60"
                              : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                          }`}
                        >
                          <span>Resume Section {resumeTopicIdx + 1}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : currentSection ? (
              <>
                <header className={`mb-6 border-b pb-4 ${chromeBorder}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className={`font-mono text-[11px] font-medium uppercase tracking-wider ${
                        isDark ? "text-indigo-300" : "text-indigo-700"
                      }`}
                    >
                      {title} · {String(currentSection.index + 1).padStart(2, "0")}
                    </p>
                    {typeof currentSection.readingMinutes === "number" && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] opacity-65">
                        <Clock className="h-3 w-3" /> ~{currentSection.readingMinutes} min read
                      </span>
                    )}
                  </div>
                  <h2
                    data-block-key={`s${currentSection.index}-title`}
                    className={`mt-2 text-[1.375rem] sm:text-[1.625rem] font-semibold tracking-tight leading-snug ${
                      isDark ? "text-slate-50" : "text-slate-900"
                    } ${
                      activeBlockKey === `s${currentSection.index}-title`
                        ? isDark
                          ? "rounded-lg bg-amber-900/40 px-2 py-0.5 ring-2 ring-amber-400/60"
                          : "rounded-lg bg-amber-50/70 px-2 py-0.5 ring-2 ring-amber-300"
                        : speech.activeSpokenBlockKey === `s${currentSection.index}-title`
                        ? isDark
                          ? "rounded-lg bg-emerald-950/50 px-2 py-0.5 ring-2 ring-emerald-400/50"
                          : "rounded-lg bg-emerald-50/80 px-2 py-0.5 ring-2 ring-emerald-500/40"
                        : ""
                    }`}
                  >
                    <HighlightText text={stripTopicPrefix(currentSection.title)} query={query} />
                  </h2>

                  {/* Symmetrical Subtopic & Review Questions Grid */}
                  {(currentSubheadings.length >= 2 || Boolean(reviewBlockKey)) && (
                    <div className="mt-3.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {currentSubheadings.map((sub) => (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => jumpToBlock(currentSection.index, sub.key)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-left text-[11px] font-medium transition-colors cursor-pointer ${
                            activeBlockKey === sub.key
                              ? isDark
                                ? "border-indigo-400 bg-indigo-950/70 text-indigo-200 font-semibold"
                                : "border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold"
                              : isDark
                              ? "border-slate-700 bg-slate-800/70 text-slate-300 hover:border-indigo-400/60 hover:text-white"
                              : isWarm
                              ? "border-[#e2d6bc] bg-[#f4ecda]/70 text-stone-800 hover:border-indigo-400/60 hover:bg-[#efe5cf]"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60"
                          }`}
                        >
                          <span className="min-w-0 leading-snug">{sub.text}</span>
                          <ChevronRight className="h-3 w-3 shrink-0 opacity-45" aria-hidden="true" />
                        </button>
                      ))}
                      {reviewBlockKey && (
                        <button
                          type="button"
                          onClick={() => jumpToBlock(currentSection.index, reviewBlockKey)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-left text-[11px] font-semibold transition-colors cursor-pointer ${
                            currentSubheadings.length % 2 === 0 ? "sm:col-span-2" : ""
                          } ${
                            activeBlockKey === reviewBlockKey
                              ? isDark
                                ? "border-emerald-400 bg-emerald-950/70 text-emerald-200"
                                : "border-emerald-500 bg-emerald-100 text-emerald-800"
                              : isDark
                              ? "border-emerald-700/60 bg-emerald-950/40 text-emerald-300 hover:border-emerald-500"
                              : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-400"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Review Questions</span>
                          </span>
                          <ChevronRight className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </header>

                {currentSection.locked ? (
                  <div
                    className={`rounded-xl border p-6 text-center space-y-4 ${
                      isDark
                        ? "border-[#263244] bg-[#171e2b]"
                        : "border-slate-200 bg-slate-50/80"
                    }`}
                  >
                    <div
                      className={`mx-auto flex h-11 w-11 items-center justify-center rounded-xl ${
                        isDark ? "bg-emerald-950/70 text-emerald-400" : "bg-emerald-50 text-[#00843D]"
                      }`}
                    >
                      <Lock className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <h3
                        className={`text-base font-semibold tracking-tight ${
                          isDark ? "text-slate-100" : "text-slate-900"
                        }`}
                      >
                        Subscribe to Continue Reading
                      </h3>
                      <p className="text-xs opacity-75 max-w-md mx-auto">
                        {title} · {total} sections
                      </p>
                    </div>
                    {typeof singleNoteKes === "number" && typeof fullNotesKes === "number" && (
                      <div className="mx-auto max-w-sm pt-1 text-left">
                        <ReadPassButtons
                          projectId={projectId}
                          title={title}
                          priceKes={priceKes}
                          singleNoteKes={singleNoteKes}
                          fullNotesKes={fullNotesKes}
                          durationHours={durationHours}
                          hasAccount={hasAccount}
                          isDark={isDark}
                          redirectPath={`/projects/${projectId}/read`}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={`space-y-4 ${textSizeClass}`}>
                    {currentSection.blocks.map((block, bIdx) => {
                      const bKey = `s${currentSection.index}-b${bIdx}`;
                      const isHitFocus = activeBlockKey === bKey;
                      const isSpokenFocus = speech.activeSpokenBlockKey === bKey;
                      const hitFocusClass = isHitFocus
                        ? isDark
                          ? "rounded-lg ring-2 ring-indigo-400/50 bg-indigo-950/40 px-2.5 py-1.5 transition-all"
                          : "rounded-lg ring-2 ring-indigo-500/40 bg-indigo-50/35 px-2.5 py-1.5 transition-all"
                        : isSpokenFocus
                        ? isDark
                          ? "rounded-lg ring-2 ring-emerald-400/50 bg-emerald-950/40 px-2.5 py-1.5 transition-all"
                          : "rounded-lg ring-2 ring-emerald-500/40 bg-emerald-50/60 px-2.5 py-1.5 transition-all"
                        : "";
                      const boxRingClass = isHitFocus
                        ? "ring-2 ring-indigo-500/45"
                        : isSpokenFocus
                        ? "ring-2 ring-emerald-500/50"
                        : "";

                      if (block.kind === "heading") {
                        const listenTrigger = speech.canListen ? (
                          <button
                            type="button"
                            onClick={() => startReadingFromBlock(bKey)}
                            aria-label={`Read aloud from ${block.text}`}
                            title="Read from here"
                            className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-opacity cursor-pointer ${
                              isSpokenFocus
                                ? "opacity-100 text-emerald-600 dark:text-emerald-400"
                                : "opacity-55 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-black/5 dark:hover:bg-white/10"
                            }`}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null;

                        if (block.level === 2) {
                          return (
                            <h3
                              key={bIdx}
                              data-block-key={bKey}
                              className={`group flex items-start justify-between gap-2 ${
                                bIdx > 0 ? `mt-7 border-t pt-5 ${chromeBorder}` : "pt-2"
                              } text-[1.15rem] sm:text-[1.25rem] font-semibold tracking-tight ${
                                isDark ? "text-blue-300" : "text-[#092B68]"
                              } ${hitFocusClass}`}
                            >
                              <span>
                                <HighlightText text={block.text} query={query} />
                              </span>
                              {listenTrigger}
                            </h3>
                          );
                        }
                        if (block.level === 3) {
                          return (
                            <h4
                              key={bIdx}
                              data-block-key={bKey}
                              className={`group flex items-start justify-between gap-2 pt-3 text-[1.02rem] sm:text-[1.08rem] font-semibold ${
                                isDark ? "text-slate-100" : "text-slate-900"
                              } ${hitFocusClass}`}
                            >
                              <span>
                                <HighlightText text={block.text} query={query} />
                              </span>
                              {listenTrigger}
                            </h4>
                          );
                        }
                        return (
                          <h5
                            key={bIdx}
                            data-block-key={bKey}
                            className={`pt-2 text-[0.95rem] font-semibold ${
                              isDark ? "text-slate-200" : "text-slate-800"
                            } ${hitFocusClass}`}
                          >
                            <HighlightText text={block.text} query={query} />
                          </h5>
                        );
                      }

                      if (block.kind === "objectives") {
                        const ObjListTag = block.ordered ? "ol" : "ul";
                        return (
                          <div
                            key={bIdx}
                            data-block-key={bKey}
                            className={`group my-5 rounded-xl border border-l-4 p-4 sm:p-5 ${
                              isDark
                                ? "border-[#2a384f] border-l-blue-400 bg-slate-800/70"
                                : "border-slate-200 border-l-[#092B68] bg-slate-50/85"
                            } ${boxRingClass}`}
                          >
                            <div
                              className={`mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${
                                isDark ? "text-blue-300" : "text-[#092B68]"
                              }`}
                            >
                              <Target className="h-3.5 w-3.5 shrink-0" />
                              <span className="flex-1">{block.label}</span>
                              {speech.canListen && (
                                <button
                                  type="button"
                                  onClick={() => startReadingFromBlock(bKey)}
                                  aria-label={`Read aloud from ${block.label}`}
                                  title="Read from here"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md opacity-60 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            {block.lead && (
                              <p
                                className={`mb-2.5 font-medium ${
                                  isDark ? "text-slate-200" : "text-slate-700"
                                }`}
                              >
                                <HighlightText text={block.lead} query={query} />
                              </p>
                            )}
                            {block.items.length > 0 && (
                              <ObjListTag
                                className={`space-y-2 pl-5 ${
                                  block.ordered ? "list-decimal" : "list-disc"
                                }`}
                              >
                                {block.items.map((item, oIdx) => (
                                  <li key={oIdx} className="leading-relaxed">
                                    <HighlightText text={item} query={query} />
                                  </li>
                                ))}
                              </ObjListTag>
                            )}
                          </div>
                        );
                      }

                      if (block.kind === "callout") {
                        const style = CALLOUT_STYLES[block.variant];
                        const CalloutIcon = style.Icon;
                        const hasLines = Boolean(block.lines && block.lines.length > 0);
                        return (
                          <div
                            key={bIdx}
                            data-block-key={bKey}
                            className={`group my-4 rounded-xl border border-l-4 p-4 sm:p-5 ${
                              isDark ? style.darkWrap : style.lightWrap
                            } ${boxRingClass}`}
                          >
                            <div
                              className={`mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${
                                isDark ? style.darkLabel : style.lightLabel
                              }`}
                            >
                              <CalloutIcon className="h-3.5 w-3.5 shrink-0" />
                              <span className="flex-1">{block.label}</span>
                              {speech.canListen && (
                                <button
                                  type="button"
                                  onClick={() => startReadingFromBlock(bKey)}
                                  aria-label={`Read aloud from ${block.label}`}
                                  title="Read from here"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md opacity-60 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            {hasLines ? (
                              <div className="space-y-2">
                                {block.lines!.map((lineSpans, lIdx) => (
                                  <p key={lIdx} className="leading-relaxed">
                                    <RenderSpans spans={lineSpans} query={query} isDark={isDark} />
                                  </p>
                                ))}
                              </div>
                            ) : (
                              <p className="leading-relaxed">
                                <RenderSpans spans={block.spans} query={query} isDark={isDark} />
                              </p>
                            )}
                          </div>
                        );
                      }

                      if (block.kind === "answer") {
                        return (
                          <div
                            key={`${currentSection.id}-ans-${bIdx}`}
                            data-block-key={bKey}
                            className={hitFocusClass}
                          >
                            <AnswerRevealBlock
                              label={block.label}
                              spans={block.spans}
                              query={query}
                              isDark={isDark}
                            />
                          </div>
                        );
                      }

                      if (block.kind === "paragraph") {
                        return (
                          <div
                            key={bIdx}
                            data-block-key={bKey}
                            className={`group flex items-start gap-1.5 ${hitFocusClass}`}
                          >
                            <p className="flex-1">
                              <RenderSpans spans={block.spans} query={query} isDark={isDark} />
                            </p>
                            {speech.canListen && (
                              <button
                                type="button"
                                onClick={() => startReadingFromBlock(bKey)}
                                aria-label="Read aloud from this paragraph"
                                title="Read from here"
                                className={`mt-1 hidden sm:inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-opacity cursor-pointer ${
                                  isSpokenFocus
                                    ? "opacity-100 text-emerald-600 dark:text-emerald-400"
                                    : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-black/5 dark:hover:bg-white/10"
                                }`}
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      }

                      if (block.kind === "list") {
                        const ListTag = block.ordered ? "ol" : "ul";
                        return (
                          <ListTag
                            key={bIdx}
                            data-block-key={bKey}
                            className={`space-y-2 pl-5 ${
                              block.ordered ? "list-decimal" : "list-disc"
                            } marker:font-semibold ${hitFocusClass}`}
                          >
                            {block.items.map((item, iIdx) => (
                              <li key={iIdx}>
                                <RenderSpans spans={item} query={query} isDark={isDark} />
                              </li>
                            ))}
                          </ListTag>
                        );
                      }

                      if (block.kind === "image") {
                        const prevBlock = bIdx > 0 ? currentSection.blocks[bIdx - 1] : null;
                        const nextBlock =
                          bIdx + 1 < currentSection.blocks.length
                            ? currentSection.blocks[bIdx + 1]
                            : null;
                        const contextText = [
                          block.alt,
                          prevBlock && prevBlock.kind === "paragraph"
                            ? prevBlock.spans.map((s) => s.text).join("")
                            : "",
                          prevBlock && prevBlock.kind === "heading" ? prevBlock.text : "",
                          nextBlock && nextBlock.kind === "paragraph"
                            ? nextBlock.spans.map((s) => s.text).join("")
                            : "",
                        ].join(" ");
                        const isConceptualFramework =
                          /unicef\s+conceptual\s+framework|conceptual\s+framework.*malnutrition/i.test(
                            contextText
                          );

                        if (isConceptualFramework) {
                          return (
                            <div
                              key={bIdx}
                              data-block-key={bKey}
                              className={isHitFocus ? "rounded-xl ring-2 ring-indigo-500/45" : ""}
                            >
                              <ConceptualFrameworkCard
                                src={block.src}
                                alt={block.alt}
                                isDark={isDark}
                                isWarm={isWarm}
                                onOpenZoom={() => openImageLightbox(block.src, block.alt)}
                              />
                            </div>
                          );
                        }

                        return (
                          <figure
                            key={bIdx}
                            data-block-key={bKey}
                            className={`my-5 -mx-1 sm:mx-auto w-[calc(100%+0.5rem)] sm:w-full sm:max-w-[560px] md:max-w-[680px] lg:max-w-[820px] overflow-hidden rounded-xl border shadow-2xs ${
                              isDark
                                ? "border-[#263244] bg-[#141c2b]"
                                : "border-slate-200 bg-white"
                            } ${isHitFocus ? "ring-2 ring-indigo-500/45" : ""}`}
                          >
                            <div className="relative bg-white p-1.5 sm:p-3.5 md:p-4 text-center">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={block.src}
                                alt={block.alt}
                                onClick={() => openImageLightbox(block.src, block.alt)}
                                className="mx-auto w-full h-auto max-h-[74vh] sm:max-h-[460px] md:max-h-[520px] lg:max-h-[580px] rounded-lg object-contain cursor-zoom-in"
                              />
                              <button
                                type="button"
                                onClick={() => openImageLightbox(block.src, block.alt)}
                                aria-label="Enlarge diagram"
                                title="Enlarge diagram"
                                className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2 py-1 text-[11px] font-medium text-slate-700 shadow-xs hover:bg-slate-50 cursor-pointer"
                              >
                                <Maximize2 className="h-3 w-3" />
                                <span className="hidden sm:inline">Enlarge</span>
                              </button>
                            </div>
                            {block.alt && block.alt !== "Diagram" && (
                              <figcaption
                                className={`border-t px-3 py-2 text-xs italic text-left ${
                                  isDark
                                    ? "border-[#263244] text-slate-300"
                                    : "border-slate-200 text-slate-600"
                                }`}
                              >
                                {block.alt}
                              </figcaption>
                            )}
                          </figure>
                        );
                      }

                      return (
                        <div
                          key={bIdx}
                          data-block-key={bKey}
                          className={`reader-scroller my-5 overflow-x-auto rounded-xl border shadow-2xs ${
                            isDark
                              ? "border-[#263244] bg-[#171e2b]"
                              : isWarm
                              ? "border-[#e2d6bc] bg-[#fdfaf2]"
                              : "border-slate-200 bg-white"
                          } ${boxRingClass}`}
                        >
                          <table className="w-full border-collapse text-left text-xs sm:text-[13.5px] tabular-nums">
                            <thead>
                              <tr
                                className={`border-b ${
                                  isDark
                                    ? "border-[#263244] bg-[#1d2636]"
                                    : isWarm
                                    ? "border-[#e2d6bc] bg-[#f1e8d4]"
                                    : "border-slate-200 bg-slate-50"
                                }`}
                              >
                                {block.headers.map((h, hIdx) => (
                                  <th
                                    key={hIdx}
                                    className={`px-3.5 py-2.5 font-semibold border-r last:border-r-0 whitespace-pre-line ${
                                      isDark
                                        ? "border-[#263244] text-slate-100"
                                        : "border-slate-200/70 text-slate-900"
                                    }`}
                                  >
                                    <HighlightText text={h} query={query} />
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className={`divide-y ${isDark ? "divide-[#263244]" : "divide-slate-100"}`}>
                              {block.rows.map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className={
                                    isDark
                                      ? "hover:bg-slate-800/50 even:bg-white/[0.015]"
                                      : "hover:bg-slate-50/70 even:bg-slate-50/40"
                                  }
                                >
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={`px-3.5 py-2.5 align-top border-r last:border-r-0 whitespace-pre-line ${
                                        isDark
                                          ? "border-[#263244] text-slate-300"
                                          : "border-slate-200/60 text-slate-700"
                                      }`}
                                    >
                                      <HighlightText text={cell} query={query} />
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : null}

            {/* Section Navigation Footer */}
            <footer className={`mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t pt-5 ${chromeBorder}`}>
              {prevPageTitle ? (
                <button
                  type="button"
                  onClick={() => selectPage(pageIdx - 1, { fromNavigation: false })}
                  className={`flex min-h-12 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${controlBtn}`}
                >
                  <ChevronLeft className="h-4 w-4 shrink-0 opacity-70" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                      Previous
                    </div>
                    <div className="truncate text-xs font-semibold">{prevPageTitle}</div>
                  </div>
                </button>
              ) : (
                <div className="hidden sm:block" aria-hidden="true" />
              )}

              {nextPageTitle ? (
                <button
                  type="button"
                  onClick={() => selectPage(pageIdx + 1)}
                  className="flex min-h-12 items-center justify-between gap-2.5 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-left text-white transition-colors hover:bg-indigo-700 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-100">
                      {isCoverPage ? "Start Reading" : "Next"}
                    </div>
                    <div className="truncate text-xs font-semibold">{nextPageTitle}</div>
                  </div>
                  {nextSectionLocked ? (
                    <Lock className="h-4 w-4 shrink-0 text-indigo-100" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-indigo-100" />
                  )}
                </button>
              ) : (
                <div className="hidden sm:block" aria-hidden="true" />
              )}
            </footer>
          </article>
        </div>
      </div>

      {/* Automatic Sample-End Subscription Modal */}
      <dialog
        ref={sampleModalRef}
        aria-labelledby="sample-end-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setSampleEndModalOpen(false);
        }}
        onClick={(e) => {
          if (e.target === sampleModalRef.current) setSampleEndModalOpen(false);
        }}
        className={`m-0 mt-auto w-full max-w-full overflow-hidden rounded-t-2xl border p-0 shadow-2xl sm:m-auto sm:max-w-[420px] sm:rounded-xl ${
          isDark
            ? "border-[#263244] bg-[#141a25] text-slate-100"
            : "border-slate-200 bg-white text-slate-900"
        }`}
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#00843D] to-[#43B02A]" aria-hidden="true" />

        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="sample-end-modal-title"
                className={`text-base font-semibold tracking-tight ${
                  isDark ? "text-slate-100" : "text-slate-900"
                }`}
              >
                Subscribe to Continue Reading
              </h3>
              <p className={`mt-0.5 truncate text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                {title} · {total} sections
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSampleEndModalOpen(false)}
              aria-label="Close modal"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg cursor-pointer ${
                isDark
                  ? "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {typeof singleNoteKes === "number" && typeof fullNotesKes === "number" && (
            <ReadPassButtons
              projectId={projectId}
              title={title}
              priceKes={priceKes}
              singleNoteKes={singleNoteKes}
              fullNotesKes={fullNotesKes}
              durationHours={durationHours}
              hasAccount={hasAccount}
              isDark={isDark}
              redirectPath={`/projects/${projectId}/read`}
              onCheckoutSuccess={() => setSampleEndModalOpen(false)}
            />
          )}
        </div>
      </dialog>

      {/* Responsive Diagram Zoom Lightbox */}
      <dialog
        ref={lightboxModalRef}
        aria-label={lightboxImage?.alt || "Diagram viewer"}
        onCancel={(e) => {
          e.preventDefault();
          setLightboxImage(null);
        }}
        onClick={(e) => {
          if (e.target === lightboxModalRef.current) setLightboxImage(null);
        }}
        className={`m-auto w-[96vw] max-w-5xl max-h-[92vh] overflow-hidden rounded-xl border p-0 shadow-2xl ${
          isDark
            ? "border-[#263244] bg-[#141a25] text-slate-100"
            : "border-slate-200 bg-white text-slate-900"
        }`}
      >
        {lightboxImage && (
          <div className="flex max-h-[92vh] flex-col">
            <div
              className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${chromeBorder}`}
            >
              <span className="truncate text-xs sm:text-sm font-semibold">
                {lightboxImage.alt && lightboxImage.alt !== "Diagram"
                  ? lightboxImage.alt
                  : "Study Diagram"}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <div className={`inline-flex rounded-lg border p-0.5 text-[11px] font-mono ${pillGroupBg}`}>
                  <button
                    type="button"
                    onClick={() => setLightboxZoom(1)}
                    className={`rounded-md px-2 py-0.5 cursor-pointer ${
                      lightboxZoom === 1 ? activeSeg : idleSeg
                    }`}
                  >
                    1x
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxZoom(1.5)}
                    className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 cursor-pointer ${
                      lightboxZoom === 1.5 ? activeSeg : idleSeg
                    }`}
                  >
                    <ZoomIn className="h-3 w-3" />
                    <span>1.5x</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxZoom(2)}
                    className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 cursor-pointer ${
                      lightboxZoom === 2 ? activeSeg : idleSeg
                    }`}
                  >
                    <span>2x</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Close diagram zoom"
                  className={`flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${controlBtn}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-white p-3 sm:p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                style={{ width: `${lightboxZoom * 100}%`, maxWidth: "none" }}
                className="mx-auto h-auto rounded-lg object-contain"
              />
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
