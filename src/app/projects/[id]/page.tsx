import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BookOpen, Download, Eye, FileText, Star, CheckCircle2, ChevronRight, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { BuyButton } from "@/components/BuyButton";
import { ReadPassButtons } from "@/components/payments/ReadPassButtons";
import { hasPassAccessToMaterial, isPassIncludedMaterial, isReadableMaterialFile } from "@/lib/billing/studentPass";
import { getActiveReadingPass, getReadingPassPricing } from "@/lib/billing/readingPasses";
import { SecurePdfViewer } from "@/components/SecurePdfViewer";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { AmazonPrice } from "@/components/ui/AmazonPrice";
import { ProjectCoverCard } from "@/components/ui/ProjectCoverCard";
import { StructuredDescription } from "@/components/ui/StructuredDescription";
import { ProductReviewForm } from "@/components/reviews/ProductReviewForm";
import { verifyReviewInviteToken } from "@/lib/billing/reviewInvites";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getMaterialTypeLabel, formatBriefTitle } from "@/lib/marketplace";
import { getCanvasPalette } from "@/lib/canvasTheme";
import { SITE_URL, truncateSeoText } from "@/lib/seo";
import type { UserProfile } from "@/types/database";

type MarketplaceProductPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ review?: string }>;
};

export async function generateMetadata({
  params,
}: MarketplaceProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("projects")
    .select("id, title, description, category, material_type, cover_path, status")
    .eq("id", id)
    .maybeSingle();

  if (!product || product.status !== "published") {
    return {
      title: "Learning Resource",
      robots: { index: false, follow: false },
    };
  }

  const briefTitle = formatBriefTitle(product.title);
  const typeLabel = getMaterialTypeLabel(product.material_type);
  const isNotes = product.material_type === "lecture_notes";
  const seoTitle = isNotes
    ? `${briefTitle} Notes — KNEC & TVET Diploma Study Notes`
    : `${briefTitle} — ${typeLabel}`;
  const description = truncateSeoText(
    isNotes
      ? `${briefTitle} study notes for Kenya TVET Diploma and Certificate students. ${product.description || "Instant download from TVET Hub."}`
      : product.description ||
          `${briefTitle} — Verified Kenya TVET ${typeLabel} available for instant download on TVET Hub.`,
    158
  );
  const coverUrl = product.cover_path
    ? `${SITE_URL}/api/projects/${product.id}/cover`
    : `${SITE_URL}/opengraph-image`;

  return {
    title: seoTitle,
    description,
    keywords: [
      briefTitle,
      typeLabel,
      product.category || "TVET",
      "Kenya TVET",
      "KNEC",
      "TVET Hub",
    ],
    alternates: { canonical: `/projects/${product.id}` },
    openGraph: {
      title: seoTitle,
      description,
      url: `${SITE_URL}/projects/${product.id}`,
      type: "website",
      images: [{ url: coverUrl, alt: briefTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description,
      images: [coverUrl],
    },
  };
}

export default async function MarketplaceProductPage({ params, searchParams }: MarketplaceProductPageProps) {
  await connection();
  const [{ id }, { review: rawReviewToken }] = await Promise.all([params, searchParams]);
  const reviewToken = rawReviewToken?.trim() || "";
  const supabase = await createClient();
  const adminClient = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    profile = data as UserProfile | null;
  }
  const isAdmin = profile?.role === "admin";

  const { data: product } = await adminClient
    .from("projects")
    .select("*, profiles:trainer_id(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (!product) notFound();
  const isOwner = product.trainer_id === user?.id;
  const hasValidReviewToken = verifyReviewInviteToken(product.id, product.trainer_id, reviewToken);
  if (product.status !== "published" && !isAdmin && !isOwner && !hasValidReviewToken) {
    notFound();
  }

  const isPublished = product.status === "published";
  const [ratingRes, reviewsRes, { data: relatedProducts }] = await Promise.all([
    isPublished
      ? supabase.from("marketplace_project_rating_stats").select("rating_average, review_count").eq("project_id", id).maybeSingle()
      : adminClient.from("project_reviews").select("rating").eq("project_id", id),
    isPublished
      ? supabase.from("marketplace_project_public_reviews").select("rating, comment, created_at").eq("project_id", id).order("created_at", { ascending: false }).limit(20)
      : adminClient.from("project_reviews").select("rating, comment, created_at").eq("project_id", id).order("created_at", { ascending: false }).limit(20),
    supabase.from("projects").select("id, title, price_kes, category, material_type").neq("id", id).eq("status", "published").limit(3),
  ]);
  const rating = isPublished
    ? (ratingRes.data as { rating_average?: number; review_count?: number } | null)
    : (() => {
        const rows = (ratingRes.data as Array<{ rating: number }> | null) || [];
        const count = rows.length;
        const avg = count ? rows.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count : 0;
        return { rating_average: avg, review_count: count };
      })();
  const reviews = (reviewsRes.data as Array<{ rating: number; comment: string; created_at: string }> | null) || [];
  const { data: paidOrder } = user && !isOwner && !isAdmin
    ? await supabase.from("orders").select("id").eq("student_id", user.id).eq("project_id", id).eq("status", "paid").maybeSingle()
    : { data: null };
  const { data: viewerReview } = user && (paidOrder || hasValidReviewToken)
    ? await adminClient.from("project_reviews").select("rating, comment").eq("project_id", id).eq("student_id", user.id).maybeSingle()
    : { data: null };
  const isReadableResource =
    isPassIncludedMaterial(product.material_type) &&
    isReadableMaterialFile(product.file_path);
  const isPdfSource = product.file_path.toLowerCase().endsWith(".pdf");
  const hasPassAccess = Boolean(user) && !isOwner && !isAdmin && !paidOrder
    ? await hasPassAccessToMaterial(user?.id, product.material_type)
    : false;
  const [activeReadPass, readingPricing] = await Promise.all([
    user && !isOwner && !isAdmin && !paidOrder && !hasPassAccess && isReadableResource
      ? getActiveReadingPass(user.id, product.id)
      : Promise.resolve({ active: false, scope: null, expiresAt: null }),
    !paidOrder && isReadableResource
      ? getReadingPassPricing()
      : Promise.resolve(null),
  ]);
  const canDownload = isOwner || isAdmin || Boolean(paidOrder);
  const canReadInApp = isReadableResource && (canDownload || hasPassAccess || activeReadPass.active || hasValidReviewToken);
  const reviewQuery = hasValidReviewToken ? `?review=${encodeURIComponent(reviewToken)}` : "";
  const readerHref = `/projects/${product.id}/read${reviewQuery}`;
  let heroCoverUrl: string | null = null;
  const heroIsThumbnail = Boolean(product.thumbnail_path);
  if (product.thumbnail_path) {
    heroCoverUrl = `/api/projects/${product.id}/thumbnail${reviewQuery}`;
  } else if (product.cover_path) {
    const { data: signedCover } = await adminClient.storage
      .from("project-files")
      .createSignedUrl(product.cover_path, 900, { download: false });
    heroCoverUrl = signedCover?.signedUrl || `/api/projects/${product.id}/cover${reviewQuery}`;
  }
  const average = Number(rating?.rating_average || 0);
  const reviewCount = Number(rating?.review_count || 0);
  const publisher = product.profiles as unknown as { full_name?: string | null } | null;
  const publisherName = product.material_type === "business_plan"
    ? "TVET Hub Academic Repository"
    : (publisher?.full_name || "TVET Hub Publisher");
  const isResearchProject = product.material_type === "research_project";
  const isTradeProject = product.material_type === "technical_project";
  const isBusinessPlan =
    !isResearchProject &&
    !isTradeProject &&
    (product.material_type === "business_plan" ||
      (product.category || "").toLowerCase().includes("business") ||
      product.file_path.startsWith("workspace-export:"));
  const isDossierCover = isBusinessPlan || isResearchProject || isTradeProject;
  const levelMatch = product.title.match(/\((Diploma|Craft Certificate|Certificate|Higher Diploma)\)/i);
  const levelLabel = levelMatch
    ? levelMatch[1]
    : product.title.toLowerCase().includes("craft") || product.title.toLowerCase().includes("certificate")
    ? "Craft Certificate"
    : "Diploma";
  const briefTitle = formatBriefTitle(product.title);

  const extension = product.file_path.startsWith("workspace-export:")
    ? "Word (.docx)"
    : product.file_path.split(".").pop()?.toUpperCase() || "Digital file";
  const hasGeneratedPreview = ["business_plan", "research_project", "technical_project"].includes(product.material_type) && product.file_path.startsWith("workspace-export:");
  const hasPreview = Boolean(product.preview_path || hasGeneratedPreview || isReadableResource);

  const productImageUrl = product.cover_path
    ? `${SITE_URL}/api/projects/${product.id}/cover`
    : `${SITE_URL}/opengraph-image`;
  const writtenReviews = (reviews || []).filter(
    (review) => typeof review.comment === "string" && review.comment.trim().length > 0
  );

  const productJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: briefTitle,
        sku: product.id,
        brand: { "@type": "Brand", name: "TVET Hub" },
        description: truncateSeoText(
          product.description || `${briefTitle} — Verified Kenya TVET learning resource.`,
          1200
        ),
        category: product.category || getMaterialTypeLabel(product.material_type),
        url: `${SITE_URL}/projects/${product.id}`,
        image: productImageUrl,
        offers: {
          "@type": "Offer",
          priceCurrency: "KES",
          price: Number(product.price_kes || 0),
          availability: "https://schema.org/InStock",
          url: `${SITE_URL}/projects/${product.id}`,
          seller: { "@type": "Organization", name: "TVET Hub" },
        },
        ...(reviewCount > 0 && average > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: Number(average.toFixed(1)),
                ratingCount: reviewCount,
                ...(writtenReviews.length > 0 ? { reviewCount: writtenReviews.length } : {}),
                bestRating: 5,
                worstRating: 1,
              },
            }
          : {}),
        ...(writtenReviews.length > 0
          ? {
              review: writtenReviews.map((review) => {
                const parsedDate = new Date(review.created_at);
                return {
                  "@type": "Review",
                  author: { "@type": "Person", name: "Verified buyer" },
                  ...(!Number.isNaN(parsedDate.getTime())
                    ? { datePublished: parsedDate.toISOString().split("T")[0] }
                    : {}),
                  reviewBody: review.comment.trim(),
                  reviewRating: {
                    "@type": "Rating",
                    ratingValue: Number(review.rating),
                    bestRating: 5,
                    worstRating: 1,
                  },
                };
              }),
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Marketplace", item: `${SITE_URL}/projects` },
          { "@type": "ListItem", position: 3, name: getMaterialTypeLabel(product.material_type), item: `${SITE_URL}/projects?type=${product.material_type}` },
          {
            "@type": "ListItem",
            position: 4,
            name: briefTitle,
            item: `${SITE_URL}/projects/${product.id}`,
          },
        ],
      },
    ],
  };

  const heroSection = (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="grid gap-6 p-6 md:grid-cols-[210px_1fr]">
        {/* Left Column: Uploaded Cover Image (or Standard Cover Card) + Document Details */}
        <div className="flex flex-col gap-3">
          {heroCoverUrl ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroCoverUrl}
                alt={briefTitle}
                className={`block w-full object-cover ${heroIsThumbnail ? "aspect-[16/9]" : "aspect-[2/3]"}`}
              />
            </div>
          ) : (
            <ProjectCoverCard
              id={product.id}
              title={product.title}
              materialType={product.material_type}
              category={product.category}
              filePath={product.file_path}
              formatLabel={extension === "Word (.docx)" ? "DOCX" : extension}
              levelLabel={isDossierCover ? levelLabel : null}
            />
          )}

          {/* Document Details Specifications */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-2 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 border-b border-slate-200/80 pb-1.5">
              <span className="uppercase tracking-wider text-[10px] text-slate-500 font-semibold">Document Details</span>
              <span className="font-mono text-[10px] text-[#092B68] font-semibold">Verified</span>
            </div>

            <dl className="space-y-1.5 text-[11px]">
              <div className="flex justify-between items-start gap-1">
                <dt className="text-slate-500">Resource:</dt>
                <dd className="font-semibold text-slate-800 text-right">{getMaterialTypeLabel(product.material_type)}</dd>
              </div>
              <div className="flex justify-between items-start gap-1">
                <dt className="text-slate-500">Format:</dt>
                <dd className="font-semibold text-slate-800 text-right">{extension}</dd>
              </div>
              <div className="flex justify-between items-start gap-1">
                <dt className="text-slate-500">Access:</dt>
                <dd className="font-semibold text-slate-800 text-right">Lifetime Access</dd>
              </div>
              <div className="flex justify-between items-start gap-1">
                <dt className="text-slate-500">Delivery:</dt>
                <dd className="font-semibold text-slate-800 text-right">Instant Download</dd>
              </div>
            </dl>

            <div className="pt-2 border-t border-slate-200/80 text-[10.5px] text-slate-500 flex items-center justify-between">
              <span>Category:</span>
              <span className="font-semibold text-slate-700 truncate max-w-[125px]">{product.category || "General"}</span>
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col font-sans">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#092B68]">{getMaterialTypeLabel(product.material_type)}</span>
            {product.category && <span className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-[#565959]">{product.category}</span>}
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 ml-auto">
              <CheckCircle2 className="h-3 w-3" /> Instant download
            </span>
          </div>
          <h1 className="bp-project-title mt-3 text-xl sm:text-2xl leading-snug" title={product.title}>{briefTitle}</h1>
          <p className="mt-1.5 text-xs text-[#565959]">By <span className="text-[#007185] hover:underline cursor-pointer font-medium">{publisherName}</span></p>
          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#565959]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#0f1111]"><Star className="h-4 w-4 fill-[#ffa41c] text-[#de7921]" />{reviewCount ? average.toFixed(1) : "New"}{reviewCount > 0 && <span className="font-normal text-[#007185] hover:underline">({reviewCount} customer reviews)</span>}</span>
            {Number(product.download_count || 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-[#565959]"><Download className="h-3.5 w-3.5 text-slate-400" />{Number(product.download_count).toLocaleString()} {Number(product.download_count) === 1 ? "download" : "downloads"}</span>
            )}
            <span className="inline-flex items-center gap-1 text-[#565959]"><FileText className="h-3.5 w-3.5 text-slate-400" />{extension}</span>
          </div>
          <div className="mt-3.5 border-t border-slate-100 pt-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">About</h2>
            <StructuredDescription
              text={product.description}
              fallback="A verified digital resource for TVET learners."
              hidePrivateFields
              className="mt-1.5"
            />
          </div>
          <div className="mt-auto space-y-3 border-t border-slate-100 pt-3">
            {!canDownload && isReadableResource && (hasPassAccess || activeReadPass.active || hasValidReviewToken) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-emerald-700">
                <span>
                  {hasValidReviewToken
                    ? "Private Reviewer Access — Read the full manuscript online"
                    : hasPassAccess
                    ? "Online reading included with Production pass"
                    : `Online reading active (${activeReadPass.scope === "all_notes" ? "All units" : "This unit"})`}
                </span>
                <Link
                  href={readerHref}
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#092B68] px-2.5 text-[11px] font-semibold text-white shadow-xs hover:bg-[#07204f] transition-colors"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Open Reader</span>
                </Link>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="block text-[10px] font-medium uppercase tracking-wider text-[#565959]">Price</span>
                <AmazonPrice
                  amount={product.price_kes}
                  originalAmount={product.original_price_kes}
                  size="xl"
                />
              </div>
              {canDownload ? (
                <div className="flex flex-wrap gap-2">
                  {isReadableResource && (
                    <Link
                      href={readerHref}
                      className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors shadow-xs"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>Open Reader</span>
                    </Link>
                  )}
                  {product.file_path.startsWith("workspace-export:") ? (
                    isAdmin ? (
                      <a href={`/api/download?projectId=${product.id}&format=docx`} className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07204f] shadow-xs"><Download className="h-4 w-4" /> Download Word (.docx)</a>
                    ) : (
                      <Link href={`/library?personalize=${product.id}`} className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07204f] shadow-xs"><Download className="h-4 w-4" /> Personalize & Download Word (.docx)</Link>
                    )
                  ) : (
                    <a href={`/api/download?projectId=${product.id}`} className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07204f] shadow-xs"><Download className="h-4 w-4" /> Download</a>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <AddToCartButton
                    projectId={product.id}
                    title={briefTitle}
                    priceKes={Number(product.price_kes || 0)}
                    materialType={product.material_type}
                    disabled={isOwner}
                    className="w-full justify-center px-3.5 py-2.5 sm:w-auto"
                  />
                  <BuyButton
                    projectId={product.id}
                    title={briefTitle}
                    priceKes={Number(product.price_kes || 0)}
                    isOwner={isOwner}
                    hasAccount={Boolean(user?.email)}
                    className="w-full justify-center px-4 py-2.5 sm:w-auto"
                  />
                </div>
              )}
            </div>
          </div>
          {!canDownload && !canReadInApp && readingPricing && (
            <ReadPassButtons
              projectId={product.id}
              title={briefTitle}
              singleNoteKes={readingPricing.singleNoteKes}
              fullNotesKes={readingPricing.fullNotesKes}
              durationHours={readingPricing.durationHours}
              hasAccount={Boolean(user)}
            />
          )}
        </div>
      </div>
    </section>
  );

  const previewSection = (
    <section id="preview" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {isReadableResource && !hasGeneratedPreview ? (
        <>
          <div className="flex h-1 w-full" aria-hidden="true">
            <div className="w-[60%] bg-blue-600" />
            <div className="w-[40%] bg-amber-400" />
          </div>
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold tracking-tight text-slate-900">
                    Interactive Study Reader
                  </h2>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${
                      canReadInApp
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {canReadInApp ? "Full Access" : "Free Sample"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {isPdfSource
                    ? "Dedicated reading view with zoom and protected pages."
                    : "Clean topics, instant search, read aloud, and light/warm/dark modes."}
                </p>
              </div>
            </div>
            <Link
              href={readerHref}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              <span>{canReadInApp ? "Open Reader" : "Read Sample"}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]"><Eye className="h-5 w-5" /></span>
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-slate-900">Preview</h2>
                {hasGeneratedPreview ? <p className="text-[11px] text-slate-500">Sample values shown for editable fields</p> : null}
              </div>
            </div>
          </div>
          {hasPreview ? (
            hasGeneratedPreview ? (
              <iframe title={`${product.title} sample preview`} src={`/api/projects/${product.id}/preview${reviewQuery}`} className="h-[520px] w-full bg-slate-50" />
            ) : product.preview_path ? (
              <SecurePdfViewer src={`/api/projects/${product.id}/preview${reviewQuery}`} title={`${product.title} sample preview`} />
            ) : (
              <iframe title={`${product.title} sample preview`} src={`/api/projects/${product.id}/preview${reviewQuery}`} className="h-[520px] w-full bg-slate-50" />
            )
          ) : (
            <div className="flex min-h-44 flex-col items-center justify-center gap-2 bg-slate-50/50 px-5 text-center">
              <FileText className="h-7 w-7 text-slate-400" />
              <p className="text-xs text-slate-600">No preview available.</p>
            </div>
          )}
        </>
      )}
    </section>
  );

  const detailsAndReviews = (
    <>
      <section id="overview" className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold tracking-tight text-slate-900">{briefTitle}: Overview</h2>
        <p className="mt-2 text-xs leading-5 text-slate-700">
          {briefTitle} is a {getMaterialTypeLabel(product.material_type).toLowerCase()} resource for Kenya TVET learners{product.category ? `, filed under ${product.category}` : ""}. It suits {levelLabel.toLowerCase()} students preparing for coursework, continuous assessment tests and KNEC examinations.
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-4">
          <div><dt className="text-slate-500">Subject</dt><dd className="font-medium text-slate-900">{product.category || "General"}</dd></div>
          <div><dt className="text-slate-500">Level</dt><dd className="font-medium text-slate-900">{levelLabel}</dd></div>
          <div><dt className="text-slate-500">Format</dt><dd className="font-medium text-slate-900">{extension}</dd></div>
          <div><dt className="text-slate-500">Price</dt><dd className="font-medium text-slate-900">KES {Number(product.price_kes || 0).toLocaleString()}</dd></div>
        </dl>
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
          <details className="group text-xs">
            <summary className="cursor-pointer font-semibold text-slate-900">How do I get {briefTitle}?</summary>
            <p className="mt-1 leading-5 text-slate-700">Pay securely with M-Pesa or card. The download unlocks instantly and stays in your library for lifetime access.</p>
          </details>
          <details className="group text-xs">
            <summary className="cursor-pointer font-semibold text-slate-900">Who is it for?</summary>
            <p className="mt-1 leading-5 text-slate-700">Students at TVET institutions and technical colleges in Kenya studying {product.category || "this subject"}.</p>
          </details>
          <details className="group text-xs">
            <summary className="cursor-pointer font-semibold text-slate-900">Which file format is provided?</summary>
            <p className="mt-1 leading-5 text-slate-700">{extension}, readable on phones, tablets and computers.</p>
          </details>
        </div>
      </section>

      <section id="reviews" className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3"><h2 className="text-sm font-semibold tracking-tight text-slate-900">Reviews</h2><span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-800"><Star className="h-4 w-4 fill-amber-400 text-amber-500" />{reviewCount ? average.toFixed(1) : "—"}<span className="text-xs font-normal text-slate-600">({reviewCount})</span></span></div>
        {(paidOrder || (hasValidReviewToken && user && !isOwner)) && (
          <ProductReviewForm
            projectId={product.id}
            initialRating={viewerReview?.rating ?? null}
            initialComment={viewerReview?.comment ?? null}
            reviewToken={hasValidReviewToken ? reviewToken : null}
          />
        )}
        {hasValidReviewToken && !user && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-700">
            <span>Sign in to submit your rating and reviewer notes.</span>
            <Link
              href={`/login?redirect=${encodeURIComponent(`/projects/${product.id}${reviewQuery}`)}`}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
            >
              Sign in to Review
            </Link>
          </div>
        )}
        {reviews?.length ? <div className="divide-y divide-slate-100">{reviews.map((review, index) => <article key={`${review.created_at}-${index}`} className="px-4 py-3"><div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-slate-900">Verified buyer</span><time className="text-[11px] text-slate-600">{new Date(review.created_at).toLocaleDateString()}</time></div><div className="mt-1 flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, star) => <Star key={star} className={`h-3.5 w-3.5 ${star < review.rating ? "fill-amber-400 text-amber-500" : "text-slate-300"}`} />)}</div><p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-700">{review.comment}</p></article>)}</div> : <p className="px-4 py-8 text-center text-xs text-slate-600">No written reviews yet.</p>}
      </section>
    </>
  );

  const sidebar = (
    <aside className="space-y-4 xl:sticky xl:top-20 h-fit">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]"><BookOpen className="h-5 w-5" /></span>
          <h2 className="text-sm font-semibold tracking-tight text-slate-900">Included</h2>
        </div>
        <dl className="divide-y divide-slate-100 text-xs">
          <div className="flex justify-between gap-3 py-2"><dt className="text-slate-600">Resource</dt><dd className="text-right font-medium text-slate-900">{getMaterialTypeLabel(product.material_type)}</dd></div>
          <div className="flex justify-between gap-3 py-2"><dt className="text-slate-600">Subject</dt><dd className="text-right font-medium text-slate-900">{product.category || "General"}</dd></div>
          <div className="flex justify-between gap-3 py-2"><dt className="text-slate-600">Format</dt><dd className="text-right font-medium text-slate-900">{extension}</dd></div>
          <div className="flex justify-between gap-3 py-2"><dt className="text-slate-600">Access</dt><dd className="text-right font-medium text-slate-900">Lifetime download</dd></div>
        </dl>
        <Link href="/projects" className="mt-4 inline-flex text-xs font-semibold text-[#092B68] hover:text-[#07204f]">← Continue browsing</Link>
      </div>

      {relatedProducts && relatedProducts.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]">
              <FileText className="h-5 w-5" />
            </span>
            <h2 className="text-sm font-semibold tracking-tight text-slate-900">Related</h2>
          </div>

          <div className="divide-y divide-slate-100">
            {relatedProducts.map((item, idx) => {
              const relTitle = formatBriefTitle(item.title);
              const palette = getCanvasPalette(item.title || item.id, idx);
              return (
                <Link
                  key={item.id}
                  href={`/projects/${item.id}`}
                  className="w-full text-left py-2.5 group flex items-start gap-2.5 transition-colors hover:bg-slate-50/70 -mx-1 px-1 rounded-md block"
                >
                  <div
                    className={`h-8 w-8 rounded shrink-0 flex items-center justify-center text-white text-[10px] font-mono font-semibold bg-gradient-to-br ${palette.bgGradient}`}
                  >
                    TH
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="bp-project-title text-xs group-hover:text-[#092B68] line-clamp-1 transition-colors" title={item.title}>
                      {relTitle}
                    </h3>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      KES {Number(item.price_kes).toLocaleString()} · {getMaterialTypeLabel(item.material_type)}
                    </p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <AppShell user={user} profile={profile} activeContextTitle="Learning Resource Marketplace">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* Sleek Minimal Breadcrumb Bar */}
      <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-1">
        <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 flex-wrap">
          <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
          <Link href="/projects" className="hover:text-slate-900 transition-colors">Marketplace</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
          <span className="font-title font-normal text-slate-700 truncate max-w-[240px] sm:max-w-md" title={product.title}>{briefTitle}</span>
        </nav>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1 font-semibold text-[#092B68] hover:text-[#07204f] transition-colors shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All materials</span>
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 space-y-5 lg:col-span-8">
          {heroSection}
          {previewSection}
          {detailsAndReviews}
        </div>
        <div className="lg:col-span-4 lg:sticky lg:top-20">{sidebar}</div>
      </div>
    </AppShell>
  );
}
