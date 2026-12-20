"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import {
  Save,
  CheckCircle,
  AlertCircle,
  ChevronLeft,
  ArrowRight,
  ArrowLeft,
  Lock,
  Lightbulb,
  HelpCircle,
  BookOpen,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Loader2,
  FileText,
} from "lucide-react";
import type { SectionPolishResult, SectionQuestionGuide } from "@/lib/studio/aiEngine";
import type { NotebookLmPromptItem } from "@/lib/studio/notebookLmHelper";
import type { LibraryEvidenceItem } from "@/lib/studio/researchLibraryRetrieval";
import { SectionReviewThreads } from "@/app/supervisor/[workspaceId]/SectionReviewThreads";
import { UnlockExportModal } from "../../UnlockExportModal";
import type { SectionReviewThread, UserRole } from "@/types/database";

export interface StepItem {
  key: string;
  title: string;
  phase: "proposal" | "project";
  stepNumber: number;
  isDone: boolean;
  isCurrent: boolean;
  isLocked: boolean;
  wordCount: number;
  minWords: number;
}

interface SectionEditorProps {
  workspaceId: string;
  workspaceTitle: string;
  course: string;
  sectionKey: string;
  sectionTitle: string;
  chapterTitle?: string;
  guidance: string;
  rubricMarks?: number;
  minWords?: number;
  phase: "proposal" | "project";
  isLocked: boolean;
  isExportUnlocked?: boolean;
  lockedWordCount?: number;
  currentText: string;
  reviewThreads: SectionReviewThread[];
  currentSectionUpdatedAt: string;
  viewerRole: UserRole;
  canReview: boolean;
  canReply: boolean;
  questionGuide?: SectionQuestionGuide;
  notebookUrl: string;
  notebookTrackName: string;
  notebookPrompts: NotebookLmPromptItem[];
  libraryEvidence?: LibraryEvidenceItem[];
  steps: StepItem[];
  currentStepIndex: number;
  prevStep: { key: string; title: string } | null;
  nextStep: { key: string; title: string } | null;
  saveAction: (formData: FormData) => Promise<void>;
  polishAction?: (formData: FormData) => Promise<SectionPolishResult>;
}

