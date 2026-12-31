"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  MessageSquare,
  Plus,
} from "lucide-react";
import type { SectionQuestionGuide } from "@/lib/studio/aiEngine";
import { SectionReviewThreads } from "@/app/supervisor/[workspaceId]/SectionReviewThreads";
import type { SectionReviewThread, UserRole } from "@/types/database";

type RailTab = "guide" | "feedback";

interface SectionCompanionRailProps {
  workspaceId: string;
  sectionKey: string;
  sectionTitle: string;
  guidance: string;
  questionGuide?: SectionQuestionGuide;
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

  return (
    <aside
      aria-label="Writing guide and feedback"
      className="font-sans font-normal rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden lg:sticky lg:top-20"
    >
      {/* Header or Guide/Feedback Switcher */}
      {showFeedbackTab ? (
        <div className="flex border-b border-slate-100 bg-slate-50/70 p-1.5 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("guide")}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-normal transition-colors cursor-pointer ${
              activeTab === "guide"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
            <span>Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("feedback")}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-normal transition-colors cursor-pointer ${
              activeTab === "feedback"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5 text-slate-500" />
            <span>Feedback</span>
            {openCommentsCount > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-normal tabular-nums text-amber-800">
                {openCommentsCount}
              </span>
            )}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5">
          <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span className="text-xs font-normal text-slate-700 tracking-tight">Guide</span>
        </div>
      )}

      <div className="p-4 space-y-3.5">
        {/* Question-by-Question Interactive Guide */}
        {(activeTab === "guide" || !showFeedbackTab) && (
          <div className="space-y-3">
            {questionGuide?.mainQuestion && (
              <p className="text-[11.5px] font-normal text-slate-500 leading-relaxed">
                {questionGuide.mainQuestion}
              </p>
            )}

            {/* Stepper Controls */}
            <div className="flex items-center justify-between gap-2 border-y border-slate-100 py-2">
              <span className="text-[11px] font-normal text-slate-500 tabular-nums">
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
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setQuestionIndex(Math.min(subQuestions.length - 1, safeIdx + 1))}
                  disabled={safeIdx >= subQuestions.length - 1}
                  aria-label="Next question"
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Active Question Card */}
            <div className="space-y-2.5">
              <p className="text-[12.5px] sm:text-[13px] font-normal leading-relaxed text-slate-800">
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
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 text-xs font-normal leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleInsertAnswer}
                      disabled={!currentQuickAnswer.trim()}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 text-[11.5px] font-normal text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add to Draft</span>
                    </button>
                    {safeIdx < subQuestions.length - 1 && (
                      <button
                        type="button"
                        onClick={() => setQuestionIndex(safeIdx + 1)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11.5px] font-normal text-slate-600 hover:bg-slate-50 cursor-pointer"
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
              <details className="rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2 text-[11.5px] font-normal">
                <summary className="cursor-pointer font-normal text-slate-700 hover:text-slate-900">
                  Sample phrasing
                </summary>
                <p className="mt-2 text-[11.5px] font-normal leading-relaxed text-slate-600">
                  {questionGuide.placeholderExample}
                </p>
              </details>
            )}

            <div className="border-t border-slate-100 pt-2.5 text-[11px] font-normal leading-relaxed text-slate-500">
              <span className="text-slate-700">Target: </span>
              {guidance}
            </div>
          </div>
        )}

        {/* Supervisor Feedback */}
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
