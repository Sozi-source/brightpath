import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BookOpen, Download, Eye, FileText, Star, CheckCircle2, ChevronRight, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { BuyButton } from "@/components/BuyButton";
import { hasPassAccessToMaterial } from "@/lib/studentPass";
import { SecurePdfViewer } from "@/components/SecurePdfViewer";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { AmazonPrice } from "@/components/ui/AmazonPrice";
import { StructuredDescription } from "@/components/ui/StructuredDescription";
import { createClient } from "@/lib/supabase/server";
import { getMaterialTypeLabel, formatBriefTitle } from "@/lib/marketplace";
import { getCanvasPalette } from "@/lib/canvasTheme";
import { SITE_URL } from "@/lib/seo";
import type { UserProfile } from "@/types/database";

type MarketplaceProductPageProps = { params: Promise<{ id: string }> };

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
  const description = (
    product.description ||
    `${briefTitle} — Verified Kenya TVET ${typeLabel} available for instant download on TVET Hub.`
  )
    .replace(/\s+/g, " ")
    .slice(0, 160);
  const coverUrl = product.cover_path ? `${SITE_URL}/api/projects/${product.id}/cover` : undefined;

  return {
    title: `${briefTitle} — ${typeLabel}`,
    description,
    alternates: { canonical: `/projects/${product.id}` },
    openGraph: {
      title: briefTitle,
      description,
      url: `${SITE_URL}/projects/${product.id}`,
      type: "website",
      ...(coverUrl ? { images: [{ url: coverUrl, alt: briefTitle }] } : {}),
    },
    twitter: {
      card: coverUrl ? "summary_large_image" : "summary",
      title: briefTitle,
      description,
      ...(coverUrl ? { images: [coverUrl] } : {}),
    },
  };
}

