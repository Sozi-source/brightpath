import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, BookOpen, CheckCircle2, Download, FileText } from "lucide-react";
import { SecurePdfViewer } from "@/components/SecurePdfViewer";
import { WebStudyReader, type ReaderProgressSnapshot } from "@/components/reader/WebStudyReader";
import { ReadUnlockDialogButton } from "@/components/reader/ReadUnlockDialogButton";
import { loadCachedDocxStudyDocument } from "@/lib/billing/docxStudyLoader";
import { getActiveReadingPass, getReadingPassPricing } from "@/lib/billing/readingPasses";
import { hasPassAccessToMaterial, isPassIncludedMaterial, isReadableMaterialFile } from "@/lib/billing/studentPass";
import { verifyReviewInviteToken } from "@/lib/billing/reviewInvites";
import { formatBriefTitle, getMaterialTypeLabel } from "@/lib/marketplace";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type ReadPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ review?: string; view?: string }>;
};

export async function generateMetadata({ params }: ReadPageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("projects")
    .select("title, status")
    .eq("id", id)
    .maybeSingle();

  const title = product?.status === "published"
    ? `${formatBriefTitle(product.title)} — Reader`
    : "Study Reader";

  return {
    title,
    robots: { index: false, follow: false },
  };
}

export default async function ProjectReadPage({ params, searchParams }: ReadPageProps) {
  await connection();
  const [{ id }, { review: rawReviewToken, view }] = await Promise.all([params, searchParams]);
  const reviewToken = rawReviewToken?.trim() || "";
  const supabase = await createClient();
  const adminClient = createAdminClient();
  const [{ data: { user } }, { data: product }] = await Promise.all([
    supabase.auth.getUser(),
    adminClient
      .from("projects")
      .select("id, title, category, material_type, file_path, preview_path, cover_path, price_kes, status, trainer_id")
      .eq("id", id)
      .maybeSingle(),
  ]);

  if (!product) notFound();

  const isOwner = product.trainer_id === user?.id;
  const isReadableResource =
    isPassIncludedMaterial(product.material_type) &&
    isReadableMaterialFile(product.file_path);

  const [
    profileRes,
    paidOrderRes,
    hasPassAccess,
    activeReadPass,
    readingPricing,
    progressRes,
  ] = await Promise.all([
    user
      ? supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    user && !isOwner
      ? supabase
          .from("orders")
          .select("id")
          .eq("student_id", user.id)
          .eq("project_id", id)
          .eq("status", "paid")
          .maybeSingle()
      : Promise.resolve({ data: null }),
    user && !isOwner
      ? hasPassAccessToMaterial(user.id, product.material_type)
      : Promise.resolve(false),
    user && !isOwner
      ? getActiveReadingPass(user.id, product.id)
      : Promise.resolve({ active: false, scope: null, expiresAt: null }),
    getReadingPassPricing(),
    user
      ? supabase
          .from("reading_progress")
          .select("last_section_index, visited_sections, bookmarked_sections")
          .eq("student_id", user.id)
          .eq("project_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const isAdmin = profileRes.data?.role === "admin";
  const hasValidReviewToken = verifyReviewInviteToken(product.id, product.trainer_id, reviewToken);
  if (product.status !== "published" && !isAdmin && !isOwner && !hasValidReviewToken) {
    notFound();
  }

  if (!isReadableResource) {
    redirect(hasValidReviewToken ? `/projects/${product.id}?review=${encodeURIComponent(reviewToken)}` : `/projects/${product.id}`);
  }

  const isPdfSource = product.file_path.toLowerCase().endsWith(".pdf");
  const isDocxSource = product.file_path.toLowerCase().endsWith(".docx");
  const companionDocxPath = isPdfSource ? product.file_path.replace(/\.pdf$/i, ".docx") : null;

  const canDownload = isOwner || isAdmin || Boolean(paidOrderRes.data);
  const canReadFull = canDownload || hasPassAccess || activeReadPass.active || hasValidReviewToken;

  let hasCompanionDocx = false;
  if (companionDocxPath) {
    const { data: info } = await adminClient.storage.from("project-files").info(companionDocxPath);
    hasCompanionDocx = Boolean(info && Number(info.size || 0) > 0);
  }

  const useWebStudyReader = isDocxSource || (hasCompanionDocx && view !== "pdf");
  const webDocFilePath = isDocxSource ? product.file_path : companionDocxPath;

  const initialDoc =
    useWebStudyReader && webDocFilePath
      ? await loadCachedDocxStudyDocument({
          filePath: webDocFilePath,
          title: product.title,
          sampleTopicLimit: canReadFull ? undefined : 2,
        })
      : null;

  const rawProgress = progressRes.data;
  const initialProgress: ReaderProgressSnapshot | null = rawProgress
    ? {
        synced: true,
        lastSectionIndex: Number(rawProgress.last_section_index || 0),
        visitedSections: Array.isArray(rawProgress.visited_sections)
          ? rawProgress.visited_sections.filter((v): v is number => typeof v === "number")
          : [],
        bookmarkedSections: Array.isArray(rawProgress.bookmarked_sections)
          ? rawProgress.bookmarked_sections.filter((v): v is number => typeof v === "number")
          : [],
      }
    : null;

  const briefTitle = formatBriefTitle(product.title);
  const typeLabel = getMaterialTypeLabel(product.material_type);

  const sampleLabel = initialDoc
    ? `Sample · ${initialDoc.sections.filter((s) => !s.locked).length}/${initialDoc.sections.length}`
    : "Sample";

  const accessBadge = canDownload
    ? isOwner || isAdmin
      ? "Publisher"
      : "Owned"
    : hasValidReviewToken
    ? "Reviewer"
    : hasPassAccess
    ? "Pro Pass"
    : activeReadPass.active
    ? activeReadPass.scope === "all_notes"
      ? "All Notes Pass"
      : "Note Pass"
    : sampleLabel;

  const detailsHref = hasValidReviewToken
    ? `/projects/${product.id}?review=${encodeURIComponent(reviewToken)}`
    : `/projects/${product.id}`;
  const reviewQuery = hasValidReviewToken ? `?review=${encodeURIComponent(reviewToken)}` : "";
  const buildReaderHref = (mode: "web" | "pdf") => {
    const params = new URLSearchParams();
    if (hasValidReviewToken) params.set("review", reviewToken);
    if (mode === "pdf") params.set("view", "pdf");
    const qs = params.toString();
    return `/projects/${product.id}/read${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#f4f7fb] text-slate-900">
      {/* BrightPath 60/40 Top Accent Stripe */}
      <div className="flex h-1 w-full shrink-0" aria-hidden="true">
        <div className="w-[60%] bg-blue-600" />
        <div className="w-[40%] bg-amber-400" />
      </div>

      {/* Slim Distraction-Free Reader Header */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:px-5 shadow-2xs">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href={detailsHref}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Details</span>
          </Link>

          <span className="hidden sm:block h-4 w-px bg-slate-200" aria-hidden="true" />

          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden sm:flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#092B68]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xs sm:text-sm font-semibold tracking-tight text-slate-900" title={product.title}>
                {briefTitle}
              </h1>
              <p className="hidden sm:block truncate text-[11px] text-slate-500">
                {typeLabel}
                {product.category ? ` · ${product.category}` : ""}
              </p>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
              canReadFull
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {canReadFull && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
            <span>{accessBadge}</span>
          </span>

          {!canReadFull && (
            <ReadUnlockDialogButton
              projectId={product.id}
              title={briefTitle}
              priceKes={product.price_kes}
              singleNoteKes={readingPricing.singleNoteKes}
              fullNotesKes={readingPricing.fullNotesKes}
              durationHours={readingPricing.durationHours}
              hasAccount={Boolean(user)}
            />
          )}

          {isPdfSource && hasCompanionDocx && (
            <Link
              href={buildReaderHref(useWebStudyReader ? "pdf" : "web")}
              className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {useWebStudyReader ? "PDF View" : "Web Reader"}
            </Link>
          )}

          {canDownload && (
            <a
              href={`/api/download?projectId=${product.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#092B68] px-3 text-xs font-semibold text-white shadow-2xs hover:bg-[#07204f] transition-colors"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Download</span>
            </a>
          )}
        </div>
      </header>

      {/* Main Reader Surface */}
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {useWebStudyReader && initialDoc ? (
          <WebStudyReader
            projectId={product.id}
            title={briefTitle}
            fullViewport
            previewMode={!canReadFull}
            priceKes={product.price_kes}
            singleNoteKes={readingPricing.singleNoteKes}
            fullNotesKes={readingPricing.fullNotesKes}
            durationHours={readingPricing.durationHours}
            hasAccount={Boolean(user)}
            reviewToken={hasValidReviewToken ? reviewToken : null}
            coverImageUrl={product.cover_path ? `/api/projects/${product.id}/cover${reviewQuery}` : null}
            initialDoc={initialDoc}
            initialProgress={initialProgress}
          />
        ) : isPdfSource ? (
          canReadFull ? (
            <div className="min-h-0 flex-1 p-2 sm:p-4">
              <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <SecurePdfViewer
                  src={`/api/projects/${product.id}/read${reviewQuery}`}
                  title={`${briefTitle} reader`}
                  heightClass="h-full"
                />
              </div>
            </div>
          ) : product.preview_path ? (
            <div className="min-h-0 flex-1 p-2 sm:p-4">
              <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <SecurePdfViewer
                  src={`/api/projects/${product.id}/preview${reviewQuery}`}
                  title={`${briefTitle} sample`}
                  heightClass="h-full"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]">
                <FileText className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">Sample unavailable for this PDF</p>
                <p className="mt-1 text-xs text-slate-500">Subscribe to read online or download a copy.</p>
              </div>
              <ReadUnlockDialogButton
                projectId={product.id}
                title={briefTitle}
                priceKes={product.price_kes}
                singleNoteKes={readingPricing.singleNoteKes}
                fullNotesKes={readingPricing.fullNotesKes}
                durationHours={readingPricing.durationHours}
                hasAccount={Boolean(user)}
              />
            </div>
          )
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
            <FileText className="h-8 w-8 text-slate-400" />
            <p className="text-sm font-medium text-slate-700">Reader unavailable for this file format.</p>
            <Link
              href={`/projects/${product.id}`}
              className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Back to details
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
