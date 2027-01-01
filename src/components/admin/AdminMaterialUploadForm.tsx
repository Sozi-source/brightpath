"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { MARKETPLACE_MATERIAL_TYPES, type MarketplaceMaterialType } from "@/lib/marketplace";
import { createClient } from "@/lib/supabase/client";
import {
  finalizeMarketplaceMaterialUploadAction,
  getProjectReviewInviteUrlAction,
  prepareMarketplaceMaterialUploadAction,
} from "@/app/admin/actions";
import type { ContentStatus } from "@/types/database";

const COMMON_CATEGORIES = [
  "Nutrition & Dietetics",
  "Food Science & Catering",
  "Business Plan",
  "Agribusiness",
  "Information Technology",
  "Electrical & Electronics",
  "Mechanical & Automotive",
  "Building & Construction",
  "Hospitality & Tourism",
  "General",
];

const ALLOWED_DOC_EXTS = new Set(["pdf", "docx", "pptx"]);
const ALLOWED_COVER_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function getFileExt(name: string): string {
  const parts = name.trim().toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() || "" : "";
}

export function AdminMaterialUploadForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [materialType, setMaterialType] = useState<MarketplaceMaterialType>("lecture_notes");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Nutrition & Dietetics");
  const [priceKes, setPriceKes] = useState("0");
  const [originalPriceKes, setOriginalPriceKes] = useState("");
  const [status, setStatus] = useState<ContentStatus>("published");
  const [description, setDescription] = useState("");
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState("");

  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; title: string; status: ContentStatus } | null>(null);
  const [copiedReviewLink, setCopiedReviewLink] = useState(false);

  function resetForm() {
    setTitle("");
    setDescription("");
    setPriceKes("0");
    setOriginalPriceKes("");
    setMainFile(null);
    setPreviewFile(null);
    setCoverFile(null);
    setThumbnailFile(null);
    setPageCount("");
    formRef.current?.reset();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setCreated(null);

    if (!mainFile || mainFile.size <= 0) {
      setError("Select a document file first.");
      return;
    }
    const mainExt = getFileExt(mainFile.name);
    if (!ALLOWED_DOC_EXTS.has(mainExt)) {
      setError("Supported formats: PDF, DOCX, PPTX.");
      return;
    }
    if (mainFile.size > 50 * 1024 * 1024) {
      setError("Document exceeds the 50 MB limit.");
      return;
    }
    if (previewFile && getFileExt(previewFile.name) !== "pdf") {
      setError("Sample preview must be a PDF.");
      return;
    }
    if (previewFile && previewFile.size > 15 * 1024 * 1024) {
      setError("Preview PDF must be 15 MB or smaller.");
      return;
    }
    if (coverFile && !ALLOWED_COVER_TYPES.has(coverFile.type)) {
      setError("Cover image must be JPG, PNG, or WebP.");
      return;
    }
    if (coverFile && coverFile.size > 5 * 1024 * 1024) {
      setError("Cover image must be 5 MB or smaller.");
      return;
    }
    if (thumbnailFile && !ALLOWED_COVER_TYPES.has(thumbnailFile.type)) {
      setError("Thumbnail image must be JPG, PNG, or WebP.");
      return;
    }
    if (thumbnailFile && thumbnailFile.size > 5 * 1024 * 1024) {
      setError("Thumbnail image must be 5 MB or smaller.");
      return;
    }

    const parsedPrice = parseFloat(priceKes || "0");
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 1_000_000) {
      setError("Enter a valid price (KES 0 – 1,000,000).");
      return;
    }
    const parsedOriginal = originalPriceKes.trim() ? parseFloat(originalPriceKes) : null;
    const parsedPages = pageCount.trim() ? Number.parseInt(pageCount.trim(), 10) : null;

    setBusy(true);
    setPhase("Preparing upload...");

    try {
      const prepared = await prepareMarketplaceMaterialUploadAction({
        materialType,
        fileName: mainFile.name,
        fileSizeBytes: mainFile.size,
        previewFileName: previewFile?.name || null,
        previewSizeBytes: previewFile?.size || null,
        coverFileName: coverFile?.name || null,
        coverSizeBytes: coverFile?.size || null,
        thumbnailFileName: thumbnailFile?.name || null,
        thumbnailSizeBytes: thumbnailFile?.size || null,
      });
      if (!prepared.success) {
        setError(prepared.error);
        return;
      }

      const supabase = createClient();
      const bucket = supabase.storage.from("project-files");

      setPhase("Uploading document...");
      const docContentType =
        mainFile.type ||
        (mainExt === "pdf"
          ? "application/pdf"
          : mainExt === "docx"
            ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            : "application/vnd.openxmlformats-officedocument.presentationml.presentation");
      const docUpload = await bucket.uploadToSignedUrl(prepared.filePath, prepared.fileToken, mainFile, {
        contentType: docContentType,
      });
      if (docUpload.error) {
        setError(docUpload.error.message || "Could not upload document.");
        return;
      }

      if (previewFile && prepared.previewPath && prepared.previewToken) {
        setPhase("Uploading preview...");
        const prevUpload = await bucket.uploadToSignedUrl(
          prepared.previewPath,
          prepared.previewToken,
          previewFile,
          { contentType: "application/pdf" }
        );
        if (prevUpload.error) {
          setError(prevUpload.error.message || "Could not upload sample preview.");
          return;
        }
      }

      if (coverFile && prepared.coverPath && prepared.coverToken) {
        setPhase("Uploading cover...");
        const covUpload = await bucket.uploadToSignedUrl(
          prepared.coverPath,
          prepared.coverToken,
          coverFile,
          { contentType: coverFile.type || "image/jpeg" }
        );
        if (covUpload.error) {
          setError(covUpload.error.message || "Could not upload cover image.");
          return;
        }
      }

      if (thumbnailFile && prepared.thumbnailPath && prepared.thumbnailToken) {
        setPhase("Uploading thumbnail...");
        const thumbUpload = await bucket.uploadToSignedUrl(
          prepared.thumbnailPath,
          prepared.thumbnailToken,
          thumbnailFile,
          { contentType: thumbnailFile.type || "image/png" }
        );
        if (thumbUpload.error) {
          setError(thumbUpload.error.message || "Could not upload thumbnail image.");
          return;
        }
      }

      setPhase("Saving listing...");
      const finalized = await finalizeMarketplaceMaterialUploadAction({
        materialId: prepared.materialId,
        fileName: mainFile.name,
        hasPreview: Boolean(previewFile),
        coverFileName: coverFile?.name || null,
        thumbnailFileName: thumbnailFile?.name || null,
        pageCount: parsedPages,
        title: title.trim() || mainFile.name.replace(/\.(pdf|docx|pptx)$/i, ""),
        description,
        category,
        materialType,
        priceKes: parsedPrice,
        originalPriceKes: parsedOriginal,
        status,
      });

      if (!finalized.success) {
        setError(finalized.error);
        return;
      }

      setCreated({ id: finalized.projectId, title: finalized.title, status: finalized.status });
      resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      setPhase(null);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {created && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Saved: {created.title}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!created) return;
                const res = await getProjectReviewInviteUrlAction(created.id);
                if (!res.success) {
                  setError(res.error);
                  return;
                }
                await navigator.clipboard.writeText(res.url);
                setCopiedReviewLink(true);
                setTimeout(() => setCopiedReviewLink(false), 2500);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-50 cursor-pointer"
            >
              <Copy className="h-3 w-3" />
              <span>{copiedReviewLink ? "Copied Reviewer Link" : "Copy Reviewer Link"}</span>
            </button>
            <Link
              href={`/projects/${created.id}`}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              View listing
              <ExternalLink className="h-3 w-3" />
            </Link>
            <Link
              href="/admin#catalog"
              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
            >
              Manage catalog
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-slate-700">
          Resource Type
          <select
            value={materialType}
            onChange={(e) => setMaterialType(e.target.value as MarketplaceMaterialType)}
            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-normal text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            {MARKETPLACE_MATERIAL_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-slate-700">
          Category
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            list="material-categories"
            maxLength={100}
            required
            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-normal text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          <datalist id="material-categories">
            {COMMON_CATEGORIES.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </label>
      </div>

      <label className="block text-xs font-semibold text-slate-700">
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={3}
          maxLength={200}
          placeholder="e.g. Principles of Human Nutrition — Module 1 Notes"
          className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-normal text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-4">
        <label className="block text-xs font-semibold text-slate-700">
          Price (KES)
          <input
            type="number"
            min="0"
            max="1000000"
            step="1"
            value={priceKes}
            onChange={(e) => setPriceKes(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs font-normal text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </label>

        <label className="block text-xs font-semibold text-slate-700">
          Previous Price (KES)
          <input
            type="number"
            min="0"
            max="1000000"
            step="1"
            value={originalPriceKes}
            onChange={(e) => setOriginalPriceKes(e.target.value)}
            placeholder="Optional"
            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs font-normal text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </label>

        <label className="block text-xs font-semibold text-slate-700">
          Pages
          <input
            type="number"
            min="1"
            max="5000"
            step="1"
            value={pageCount}
            onChange={(e) => setPageCount(e.target.value)}
            placeholder="Optional"
            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs font-normal text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </label>

        <label className="block text-xs font-semibold text-slate-700">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ContentStatus)}
            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-normal text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending review</option>
          </select>
        </label>
      </div>

      <label className="block text-xs font-semibold text-slate-700">
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={5000}
          placeholder="Topics covered, unit code, level..."
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs font-normal text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </label>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <span className="rounded-lg bg-blue-50 p-1.5 text-blue-700">
              <FileText className="h-4 w-4" />
            </span>
            Document (PDF/DOCX/PPTX)
          </span>
          <input
            type="file"
            required
            accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              setMainFile(file);
              if (file && !title.trim()) {
                setTitle(file.name.replace(/\.(pdf|docx|pptx)$/i, "").replace(/[_-]+/g, " ").trim());
              }
            }}
            className="block w-full text-[11px] font-normal text-slate-600 file:mr-2.5 file:rounded-md file:border-0 file:bg-white file:px-2.5 file:py-1 file:text-[11px] file:font-semibold file:text-indigo-700 file:shadow-xs"
          />
          {mainFile && (
            <span className="truncate text-[11px] font-normal text-slate-500">
              {mainFile.name} · {(mainFile.size / 1024 / 1024).toFixed(1)} MB
            </span>
          )}
        </label>

        <label className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <span className="rounded-lg bg-amber-50 p-1.5 text-amber-700">
              <FileText className="h-4 w-4" />
            </span>
            Sample Preview (PDF)
          </span>
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => setPreviewFile(e.target.files?.[0] || null)}
            className="block w-full text-[11px] font-normal text-slate-600 file:mr-2.5 file:rounded-md file:border-0 file:bg-white file:px-2.5 file:py-1 file:text-[11px] file:font-semibold file:text-slate-700 file:shadow-xs"
          />
          {previewFile && (
            <span className="truncate text-[11px] font-normal text-slate-500">
              {previewFile.name} · {(previewFile.size / 1024 / 1024).toFixed(1)} MB
            </span>
          )}
        </label>

        <label className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <span className="rounded-lg bg-indigo-50 p-1.5 text-indigo-700">
              <ImageIcon className="h-4 w-4" />
            </span>
            Cover Image
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
            className="block w-full text-[11px] font-normal text-slate-600 file:mr-2.5 file:rounded-md file:border-0 file:bg-white file:px-2.5 file:py-1 file:text-[11px] file:font-semibold file:text-slate-700 file:shadow-xs"
          />
          {coverFile && (
            <span className="truncate text-[11px] font-normal text-slate-500">
              {coverFile.name} · {(coverFile.size / 1024 / 1024).toFixed(1)} MB
            </span>
          )}
        </label>

        <label className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700">
              <ImageIcon className="h-4 w-4" />
            </span>
            Card Thumbnail (16:9)
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
            className="block w-full text-[11px] font-normal text-slate-600 file:mr-2.5 file:rounded-md file:border-0 file:bg-white file:px-2.5 file:py-1 file:text-[11px] file:font-semibold file:text-slate-700 file:shadow-xs"
          />
          {thumbnailFile && (
            <span className="truncate text-[11px] font-normal text-slate-500">
              {thumbnailFile.name} · {(thumbnailFile.size / 1024 / 1024).toFixed(1)} MB
            </span>
          )}
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-[11px] text-slate-500">Max 50 MB · PDF enables in-app reading</span>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
          <span>{busy ? (phase || "Uploading...") : "Upload Material"}</span>
        </button>
      </div>
    </form>
  );
}
