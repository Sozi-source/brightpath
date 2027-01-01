"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Star } from "lucide-react";
import { submitProjectReviewStateAction, type ReviewActionState } from "@/app/library/actions";

interface ProductReviewFormProps {
  projectId: string;
  initialRating?: number | null;
  initialComment?: string | null;
  compact?: boolean;
  reviewToken?: string | null;
}

const INITIAL_STATE: ReviewActionState = { status: "idle" };

export function ProductReviewForm({
  projectId,
  initialRating,
  initialComment,
  compact = false,
  reviewToken = null,
}: ProductReviewFormProps) {
  const [rating, setRating] = useState<number>(initialRating ? Number(initialRating) : 0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>(initialComment || "");
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [state, formAction, isPending] = useActionState(
    submitProjectReviewStateAction,
    INITIAL_STATE
  );

  const displayRating = hoverRating || rating;
  const hasExisting = Boolean(initialRating && initialRating > 0);
  const errorText = clientError || (state.status === "error" ? state.message : null);
  const showCommentRow = !compact || isEditorOpen;

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (rating < 1 || rating > 5) {
          e.preventDefault();
          setClientError("Select 1 to 5 stars first.");
          return;
        }
        setClientError(null);
      }}
      className={compact ? "mt-3.5 space-y-2 border-t border-slate-100 pt-3" : "space-y-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3.5"}
    >
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="rating" value={rating} />
      {reviewToken ? <input type="hidden" name="reviewToken" value={reviewToken} /> : null}

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {!compact && (
            <span className="text-[11px] font-semibold text-slate-600">
              {hasExisting ? "Your rating" : "Rate resource"}
            </span>
          )}
          <div
            className="inline-flex items-center gap-0.5"
            role="group"
            aria-label="Star rating"
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= displayRating;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    setRating(star);
                    setClientError(null);
                    if (compact) setIsEditorOpen(true);
                  }}
                  onMouseEnter={() => setHoverRating(star)}
                  aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                  aria-pressed={rating === star}
                  className="rounded p-0.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 cursor-pointer"
                >
                  <Star
                    className={`h-3.5 w-3.5 transition-colors ${
                      filled ? "fill-amber-400 text-amber-500" : "text-slate-300"
                    }`}
                  />
                </button>
              );
            })}
          </div>
          {rating > 0 && (
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {rating}/5
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {state.status === "saved" && !errorText && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Saved
            </span>
          )}
          {compact && (
            <button
              type="button"
              onClick={() => setIsEditorOpen((open) => !open)}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              {isEditorOpen ? "Close" : hasExisting ? "Edit" : "Review"}
            </button>
          )}
        </div>
      </div>

      {showCommentRow && (
        <div className="flex items-center gap-2">
          <input
            name="comment"
            type="text"
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Brief note (optional)"
            aria-label="Written review"
            className="h-8 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isPending}
            className={
              compact
                ? "inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200 disabled:opacity-60 cursor-pointer"
                : "inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#092B68] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#07204f] disabled:opacity-60 cursor-pointer"
            }
          >
            {isPending ? "Saving..." : compact ? "Save" : hasExisting ? "Update review" : "Save review"}
          </button>
        </div>
      )}

      {errorText && (
        <p role="alert" className="text-[11px] font-medium text-rose-700">
          {errorText}
        </p>
      )}
    </form>
  );
}
