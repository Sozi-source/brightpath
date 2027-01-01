"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Sun,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ReaderSection } from "@/lib/billing/docxReaderHtml";
import { useStudySpeech } from "@/components/reader/useStudySpeech";

interface SecurePdfViewerProps {
  src: string;
  title: string;
  heightClass?: string;
  maxPages?: number;
}

async function loadPdfJsWithRetry() {
  try {
    return await import("pdfjs-dist");
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return await import("pdfjs-dist");
  }
}

function isChunkLoadFailure(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || "");
  return /failed to load chunk|loading chunk|chunkloaderror/i.test(msg);
}

function extractPdfPageSection(
  pageNumber: number,
  rawItems: ReadonlyArray<unknown>
): ReaderSection {
  const lines: string[] = [];
  let lineBuf = "";
  for (const raw of rawItems) {
    if (!raw || typeof raw !== "object" || !("str" in raw)) continue;
    const item = raw as { str?: string; hasEOL?: boolean };
    const chunk = typeof item.str === "string" ? item.str : "";
    if (chunk) lineBuf += chunk;
    if (item.hasEOL) {
      const cleaned = lineBuf.replace(/\s+/g, " ").trim();
      if (cleaned) lines.push(cleaned);
      lineBuf = "";
    } else if (chunk && !chunk.endsWith(" ")) {
      lineBuf += " ";
    }
  }
  const tail = lineBuf.replace(/\s+/g, " ").trim();
  if (tail) lines.push(tail);

  // Drop isolated page numbers at the start or end of a page
  while (lines.length > 0 && /^\d{1,4}$/.test(lines[0])) lines.shift();
  while (lines.length > 0 && /^\d{1,4}$/.test(lines[lines.length - 1])) lines.pop();

  // Skip Table of Contents pages and dot-leader TOC lines from Read Aloud
  const isTocPage = lines.some((l) => /^table\s+of\s+contents$/i.test(l));
  const filtered = isTocPage
    ? []
    : lines.filter((l) => !/(?:\.{4,}|(?:\.\s+){4,})\s*\d{1,4}\s*$/.test(l));

  const joined = filtered.join(" ").replace(/\s+/g, " ").trim();
  return {
    id: `pdf-page-${pageNumber}`,
    index: pageNumber,
    title: "",
    blocks: joined ? [{ kind: "paragraph", spans: [{ text: joined }] }] : [],
  };
}

/**
 * Renders a PDF onto canvases inside the page with consistent reader toolbar controls
 * (page navigation, zoom, warm reading backdrop, fullscreen, read aloud) and copy/download protection.
 */
