"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Lightbulb,
  MessageSquare,
  Plus,
} from "lucide-react";
import type { SectionQuestionGuide } from "@/lib/studio/aiEngine";
import type { NotebookLmPromptItem } from "@/lib/studio/notebookLmHelper";
import type { LibraryEvidenceItem } from "@/lib/studio/researchLibraryRetrieval";
import { formatLibraryInText } from "@/lib/studio/researchLibraryRetrieval";
import { SectionReviewThreads } from "@/app/supervisor/[workspaceId]/SectionReviewThreads";
import type { SectionReviewThread, UserRole } from "@/types/database";

type RailTab = "guide" | "sources" | "feedback";

interface SectionCompanionRailProps {
  workspaceId: string;
  sectionKey: string;
  sectionTitle: string;
  guidance: string;
  questionGuide?: SectionQuestionGuide;
  notebookUrl: string;
  notebookTrackName: string;
  notebookPrompts: NotebookLmPromptItem[];
  libraryEvidence: LibraryEvidenceItem[];
  reviewThreads: SectionReviewThread[];
  currentSectionUpdatedAt: string;
  viewerRole: UserRole;
  canReview: boolean;
  canReply: boolean;
  isEditable: boolean;
  onInsertSnippet: (snippet: string) => void;
  onApplySuggestion: (quotedText: string, suggestedText: string) => boolean;
}

