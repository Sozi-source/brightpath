"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

function buildPageNumbers(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
  const out: Array<number | "ellipsis"> = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      out.push("ellipsis");
    }
    out.push(sorted[i]);
  }
  return out;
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
  const [fullscreen, setFullscreen] = useState(false);
  const [sampleEndModalOpen, setSampleEndModalOpen] = useState(false);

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
  const searchInputRef = useRef<HTMLInputElement>(null);
  const topicMenuRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      } else {
        setResumeTopicIdx(null);
      }
      setPageIdx(0);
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

    const endpoint = previewMode
      ? `/api/projects/${projectId}/preview?format=json`
      : `/api/projects/${projectId}/read?format=json`;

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
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [searchPanelOpen, topicMenuOpen]);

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
  const speech = useStudySpeech(currentSection);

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

  const currentSubheadings = useMemo(() => {
    if (!currentSection || currentSection.locked) return [];
    const list: Array<{ blockIndex: number; key: string; text: string }> = [];
    currentSection.blocks.forEach((block, bIdx) => {
      if (block.kind === "heading" && block.level === 2) {
        list.push({
          blockIndex: bIdx,
          key: `s${currentSection.index}-b${bIdx}`,
          text: block.text,
        });
      }
    });
    return list;
  }, [currentSection]);

  const totalMinutes = useMemo(
    () => sections.reduce((sum, s) => sum + (s.readingMinutes || 2), 0),
    [sections]
  );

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
  const pageButtons = buildPageNumbers(currentPageNumber, totalPages);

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

            {previewMode && (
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

            {/* Student Reading Font Family Selector (Study Lexend / Serif Literata / Clean Geist) */}
            <div
              role="group"
              aria-label="Reading font style"
              title="Switch study font style"
              className={`hidden sm:inline-flex min-h-8 items-center rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}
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

            {/* Font Scale Selector */}
            <div
              role="group"
              aria-label="Font size"
              className={`inline-flex min-h-8 items-center rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}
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

            {/* 3-Mode Reading Theme Toggle: Light / Warm / Dark */}
            <div
              role="group"
              aria-label="Reading theme"
              className={`inline-flex min-h-8 items-center rounded-lg border p-0.5 text-[11px] font-medium ${pillGroupBg}`}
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
                {previewMode && (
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
          className={`font-sans font-light ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          } ${
            desktopRailOpen ? "md:static md:z-auto md:translate-x-0 md:transform-none" : "md:hidden"
          } absolute inset-y-0 left-0 z-30 flex w-52 shrink-0 flex-col border-r transition-transform duration-150 ${chromeBorder} ${
            drawerOpen ? "shadow-xl" : "shadow-none"
          } ${
            isDark
              ? "bg-[#090d14] text-slate-200 md:shadow-[2px_0_12px_-4px_rgba(0,0,0,0.45)]"
              : isWarm
              ? "bg-[#ebe0c8] text-stone-900 md:shadow-[2px_0_10px_-4px_rgba(68,53,24,0.12)]"
              : "bg-[#eef2f6] text-slate-800 md:shadow-[2px_0_10px_-4px_rgba(15,23,42,0.08)]"
          }`}
        >
          <div className={`flex items-center justify-between border-b px-2.5 py-1.5 ${chromeBorder}`}>
            <span className="text-[9.5px] font-medium uppercase tracking-wider opacity-65">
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
              className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-left text-[10.5px] transition-colors cursor-pointer ${
                isCoverPage
                  ? "bg-indigo-600 font-medium text-white shadow-2xs"
                  : isDark
                  ? "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  : "text-slate-700 hover:bg-black/5 hover:text-slate-900"
              }`}
            >
              <span
                className={`font-mono text-[9.5px] shrink-0 tabular-nums ${
                  isCoverPage ? "text-white/90" : "opacity-55"
                }`}
              >
                00
              </span>
              <span className="flex-1 leading-[1.3]">Cover Page</span>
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
                    className={`flex w-full items-start gap-1.5 rounded-lg px-2 py-1 text-left text-[10.5px] transition-colors cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 font-medium text-white shadow-2xs"
                        : sec.locked
                        ? "opacity-55 hover:opacity-80"
                        : isDark
                        ? "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                        : "text-slate-700 hover:bg-black/5 hover:text-slate-900"
                    }`}
                  >
                    <span
                      className={`mt-0.5 font-mono text-[9.5px] shrink-0 tabular-nums ${
                        isActive ? "text-white/90" : "opacity-55"
                      }`}
                    >
                      {String(sec.index + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1 leading-[1.3]">{cleanTitle}</span>
                    {sec.locked ? (
                      <Lock
                        className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${
                          isActive ? "text-white/80" : "opacity-60"
                        }`}
                        aria-hidden="true"
                      />
                    ) : isSaved ? (
                      <Bookmark
                        className={`mt-0.5 h-2.5 w-2.5 shrink-0 ${
                          isActive ? "fill-white text-white" : "fill-amber-400 text-amber-500"
                        }`}
                        aria-hidden="true"
                      />
                    ) : isDone ? (
                      <CheckCircle2
                        className="mt-0.5 h-2.5 w-2.5 shrink-0 text-emerald-500"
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
                          className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-light transition-colors cursor-pointer ${
                            activeBlockKey === sub.key
                              ? isDark
                                ? "bg-indigo-950/80 font-medium text-indigo-300"
                                : "bg-indigo-50 font-medium text-indigo-700"
                              : isDark
                              ? "text-slate-400 hover:bg-slate-800/80 hover:text-slate-100"
                              : "text-slate-600 hover:bg-black/5 hover:text-slate-900"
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

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium">
                      <span
                        className={`rounded-lg border px-2.5 py-1 font-mono tabular-nums ${
                          isDark
                            ? "border-slate-700 bg-slate-800/80 text-slate-200"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        {total} {total === 1 ? "Section" : "Sections"}
                      </span>
                      <span
                        className={`rounded-lg border px-2.5 py-1 font-mono tabular-nums ${
                          isDark
                            ? "border-slate-700 bg-slate-800/80 text-slate-200"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        ~{totalMinutes} min read
                      </span>
                      <span
                        className={`rounded-lg border px-2.5 py-1 ${
                          isDark
                            ? "border-emerald-500/30 bg-emerald-950/50 text-emerald-300"
                            : "border-emerald-200 bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        Verified KNEC Alignment
                      </span>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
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

                  {/* Interactive Cover Contents */}
                  <div className={`border-t pt-5 ${chromeBorder}`}>
                    <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider opacity-65">
                      <span>Content Outline</span>
                      <span className="font-mono tabular-nums">{total} sections</span>
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {sections.map((sec) => (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => selectPage(sec.index + 1)}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] transition-colors cursor-pointer ${
                            isDark
                              ? "border-slate-700/80 bg-slate-800/50 text-slate-200 hover:border-indigo-400/60 hover:bg-slate-800"
                              : isWarm
                              ? "border-[#e2d6bc] bg-[#f4ecda]/70 text-stone-800 hover:border-indigo-300 hover:bg-indigo-50/40"
                              : "border-slate-200/80 bg-slate-50/70 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={`font-mono text-[10px] font-semibold tabular-nums ${
                                isDark ? "text-blue-300" : "text-[#092B68]"
                              }`}
                            >
                              {String(sec.index + 1).padStart(2, "0")}
                            </span>
                            <span className="truncate font-medium">{stripTopicPrefix(sec.title)}</span>
                          </span>
                          {sec.locked ? (
                            <Lock className="h-3.5 w-3.5 shrink-0 opacity-50" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50" aria-hidden="true" />
                          )}
                        </button>
                      ))}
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

                  {/* Subtopic Jump Chips */}
                  {currentSubheadings.length >= 2 && (
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      {currentSubheadings.map((sub) => (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => jumpToBlock(currentSection.index, sub.key)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            activeBlockKey === sub.key
                              ? isDark
                                ? "border-indigo-400 bg-indigo-950/70 text-indigo-200 font-semibold"
                                : "border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold"
                              : isDark
                              ? "border-slate-700 bg-slate-800/70 text-slate-300 hover:border-indigo-400/60 hover:text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60"
                          }`}
                        >
                          {sub.text}
                        </button>
                      ))}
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
                        isDark ? "bg-indigo-950/80 text-indigo-300" : "bg-indigo-50 text-indigo-600"
                      }`}
                    >
                      <Lock className="h-5 w-5" />
                    </div>
                    <div className="space-y-1.5">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider ${
                          isDark
                            ? "bg-amber-950/60 text-amber-300 border border-amber-500/30"
                            : "bg-amber-50 text-amber-800 border border-amber-200/80"
                        }`}
                      >
                        Free Sample Complete
                      </span>
                      <h3
                        className={`text-base font-semibold tracking-tight ${
                          isDark ? "text-slate-100" : "text-slate-900"
                        }`}
                      >
                        Subscribe to Continue Reading
                      </h3>
                      <p className="text-xs opacity-75 max-w-md mx-auto">
                        Unlock all {total} sections of {title} and read online anytime.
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
                        if (block.level === 2) {
                          return (
                            <h3
                              key={bIdx}
                              data-block-key={bKey}
                              className={`${
                                bIdx > 0 ? `mt-7 border-t pt-5 ${chromeBorder}` : "pt-2"
                              } text-[1.15rem] sm:text-[1.25rem] font-semibold tracking-tight ${
                                isDark ? "text-blue-300" : "text-[#092B68]"
                              } ${hitFocusClass}`}
                            >
                              <HighlightText text={block.text} query={query} />
                            </h3>
                          );
                        }
                        if (block.level === 3) {
                          return (
                            <h4
                              key={bIdx}
                              data-block-key={bKey}
                              className={`pt-3 text-[1.02rem] sm:text-[1.08rem] font-semibold ${
                                isDark ? "text-slate-100" : "text-slate-900"
                              } ${hitFocusClass}`}
                            >
                              <HighlightText text={block.text} query={query} />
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
                            className={`my-5 rounded-xl border border-l-4 p-4 sm:p-5 ${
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
                              <span>{block.label}</span>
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
                            className={`my-4 rounded-xl border border-l-4 p-4 sm:p-5 ${
                              isDark ? style.darkWrap : style.lightWrap
                            } ${boxRingClass}`}
                          >
                            <div
                              className={`mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${
                                isDark ? style.darkLabel : style.lightLabel
                              }`}
                            >
                              <CalloutIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>{block.label}</span>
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
                          <p
                            key={bIdx}
                            data-block-key={bKey}
                            className={hitFocusClass}
                          >
                            <RenderSpans spans={block.spans} query={query} isDark={isDark} />
                          </p>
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
                        return (
                          <figure
                            key={bIdx}
                            data-block-key={bKey}
                            className={`my-5 overflow-hidden rounded-xl border p-3 text-center shadow-2xs ${
                              isDark
                                ? "border-[#263244] bg-white"
                                : "border-slate-200 bg-white"
                            } ${isHitFocus ? "ring-2 ring-indigo-500/45" : ""}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={block.src}
                              alt={block.alt}
                              className="mx-auto max-h-[420px] w-auto rounded-lg object-contain pointer-events-none"
                            />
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

            {/* Page Pagination Footer */}
            <footer className={`mt-10 flex items-center justify-between gap-2 border-t pt-5 ${chromeBorder}`}>
              <button
                type="button"
                disabled={pageIdx <= 0}
                onClick={() => selectPage(pageIdx - 1, { fromNavigation: false })}
                className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border px-2.5 sm:px-3 text-xs font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${controlBtn}`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Previous</span>
              </button>

              <div className="flex items-center gap-1 overflow-x-auto">
                {pageButtons.map((pg, idx) =>
                  pg === "ellipsis" ? (
                    <span key={`el-${idx}`} className="px-1 text-xs opacity-50">
                      …
                    </span>
                  ) : (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => selectPage(pg - 1, { fromNavigation: pg > 1 })}
                      aria-label={pg === 1 ? "Cover page (Page 1)" : `Page ${pg}`}
                      aria-current={pg === currentPageNumber ? "page" : undefined}
                      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                        pg === currentPageNumber
                          ? "bg-indigo-600 font-semibold text-white shadow-2xs"
                          : `border ${controlBtn}`
                      }`}
                    >
                      {pg}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                disabled={pageIdx >= totalPages - 1}
                onClick={() => selectPage(pageIdx + 1)}
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3 sm:px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>{isCoverPage ? "Start" : "Next"}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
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
        className={`m-0 mt-auto w-full max-w-full overflow-hidden rounded-t-2xl border p-0 shadow-2xl sm:m-auto sm:max-w-md sm:rounded-xl ${
          isDark
            ? "border-[#263244] bg-[#141a25] text-slate-100"
            : "border-slate-200 bg-white text-slate-900"
        }`}
      >
        <div className="flex h-1 w-full" aria-hidden="true">
          <div className="w-[60%] bg-[#092B68]" />
          <div className="w-[40%] bg-amber-400" />
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span
                className={`inline-block rounded-md px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider ${
                  isDark
                    ? "border border-amber-500/30 bg-amber-950/60 text-amber-300"
                    : "border border-amber-200/80 bg-amber-50 text-amber-800"
                }`}
              >
                Free Sample Complete
              </span>
              <h3
                id="sample-end-modal-title"
                className={`text-base font-semibold tracking-tight ${
                  isDark ? "text-slate-100" : "text-slate-900"
                }`}
              >
                Subscribe to Continue Reading
              </h3>
              <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                Unlock all {total} sections of <span className="font-medium">{title}</span>.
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
    </div>
  );
}
