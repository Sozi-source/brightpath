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
  PanelLeft,
  Search,
  Sun,
  Target,
  X,
} from "lucide-react";
import { ReadPassButtons } from "@/components/payments/ReadPassButtons";
import { useReadingWorkspace } from "@/components/reader/ProductReadingWorkspace";
import type {
  CalloutVariant,
  ReaderBlock,
  ReaderInlineSpan,
  ReaderSection,
  StructuredStudyDocument,
} from "@/lib/billing/docxReaderHtml";

interface WebStudyReaderProps {
  projectId: string;
  title: string;
  previewMode?: boolean;
  singleNoteKes?: number;
  fullNotesKes?: number;
  durationHours?: number;
  hasAccount?: boolean;
}

type FontScale = "sm" | "md" | "lg";
type SurfaceTheme = "white" | "warm";
type TopicFilter = "all" | "saved";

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
  if (block.kind === "callout") {
    const body =
      block.lines && block.lines.length > 0
        ? block.lines.map((line) => line.map((s) => s.text).join("")).join(" ")
        : block.spans.map((s) => s.text).join("");
    return `${block.label} ${body}`.trim();
  }
  if (block.kind === "objectives") {
    return [block.label, block.lead || "", ...block.items].join(" ");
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
          <mark key={i} className="rounded bg-amber-200/90 px-0.5 text-slate-900">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

function RenderSpans({ spans, query }: { spans: ReaderInlineSpan[]; query: string }) {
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
            <strong key={idx} className="font-semibold text-slate-900">
              <em>{content}</em>
            </strong>
          );
        }
        if (span.bold) {
          return (
            <strong key={idx} className="font-semibold text-slate-900">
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
  { wrap: string; label: string; Icon: typeof Lightbulb }
> = {
  definition: {
    wrap: "border-indigo-500 bg-indigo-50/70",
    label: "text-indigo-800",
    Icon: BookMarked,
  },
  tip: {
    wrap: "border-amber-500 bg-amber-50/70",
    label: "text-amber-800",
    Icon: Lightbulb,
  },
  example: {
    wrap: "border-blue-500 bg-blue-50/70",
    label: "text-blue-800",
    Icon: FlaskConical,
  },
  activity: {
    wrap: "border-emerald-500 bg-emerald-50/70",
    label: "text-emerald-800",
    Icon: ClipboardList,
  },
  objectives: {
    wrap: "border-[#092B68] bg-blue-50/60",
    label: "text-[#092B68]",
    Icon: Target,
  },
  review: {
    wrap: "border-amber-500 bg-amber-50/60",
    label: "text-amber-800",
    Icon: HelpCircle,
  },
};

function AnswerRevealBlock({
  label,
  spans,
  query,
}: {
  label: string;
  spans: ReaderInlineSpan[];
  query: string;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="my-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
          {label}
        </span>
        <button
          type="button"
          onClick={() => setRevealed((r) => !r)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
        >
          {revealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          <span>{revealed ? "Hide answer" : "Tap to reveal"}</span>
        </button>
      </div>
      {revealed && (
        <div className="mt-2.5 border-t border-slate-200/80 pt-2.5 text-slate-800">
          <RenderSpans spans={spans} query={query} />
        </div>
      )}
    </div>
  );
}

export function WebStudyReader({
  projectId,
  title,
  previewMode = false,
  singleNoteKes,
  fullNotesKes,
  durationHours = 24,
  hasAccount = false,
}: WebStudyReaderProps) {
  const workspace = useReadingWorkspace();
  const [doc, setDoc] = useState<StructuredStudyDocument | null>(null);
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
  const [fontScale, setFontScale] = useState<FontScale>("md");
  const [theme, setTheme] = useState<SurfaceTheme>("white");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const scrollPaneRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const topicMenuRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const storageKey = previewMode ? `bp_web_preview_${projectId}` : `bp_web_reader_${projectId}`;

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
    const endpoint = previewMode
      ? `/api/projects/${projectId}/preview?format=json`
      : `/api/projects/${projectId}/read?format=json`;

    fetch(endpoint, {
      headers: { "x-brightpath-viewer": "1" },
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Unable to open reader.");
        }
        return (await res.json()) as StructuredStudyDocument;
      })
      .then(async (loaded) => {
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

        if (!previewMode) {
          try {
            const remoteRes = await fetch(`/api/projects/${projectId}/progress`, {
              cache: "no-store",
            });
            if (remoteRes.ok) {
              const remote = (await remoteRes.json()) as {
                synced?: boolean;
                lastSectionIndex?: number;
                visitedSections?: number[];
                bookmarkedSections?: number[];
              };
              if (remote.synced) {
                if (
                  typeof remote.lastSectionIndex === "number" &&
                  remote.lastSectionIndex >= 0 &&
                  remote.lastSectionIndex < loaded.sections.length
                ) {
                  localIdx = remote.lastSectionIndex;
                }
                if (Array.isArray(remote.visitedSections) && remote.visitedSections.length > 0) {
                  localVisited = Array.from(new Set([...localVisited, ...remote.visitedSections]));
                }
                if (Array.isArray(remote.bookmarkedSections)) {
                  localBookmarks = Array.from(
                    new Set([...localBookmarks, ...remote.bookmarkedSections])
                  );
                }
              }
            }
          } catch {
            // Keep local state silently
          }
        }

        if (cancelled) return;
        if (localIdx > 0) {
          setResumeTopicIdx(localIdx);
        }
        setPageIdx(0);
        setVisited(localVisited);
        setBookmarks(localBookmarks);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load resource.");
        }
      });

    return () => {
      cancelled = true;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [previewMode, projectId, storageKey]);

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
        setResumeTopicIdx(topicIdx);
        setVisited((prev) => {
          const next = prev.includes(topicIdx) ? prev : [...prev, topicIdx];
          persistState(topicIdx, next, bookmarks);
          return next;
        });
      }
      if (!opts?.skipScrollTop) {
        scrollPaneRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [bookmarks, persistState, sections.length, workspace]
  );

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
      ? "text-[13.5px] leading-[1.65]"
      : fontScale === "lg"
      ? "text-[16.5px] leading-[1.78]"
      : "text-[15px] leading-[1.72]";

  if (error) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 p-6 text-center">
        <AlertCircle className="h-6 w-6 text-rose-600" />
        <p className="text-xs font-medium text-slate-700">{error}</p>
      </div>
    );
  }

  if (!doc || (!isCoverPage && !currentSection)) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center gap-2.5 p-6 text-xs text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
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
    ? "fixed inset-0 z-50 flex flex-col bg-[#f4f7fb]"
    : workspace?.isReadingMode
    ? "relative flex h-[calc(100vh-11rem)] min-h-[580px] flex-col bg-white"
    : `relative flex ${previewMode ? "h-[580px]" : "h-[680px]"} flex-col bg-white`;

  return (
    <div className={heightClass}>
      {/* Reader Control Bar */}
      <div
        ref={searchWrapRef}
        className="relative z-30 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Topic Rail Toggle + Visible Topic Selector Dropdown */}
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer button */}
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label="Toggle topics sidebar"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 md:hidden cursor-pointer"
            >
              <List className="h-3.5 w-3.5" />
              <span>Topics</span>
            </button>

            {/* Desktop rail collapse/expand button */}
            <button
              type="button"
              onClick={() => setDesktopRailOpen((v) => !v)}
              aria-label={desktopRailOpen ? "Hide topic sidebar" : "Show topic sidebar"}
              title={desktopRailOpen ? "Hide topic sidebar" : "Show topic sidebar"}
              className="hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 md:inline-flex cursor-pointer"
            >
              <PanelLeft className="h-3.5 w-3.5 text-slate-600" />
              <span>Topics</span>
            </button>

            {/* Always-visible Quick Topic Selector Dropdown */}
            <div ref={topicMenuRef} className="relative min-w-0">
              <button
                type="button"
                onClick={() => setTopicMenuOpen((v) => !v)}
                aria-expanded={topicMenuOpen}
                aria-haspopup="listbox"
                className="inline-flex h-8 max-w-[210px] sm:max-w-[300px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 hover:border-indigo-300 hover:bg-white cursor-pointer"
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="font-mono text-[11px] font-semibold text-indigo-700 shrink-0 tabular-nums">
                    {isCoverPage
                      ? "00"
                      : `${String(activeTopicIdx + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`}
                  </span>
                  <span className="truncate">
                    {isCoverPage
                      ? "Cover & Contents"
                      : currentSection?.title || `Topic ${activeTopicIdx + 1}`}
                  </span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform ${
                    topicMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {topicMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Jump to topic"
                  className="absolute left-0 top-full z-40 mt-1.5 max-h-80 w-72 sm:w-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => selectPage(0)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      isCoverPage
                        ? "bg-indigo-600 font-semibold text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className={`font-mono text-[10.5px] shrink-0 tabular-nums ${
                        isCoverPage ? "text-white/90" : "text-slate-400"
                      }`}
                    >
                      00
                    </span>
                    <span className="flex-1 truncate">Cover Page & Contents</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  {sections.map((sec) => {
                    const isActive = sec.index === activeTopicIdx;
                    const isSaved = bookmarks.includes(sec.index);
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => selectPage(sec.index + 1)}
                        className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isActive
                            ? "bg-indigo-600 font-semibold text-white"
                            : sec.locked
                            ? "text-slate-500 hover:bg-slate-50"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span
                          className={`mt-0.5 font-mono text-[10.5px] shrink-0 tabular-nums ${
                            isActive ? "text-white/90" : "text-slate-400"
                          }`}
                        >
                          {String(sec.index + 1).padStart(2, "0")}
                        </span>
                        <span className="flex-1 leading-snug">{sec.title}</span>
                        {sec.locked ? (
                          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                        ) : isSaved ? (
                          <Bookmark
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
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
              <span className="hidden xl:inline-flex rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800 border border-amber-200/80">
                Sample ({unlockedCount}/{total})
              </span>
            )}

            <div className="hidden xl:block h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Right: Enhanced Search + Display Controls */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Search input + clear */}
            <div className="relative flex items-center">
              <div className="relative w-40 sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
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
                  placeholder="Find in notes... (/)"
                  aria-label="Search inside notes"
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-7 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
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
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {hasActiveSearch && (
                <div className="ml-1.5 inline-flex h-8 items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-1 text-[11px] font-medium text-slate-700">
                  <button
                    type="button"
                    onClick={() => setSearchPanelOpen((o) => !o)}
                    title="View all search matches"
                    className="px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums text-indigo-700 hover:underline cursor-pointer"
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
                    className="rounded p-1 hover:bg-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={searchHits.length === 0}
                    onClick={() => navigateSearchHit(safeActiveHitIdx + 1)}
                    aria-label="Next search match"
                    title="Next match (Enter)"
                    className="rounded p-1 hover:bg-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronDown className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {!previewMode && currentSection && (
              <button
                type="button"
                onClick={() => toggleBookmark(currentSection.index)}
                aria-label={isBookmarked ? "Remove topic bookmark" : "Bookmark topic"}
                title={isBookmarked ? "Saved bookmark" : "Bookmark this topic"}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
                  isBookmarked
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? "fill-amber-500" : ""}`} />
              </button>
            )}

            <div className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-medium">
              {(["sm", "md", "lg"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontScale(sz)}
                  aria-label={`Font size ${sz}`}
                  className={`rounded-md px-2 py-0.5 uppercase cursor-pointer ${
                    fontScale === sz
                      ? "bg-white font-semibold text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {sz === "sm" ? "A-" : sz === "md" ? "A" : "A+"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === "white" ? "warm" : "white"))}
              title={theme === "white" ? "Warm reading mode" : "White reading mode"}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Sun className="h-3.5 w-3.5 text-amber-600" />
              <span className="hidden sm:inline">{theme === "white" ? "Warm" : "White"}</span>
            </button>

            <button
              type="button"
              onClick={() => setFullscreen((f) => !f)}
              aria-label={fullscreen ? "Exit fullscreen reader" : "Fullscreen reader"}
              title={fullscreen ? "Exit fullscreen" : "Expand reader"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Cross-Topic Search Results Dropdown */}
        {hasActiveSearch && searchPanelOpen && (
          <div className="absolute right-3 sm:right-4 top-full z-40 mt-1.5 w-[min(92vw,440px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3.5 py-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-800">
                  {searchHits.length} {searchHits.length === 1 ? "match" : "matches"}
                </span>
                {previewMode && (
                  <span className="text-[11px] text-amber-700">
                    in unlocked preview
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSearchPanelOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
                aria-label="Close search results"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {searchHits.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
                No matching sections found for &ldquo;{query.trim()}&rdquo;.
              </div>
            ) : (
              <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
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
                        isCurrent ? "bg-indigo-50/70" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono font-semibold text-indigo-700">
                          Topic {String(hit.sectionIndex + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate font-semibold text-slate-800 max-w-[230px]">
                          {hit.sectionTitle}
                        </span>
                        {hit.subheading && (
                          <span className="truncate text-slate-500">
                            · {hit.subheading}
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-600">
                        <HighlightText text={hit.snippet} query={query} />
                      </p>
                    </button>
                  );
                })}
                {searchHits.length > 40 && (
                  <div className="bg-slate-50 px-3.5 py-2 text-center text-[11px] text-slate-500">
                    Showing first 40 of {searchHits.length} matches. Refine keywords to narrow down.
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Split Reader Shell */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Mobile Backdrop */}
        {drawerOpen && (
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-20 bg-slate-900/40 md:hidden"
          />
        )}

        {/* Topic Navigation Rail */}
        <aside
          aria-label="Study topics"
          className={`${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          } ${
            desktopRailOpen ? "md:static md:translate-x-0" : "md:hidden"
          } absolute inset-y-0 left-0 z-30 flex w-68 shrink-0 flex-col border-r border-slate-200 bg-slate-50/95 transition-transform duration-150 md:bg-slate-50/70`}
        >
          <div className="flex items-center justify-between border-b border-slate-200/80 px-3.5 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Topics ({filteredSections.length})
            </span>
            {!previewMode && bookmarks.length > 0 && (
              <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={() => setTopicFilter("all")}
                  className={`rounded px-1.5 py-0.5 cursor-pointer ${
                    topicFilter === "all" ? "bg-indigo-600 text-white" : "text-slate-600"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setTopicFilter("saved")}
                  className={`rounded px-1.5 py-0.5 cursor-pointer ${
                    topicFilter === "saved" ? "bg-amber-500 text-white" : "text-slate-600"
                  }`}
                >
                  Saved ({bookmarks.length})
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded p-1 text-slate-500 hover:bg-slate-200/60 md:hidden cursor-pointer"
              aria-label="Close topics"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
            <button
              type="button"
              onClick={() => selectPage(0, { fromNavigation: false })}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                isCoverPage
                  ? "bg-indigo-600 font-semibold text-white shadow-2xs"
                  : "text-slate-700 hover:bg-slate-200/60 hover:text-slate-900"
              }`}
            >
              <span
                className={`font-mono text-[10.5px] shrink-0 tabular-nums ${
                  isCoverPage ? "text-white/90" : "text-slate-400"
                }`}
              >
                00
              </span>
              <span className="flex-1 leading-snug">Cover Page</span>
            </button>
            {filteredSections.map((sec) => {
              const isActive = sec.index === activeTopicIdx;
              const isDone = visited.includes(sec.index) && !isActive && !sec.locked;
              const isSaved = bookmarks.includes(sec.index);
              return (
                <div key={sec.id}>
                  <button
                    type="button"
                    onClick={() => selectPage(sec.index + 1)}
                    className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 font-semibold text-white shadow-2xs"
                        : sec.locked
                        ? "text-slate-500 hover:bg-slate-200/50"
                        : "text-slate-700 hover:bg-slate-200/60 hover:text-slate-900"
                    }`}
                  >
                    <span
                      className={`mt-0.5 font-mono text-[10.5px] shrink-0 tabular-nums ${
                        isActive ? "text-white/90" : "text-slate-400"
                      }`}
                    >
                      {String(sec.index + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1 leading-snug">{sec.title}</span>
                    {sec.locked ? (
                      <Lock
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          isActive ? "text-white/80" : "text-slate-400"
                        }`}
                        aria-hidden="true"
                      />
                    ) : isSaved ? (
                      <Bookmark
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          isActive ? "fill-white text-white" : "fill-amber-400 text-amber-500"
                        }`}
                        aria-hidden="true"
                      />
                    ) : isDone ? (
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>

                  {/* Nested H2 Subheadings under Active Topic */}
                  {isActive && currentSubheadings.length > 0 && (
                    <div className="ml-5 mt-1 mb-1.5 space-y-0.5 border-l border-indigo-200 pl-2.5">
                      {currentSubheadings.map((sub) => (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => jumpToBlock(sec.index, sub.key)}
                          className={`block w-full truncate rounded px-2 py-1 text-left text-[11px] transition-colors cursor-pointer ${
                            activeBlockKey === sub.key
                              ? "bg-indigo-50 font-semibold text-indigo-700"
                              : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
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
              <p className="px-2 py-4 text-center text-[11px] text-slate-500">
                No matching topics
              </p>
            )}
          </nav>
        </aside>

        {/* Scrollable Protected Study Pane */}
        <div
          ref={scrollPaneRef}
          onContextMenu={(e) => e.preventDefault()}
          onCopy={(e) => e.preventDefault()}
          className={`flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8 select-none transition-colors ${
            theme === "warm" ? "bg-[#fbf8f1] text-slate-900" : "bg-white text-slate-800"
          }`}
        >
          <article className="mx-auto max-w-[740px]">
            {isCoverPage ? (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                {/* Institutional Blue + Kenyan Gold Accent Stripe */}
                <div className="flex h-1.5 w-full" aria-hidden="true">
                  <div className="w-[60%] bg-[#092B68]" />
                  <div className="w-[40%] bg-amber-400" />
                </div>

                <div className="px-5 py-7 sm:px-9 sm:py-9">
                  {/* Top Brand Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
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
                        <span className="block text-xs font-semibold tracking-tight text-[#092B68]">
                          BrightPath Learning Portal
                        </span>
                        <span className="block font-mono text-[10px] text-slate-500">
                          www.tvethub.co.ke
                        </span>
                      </div>
                    </div>

                    <span className="rounded-md border border-blue-200/80 bg-blue-50 px-2.5 py-1 text-[10.5px] font-semibold text-[#092B68]">
                      {doc.cover?.programLabel || "Kenya TVET Study Notes"}
                    </span>
                  </div>

                  {/* Center Cover Showcase */}
                  <div className="py-7 text-center sm:py-9">
                    {doc.cover?.unitLabel && (
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                        {doc.cover.unitLabel}
                      </p>
                    )}
                    <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-[#092B68] leading-snug">
                      {title}
                    </h2>
                    <div className="mx-auto my-4 h-1 w-14 rounded-full bg-amber-400" aria-hidden="true" />
                    {doc.cover?.subtitle && (
                      <p className="mx-auto max-w-md text-xs sm:text-sm font-medium text-slate-600">
                        {doc.cover.subtitle}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-600">
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono tabular-nums">
                        {total} {total === 1 ? "Topic" : "Topics"}
                      </span>
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono tabular-nums">
                        ~{totalMinutes} min read
                      </span>
                      <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
                        Verified KNEC Alignment
                      </span>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => selectPage(1)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#092B68] px-5 text-xs font-semibold text-white shadow-xs hover:bg-[#07204f] transition-colors cursor-pointer"
                      >
                        <span>Start Reading</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      {resumeTopicIdx !== null && resumeTopicIdx > 0 && resumeTopicIdx < sections.length && (
                        <button
                          type="button"
                          onClick={() => selectPage(resumeTopicIdx + 1)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                        >
                          <span>Resume Topic {resumeTopicIdx + 1}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Interactive Cover Contents */}
                  <div className="border-t border-slate-100 pt-5">
                    <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <span>Content Outline</span>
                      <span className="font-mono tabular-nums">{total} topics</span>
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {sections.map((sec) => (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => selectPage(sec.index + 1)}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-left text-xs text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors cursor-pointer"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="font-mono text-[10.5px] font-semibold text-[#092B68] tabular-nums">
                              {String(sec.index + 1).padStart(2, "0")}
                            </span>
                            <span className="truncate font-medium">{sec.title}</span>
                          </span>
                          {sec.locked ? (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : currentSection ? (
              <>
                <header className="mb-5 border-b border-slate-200/80 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-indigo-700">
                      {title} · Topic {String(currentSection.index + 1).padStart(2, "0")}
                    </p>
                    {typeof currentSection.readingMinutes === "number" && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" /> ~{currentSection.readingMinutes} min read
                      </span>
                    )}
                  </div>
                  <h2
                    data-block-key={`s${currentSection.index}-title`}
                    className={`mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 ${
                      activeBlockKey === `s${currentSection.index}-title`
                        ? "rounded-lg bg-amber-50/70 px-2 py-0.5 ring-2 ring-amber-300"
                        : ""
                    }`}
                  >
                    <HighlightText text={currentSection.title} query={query} />
                  </h2>

                  {/* Subtopic Jump Chips */}
                  {currentSubheadings.length >= 2 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {currentSubheadings.map((sub) => (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => jumpToBlock(currentSection.index, sub.key)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            activeBlockKey === sub.key
                              ? "border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold"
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
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-6 text-center space-y-4">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Lock className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold tracking-tight text-slate-900">
                        Topic Locked in Sample Preview
                      </h3>
                      <p className="text-xs text-slate-600 max-w-md mx-auto">
                        Unlock all {total} topics with an in-app reading pass or lifetime purchase.
                      </p>
                    </div>
                    {typeof singleNoteKes === "number" && typeof fullNotesKes === "number" && (
                      <div className="mx-auto max-w-sm pt-1 text-left">
                        <ReadPassButtons
                          projectId={projectId}
                          title={title}
                          singleNoteKes={singleNoteKes}
                          fullNotesKes={fullNotesKes}
                          durationHours={durationHours}
                          hasAccount={hasAccount}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={`space-y-4 ${textSizeClass}`}>
                    {currentSection.blocks.map((block, bIdx) => {
                      const bKey = `s${currentSection.index}-b${bIdx}`;
                      const isHitFocus = activeBlockKey === bKey;
                      const hitFocusClass = isHitFocus
                        ? "rounded-lg ring-2 ring-indigo-500/40 bg-indigo-50/35 px-2.5 py-1.5 transition-all"
                        : "";

                      if (block.kind === "heading") {
                        if (block.level === 2) {
                          return (
                            <h3
                              key={bIdx}
                              data-block-key={bKey}
                              className={`pt-3 text-base sm:text-lg font-semibold tracking-tight text-[#092B68] ${hitFocusClass}`}
                            >
                              <HighlightText text={block.text} query={query} />
                            </h3>
                          );
                        }
                        return (
                          <h4
                            key={bIdx}
                            data-block-key={bKey}
                            className={`pt-2 text-sm sm:text-base font-semibold text-slate-900 ${hitFocusClass}`}
                          >
                            <HighlightText text={block.text} query={query} />
                          </h4>
                        );
                      }

                      if (block.kind === "objectives") {
                        const ObjListTag = block.ordered ? "ol" : "ul";
                        return (
                          <div
                            key={bIdx}
                            data-block-key={bKey}
                            className={`my-4 rounded-xl border border-slate-200 border-l-4 border-l-[#092B68] bg-slate-50/80 p-4 ${
                              isHitFocus ? "ring-2 ring-indigo-500/45" : ""
                            }`}
                          >
                            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#092B68]">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>{block.label}</span>
                            </div>
                            {block.lead && (
                              <p className="mb-2 text-slate-700 font-medium leading-relaxed">
                                <HighlightText text={block.lead} query={query} />
                              </p>
                            )}
                            {block.items.length > 0 && (
                              <ObjListTag
                                className={`space-y-1.5 pl-5 ${
                                  block.ordered ? "list-decimal" : "list-disc"
                                } text-slate-800`}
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
                            className={`my-3 rounded-xl border border-slate-200/80 border-l-4 p-4 ${style.wrap} ${
                              isHitFocus ? "ring-2 ring-indigo-500/45" : ""
                            }`}
                          >
                            <div
                              className={`mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${style.label}`}
                            >
                              <CalloutIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>{block.label}</span>
                            </div>
                            {hasLines ? (
                              <div className="space-y-1.5 text-slate-800">
                                {block.lines!.map((lineSpans, lIdx) => (
                                  <p key={lIdx} className="leading-relaxed">
                                    <RenderSpans spans={lineSpans} query={query} />
                                  </p>
                                ))}
                              </div>
                            ) : (
                              <p className="text-slate-800 leading-relaxed">
                                <RenderSpans spans={block.spans} query={query} />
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
                            />
                          </div>
                        );
                      }

                      if (block.kind === "paragraph") {
                        return (
                          <p
                            key={bIdx}
                            data-block-key={bKey}
                            className={`text-slate-800 ${hitFocusClass}`}
                          >
                            <RenderSpans spans={block.spans} query={query} />
                          </p>
                        );
                      }

                      if (block.kind === "list") {
                        const ListTag = block.ordered ? "ol" : "ul";
                        return (
                          <ListTag
                            key={bIdx}
                            data-block-key={bKey}
                            className={`space-y-1.5 pl-5 ${
                              block.ordered ? "list-decimal" : "list-disc"
                            } text-slate-800 ${hitFocusClass}`}
                          >
                            {block.items.map((item, iIdx) => (
                              <li key={iIdx}>
                                <RenderSpans spans={item} query={query} />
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
                            className={`my-5 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-center shadow-2xs ${
                              isHitFocus ? "ring-2 ring-indigo-500/45" : ""
                            }`}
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
                          className={`my-5 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs ${
                            isHitFocus ? "ring-2 ring-indigo-500/45" : ""
                          }`}
                        >
                          <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                            <thead>
                              <tr className="border-b border-slate-200 bg-slate-50">
                                {block.headers.map((h, hIdx) => (
                                  <th
                                    key={hIdx}
                                    className="px-3 py-2.5 font-semibold text-slate-900 border-r border-slate-100 last:border-r-0 whitespace-pre-line"
                                  >
                                    <HighlightText text={h} query={query} />
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {block.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-slate-50/50">
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="px-3 py-2 align-top text-slate-700 border-r border-slate-100 last:border-r-0 whitespace-pre-line"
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
            <footer className="mt-10 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-5">
              <button
                type="button"
                disabled={pageIdx <= 0}
                onClick={() => selectPage(pageIdx - 1, { fromNavigation: false })}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Previous</span>
              </button>

              <div className="flex items-center gap-1 overflow-x-auto">
                {pageButtons.map((pg, idx) =>
                  pg === "ellipsis" ? (
                    <span key={`el-${idx}`} className="px-1 text-xs text-slate-400">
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
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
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
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3 sm:px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>{isCoverPage ? "Start" : "Next"}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
