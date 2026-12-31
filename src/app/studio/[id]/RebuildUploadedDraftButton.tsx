"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, X, Loader2, CheckCircle2, AlertCircle, ExternalLink } from "lucide-react";
import { rebuildUploadedWorkspaceAction } from "@/app/studio/actions";
import { NoticeModal } from "@/components/ui/NoticeModal";

interface RebuildUploadedDraftButtonProps {
  workspaceId: string;
  currentTitle?: string | null;
  hasGroq?: boolean;
  hasGemini?: boolean;
}

export function RebuildUploadedDraftButton({
  workspaceId,
  currentTitle,
  hasGroq = true,
  hasGemini = true,
}: RebuildUploadedDraftButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [title, setTitle] = useState(currentTitle || "");
  const [aiProvider, setAiProvider] = useState<"groq" | "gemini">(
    hasGroq ? "groq" : hasGemini ? "gemini" : "groq"
  );
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    sectionsCount: number;
    aiRefinedCount: number;
    marketplaceProjectId?: string;
    warnings: string[];
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleRebuild = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setConfirmOpen(true);
  };

  const runRebuild = () => {
    setConfirmOpen(false);
    setError(null);
    setResult(null);

    const fd = new FormData();
    fd.set("workspaceId", workspaceId);
    fd.set("title", title.trim());
    fd.set("aiProvider", aiProvider);
    fd.set("confirmReplace", "true");

    startTransition(async () => {
      const res = await rebuildUploadedWorkspaceAction(fd);
      if (!res.success) {
        setError(res.error);
        return;
      }
      setResult({
        sectionsCount: res.sectionsCount,
        aiRefinedCount: res.aiRefinedCount,
        marketplaceProjectId: res.marketplaceProjectId,
        warnings: res.warnings,
      });
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setResult(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 bp-btn-primary px-3.5 py-1.5 text-xs shadow-2xs cursor-pointer"
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span>Rebuild & Publish</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-[#092B68] via-[#092B68] to-[#F5A000]" />
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900 tracking-tight">
                  Rebuild & Publish Draft
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={isPending}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRebuild} className="p-5 space-y-4">
              <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                Project Title
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                AI Refiner
                <select
                  value={aiProvider}
                  onChange={(e) => setAiProvider(e.target.value as "groq" | "gemini")}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                >
                  <option value="groq">Groq</option>
                  <option value="gemini">Gemini</option>
                </select>
              </label>

              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {result && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    <span>
                      Rebuilt {result.sectionsCount} sections and published to Marketplace
                    </span>
                  </div>
                  {result.warnings.length > 0 && (
                    <p className="text-[11px] text-amber-800">{result.warnings.join(" ")}</p>
                  )}
                  {result.marketplaceProjectId && (
                    <Link
                      href={`/projects/${result.marketplaceProjectId}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#092B68] hover:underline"
                    >
                      <span>Open Marketplace Listing</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={isPending}
                  className="rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 bp-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Rebuilding...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Rebuild & Publish</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <NoticeModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        mode="confirm"
        tone="warning"
        title="Rebuild and publish?"
        message="This rebuilds sections to KNEC standard and publishes the final product to the marketplace."
        confirmLabel="Rebuild & Publish"
        cancelLabel="Cancel"
        busy={isPending}
        onConfirm={runRebuild}
      />
    </>
  );
}