export default async function MarketplaceProductPage({ params }: MarketplaceProductPageProps) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    profile = data as UserProfile | null;
  }
  const isAdmin = profile?.role === "admin";

  const { data: product } = await supabase.from("projects")
    .select("*, profiles:trainer_id(full_name)").eq("id", id).maybeSingle();
  if (!product) notFound();
  const isOwner = product.trainer_id === user?.id;
  if (product.status !== "published" && !isAdmin && !isOwner) {
    notFound();
  }

  const [{ data: rating }, { data: reviews }, { data: relatedProducts }] = await Promise.all([
    supabase.from("marketplace_project_rating_stats").select("rating_average, review_count").eq("project_id", id).maybeSingle(),
    supabase.from("marketplace_project_public_reviews").select("rating, comment, created_at").eq("project_id", id).order("created_at", { ascending: false }).limit(20),
    supabase.from("projects").select("id, title, price_kes, category, material_type").neq("id", id).eq("status", "published").limit(3),
  ]);
  const { data: paidOrder } = user && !isOwner && !isAdmin
    ? await supabase.from("orders").select("id").eq("student_id", user.id).eq("project_id", id).eq("status", "paid").maybeSingle()
    : { data: null };
  const hasPassAccess = Boolean(user) && !isOwner && !isAdmin && !paidOrder
    ? await hasPassAccessToMaterial(user?.id, product.material_type)
    : false;
  const canDownload = isOwner || isAdmin || Boolean(paidOrder);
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
  const productPalette = getCanvasPalette(product.title || product.id);

  const extension = product.file_path.startsWith("workspace-export:")
    ? "Word (.docx)"
    : product.file_path.split(".").pop()?.toUpperCase() || "Digital file";
  const hasGeneratedPreview = ["business_plan", "research_project", "technical_project"].includes(product.material_type) && product.file_path.startsWith("workspace-export:");
  const hasPreview = Boolean(product.preview_path || hasGeneratedPreview);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: briefTitle,
    description: (product.description || `${briefTitle} — Verified Kenya TVET learning resource.`)
      .replace(/\s+/g, " ")
      .slice(0, 500),
    category: product.category || getMaterialTypeLabel(product.material_type),
    url: `${SITE_URL}/projects/${product.id}`,
    ...(product.cover_path ? { image: `${SITE_URL}/api/projects/${product.id}/cover` } : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: "KES",
      price: Number(product.price_kes || 0),
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/projects/${product.id}`,
    },
    ...(reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(average.toFixed(1)),
            reviewCount,
          },
        }
      : {}),
  };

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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <main className="space-y-5">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="grid gap-6 p-6 md:grid-cols-[210px_1fr]">
              {/* Left Column: Aspect [3/4] Cover + Material Dossier Box to fill gap */}
              <div className="flex flex-col gap-3">
                <div className={`relative aspect-[3/4] overflow-hidden rounded-lg border border-slate-200 bg-gradient-to-br ${productPalette.bgGradient} shrink-0`}>
                  {product.cover_path ? (
                    <Image src={`/api/projects/${product.id}/cover`} alt={`${product.title} cover`} fill unoptimized sizes="210px" className="object-cover" />
                  ) : isDossierCover ? (
                    <div className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${productPalette.bgGradient} p-4 text-white flex flex-col justify-between select-none shadow-inner`}>
                      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent pointer-events-none" />
                      <div className="absolute inset-0 opacity-[0.08] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:10px_10px] pointer-events-none" />
                      <div className="absolute inset-2 rounded border border-white/25 pointer-events-none" />

                      <div className="relative z-10 text-center pt-1">
                        <span className="inline-block text-[9.5px] font-bold tracking-[0.24em] uppercase !text-amber-300 drop-shadow-xs border-b border-amber-300/40 pb-0.5">
                          {isResearchProject ? "RESEARCH PROJECT" : isTradeProject ? "TRADE PROJECT" : "BUSINESS PLAN"}
                        </span>
                      </div>

                      <div className="relative z-10 my-auto text-center px-2 py-1">
                        <p className="font-title text-[13.5px] sm:text-[14px] font-normal tracking-tight !text-white line-clamp-3 leading-snug drop-shadow-sm">
                          {briefTitle}
                        </p>
                        {levelLabel && (
                          <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[8.5px] font-semibold tracking-wider uppercase !text-white border border-white/30 shadow-2xs">
                            {levelLabel}
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 flex items-center justify-between text-[8px] font-mono !text-teal-100 px-1 border-t border-white/20 pt-1 font-semibold">
                        <span className="tracking-wider uppercase">TVET Series</span>
                        <span className="tracking-widest uppercase">Verified</span>
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#0284c7] via-[#087f8c] to-[#0f766e] p-4 text-white flex flex-col justify-between select-none shadow-inner">
                      <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:10px_10px] pointer-events-none" />
                      <div className="absolute inset-2 rounded border border-white/25 pointer-events-none" />
                      <div className="relative z-10 text-center pt-1">
                        <span className="inline-block text-[9.5px] font-bold tracking-[0.22em] uppercase !text-amber-300 drop-shadow-xs border-b border-amber-300/40 pb-0.5">
                          {getMaterialTypeLabel(product.material_type).toUpperCase()}
                        </span>
                      </div>
                      <div className="relative z-10 my-auto text-center px-2 py-1">
                        <p className="font-title text-[13.5px] font-normal tracking-tight !text-white line-clamp-3 leading-snug drop-shadow-sm">
                          {briefTitle}
                        </p>
                      </div>
                      <div className="relative z-10 flex items-center justify-between text-[8px] font-mono !text-teal-100 px-1 border-t border-white/20 pt-1 font-semibold">
                        <span className="tracking-wider uppercase">Learning Resource</span>
                        <span className="tracking-widest uppercase">PDF</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Document Details Specifications */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-2 flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 border-b border-slate-200/80 pb-1.5">
                    <span className="uppercase tracking-wider text-[10px] text-slate-500 font-bold">Document Details</span>
                    <span className="font-mono text-[10px] text-[#092B68] font-bold">Verified</span>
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
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">About</h2>
                  <StructuredDescription
                    text={product.description}
                    fallback="A verified digital resource for TVET learners."
                    hidePrivateFields
                    className="mt-2"
                  />
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <div>
                    <span className="block text-[10px] font-medium uppercase tracking-wider text-[#565959]">Price</span>
                    <AmazonPrice
                      amount={product.price_kes}
                      originalAmount={product.original_price_kes}
                      size="xl"
                    />
                  </div>
                  {canDownload ? <div className="flex flex-wrap gap-2">
                    {product.file_path.startsWith("workspace-export:") ? (
                      isAdmin ? (
                        <a href={`/api/download?projectId=${product.id}&format=docx`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#092B68] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07204f] shadow-xs"><Download className="h-4 w-4" /> Download Word (.docx)</a>
                      ) : (
                        <Link href={`/library?personalize=${product.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#092B68] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07204f] shadow-xs"><Download className="h-4 w-4" /> Personalize & Download Word (.docx)</Link>
                      )
                    ) : (
                      <a href={`/api/download?projectId=${product.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#092B68] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07204f] shadow-xs"><Download className="h-4 w-4" /> Download</a>
                    )}
                  </div> : <div className="flex flex-wrap items-center gap-2">
                    {hasPassAccess && <span className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">Read free with Production pass</span>}
                    <AddToCartButton
                      projectId={product.id}
                      title={briefTitle}
                      priceKes={Number(product.price_kes || 0)}
                      materialType={product.material_type}
                      disabled={isOwner}
                      className="px-3.5 py-2.5"
                    />
                    <BuyButton
                      projectId={product.id}
                      title={briefTitle}
                      priceKes={Number(product.price_kes || 0)}
                      isOwner={isOwner}
                      hasAccount={Boolean(user?.email)}
                      className="px-4 py-2.5"
                    />
                  </div>}
                </div>
              </div>
            </div>
          </section>

          {hasPassAccess && (
            <section id="reader" className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-xs">
              <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Eye className="h-5 w-5" /></span>
                <div><h2 className="text-sm font-semibold tracking-tight text-slate-900">Read online</h2><p className="text-[11px] text-slate-500">Included with Production pass</p></div>
              </div>
              <SecurePdfViewer src={`/api/projects/${product.id}/read`} title={`${product.title} reader`} heightClass="h-[640px]" />
            </section>
          )}

          <section id="preview" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]"><Eye className="h-5 w-5" /></span><div><h2 className="text-sm font-semibold tracking-tight text-slate-900">Preview</h2>{hasGeneratedPreview && <p className="text-[11px] text-slate-500">Sample values shown for editable fields</p>}</div></div></div>
            {hasPreview ? (hasGeneratedPreview ? <iframe title={`${product.title} sample preview`} src={`/api/projects/${product.id}/preview`} className="h-[520px] w-full bg-slate-50" /> : product.preview_path ? <SecurePdfViewer src={`/api/projects/${product.id}/preview`} title={`${product.title} sample preview`} /> : <iframe title={`${product.title} sample preview`} src={`/api/projects/${product.id}/preview`} className="h-[520px] w-full bg-slate-50" />) : <div className="flex min-h-44 flex-col items-center justify-center gap-2 bg-slate-50/50 px-5 text-center"><FileText className="h-7 w-7 text-slate-400" /><p className="text-xs text-slate-600">No preview available.</p></div>}
          </section>

          <section id="reviews" className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3"><h2 className="text-sm font-semibold tracking-tight text-slate-900">Reviews</h2><span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-800"><Star className="h-4 w-4 fill-amber-400 text-amber-500" />{reviewCount ? average.toFixed(1) : "—"}<span className="text-xs font-normal text-slate-600">({reviewCount})</span></span></div>
            {reviews?.length ? <div className="divide-y divide-slate-100">{reviews.map((review, index) => <article key={`${review.created_at}-${index}`} className="px-4 py-3"><div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-slate-900">Verified buyer</span><time className="text-[11px] text-slate-600">{new Date(review.created_at).toLocaleDateString()}</time></div><div className="mt-1 flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, star) => <Star key={star} className={`h-3.5 w-3.5 ${star < review.rating ? "fill-amber-400 text-amber-500" : "text-slate-300"}`} />)}</div><p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-700">{review.comment}</p></article>)}</div> : <p className="px-4 py-8 text-center text-xs text-slate-600">No written reviews yet.</p>}
          </section>
        </main>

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
      </div>
    </AppShell>
  );
}
