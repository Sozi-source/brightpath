import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, BookOpen, CheckCircle2, Download, FileText } from "lucide-react";
import { SecurePdfViewer } from "@/components/SecurePdfViewer";
import { WebStudyReader } from "@/components/reader/WebStudyReader";
import { ReadUnlockDialogButton } from "@/components/reader/ReadUnlockDialogButton";
import { getActiveReadingPass, getReadingPassPricing } from "@/lib/billing/readingPasses";
import { hasPassAccessToMaterial, isPassIncludedMaterial, isReadableMaterialFile } from "@/lib/billing/studentPass";
import { formatBriefTitle, getMaterialTypeLabel } from "@/lib/marketplace";
import { createClient } from "@/lib/supabase/server";

type ReadPageProps = { params: Promise<{ id: string }> };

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

export default async function ProjectReadPage({ params }: ReadPageProps) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profileRole: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    profileRole = profile?.role ?? null;
  }
  const isAdmin = profileRole === "admin";

  const { data: product } = await supabase
    .from("projects")
    .select("id, title, category, material_type, file_path, preview_path, price_kes, status, trainer_id")
    .eq("id", id)
    .maybeSingle();

  if (!product) notFound();

  const isOwner = product.trainer_id === user?.id;
  if (product.status !== "published" && !isAdmin && !isOwner) {
    notFound();
  }

  const isReadableResource =
    isPassIncludedMaterial(product.material_type) &&
    isReadableMaterialFile(product.file_path);

  if (!isReadableResource) {
    redirect(`/projects/${product.id}`);
  }

  const isPdfSource = product.file_path.toLowerCase().endsWith(".pdf");
  const isDocxSource = product.file_path.toLowerCase().endsWith(".docx");

  const { data: paidOrder } =
    user && !isOwner && !isAdmin
      ? await supabase
          .from("orders")
          .select("id")
          .eq("student_id", user.id)
          .eq("project_id", id)
          .eq("status", "paid")
          .maybeSingle()
      : { data: null };

  const hasPassAccess =
    Boolean(user) && !isOwner && !isAdmin && !paidOrder
      ? await hasPassAccessToMaterial(user?.id, product.material_type)
      : false;

  const activeReadPass =
    user && !isOwner && !isAdmin && !paidOrder && !hasPassAccess
      ? await getActiveReadingPass(user.id, product.id)
      : { active: false, scope: null, expiresAt: null };

  const canDownload = isOwner || isAdmin || Boolean(paidOrder);
  const canReadFull = canDownload || hasPassAccess || activeReadPass.active;

  const readingPricing = !canReadFull ? await getReadingPassPricing() : null;

  const briefTitle = formatBriefTitle(product.title);
  const typeLabel = getMaterialTypeLabel(product.material_type);

  const accessBadge = canDownload
    ? isOwner || isAdmin
      ? "Publisher"
      : "Owned"
    : hasPassAccess
    ? "Pro Pass"
    : activeReadPass.active
    ? activeReadPass.scope === "all_notes"
      ? "All Notes Pass"
      : "Note Pass"
    : "Sample";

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
            href={`/projects/${product.id}`}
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

          {!canReadFull && readingPricing && (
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
        {isDocxSource ? (
          <WebStudyReader
            projectId={product.id}
            title={briefTitle}
            fullViewport
            previewMode={!canReadFull}
            singleNoteKes={readingPricing?.singleNoteKes}
            fullNotesKes={readingPricing?.fullNotesKes}
            durationHours={readingPricing?.durationHours}
            hasAccount={Boolean(user)}
          />
        ) : isPdfSource ? (
          canReadFull ? (
            <div className="min-h-0 flex-1 p-2 sm:p-4">
              <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <SecurePdfViewer
                  src={`/api/projects/${product.id}/read`}
                  title={`${briefTitle} reader`}
                  heightClass="h-full"
                />
              </div>
            </div>
          ) : product.preview_path ? (
            <div className="min-h-0 flex-1 p-2 sm:p-4">
              <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <SecurePdfViewer
                  src={`/api/projects/${product.id}/preview`}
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
                <p className="mt-1 text-xs text-slate-500">Unlock full in-app reading or download.</p>
              </div>
              {readingPricing && (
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
