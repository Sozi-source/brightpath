"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeft, BookOpen, Download, Sparkles } from "lucide-react";

interface ReadingWorkspaceContextValue {
  isReadingMode: boolean;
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
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#07204f] cursor-pointer ${className}`}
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
  const isReadingMode = manualReadingMode ?? canReadInApp;
  const workspaceTopRef = useRef<HTMLDivElement>(null);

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

  return (
    <ReadingWorkspaceContext.Provider
      value={{ isReadingMode, enterReadingMode, exitReadingMode }}
    >
      <div ref={workspaceTopRef} className="scroll-mt-20">
        {isReadingMode && (
          <div className="mb-3 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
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
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{canReadInApp ? "Resource details" : "Pricing & details"}</span>
                </button>
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-semibold tracking-tight text-slate-900">
                    {title}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {accessBadge && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                      canReadInApp
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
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
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 cursor-pointer"
                  >
                    <span>Unlock full notes</span>
                  </button>
                )}

                {canDownload && downloadHref && (
                  <a
                    href={downloadHref}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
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
              ? "w-full"
              : "grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"
          }
        >
          <main className={isReadingMode ? "space-y-0" : "space-y-5"}>
            {!isReadingMode ? <div key="hero">{heroSection}</div> : null}
            <div key="study-pane">{activeStudyPane}</div>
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