export function SectionCompanionRail({
  workspaceId,
  sectionKey,
  sectionTitle,
  guidance,
  questionGuide,
  notebookUrl,
  notebookTrackName,
  notebookPrompts,
  libraryEvidence,
  reviewThreads,
  currentSectionUpdatedAt,
  viewerRole,
  canReview,
  canReply,
  isEditable,
  onInsertSnippet,
  onApplySuggestion,
}: SectionCompanionRailProps) {
  const showFeedbackTab = reviewThreads.length > 0 || canReview;
  const openCommentsCount = reviewThreads.filter((t) => t.status !== "resolved").length;

  const [activeTab, setActiveTab] = useState<RailTab>("guide");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [quickAnswers, setQuickAnswers] = useState<Record<number, string>>({});
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [insertedId, setInsertedId] = useState<string | null>(null);

  const subQuestions =
    questionGuide && questionGuide.subQuestions.length > 0
      ? questionGuide.subQuestions
      : [questionGuide?.mainQuestion || `Explain key details for ${sectionTitle}.`];

  const safeIdx = Math.min(questionIndex, Math.max(0, subQuestions.length - 1));
  const currentQuestion = subQuestions[safeIdx];
  const currentQuickAnswer = quickAnswers[safeIdx] || "";

  const handleInsertAnswer = () => {
    const trimmed = currentQuickAnswer.trim();
    if (!trimmed || !isEditable) return;
    onInsertSnippet(trimmed);
    setQuickAnswers((prev) => ({ ...prev, [safeIdx]: "" }));
    if (safeIdx < subQuestions.length - 1) {
      setQuestionIndex(safeIdx + 1);
    }
  };

  const handleCopyAndLaunchHelper = async (item: NotebookLmPromptItem) => {
    try {
      await navigator.clipboard.writeText(item.prompt);
      setCopiedPromptId(item.id);
      setTimeout(() => setCopiedPromptId(null), 3500);
    } catch {
      // Clipboard blocked
    }
    window.open(notebookUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <aside
      aria-label="Writing guide and research sources"
      className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden lg:sticky lg:top-20"
    >
      {/* Tab Header */}
      <div className="flex border-b border-slate-100 bg-slate-50/70 p-1.5 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("guide")}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            activeTab === "guide"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
          <span>Guide</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("sources")}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            activeTab === "sources"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
          <span>Sources</span>
          {libraryEvidence.length > 0 && (
            <span className="rounded-full bg-indigo-50 px-1.5 py-0.2 text-[10px] font-mono text-indigo-700">
              {libraryEvidence.length}
            </span>
          )}
        </button>

        {showFeedbackTab && (
          <button
            type="button"
            onClick={() => setActiveTab("feedback")}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === "feedback"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5 text-slate-500" />
            <span>Feedback</span>
            {openCommentsCount > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-mono text-amber-800">
                {openCommentsCount}
              </span>
            )}
          </button>
        )}
      </div>

      <div className="p-4 space-y-4">
        {/* TAB 1: Question-by-Question Interactive Guide */}
        {activeTab === "guide" && (
          <div className="space-y-3.5">
            {questionGuide?.mainQuestion && (
              <p className="text-[11.5px] font-medium text-slate-500 leading-snug">
                {questionGuide.mainQuestion}
              </p>
            )}

            {/* Stepper Controls */}
            <div className="flex items-center justify-between gap-2 border-y border-slate-100 py-2">
              <span className="font-mono text-[11px] font-medium text-slate-600">
                Question {safeIdx + 1} of {subQuestions.length}
              </span>

              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1">
                  {subQuestions.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setQuestionIndex(idx)}
                      aria-label={`Go to question ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === safeIdx ? "w-4 bg-indigo-600" : "w-1.5 bg-slate-200 hover:bg-slate-300"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setQuestionIndex(Math.max(0, safeIdx - 1))}
                  disabled={safeIdx === 0}
                  aria-label="Previous question"
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setQuestionIndex(Math.min(subQuestions.length - 1, safeIdx + 1))}
                  disabled={safeIdx >= subQuestions.length - 1}
                  aria-label="Next question"
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Active Question Card */}
            <div className="space-y-2.5">
              <p className="text-[13.5px] font-medium leading-snug text-slate-900">
                {currentQuestion}
              </p>

              {isEditable && (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={currentQuickAnswer}
                    onChange={(e) =>
                      setQuickAnswers((prev) => ({ ...prev, [safeIdx]: e.target.value }))
                    }
                    placeholder="Jot your answer here, then add it to your draft..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleInsertAnswer}
                      disabled={!currentQuickAnswer.trim()}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add to Draft</span>
                    </button>
                    {safeIdx < subQuestions.length - 1 && (
                      <button
                        type="button"
                        onClick={() => setQuestionIndex(safeIdx + 1)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <span>Skip</span>
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {questionGuide?.placeholderExample && (
              <details className="rounded-lg border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-xs">
                <summary className="cursor-pointer font-medium text-slate-700 hover:text-slate-900">
                  Sample phrasing
                </summary>
                <p className="mt-2 text-[11.5px] leading-relaxed text-slate-600">
                  {questionGuide.placeholderExample}
                </p>
              </details>
            )}

            <div className="border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-500">
              <span className="font-medium text-slate-700">Target: </span>
              {guidance}
            </div>
          </div>
        )}

        {/* TAB 2: Linked Research Sources & Research Helper */}
        {activeTab === "sources" && (
          <div className="space-y-4">
            {libraryEvidence.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Verified PDF Sources
                  </span>
                  <Link
                    href={`/studio/${workspaceId}/research`}
                    className="text-[11px] font-medium text-indigo-700 hover:underline"
                  >
                    Research Desk
                  </Link>
                </div>

                {libraryEvidence.map((item) => {
                  const citation = formatLibraryInText(item.title, item.pageNumber);
                  const justInserted = insertedId === item.tokenId;
                  return (
                    <div
                      key={item.tokenId}
                      className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-slate-900 leading-snug">
                          {item.title}
                          {item.pageNumber ? (
                            <span className="ml-1 text-slate-500">· p. {item.pageNumber}</span>
                          ) : null}
                        </span>
                        <a
                          href={`/api/research/sources/${item.sourceId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 text-[11px] font-medium text-indigo-700 hover:underline"
                        >
                          PDF
                        </a>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-600 line-clamp-3">
                        {item.excerpt}
                      </p>
                      {isEditable && (
                        <button
                          type="button"
                          onClick={() => {
                            onInsertSnippet(citation);
                            setInsertedId(item.tokenId);
                            setTimeout(() => setInsertedId(null), 2000);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer"
                        >
                          {justInserted ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>Inserted</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3 w-3" />
                              <span>Insert citation</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 text-xs text-slate-500">
                No uploaded PDF excerpts matched this section yet. Use the research helper below for Kenyan facts.
              </p>
            )}

            {/* External Research Helper */}
            <div className="border-t border-slate-100 pt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Research Helper
                </span>
                <a
                  href={notebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:underline"
                >
                  <span>{notebookTrackName.split(" ")[0]} Notebook</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="space-y-1.5">
                {notebookPrompts.map((item) => {
                  const isCopied = copiedPromptId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleCopyAndLaunchHelper(item)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        isCopied
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50"
                      }`}
                    >
                      <span className="truncate font-medium">{item.label}</span>
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Supervisor Feedback */}
        {activeTab === "feedback" && showFeedbackTab && (
          <SectionReviewThreads
            workspaceId={workspaceId}
            sectionKey={sectionKey}
            threads={reviewThreads}
            viewerRole={viewerRole}
            canReview={canReview}
            canReply={canReply}
            currentSectionUpdatedAt={currentSectionUpdatedAt}
            onApplySuggestion={onApplySuggestion}
          />
        )}
      </div>
    </aside>
  );
}
