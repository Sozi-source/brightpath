"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Save,
  CheckCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Lock,
  Sparkles,
  Loader2,
} from "lucide-react";
import type { SectionPolishResult, SectionQuestionGuide } from "@/lib/studio/drafts/aiEngine";
import type { PolishQuotaStatus } from "@/lib/studio/quotas/polishQuota";
import { UnlockExportModal } from "../../UnlockExportModal";
import { UpgradeAccessModal } from "@/components/studio/UpgradeAccessModal";
import { SectionCompanionRail } from "./SectionCompanionRail";
import { HarperWritingSurface } from "@/components/studio/HarperWritingSurface";
import { extractDiagramBlocks, VectorDiagram } from "@/components/diagrams/VectorDiagram";
import type { ProductionPassPlan } from "@/lib/billing/productionPassPlans";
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
  isContentRedacted?: boolean;
  lockedWordCount?: number;
  polishQuota?: PolishQuotaStatus;
  exportFeeKes?: number;
  passPlans?: ProductionPassPlan[];
  currentText: string;
  reviewThreads: SectionReviewThread[];
  currentSectionUpdatedAt: string;
  viewerRole: UserRole;
  canReview: boolean;
  canReply: boolean;
  questionGuide?: SectionQuestionGuide;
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
  isContentRedacted: isContentRedactedProp,
  lockedWordCount,
  polishQuota,
  exportFeeKes = 350,
  passPlans = [],
  currentText: initialText,
  reviewThreads,
  currentSectionUpdatedAt,
  viewerRole,
  canReview,
  canReply,
  questionGuide,
  steps,
  currentStepIndex,
  prevStep,
  nextStep,
  saveAction,
  polishAction,
}: SectionEditorProps) {
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [savedBaseline, setSavedBaseline] = useState(initialText);
  const [isPending, startTransition] = useTransition();
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [, setShowCopyWarning] = useState(false);
  const [isPolishing, startPolishing] = useTransition();
  const [polishResult, setPolishResult] = useState<SectionPolishResult | null>(null);
  const [polishRemaining, setPolishRemaining] = useState<number>(
    polishQuota?.remaining ?? 0
  );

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

  const isContentRedacted =
    typeof isContentRedactedProp === "boolean"
      ? isContentRedactedProp
      : isExportUnlocked === false && typeof lockedWordCount === "number" && lockedWordCount > 0;
  const isEditable = !isLocked && !isContentRedacted;
  const isDirty = text !== savedBaseline;

  const wordsCount = isContentRedacted
    ? (lockedWordCount ?? 0)
    : text.trim()
      ? text.trim().split(/\s+/).length
      : 0;
  const isMinMet = wordsCount >= minWords;
  const diagramBlocks = isContentRedacted ? [] : extractDiagramBlocks(text);

  const persistDraft = async (): Promise<boolean> => {
    if (!isEditable) return true;
    setSaveStatus("idle");
    setErrorMessage("");
    try {
      const formData = new FormData();
      formData.append("workspaceId", workspaceId);
      formData.append("sectionKey", sectionKey);
      formData.append("text", text);
      await saveAction(formData);
      setSavedBaseline(text);
      setSaveStatus("saved");
      return true;
    } catch (err: unknown) {
      setSaveStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "Failed to save section.");
      return false;
    }
  };

  const handleSave = () => {
    if (!isEditable) return;
    startTransition(async () => {
      const ok = await persistDraft();
      if (ok) setTimeout(() => setSaveStatus("idle"), 3000);
    });
  };

  const handleSaveAndNext = (targetHref: string) => {
    startTransition(async () => {
      if (isEditable && isDirty) {
        const ok = await persistDraft();
        if (!ok) return;
      }
      router.push(targetHref);
    });
  };

  const handlePolish = () => {
    if (!polishAction || !isEditable || !text.trim()) return;
    if (polishQuota && !polishQuota.isUnlimited && polishRemaining <= 0) {
      setSaveStatus("error");
      setErrorMessage(
        polishQuota.tier === "sandbox"
          ? "Free AI Polish limit reached (5/5). Unlock Production or refer a classmate (+15 polishes)."
          : "AI Polish quota reached for this plan."
      );
      return;
    }
    setErrorMessage("");
    setSaveStatus("idle");
    setPolishResult(null);
    startPolishing(async () => {
      try {
        const formData = new FormData();
        formData.append("workspaceId", workspaceId);
        formData.append("sectionKey", sectionKey);
        formData.append("draftText", text);
        const res = await polishAction(formData);
        setPolishResult(res);
        if (typeof res.quotaRemaining === "number") {
          setPolishRemaining(res.quotaRemaining);
        } else if (polishQuota && !polishQuota.isUnlimited) {
          setPolishRemaining((prev) => Math.max(0, prev - 1));
        }
      } catch (error) {
        setSaveStatus("error");
        setErrorMessage(error instanceof Error ? error.message : "Could not polish this draft.");
      }
    });
  };

  const handleInsertSnippet = (snippet: string) => {
    if (!isEditable) return;
    setText((prev) => {
      const clean = prev.trimEnd();
      if (!clean) return snippet;
      const sep = snippet.startsWith("(") ? " " : "\n\n";
      return `${clean}${sep}${snippet}`;
    });
    setSaveStatus("idle");
  };

  return (
    <div className="space-y-3.5 max-w-6xl mx-auto">
      {/* 1. Single Compact Context & Chapter Step Bar (Mobile-responsive, zero truncation) */}
      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Link
              href={`/studio/${workspaceId}`}
              className="inline-flex h-7 sm:h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 sm:px-2.5 text-[11px] sm:text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Workspace</span>
            </Link>
            <span className="bp-project-title text-[12.5px] sm:text-sm leading-snug text-slate-800 break-words">
              {workspaceTitle || course}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="rounded-md bg-slate-100 px-1.5 sm:px-2 py-0.5 sm:py-1 font-mono text-[10.5px] sm:text-[11px] font-medium text-slate-700">
              {currentStepIndex + 1}/{steps.length}
            </span>
            <span
              className={`rounded-md border px-1.5 sm:px-2 py-0.5 sm:py-1 font-mono text-[10.5px] sm:text-[11px] transition-colors ${
                isMinMet && wordsCount > 0
                  ? "border-emerald-200 bg-emerald-50 font-medium text-emerald-700"
                  : "border-slate-200 bg-white text-slate-600"
              }`}
            >
              {wordsCount}/{minWords}w
            </span>
            <div className="hidden sm:flex items-center gap-1">
              {prevStep && (
                <Link
                  href={`/studio/${workspaceId}/write/${encodeURIComponent(prevStep.key)}`}
                  aria-label={`Previous: ${prevStep.title}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Link>
              )}
              {nextStep && (
                <Link
                  href={`/studio/${workspaceId}/write/${encodeURIComponent(nextStep.key)}`}
                  aria-label={`Next: ${nextStep.title}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Chapter Section Pills (full names, no truncation) */}
        <div className="bp-chip-rail flex items-center gap-1.5 pb-0.5">
          {steps.map((st) => {
            if (st.isLocked) {
              return (
                <div
                  key={st.key}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-100 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-400 cursor-not-allowed whitespace-nowrap"
                >
                  <Lock className="h-3 w-3 shrink-0" />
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  st.isCurrent
                    ? "bg-indigo-600 text-white"
                    : st.isDone
                    ? "border border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100/70"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {st.isDone && !st.isCurrent ? (
                  <CheckCircle className="h-3 w-3 text-emerald-600 shrink-0" />
                ) : (
                  <span className="font-mono text-[10px] opacity-80">{st.stepNumber}.</span>
                )}
                <span>{st.title}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 2. Main Focus Workspace: Writing Canvas (left) + Guided Questions & Sources (right) */}
      {isLocked ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex h-1 w-full">
            <div className="h-full w-3/5 bg-blue-700" />
            <div className="h-full w-2/5 bg-amber-500" />
          </div>
          <div className="p-8 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Section Locked</h2>
            <p className="mx-auto max-w-sm text-xs text-slate-500">
              Chapters unlock once your topic is approved by your supervisor.
            </p>
            <div className="pt-1">
              <Link
                href={`/studio/${workspaceId}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
              >
                <span>Return to Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 items-start lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* LEFT: Writing Canvas immediately above the fold */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex h-1 w-full">
              <div className="h-full w-3/5 bg-blue-700" />
              <div className="h-full w-2/5 bg-amber-500" />
            </div>

            <div className="p-3.5 sm:p-5 space-y-3">
              {/* Editor Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="min-w-0">
                  <span className="text-[10.5px] sm:text-[11px] font-medium text-slate-500 block">
                    {chapterTitle}
                  </span>
                  <h1 className="bp-project-title text-base sm:text-lg text-slate-900 leading-snug">
                    {sectionTitle}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {polishAction &&
                    (polishQuota && !polishQuota.isUnlimited && polishRemaining <= 0 ? (
                      <UpgradeAccessModal
                        workspaceId={workspaceId}
                        businessTitle={workspaceTitle || course}
                        exportFeeKes={exportFeeKes}
                        plans={passPlans}
                        triggerLabel="Upgrade · 0 left"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={handlePolish}
                        disabled={isPolishing || !isEditable || !text.trim()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d48806] bg-[#F5A000] px-2.5 sm:px-3 text-[11.5px] sm:text-xs font-semibold text-slate-950 shadow-2xs hover:bg-[#df9100] transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
                      >
                        {isPolishing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-950" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-slate-950" />
                        )}
                        <span>
                          {isPolishing
                            ? "Polishing..."
                            : polishQuota && !polishQuota.isUnlimited
                              ? `Polish Draft (${polishRemaining} left)`
                              : "Polish Draft"}
                        </span>
                      </button>
                    ))}

                  {isContentRedacted ? (
                    <UnlockExportModal
                      workspaceId={workspaceId}
                      businessTitle={workspaceTitle || course}
                      amountKes={exportFeeKes}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isPending}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 sm:px-3.5 text-[11.5px] sm:text-xs font-medium text-white shadow-2xs hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>
                        {isPending
                          ? "Saving..."
                          : saveStatus === "saved" && !isDirty
                          ? "Saved"
                          : isDirty
                          ? "Save Draft"
                          : "Saved"}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {saveStatus === "error" && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" />
                  <span>{errorMessage || "Failed to save draft."}</span>
                </div>
              )}

              {/* AI Polish Review Diff */}
              {polishResult && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-slate-900">
                      Review Polished Draft
                    </h2>
                    <span className="text-[11px] text-slate-500">
                      Original kept until you apply
                    </span>
                  </div>
                  <div className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {polishResult.polishedText}
                  </div>
                  {polishResult.warnings.map((warning) => (
                    <p key={warning} className="text-[11px] text-amber-800">
                      {warning}
                    </p>
                  ))}
                  {polishResult.citations.length > 0 && (
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                        Cited verified sources
                      </span>
                      {polishResult.citations.map((citation) => (
                        <div
                          key={`${citation.origin || "static"}-${citation.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700"
                        >
                          <span className="min-w-0">
                            <span className="font-semibold text-slate-900">{citation.inText}</span>{" "}
                            <span className="text-slate-600">{citation.reference}</span>
                          </span>
                          {citation.sourceId && (
                            <a
                              href={`/api/research/sources/${citation.sourceId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 font-medium text-indigo-700 hover:underline"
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
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      Keep Original
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setText(polishResult.polishedText);
                        setPolishResult(null);
                        setSaveStatus("idle");
                      }}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                    >
                      Apply Polish
                    </button>
                  </div>
                </div>
              )}

              {/* Writing Surface or Redacted Lock View */}
              {isContentRedacted ? (
                <div
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4 select-none"
                  style={{ userSelect: "none", WebkitUserSelect: "none" }}
                  onCopy={(e) => e.preventDefault()}
                  onCut={(e) => e.preventDefault()}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                        <Lock className="h-4 w-4" />
                      </span>
                      <div>
                        <span className="text-xs font-semibold text-slate-900 block">
                          Generated Draft Ready ({wordsCount} words)
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Unlock Production to edit full text and export Word (.docx).
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5">
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{text}</p>
                    <div
                      className="space-y-2 pt-2 blur-[4px] opacity-60 pointer-events-none"
                      aria-hidden="true"
                    >
                      <div className="h-3 w-11/12 rounded bg-slate-300" />
                      <div className="h-3 w-full rounded bg-slate-300" />
                      <div className="h-3 w-10/12 rounded bg-slate-300" />
                    </div>
                  </div>
                </div>
              ) : (
                <HarperWritingSurface
                  id="editorTextarea"
                  text={text}
                  workspaceTitle={workspaceTitle}
                  ariaLabel={`${sectionTitle} draft`}
                  placeholder={
                    questionGuide?.placeholderExample ||
                    "Write your section draft here in clear, academic language..."
                  }
                  enabled={isEditable}
                  noSelect={isExportUnlocked === false}
                  onChangeText={(nextText) => {
                    setText(nextText);
                    setSaveStatus("idle");
                  }}
                />
              )}

              {diagramBlocks.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Rendered Vector Diagrams ({diagramBlocks.length})
                    </span>
                  </div>
                  {diagramBlocks.map((block, idx) => (
                    <VectorDiagram key={idx} language={block.language} code={block.code} />
                  ))}
                </div>
              )}

              {/* Footer: Previous & Save + Next (Full non-truncated labels on mobile) */}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <div>
                  {prevStep ? (
                    <Link
                      href={`/studio/${workspaceId}/write/${encodeURIComponent(prevStep.key)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] sm:text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors leading-tight"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                      <span>{prevStep.title}</span>
                    </Link>
                  ) : (
                    <span className="text-[11px] text-slate-400">Section 1</span>
                  )}
                </div>

                <div className="flex justify-end">
                  {nextStep ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        handleSaveAndNext(
                          `/studio/${workspaceId}/write/${encodeURIComponent(nextStep.key)}`
                        )
                      }
                      className="inline-flex min-h-9 w-full sm:w-auto items-center justify-between sm:justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 sm:px-3.5 py-2 text-[11.5px] sm:text-xs font-medium text-white shadow-2xs hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50 text-left leading-tight"
                    >
                      <span>
                        {isEditable && isDirty ? `Save & Next: ${nextStep.title}` : `Next: ${nextStep.title}`}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleSaveAndNext(`/studio/${workspaceId}`)}
                      className="inline-flex h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-medium text-white shadow-xs hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <span>{isEditable && isDirty ? "Save & Finish" : "Finish Section"}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Tabbed Guided Question Coach + Sources + Feedback */}
          <SectionCompanionRail
            workspaceId={workspaceId}
            sectionKey={sectionKey}
            sectionTitle={sectionTitle}
            guidance={guidance}
            questionGuide={questionGuide}
            reviewThreads={reviewThreads}
            currentSectionUpdatedAt={currentSectionUpdatedAt}
            viewerRole={viewerRole}
            canReview={canReview}
            canReply={canReply}
            isEditable={isEditable}
            onInsertSnippet={handleInsertSnippet}
            onApplySuggestion={(quotedText, suggestedText) => {
              const occurrences = text.split(quotedText).length - 1;
              if (occurrences !== 1) return false;
              setText(text.replace(quotedText, suggestedText));
              setSaveStatus("idle");
              return true;
            }}
          />
        </div>
      )}
    </div>
  );
}
