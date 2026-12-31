"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  List,
  Loader2,
  Maximize2,
  Minimize2,
  Search,
  Sun,
  X,
} from "lucide-react";
import type {
  ReaderBlock,
  ReaderInlineSpan,
  ReaderSection,
  StructuredStudyDocument,
} from "@/lib/billing/docxReaderHtml";

interface WebStudyReaderProps {
  projectId: string;
  title: string;
}

type FontScale = "sm" | "md" | "lg";
type SurfaceTheme = "white" | "warm";

function blockPlainText(block: ReaderBlock): string {
  if (block.kind === "heading") return block.text;
  if (block.kind === "paragraph") return block.spans.map((s) => s.text).join("");
  if (block.kind === "list") return block.items.map((row) => row.map((s) => s.text).join("")).join(" ");
  if (block.kind === "table") return [...block.headers, ...block.rows.flat()].join(" ");
  return block.alt;
}

function sectionMatchesQuery(section: ReaderSection, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (section.title.toLowerCase().includes(q)) return true;
  return section.blocks.some((b) => blockPlainText(b).toLowerCase().includes(q));
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="rounded bg-amber-200/80 px-0.5 text-slate-900">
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

export function WebStudyReader({ projectId, title }: WebStudyReaderProps) {
  const [doc, setDoc] = useState<StructuredStudyDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [visited, setVisited] = useState<number[]>([0]);
  const [query, setQuery] = useState("");
  const [fontScale, setFontScale] = useState<FontScale>("md");
  const [theme, setTheme] = useState<SurfaceTheme>("white");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const scrollPaneRef = useRef<HTMLDivElement>(null);

  const storageKey = `bp_web_reader_${projectId}`;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/projects/${projectId}/read?format=json`, {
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
      .then((loaded) => {
        if (cancelled) return;
        setDoc(loaded);
        try {
          const raw = window.localStorage.getItem(storageKey);
          if (raw) {
            const saved = JSON.parse(raw) as { idx?: number; visited?: number[] };
            if (typeof saved.idx === "number" && saved.idx >= 0 && saved.idx < loaded.sections.length) {
              setActiveIdx(saved.idx);
            }
            if (Array.isArray(saved.visited)) {
              setVisited(saved.visited);
            }
          }
        } catch {
          // Ignore storage error
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load resource.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, storageKey]);

  const selectSection = (idx: number) => {
    setActiveIdx(idx);
    setDrawerOpen(false);
    setVisited((prev) => {
      const next = prev.includes(idx) ? prev : [...prev, idx];
      try {
        window.localStorage.setItem(storageKey, JSON.stringify({ idx, visited: next }));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    scrollPaneRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sections = useMemo(() => doc?.sections ?? [], [doc]);
  const filteredSections = useMemo(
    () => sections.filter((s) => sectionMatchesQuery(s, query)),
    [sections, query]
  );

  const currentSection = sections[activeIdx] || sections[0] || null;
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

  if (!doc || !currentSection) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center gap-2.5 p-6 text-xs text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Preparing interactive study reader...</span>
      </div>
    );
  }

  const total = sections.length;
  const progressPct = total > 0 ? Math.round(((activeIdx + 1) / total) * 100) : 100;

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-[#f4f7fb]"
          : "relative flex h-[680px] flex-col bg-white"
      }
    >
      {/* Reader Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
          >
            <List className="h-3.5 w-3.5" />
            <span>Topics</span>
          </button>
          <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums">
            Topic {activeIdx + 1} / {total}
          </span>
          <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 sm:block">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="relative w-36 sm:w-48">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find in notes..."
              aria-label="Search inside notes"
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-7 pr-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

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

      {/* Main Split Reader Shell */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Mobile Backdrop */}
        {drawerOpen && (
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          />
        )}

        {/* Topic Navigation Rail */}
        <aside
          aria-label="Study topics"
          className={`${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          } absolute inset-y-0 left-0 z-30 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50/95 transition-transform duration-150 lg:static lg:translate-x-0 lg:bg-slate-50/60`}
        >
          <div className="flex items-center justify-between border-b border-slate-200/80 px-3.5 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Topics ({filteredSections.length})
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded p-1 text-slate-500 hover:bg-slate-200/60 lg:hidden cursor-pointer"
              aria-label="Close topics"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
            {filteredSections.map((sec) => {
              const isActive = sec.index === activeIdx;
              const isDone = visited.includes(sec.index) && !isActive;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => selectSection(sec.index)}
                  className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                    isActive
                      ? "bg-indigo-600 font-semibold text-white shadow-2xs"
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
                  {isDone && (
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  )}
                </button>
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
          <article className="mx-auto max-w-[720px]">
            <header className="mb-6 border-b border-slate-200/80 pb-4">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-indigo-700">
                {title} · Topic {String(currentSection.index + 1).padStart(2, "0")}
              </p>
              <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                <HighlightText text={currentSection.title} query={query} />
              </h2>
            </header>

            <div className={`space-y-4 ${textSizeClass}`}>
              {currentSection.blocks.map((block, bIdx) => {
                if (block.kind === "heading") {
                  if (block.level === 2) {
                    return (
                      <h3
                        key={bIdx}
                        className="pt-3 text-base sm:text-lg font-semibold tracking-tight text-[#092B68]"
                      >
                        <HighlightText text={block.text} query={query} />
                      </h3>
                    );
                  }
                  return (
                    <h4
                      key={bIdx}
                      className="pt-2 text-sm sm:text-base font-semibold text-slate-900"
                    >
                      <HighlightText text={block.text} query={query} />
                    </h4>
                  );
                }

                if (block.kind === "paragraph") {
                  return (
                    <p key={bIdx} className="text-slate-800">
                      <RenderSpans spans={block.spans} query={query} />
                    </p>
                  );
                }

                if (block.kind === "list") {
                  const ListTag = block.ordered ? "ol" : "ul";
                  return (
                    <ListTag
                      key={bIdx}
                      className={`space-y-1.5 pl-5 ${
                        block.ordered ? "list-decimal" : "list-disc"
                      } text-slate-800`}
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
                      className="my-5 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-center shadow-2xs"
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
                    className="my-5 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs"
                  >
                    <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50">
                          {block.headers.map((h, hIdx) => (
                            <th
                              key={hIdx}
                              className="px-3 py-2.5 font-semibold text-slate-900 border-r border-slate-100 last:border-r-0"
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

            {/* Topic Pagination Footer */}
            <footer className="mt-10 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-5">
              <button
                type="button"
                disabled={activeIdx <= 0}
                onClick={() => selectSection(activeIdx - 1)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>

              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {activeIdx + 1} / {total}
              </span>

              <button
                type="button"
                disabled={activeIdx >= total - 1}
                onClick={() => selectSection(activeIdx + 1)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Next Topic</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
