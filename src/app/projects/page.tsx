import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { AppShell } from "@/components/layout/AppShell";
import type { Project, UserProfile } from "@/types/database";
import { getMaterialTypeLabel, formatBriefTitle } from "@/lib/marketplace";
import { SITE_URL } from "@/lib/seo";
import { ProjectsCatalogClient, type BrowseCategory, type RatingStat } from "./ProjectsCatalogClient";
import { GlobalReadPassCard } from "@/components/payments/GlobalReadPassCard";
import { getActiveReadingPass, getReadingPassPricing } from "@/lib/billing/readingPasses";
import { getActiveStudentPass } from "@/lib/billing/studentPass";

type ProjectsPageProps = {
  searchParams: Promise<{ q?: string; category?: string; type?: string; sort?: string; page?: string; view?: string }>;
};

export async function generateMetadata({ searchParams }: ProjectsPageProps): Promise<Metadata> {
  const filters = await searchParams;
  const typeValue = filters.type?.trim() || "";
  const typeLabel = typeValue
    ? typeValue === "study_resources"
      ? "Study Resources"
      : getMaterialTypeLabel(typeValue)
    : "";
  const category = filters.category?.trim() || "";
  const q = filters.q?.trim() || "";

  const title = q
    ? `Search "${q}" — Learning Catalog`
    : typeLabel
    ? `${typeLabel} — Kenya TVET & KNEC Resources`
    : category
    ? `${category} — Learning Catalog`
    : "Learning Catalog — TVET Business Plans, Notes & Past Papers";

  const descriptionByType: Record<string, string> = {
    lecture_notes:
      "Download verified Kenya TVET study notes covering Diet Therapy, Primary Health Care, Nutrition in the Lifespan, Biochemistry, and Epidemiology.",
    business_plan:
      "Browse complete 5-chapter KNEC & TVET Diploma and Craft Certificate business plans with financial projections and instant Word & PDF downloads.",
    research_project:
      "Explore complete 5-chapter Kenya TVET research projects with data analysis, APA 7th references, and editable Word exports.",
    past_paper:
      "Access KNEC and TVET past examination papers and revision sets for Diploma and Certificate courses.",
    technical_project:
      "Browse guided Kenya TVET technical trade projects with diagrams, documentation, and editable Word downloads.",
  };

  const description =
    (typeValue && descriptionByType[typeValue]) ||
    "Browse verified Kenya TVET learning materials, 5-chapter business plans, study notes, research projects, and past papers with instant Word & PDF downloads.";

  const hasFilterParams = Boolean(
    q ||
      typeValue ||
      category ||
      filters.sort?.trim() ||
      filters.page?.trim() ||
      filters.view?.trim()
  );

  return {
    title,
    description,
    alternates: { canonical: "/projects" },
    ...(hasFilterParams ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: "/projects",
      type: "website",
    },
  };
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  await connection();
  const filters = await searchParams;
  const query = (filters.q || "").trim();
  const selectedCategory = filters.category || "";
  const selectedType = filters.type || "";
  const sort = filters.sort || "newest";
  const initialPage = Math.max(1, Number.parseInt(filters.page || "1", 10) || 1);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    profile = data as UserProfile | null;
  }

  const [{ data: projectsData }, { data: ratingStats }, readingPricing, prodPass, readPass] = await Promise.all([
    supabase.from("projects").select("*, profiles:trainer_id(full_name)").eq("status", "published").order("created_at", { ascending: false }),
    supabase.from("marketplace_project_rating_stats").select("project_id, rating_average, review_count"),
    getReadingPassPricing(),
    user ? getActiveStudentPass(user.id) : Promise.resolve({ active: false, expiresAt: null, days: 30 as const, reference: null, activatedAt: null }),
    user ? getActiveReadingPass(user.id) : Promise.resolve({ active: false, scope: null, expiresAt: null }),
  ]);
  const hasActiveNotesPass = prodPass.active || readPass.active;
  const activeNotesPassLabel = prodPass.active ? "Production pass active" : readPass.active ? "24h Notes pass active" : null;
  const activeNotesPassExpires = prodPass.active ? prodPass.expiresAt : readPass.expiresAt;
  const projects: Project[] = (projectsData as unknown as Project[]) || [];
  const ratingEntries: [string, RatingStat][] = (ratingStats || []).map((row) => [
    row.project_id,
    { rating_average: Number(row.rating_average), review_count: Number(row.review_count) },
  ]);

  // Batch-sign all published thumbnail_path URLs in a single Storage RPC so cards load directly from CDN
  const thumbPaths = projects
    .map((p) => p.thumbnail_path)
    .filter((p): p is string => Boolean(p));
  const thumbnailUrlMap = new Map<string, string>();
  if (thumbPaths.length > 0) {
    const { data: signedList } = await createAdminClient()
      .storage.from("project-files")
      .createSignedUrls(thumbPaths, 3600);
    if (signedList) {
      for (const item of signedList) {
        if (item.path && item.signedUrl) {
          thumbnailUrlMap.set(item.path, item.signedUrl);
        }
      }
    }
  }
  const thumbnailUrlEntries: [string, string][] = projects
    .filter((p) => p.thumbnail_path && thumbnailUrlMap.has(p.thumbnail_path))
    .map((p) => [p.id, thumbnailUrlMap.get(p.thumbnail_path!)!]);

  const isPublisher = profile?.role === "admin";

  function filterHref(next: { q?: string; category?: string; type?: string; sort?: string; page?: string }) {
    const params = new URLSearchParams();
    const q = next.q ?? filters.q;
    const category = next.category ?? filters.category;
    const type = next.type ?? filters.type;
    const nextSort = next.sort ?? filters.sort;
    const page = next.page ?? "1";
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (type) params.set("type", type);
    if (nextSort) params.set("sort", nextSort);
    if (page !== "1") params.set("page", page);
    return `/projects${params.size ? `?${params.toString()}` : ""}`;
  }

  const browseCategories: BrowseCategory[] = [
    { value: "", label: "All materials", types: null },
    { value: "lecture_notes", label: "Study notes", types: ["lecture_notes"] },
    { value: "past_paper", label: "Past papers", types: ["past_paper"] },
    { value: "study_resources", label: "Study resources", types: ["study_guide", "reference_book", "other"] },
    { value: "business_plan", label: "Business plans", types: ["business_plan"] },
    { value: "technical_project", label: "Technical projects", types: ["technical_project"] },
    { value: "research_project", label: "Research projects", types: ["research_project"] },
  ].map((category) => ({
    ...category,
    count: projects.filter((project) => !category.types || category.types.includes(project.material_type || "")).length,
  }));

  const sidebarCategories = browseCategories.map((category) => ({
    label: category.label,
    href: filterHref({ type: category.value, category: "" }),
    count: category.count,
    active: selectedType === category.value,
  }));

  const catalogJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: selectedType
      ? `${getMaterialTypeLabel(selectedType)} — TVET Hub`
      : "TVET Hub Learning Resource Catalog",
    url: `${SITE_URL}/projects${selectedType ? `?type=${encodeURIComponent(selectedType)}` : ""}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: projects.length,
      itemListElement: projects.slice(0, 30).map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: formatBriefTitle(project.title),
        url: `${SITE_URL}/projects/${project.id}`,
      })),
    },
  };

  return (
    <AppShell user={user} profile={profile} activeContextTitle="Resource Store" marketplaceCategories={sidebarCategories}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(catalogJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="mb-4">
        <GlobalReadPassCard
          singleNoteKes={readingPricing.singleNoteKes}
          fullNotesKes={readingPricing.fullNotesKes}
          durationHours={readingPricing.durationHours}
          hasAccount={Boolean(user?.email)}
          hasActivePass={hasActiveNotesPass}
          activePassLabel={activeNotesPassLabel}
          expiresAt={activeNotesPassExpires}
        />
      </div>
      <ProjectsCatalogClient
        projects={projects}
        ratingEntries={ratingEntries}
        thumbnailUrlEntries={thumbnailUrlEntries}
        browseCategories={browseCategories}
        viewerId={user?.id}
        viewerHasAccount={Boolean(user?.email)}
        isPublisher={isPublisher}
        initialQuery={query}
        initialCategory={selectedCategory}
        initialType={selectedType}
        initialSort={sort}
        initialPage={initialPage}
      />
      <nav aria-label="Browse resources" className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold tracking-tight text-slate-900">
          {selectedType ? `${getMaterialTypeLabel(selectedType)} for Kenya TVET` : "All Kenya TVET resources"}
        </h2>
        <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
          {projects
            .filter((project) => !selectedType || selectedType === "study_resources" || project.material_type === selectedType)
            .slice(0, 60)
            .map((project) => (
              <li key={project.id}>
                <Link href={`/projects/${project.id}`} className="text-[#092B68] hover:underline">
                  {formatBriefTitle(project.title)}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </AppShell>
  );
}
