"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteDraftWorkspace } from "./actions";
import { NoticeModal } from "@/components/ui/NoticeModal";

interface DeleteDraftButtonProps {
  workspaceId: string;
  title?: string | null;
  redirectAfter?: boolean;
  compact?: boolean;
  iconOnly?: boolean;
}

export function DeleteDraftButton({
  workspaceId,
  title,
  redirectAfter = false,
  compact = false,
  iconOnly = false,
}: DeleteDraftButtonProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const label = title?.trim() || "this project";

  const handleConfirmDelete = () => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("workspaceId", workspaceId);
      if (redirectAfter) {
        formData.append("redirectAfter", "true");
      }
      await deleteDraftWorkspace(formData);
      setConfirmOpen(false);
    });
  };

  return (
    <>
      {iconOnly ? (
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={isPending}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-rose-700 hover:border-rose-700 hover:bg-rose-700 hover:text-white transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          title="Delete project"
          aria-label={`Delete ${title || "project"}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={isPending}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-700 hover:bg-rose-700 hover:text-white cursor-pointer disabled:opacity-50"
          title="Delete project"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>{isPending ? "Deleting..." : compact ? "Delete" : "Delete Project"}</span>
        </button>
      )}

      <NoticeModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        mode="confirm"
        tone="danger"
        title={`Delete "${label}"?`}
        message="All drafted chapters, calculations, and notes will be permanently removed. This cannot be undone."
        confirmLabel={isPending ? "Deleting..." : "Delete"}
        cancelLabel="Cancel"
        busy={isPending}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
