"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeft, BookOpen, Download, Sparkles } from "lucide-react";

export type ReaderSurfaceTheme = "white" | "warm" | "dark";

const READER_THEME_KEY = "bp_reader_theme";

interface ReadingWorkspaceContextValue {
  isReadingMode: boolean;
  readerTheme: ReaderSurfaceTheme;
  setReaderTheme: (next: ReaderSurfaceTheme) => void;
  enterReadingMode: () => void;
  exitReadingMode: () => void;
}

const ReadingWorkspaceContext = createContext<ReadingWorkspaceContextValue | null>(null);

export function useReadingWorkspace(): ReadingWorkspaceContextValue | null {
  return useContext(ReadingWorkspaceContext);
}

interface ReadingStartButtonProps {
  label?: string;
  className?: string;
  targetId?: string;
}

export function ReadingStartButton({
  label = "Start Reading",
  className = "",
  targetId = "reader",
}: ReadingStartButtonProps) {
  const workspace = useReadingWorkspace();

  const handleClick = () => {
    if (workspace) {
      workspace.enterReadingMode();
    } else {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#07204f] cursor-pointer ${className}`}
    >
      <BookOpen className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}

interface ProductReadingWorkspaceProps {
  title: string;
  canReadInApp: boolean;
  canDownload: boolean;
  downloadHref?: string;
  accessBadge?: string;
  heroSection: ReactNode;
  readerSection: ReactNode;
  previewSection: ReactNode;
  detailsAndReviews: ReactNode;
  sidebar: ReactNode;
}

export function ProductReadingWorkspace({
  title,
  canReadInApp,
  canDownload,
  downloadHref,
  accessBadge,
  heroSection,
  readerSection,
  previewSection,
  detailsAndReviews,
  sidebar,
}: ProductReadingWorkspaceProps) {
  const [manualReadingMode, setManualReadingMode] = useState<boolean | null>(null);
  const [readerTheme, setReaderThemeState] = useState<ReaderSurfaceTheme>("white");
  const isReadingMode = manualReadingMode ?? canReadInApp;
  const workspaceTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    try {
      const saved = window.localStorage.getItem(READER_THEME_KEY);
      if (saved === "white" || saved === "warm" || saved === "dark") {
        queueMicrotask(() => {
          if (!cancelled) setReaderThemeState(saved);
        });
        return () => {
          cancelled = true;
        };
      }
      const mql = window.matchMedia("(prefers-color-scheme: dark)");
      if (mql.matches) {
        queueMicrotask(() => {
          if (!cancelled) setReaderThemeState("dark");
        });
      }
      const handleSystemChange = (event: MediaQueryListEvent) => {
        if (!window.localStorage.getItem(READER_THEME_KEY)) {
          setReaderThemeState(event.matches ? "dark" : "white");
        }
      };
      mql.addEventListener("change", handleSystemChange);
      return () => {
        cancelled = true;
        mql.removeEventListener("change", handleSystemChange);
      };
    } catch {
      return undefined;
    }
  }, []);

  const setReaderTheme = useCallback((next: ReaderSurfaceTheme) => {
    setReaderThemeState(next);
    try {
      window.localStorage.setItem(READER_THEME_KEY, next);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const enterReadingMode = useCallback(() => {
    setManualReadingMode((prev) => {
      const current = prev ?? canReadInApp;
      if (!current) {
        requestAnimationFrame(() => {
          workspaceTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      return true;
    });
  }, [canReadInApp]);

  const exitReadingMode = useCallback(() => {
    setManualReadingMode(false);
  }, []);

  const activeStudyPane = canReadInApp ? readerSection : previewSection;
  const secondaryPreviewPane = canReadInApp ? previewSection : null;

  const isDarkStage = isReadingMode && readerTheme === "dark";
  const isWarmStage = isReadingMode && readerTheme === "warm";

  return (
    <ReadingWorkspaceContext.Provider
      value={{
        isReadingMode,
        readerTheme,
        setReaderTheme,
        enterReadingMode,
        exitReadingMode,
      }}
    >
      <div
        ref={workspaceTopRef}
        className={`scroll-mt-20 transition-colors ${
          isReadingMode
            ? `fixed inset-0 z-40 flex flex-col overflow-hidden p-2 sm:p-3 ${
                isDarkStage
                  ? "bg-[#0a0e14] text-slate-100"
                  : isWarmStage
                  ? "bg-[#efe5cf] text-stone-900"
                  : "bg-[#f4f7fb] text-slate-900"
              }`
            : ""
        }`}
      >
        {isReadingMode && (
          <div
            data-reader-theme={readerTheme}
            className={`mb-2 shrink-0 overflow-hidden rounded-xl border shadow-xs transition-colors ${
              isDarkStage
                ? "border-[#263244] bg-[#0f141d] text-slate-100"
                : isWarmStage
                ? "border-[#e2d6bc] bg-[#f6efe0] text-stone-900"
                : "border-slate-200 bg-white text-slate-900"
            }`}
          >
            {/* Institutional 2-tone stripe */}
            <div className="flex h-1 w-full" aria-hidden="true">
              <div className="w-[60%] bg-[#092B68]" />
              <div className="w-[40%] bg-amber-400" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 sm:px-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={exitReadingMode}
                  className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isDarkStage
                      ? "border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800 hover:text-white"
                      : isWarmStage
                      ? "border-[#d8c9aa] bg-[#fbf7ec] text-stone-800 hover:bg-[#f0e5ce]"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{canReadInApp ? "Resource details" : "Pricing & details"}</span>
                </button>
                <div className="min-w-0">
                  <h1
                    className={`truncate text-sm font-semibold tracking-tight ${
                      isDarkStage ? "text-slate-100" : "text-slate-900"
                    }`}
                  >
                    {title}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {accessBadge && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                      canReadInApp
                        ? isDarkStage
                          ? "border border-emerald-500/30 bg-emerald-950/60 text-emerald-300"
                          : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                        : isDarkStage
                        ? "border border-amber-500/30 bg-amber-950/60 text-amber-300"
                        : "border border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {!canReadInApp && <Sparkles className="h-3 w-3" />}
                    <span>{accessBadge}</span>
                  </span>
                )}

                {!canReadInApp && (
                  <button
                    type="button"
                    onClick={exitReadingMode}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 cursor-pointer"
                  >
                    <span>Unlock full notes</span>
                  </button>
                )}

                {canDownload && downloadHref && (
                  <a
                    href={downloadHref}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      isDarkStage
                        ? "border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Download</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        <div
          className={
            isReadingMode
              ? "flex min-h-0 flex-1 w-full flex-col"
              : "grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"
          }
        >
          <main className={isReadingMode ? "flex min-h-0 flex-1 flex-col" : "space-y-5"}>
            {!isReadingMode ? <div key="hero">{heroSection}</div> : null}
            <div
              key="study-pane"
              className={
                isReadingMode
                  ? "flex min-h-0 flex-1 flex-col [&>section]:flex [&>section]:min-h-0 [&>section]:flex-1 [&>section]:flex-col"
                  : undefined
              }
            >
              {activeStudyPane}
            </div>
            {!isReadingMode && secondaryPreviewPane ? (
              <div key="secondary-preview">{secondaryPreviewPane}</div>
            ) : null}
            {!isReadingMode ? <div key="details">{detailsAndReviews}</div> : null}
          </main>
          {!isReadingMode ? <div key="sidebar">{sidebar}</div> : null}
        </div>
      </div>
    </ReadingWorkspaceContext.Provider>
  );
}
