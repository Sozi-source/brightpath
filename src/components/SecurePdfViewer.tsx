"use client";

import { useEffect, useRef, useState } from "react";

interface SecurePdfViewerProps {
  src: string;
  title: string;
  heightClass?: string;
  maxPages?: number;
}

/**
 * Renders a PDF onto canvases inside the page, so it works on every browser
 * (including mobile, where embedded PDFs show only an "Open" button) and offers
 * no toolbar, download or open-in-new-tab controls.
 */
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

export function SecurePdfViewer({ src, title, heightClass = "h-[560px]", maxPages = 40 }: SecurePdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState("");
  const [isChunkError, setIsChunkError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [pageLimitNotice, setPageLimitNotice] = useState("");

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
          try { reason = (await response.json()).error || reason; } catch { /* keep default */ }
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
        if (pdf.numPages > total) {
          setPageLimitNotice(`Showing the first ${total} of ${pdf.numPages} pages.`);
        } else {
          setPageLimitNotice("");
        }

        for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (width / base.width) * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / ratio)}px`;
          canvas.style.height = `${Math.floor(viewport.height / ratio)}px`;
          canvas.className = "mx-auto mb-3 block rounded-sm bg-white shadow-xs";
          container.appendChild(canvas);
          const context = canvas.getContext("2d");
          if (!context) continue;
          await page.render({ canvasContext: context, viewport }).promise;
          if (pageNumber === 1) setStatus("ready");
        }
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
  }, [src, maxPages, retryCount]);

  return (
    <div className={`relative ${heightClass} flex w-full flex-col bg-slate-100`} aria-label={title}>
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500">Loading preview…</div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-5 text-center text-xs text-slate-600">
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
            {isChunkError ? "Reload Preview" : "Try Again"}
          </button>
        </div>
      )}
      {pageLimitNotice && (
        <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-3 py-2 text-center text-[11px] font-medium text-amber-800">
          {pageLimitNotice}
        </div>
      )}
      <div
        ref={containerRef}
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
        className="min-h-0 flex-1 select-none overflow-y-auto p-3 print:hidden"
      />
    </div>
  );
}