export function SecurePdfViewer({ src, title, heightClass = "h-[560px]", maxPages = 40 }: SecurePdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pendingAutoPlayPageRef = useRef<number | null>(null);
  const autoAdvanceRef = useRef<boolean>(true);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState("");
  const [isChunkError, setIsChunkError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [pageLimitNotice, setPageLimitNotice] = useState("");
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [warmBackdrop, setWarmBackdrop] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [listenBarOpen, setListenBarOpen] = useState(false);
  const [pageSections, setPageSections] = useState<Record<number, ReaderSection>>({});
  const [speechSupported, setSpeechSupported] = useState(false);

  useEffect(() => {
    setSpeechSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;
    setStatus("loading");
    setMessage("");
    setIsChunkError(false);
    setPageLimitNotice("");

    (async () => {
      try {
        const response = await fetch(src, {
          credentials: "same-origin",
          cache: "no-store",
          headers: { "X-BrightPath-Viewer": "1" },
        });
        if (!response.ok) {
          let reason = "Preview unavailable.";
          try {
            reason = (await response.json()).error || reason;
          } catch {
            /* keep default */
          }
          throw new Error(reason);
        }
        const data = new Uint8Array(await response.arrayBuffer());

        const pdfjs = await loadPdfJsWithRetry();
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const pdf = await pdfjs.getDocument({ data }).promise;
        if (cancelled) return;

        container.innerHTML = "";
        const width = Math.max(container.clientWidth - 24, 240);
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const total = Math.min(pdf.numPages, maxPages);
        setTotalPages(total);
        setCurrentPage(1);
        if (pdf.numPages > total) {
          setPageLimitNotice(`Showing the first ${total} of ${pdf.numPages} pages.`);
        } else {
          setPageLimitNotice("");
        }

        const extracted: Record<number, ReaderSection> = {};
        for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (width / base.width) * zoom * ratio });
          const canvas = document.createElement("canvas");
          canvas.dataset.page = String(pageNumber);
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / ratio)}px`;
          canvas.style.height = `${Math.floor(viewport.height / ratio)}px`;
          canvas.className = "mx-auto mb-3 block rounded-sm bg-white shadow-xs";
          container.appendChild(canvas);
          const context = canvas.getContext("2d");
          if (!context) continue;
          await page.render({ canvasContext: context, viewport }).promise;
          const textContent = await page.getTextContent().catch(() => null);
          if (cancelled) return;
          if (textContent?.items) {
            extracted[pageNumber] = extractPdfPageSection(pageNumber, textContent.items);
          }
          if (pageNumber === 1) {
            setPageSections((prev) => ({ ...prev, ...extracted }));
            setStatus("ready");
          }
        }
        setPageSections(extracted);
        setStatus("ready");
      } catch (error) {
        if (cancelled) return;
        const chunkFailed = isChunkLoadFailure(error);
        setIsChunkError(chunkFailed);
        setMessage(
          chunkFailed
            ? "Preview viewer could not load cleanly. Tap reload to fetch the latest viewer."
            : error instanceof Error
              ? error.message
              : "Preview unavailable."
        );
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [src, maxPages, retryCount, zoom]);

  const jumpToPage = useCallback(
    (targetPage: number) => {
      const clamped = Math.max(1, Math.min(totalPages || 1, targetPage));
      setCurrentPage(clamped);
      const canvas = containerRef.current?.querySelector(`canvas[data-page="${clamped}"]`) as HTMLElement | null;
      canvas?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [totalPages]
  );

  const findNextReadablePage = useCallback(
    (fromPage: number): number | null => {
      for (let p = fromPage; p <= (totalPages || 1); p += 1) {
        if (pageSections[p]?.blocks.length) return p;
      }
      return null;
    },
    [pageSections, totalPages]
  );

  const currentSection = useMemo(
    () => pageSections[currentPage] ?? null,
    [currentPage, pageSections]
  );

  const hasAnyReadablePage = useMemo(
    () => Object.values(pageSections).some((sec) => sec.blocks.length > 0),
    [pageSections]
  );

  const handlePageSpeechComplete = useCallback(() => {
    if (!autoAdvanceRef.current) return;
    const nextPage = findNextReadablePage(currentPage + 1);
    if (!nextPage) return;
    pendingAutoPlayPageRef.current = nextPage;
    setListenBarOpen(true);
    jumpToPage(nextPage);
  }, [currentPage, findNextReadablePage, jumpToPage]);

  const speech = useStudySpeech(currentSection, {
    onSectionComplete: handlePageSpeechComplete,
  });

  useEffect(() => {
    autoAdvanceRef.current = speech.autoAdvance;
  }, [speech.autoAdvance]);

  useEffect(() => {
    if (pendingAutoPlayPageRef.current !== currentPage) return;
    if (!currentSection || currentSection.blocks.length === 0) return;
    pendingAutoPlayPageRef.current = null;
    const timer = window.setTimeout(() => {
      speech.speakFromStart();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [currentPage, currentSection, speech]);

  const handleListenToggle = () => {
    if (speech.status !== "idle") {
      speech.playOrPause();
      setListenBarOpen(true);
      return;
    }
    if (speech.canListen) {
      setListenBarOpen(true);
      speech.playOrPause();
      return;
    }
    const firstReadable = findNextReadablePage(currentPage + 1) ?? findNextReadablePage(1);
    if (firstReadable) {
      pendingAutoPlayPageRef.current = firstReadable;
      setListenBarOpen(true);
      jumpToPage(firstReadable);
    }
  };

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container || totalPages <= 1) return;
    const midY = container.scrollTop + container.clientHeight * 0.35;
    const canvases = Array.from(container.querySelectorAll("canvas[data-page]")) as HTMLElement[];
    for (const canvas of canvases) {
      if (canvas.offsetTop + canvas.offsetHeight >= midY) {
        const p = Number(canvas.dataset.page || 1);
        if (p !== currentPage) setCurrentPage(p);
        break;
      }
    }
  };

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-[#f4f7fb]"
          : `relative ${heightClass} flex w-full flex-col bg-slate-100`
      }
      aria-label={title}
    >
      {/* Unified Reader Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 sm:px-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1 || status !== "ready"}
            onClick={() => jumpToPage(currentPage - 1)}
            aria-label="Previous page"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-1 font-mono text-[11px] font-medium text-slate-600 tabular-nums">
            Page {currentPage} / {totalPages || "—"}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages || status !== "ready"}
            onClick={() => jumpToPage(currentPage + 1)}
            aria-label="Next page"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              disabled={zoom <= 0.85}
              onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="rounded px-1.5 py-0.5 text-slate-600 hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut className="h-3 w-3" />
            </button>
            <span className="px-1.5 font-mono text-[10.5px] text-slate-700 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              disabled={zoom >= 1.6}
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="rounded px-1.5 py-0.5 text-slate-600 hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setWarmBackdrop((v) => !v)}
            title={warmBackdrop ? "Slate backdrop" : "Warm paper backdrop"}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Sun className="h-3 w-3 text-amber-600" />
            <span className="hidden sm:inline">{warmBackdrop ? "Slate" : "Warm"}</span>
          </button>

          {speechSupported && hasAnyReadablePage && (
            <button
              type="button"
              onClick={handleListenToggle}
              aria-pressed={listenBarOpen || speech.status !== "idle"}
              title="Listen to this page read aloud"
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                speech.status !== "idle" || listenBarOpen
                  ? "border-indigo-600 bg-indigo-600 font-semibold text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            aria-label={fullscreen ? "Exit fullscreen" : "Expand PDF reader"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {speechSupported && hasAnyReadablePage && (listenBarOpen || speech.status !== "idle") && (
        <div
          role="region"
          aria-label="Read aloud player"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3 py-1.5 sm:px-4"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={speech.playOrPause}
              disabled={!speech.canListen}
              className="inline-flex min-h-7 items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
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
              disabled={!speech.canListen || speech.segmentIdx <= 0}
              aria-label="Previous sentence"
              title="Previous part"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipBack className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => speech.stepSegment(1)}
              disabled={!speech.canListen || speech.segmentIdx >= speech.totalSegments - 1}
              aria-label="Next sentence"
              title="Next part"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipForward className="h-3 w-3" />
            </button>

            {speech.status !== "idle" && (
              <button
                type="button"
                onClick={speech.stop}
                aria-label="Stop reading aloud"
                title="Stop"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Square className="h-3 w-3" />
              </button>
            )}

            <span className="ml-1 font-mono text-[10.5px] text-slate-600 tabular-nums">
              {speech.totalSegments > 0 ? `${speech.segmentIdx + 1}/${speech.totalSegments}` : "No text"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="Voice gender"
              title={speech.activeVoiceName ? `Active voice: ${speech.activeVoiceName}` : "Select voice gender"}
              className="inline-flex min-h-7 items-center rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-medium"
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
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Reading speed"
              className="inline-flex min-h-7 items-center rounded-lg border border-slate-200 bg-white p-0.5 text-[10.5px] font-mono"
            >
              {[0.9, 1, 1.2].map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={speech.rate === r}
                  onClick={() => speech.setRate(r)}
                  className={`rounded-md px-1.5 py-0.5 cursor-pointer ${
                    speech.rate === r
                      ? "bg-indigo-600 font-semibold text-white"
                      : "text-slate-600 hover:bg-slate-100"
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
              title="Automatically continue reading into the next page"
              className={`inline-flex min-h-7 items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer ${
                speech.autoAdvance
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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
              className="rounded p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {pageLimitNotice && (
        <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-center text-[11px] font-medium text-amber-800">
          {pageLimitNotice}
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        {status === "loading" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-100/80 text-xs text-slate-500">
            Loading document…
          </div>
        )}
        {status === "error" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-slate-100 px-5 text-center text-xs text-slate-600">
            <p className="max-w-xs leading-relaxed">{message}</p>
            <button
              type="button"
              onClick={() => {
                if (isChunkError) {
                  window.location.reload();
                } else {
                  setRetryCount((prev) => prev + 1);
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-2xs hover:bg-slate-50 cursor-pointer"
            >
              {isChunkError ? "Reload Viewer" : "Try Again"}
            </button>
          </div>
        )}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          onContextMenu={(event) => event.preventDefault()}
          onDragStart={(event) => event.preventDefault()}
          className={`h-full select-none overflow-auto p-3 transition-colors print:hidden ${
            warmBackdrop ? "bg-[#f2ecdf]" : "bg-slate-100"
          }`}
        />
      </div>
    </div>
  );
}