export function SectionEditor({
  workspaceId,
  workspaceTitle,
  course,
  sectionKey,
  sectionTitle,
  chapterTitle = "Chapter",
  guidance,
  minWords = 30,
  isLocked,
  isExportUnlocked = true,
  lockedWordCount,
  currentText: initialText,
  reviewThreads,
  currentSectionUpdatedAt,
  viewerRole,
  canReview,
  canReply,
  questionGuide,
  notebookUrl,
  notebookTrackName,
  notebookPrompts,
  libraryEvidence = [],
  steps,
  currentStepIndex,
  prevStep,
  nextStep,
  saveAction,
  polishAction,
}: SectionEditorProps) {
  const [text, setText] = useState(initialText);
  const [isPending, startTransition] = useTransition();
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [showNotebookPanel, setShowNotebookPanel] = useState(false);
  const [showLibraryPanel, setShowLibraryPanel] = useState(false);
  const [, setShowCopyWarning] = useState(false);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [isPolishing, startPolishing] = useTransition();
  const [polishResult, setPolishResult] = useState<SectionPolishResult | null>(null);

  useEffect(() => {
    if (isExportUnlocked === false) {
      const handleBeforePrint = (e: Event) => {
        e.preventDefault();
        setShowCopyWarning(true);
        setTimeout(() => setShowCopyWarning(false), 4000);
      };
      window.addEventListener("beforeprint", handleBeforePrint);
      return () => window.removeEventListener("beforeprint", handleBeforePrint);
    }
  }, [isExportUnlocked]);

  const isContentRedacted = isExportUnlocked === false && typeof lockedWordCount === "number" && lockedWordCount > 0;
  const wordsCount = isContentRedacted
    ? lockedWordCount
    : text.trim()
      ? text.trim().split(/\s+/).length
      : 0;
  const isMinMet = wordsCount >= minWords;

  const handleCopyAndLaunchNotebook = async (item: NotebookLmPromptItem) => {
    try {
      await navigator.clipboard.writeText(item.prompt);
      setCopiedPromptId(item.id);
      setTimeout(() => setCopiedPromptId(null), 4000);
    } catch {
      // Fallback if clipboard permission denied
    }
    window.open(notebookUrl, "_blank", "noopener,noreferrer");
  };

  const handleSave = () => {
    if (isLocked || isContentRedacted) return;
    setSaveStatus("idle");
    setErrorMessage("");

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("workspaceId", workspaceId);
        formData.append("sectionKey", sectionKey);
        formData.append("text", text);
        await saveAction(formData);
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 3500);
      } catch (err: unknown) {
        setSaveStatus("error");
        setErrorMessage(err instanceof Error ? err.message : "Failed to save section.");
      }
    });
  };

  const handlePolish = () => {
    if (!polishAction || isLocked || !text.trim()) return;
    setErrorMessage("");
    setPolishResult(null);
    startPolishing(async () => {
      try {
        const formData = new FormData();
        formData.append("workspaceId", workspaceId);
        formData.append("sectionKey", sectionKey);
        formData.append("draftText", text);
        setPolishResult(await polishAction(formData));
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Could not polish this draft.");
      }
    });
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* 1. Context Ribbon: Workspace Link & Step Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={`/studio/${workspaceId}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Workspace</span>
          </Link>

          <div className="min-w-0">
            <span className="bp-project-title block text-[13px] truncate">
              {workspaceTitle || course}
            </span>
            <span className="block text-[11px] text-slate-500">
              {chapterTitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <span className="text-[11px] font-semibold text-white bg-[#092B68] border border-[#092B68] px-2.5 py-1 rounded-md">
            Section {currentStepIndex + 1} of {steps.length}
          </span>
          <span
            className={`text-[11px] font-mono px-2.5 py-1 rounded-md border transition-colors ${
              isMinMet && wordsCount > 0
                ? "bg-emerald-700 text-white border-emerald-700 font-semibold"
                : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            {wordsCount} / {minWords} words
          </span>
        </div>
      </div>

      {/* 2. Visual Step Progression Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-2 sm:p-2.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {steps.map((st) => {
            const isCurrent = st.isCurrent;
            const isDone = st.isDone;
            const isSecLocked = st.isLocked;

            if (isSecLocked) {
              return (
                <div
                  key={st.key}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 bg-slate-50 border border-slate-100 cursor-not-allowed"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>
                    {st.stepNumber}. {st.title}
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={st.key}
                href={`/studio/${workspaceId}/write/${encodeURIComponent(st.key)}`}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isCurrent
                    ? "bg-indigo-600 text-white shadow-xs"
                    : isDone
                    ? "bg-emerald-700 text-white hover:bg-emerald-800 border border-emerald-700"
                    : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-300"
                }`}
              >
                {isDone && !isCurrent ? (
                  <CheckCircle className="h-3.5 w-3.5 text-white shrink-0" />
                ) : (
                  <span
                    className={`inline-flex items-center justify-center h-4 w-4 rounded-full text-[10px] font-mono ${
                      isCurrent ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {st.stepNumber}
                  </span>
                )}
                <span className="truncate max-w-[140px] sm:max-w-none">{st.title}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 3. Unified Writing Canvas */}
      {isLocked ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="h-1 w-full flex">
            <div className="h-full w-3/5 bg-blue-700" />
            <div className="h-full w-2/5 bg-amber-500" />
          </div>
          <div className="p-8 text-center space-y-3">
            <div className="h-12 w-12 rounded-xl bg-[#F5A000] text-[#092B68] flex items-center justify-center mx-auto">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Section Locked
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Chapters unlock once your Project Topic is approved by your supervisor.
            </p>
            <div className="pt-2">
              <Link
                href={`/studio/${workspaceId}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors"
              >
                <span>Return to Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Two-Tone KEC Accent Stripe */}
          <div className="h-1 w-full flex">
            <div className="h-full w-3/5 bg-blue-700" />
            <div className="h-full w-2/5 bg-amber-500" />
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {/* Canvas Header & Primary Controls */}
            <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-100 pb-3">
              <div>
                <h1 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
                  {sectionTitle}
                </h1>
                <p className="text-xs text-slate-500">
                  {chapterTitle} • Minimum target: {minWords} words
                </p>
              </div>

              <div className="flex items-center gap-2">
                {polishAction && (
                  <button
                    type="button"
                    onClick={handlePolish}
                    disabled={isPolishing || isLocked || !text.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F5A000] hover:bg-amber-400 text-[#092B68] border border-[#F5A000] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isPolishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    <span>{isPolishing ? "Polishing..." : "Polish my draft"}</span>
                  </button>
                )}
                {libraryEvidence.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowLibraryPanel(!showLibraryPanel)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      showLibraryPanel
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                        : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Source Library ({libraryEvidence.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNotebookPanel(!showNotebookPanel)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    showNotebookPanel
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>NotebookLM Library</span>
                </button>

                {isContentRedacted ? (
                  <UnlockExportModal
                    workspaceId={workspaceId}
                    businessTitle={workspaceTitle || course}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isPending}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>
                      {isPending ? "Saving..." : saveStatus === "saved" ? "Saved ✓" : "Save Draft"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {polishResult && (
              <div className="rounded-lg border border-slate-200 border-l-4 border-l-[#092B68] bg-white p-4 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-slate-900">Review polished draft</h2>
                  <span className="text-[11px] text-slate-600">Your current draft is unchanged until you apply this.</span>
                </div>
                <div className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {polishResult.polishedText}
                </div>
                {polishResult.warnings.map((warning) => (
                  <p key={warning} className="text-[11px] text-amber-800">{warning}</p>
                ))}
                {polishResult.citations.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                      Cited verified sources
                    </span>
                    {polishResult.citations.map((citation) => (
                      <div key={`${citation.origin || "static"}-${citation.id}`} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
                        <span className="min-w-0">
                          <span className="font-semibold text-slate-900">{citation.inText}</span>{" "}
                          <span className="text-slate-600">{citation.reference}</span>
                        </span>
                        {citation.sourceId && (
                          <a
                            href={`/api/research/sources/${citation.sourceId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 font-semibold text-indigo-700 hover:underline"
                          >
                            Open PDF
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPolishResult(null)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Keep my draft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setText(polishResult.polishedText);
                      setPolishResult(null);
                      setSaveStatus("idle");
                    }}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Apply polish
                  </button>
                </div>
              </div>
            )}

            {showLibraryPanel && libraryEvidence.length > 0 && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
                      <FileText className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <span className="text-xs font-semibold text-slate-900 block">
                        Matched verified library passages
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Grounded evidence pulled automatically from uploaded PDFs
                      </span>
                    </div>
                  </div>
                  <Link
                    href={`/studio/${workspaceId}/research`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-indigo-700 border border-slate-300 shadow-2xs"
                  >
                    <span>Open Research Desk</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="space-y-2">
                  {libraryEvidence.map((item) => (
                    <div key={item.tokenId} className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {item.title}
                          {item.pageNumber ? <span className="ml-1.5 font-normal text-slate-500">· p. {item.pageNumber}</span> : null}
                        </span>
                        <a
                          href={`/api/research/sources/${item.sourceId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline"
                        >
                          Open PDF
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-600 line-clamp-4">
                        {item.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Expandable Zero-Quota NotebookLM Companion Bar */}
            {showNotebookPanel && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-[#092B68] text-white">
                      <BookOpen className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <span className="text-xs font-semibold text-slate-900 block">
                        {notebookTrackName}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Click a query to copy it and open Google NotebookLM for verified Kenyan facts &amp; citations
                      </span>
                    </div>
                  </div>

                  <a
                    href={notebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-indigo-700 border border-slate-300 shadow-2xs transition-colors self-start sm:self-auto shrink-0"
                  >
                    <span>Open NotebookLM</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {notebookPrompts.map((item) => {
                    const isCopied = copiedPromptId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleCopyAndLaunchNotebook(item)}
                        className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                          isCopied
                            ? "bg-emerald-700 border-emerald-700 text-white"
                            : "bg-white hover:border-[#092B68] border-slate-200 text-slate-800 shadow-2xs"
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className={`text-xs font-semibold ${isCopied ? "text-white" : "text-slate-900"}`}>
                              {item.label}
                            </span>
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-white shrink-0" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            )}
                          </div>
                          <p className={`text-[11px] line-clamp-1 ${isCopied ? "text-white/85" : "text-slate-500"}`}>
                            {item.shortHint}
                          </p>
                        </div>

                        <span className={`text-[10px] font-mono font-semibold flex items-center gap-1 ${isCopied ? "text-white" : "text-[#092B68]"}`}>
                          {isCopied ? (
                            <span>Copied! Paste in NotebookLM ✓</span>
                          ) : (
                            <>
                              <span>Copy Query &amp; Launch</span>
                              <ExternalLink className="h-3 w-3" />
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Error banner if save fails */}
            {saveStatus === "error" && (
              <div className="rounded-lg bg-white border border-slate-200 border-l-4 border-l-rose-700 p-2.5 text-xs font-semibold text-rose-800 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>{errorMessage || "Failed to save draft."}</span>
              </div>
            )}

            {/* Prominent Open-Ended Guided Question Card */}
            <div className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200 border-t-4 border-t-[#092B68] shadow-2xs space-y-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#092B68] text-white shrink-0 mt-0.5 shadow-2xs">
                  <HelpCircle className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-white bg-[#092B68] px-2 py-0.5 rounded">
                    Guided Question Prompt
                  </span>
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900 tracking-tight leading-snug">
                    {questionGuide?.mainQuestion || `What are your core ideas for ${sectionTitle}?`}
                  </h2>
                </div>
              </div>

              {questionGuide && questionGuide.subQuestions.length > 0 && (
                <div className="pl-11 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-700 block">
                    Points to include in your draft:
                  </span>
                  <ul className="list-disc list-inside space-y-0.5 text-xs text-slate-600">
                    {questionGuide.subQuestions.map((q, idx) => (
                      <li key={idx} className="leading-relaxed">{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Academic Syllabus Target Line */}
              <div className="pl-11 pt-1 border-t border-indigo-100/80 flex items-center gap-1.5 text-[11px] text-slate-500">
                <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span className="font-medium text-slate-700">Academic Target:</span>
                <span className="truncate">{guidance}</span>
              </div>
            </div>

            <section aria-label="Supervisor comments" className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="mb-3">
                <h2 className="text-sm font-semibold tracking-tight text-slate-900">Section feedback</h2>
                <p className="mt-0.5 text-xs text-slate-600">Reply to comments on selected text.</p>
              </div>
              <SectionReviewThreads
                workspaceId={workspaceId}
                sectionKey={sectionKey}
                threads={reviewThreads}
                viewerRole={viewerRole}
                canReview={canReview}
                canReply={canReply}
                currentSectionUpdatedAt={currentSectionUpdatedAt}
                onApplySuggestion={(quotedText, suggestedText) => {
                  const occurrences = text.split(quotedText).length - 1;
                  if (occurrences !== 1) return false;
                  setText(text.replace(quotedText, suggestedText));
                  setSaveStatus("idle");
                  return true;
                }}
              />
            </section>

            {/* Locked Workspace Content Protection Notice & Redacted Manuscript View */}
            {isContentRedacted ? (
              <div
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6 space-y-5 select-none"
                style={{ userSelect: "none", WebkitUserSelect: "none" }}
                onCopy={(e) => e.preventDefault()}
                onCut={(e) => e.preventDefault()}
                onContextMenu={(e) => e.preventDefault()}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[#F5A000] text-[#092B68]">
                      <Lock className="h-4 w-4" />
                    </span>
                    <div>
                      <span className="text-xs font-semibold text-slate-900 block">
                        Generated Manuscript Locked ({wordsCount} words ready)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Full raw text, section editing, and Word (.docx) export unlock after the one-time production payment.
                      </span>
                    </div>
                  </div>
                  <UnlockExportModal
                    workspaceId={workspaceId}
                    businessTitle={workspaceTitle || course}
                  />
                </div>

                {/* Short 22-word non-selectable teaser */}
                <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 relative overflow-hidden">
                  <p className="text-xs sm:text-sm text-slate-700 font-sans leading-relaxed">
                    {text}
                  </p>
                  {/* Redacted placeholder skeleton lines (no raw text in DOM) */}
                  <div className="space-y-2.5 pt-2 blur-[4px] opacity-60 pointer-events-none" aria-hidden="true">
                    <div className="h-3 w-11/12 rounded bg-slate-300" />
                    <div className="h-3 w-full rounded bg-slate-300" />
                    <div className="h-3 w-10/12 rounded bg-slate-300" />
                    <div className="h-3 w-9/12 rounded bg-slate-300" />
                    <div className="h-20 w-full rounded-lg bg-slate-200 border border-slate-300 mt-3" />
                    <div className="h-3 w-full rounded bg-slate-300" />
                    <div className="h-3 w-4/5 rounded bg-slate-300" />
                  </div>
                </div>
              </div>
            ) : (
              <div className={isExportUnlocked === false ? "select-none relative" : "relative"}>
                <textarea
                  id="editorTextarea"
                  rows={14}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={
                    questionGuide?.placeholderExample ||
                    "Write your section draft here in clear, concise language..."
                  }
                  className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-lg p-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 leading-relaxed font-sans placeholder:text-slate-400 min-h-[320px]"
                />
              </div>
            )}

            {/* Step Navigation Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div>
                {prevStep ? (
                  <Link
                    href={`/studio/${workspaceId}/write/${encodeURIComponent(prevStep.key)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Previous: {prevStep.title}</span>
                  </Link>
                ) : (
                  <span className="text-xs text-slate-400">First section</span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {nextStep ? (
                  <Link
                    href={`/studio/${workspaceId}/write/${encodeURIComponent(nextStep.key)}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#092B68] hover:bg-[#0c3780] text-white border border-[#092B68] transition-colors"
                  >
                    <span>Next: {nextStep.title}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <Link
                    href={`/studio/${workspaceId}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
                  >
                    <span>Return to Workspace Overview</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
