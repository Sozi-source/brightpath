"use client";

import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Layers, Search, SlidersHorizontal, X } from "lucide-react";
import type { Project } from "@/types/database";
import { formatBriefTitle, getMaterialTypeLabel } from "@/lib/marketplace";
import { MarketplaceProjectCard } from "./MarketplaceProjectCard";

export type RatingStat = {
  rating_average: number;
  review_count: number;
};

export type BrowseCategory = {
  value: string;
  label: string;
  types: string[] | null;
  count: number;
};

type ProjectsCatalogClientProps = {
  projects: Project[];
  ratingEntries: [string, RatingStat][];
  thumbnailUrlEntries?: [string, string][];
  browseCategories: BrowseCategory[];
  viewerId?: string;
  viewerHasAccount?: boolean;
  isPublisher: boolean;
  initialQuery: string;
  initialCategory: string;
  initialType: string;
  initialSort: string;
  initialPage: number;
};

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: "newest", label: "Latest" },
  { value: "rating", label: "Top rated" },
  { value: "downloads", label: "Most downloaded" },
  { value: "price_low", label: "Price: low to high" },
  { value: "price_high", label: "Price: high to low" },
] as const;

export function ProjectsCatalogClient({
  projects,
  ratingEntries,
  thumbnailUrlEntries = [],
  browseCategories,
  viewerId,
  viewerHasAccount,
  isPublisher,
  initialQuery,
  initialCategory,
  initialType,
  initialSort,
  initialPage,
}: ProjectsCatalogClientProps) {
  const searchParams = useSearchParams();
  const filterDialogRef = useRef<HTMLDialogElement>(null);
  const chipRailRef = useRef<HTMLDivElement>(null);
  const lastSyncedSearchRef = useRef<string | null>(null);

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedType, setSelectedType] = useState(initialType);
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Sync state when URL searchParams change via external Links (e.g. AppShell sidebar)
  useEffect(() => {
    const currentSearch = searchParams.toString();
    if (lastSyncedSearchRef.current === currentSearch) {
      lastSyncedSearchRef.current = null;
      return;
    }
    const nextQ = searchParams.get("q") || "";
    const nextCategory = searchParams.get("category") || "";
    const nextType = searchParams.get("type") || "";
    const nextSort = searchParams.get("sort") || "newest";
    const nextPage = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    startTransition(() => {
      setQueryInput(nextQ);
      setSelectedCategory(nextCategory);
      setSelectedType(nextType);
      setSort(nextSort);
      setPage(nextPage);
    });
  }, [searchParams]);

  // Track horizontal overflow on the category chip rail for crisp scroll chevrons
  useEffect(() => {
    const scroller = chipRailRef.current;
    if (!scroller) return;

    const updateScrollState = () => {
      setCanScrollLeft(scroller.scrollLeft > 4);
      setCanScrollRight(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 4);
    };

    updateScrollState();
    scroller.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [browseCategories.length]);

  function scrollChips(direction: "left" | "right") {
    const scroller = chipRailRef.current;
    if (!scroller) return;
    scroller.scrollBy({ left: direction === "right" ? 180 : -180, behavior: "smooth" });
  }

  const ratingByProject = useMemo(() => new Map(ratingEntries), [ratingEntries]);
  const thumbnailUrlByProject = useMemo(
    () => new Map(thumbnailUrlEntries),
    [thumbnailUrlEntries]
  );

  function syncUrl(next: {
    q?: string;
    category?: string;
    type?: string;
    sort?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    const qVal = (next.q ?? queryInput).trim();
    const catVal = next.category ?? selectedCategory;
    const typeVal = next.type ?? selectedType;
    const sortVal = next.sort ?? sort;
    const pageVal = next.page ?? page;

    if (qVal) params.set("q", qVal);
    if (catVal) params.set("category", catVal);
    if (typeVal) params.set("type", typeVal);
    if (sortVal && sortVal !== "newest") params.set("sort", sortVal);
    if (pageVal > 1) params.set("page", String(pageVal));

    const nextSearch = params.toString();
    const nextUrl = `/projects${nextSearch ? `?${nextSearch}` : ""}`;
    if (typeof window !== "undefined") {
      lastSyncedSearchRef.current = nextSearch;
      window.history.replaceState(null, "", nextUrl);
    }
  }

  function applyFilters(next: {
    q?: string;
    category?: string;
    type?: string;
    sort?: string;
    page?: number;
  }) {
    const nextQ = next.q ?? queryInput;
    const nextCategory = next.category ?? selectedCategory;
    const nextType = next.type ?? selectedType;
    const nextSort = next.sort ?? sort;
    const nextPage = next.page ?? 1;

    setQueryInput(nextQ);
    setSelectedCategory(nextCategory);
    setSelectedType(nextType);
    setSort(nextSort);
    setPage(nextPage);
    syncUrl({
      q: nextQ,
      category: nextCategory,
      type: nextType,
      sort: nextSort,
      page: nextPage,
    });
  }

  const normalizedQuery = queryInput.trim().toLowerCase();
  const queryTokens = useMemo(
    () => normalizedQuery.split(/\s+/).filter(Boolean),
    [normalizedQuery]
  );
  const selectedTypeLabel =
    selectedType === "study_resources" ? "Study resources" : getMaterialTypeLabel(selectedType);
  const currentSortLabel = SORT_OPTIONS.find((opt) => opt.value === sort)?.label || "Latest";

  const activeFilterCount =
    (selectedType ? 1 : 0) + (selectedCategory ? 1 : 0) + (sort !== "newest" ? 1 : 0);

  const visibleProjects = useMemo(() => {
    const filtered = projects.filter((project) => {
      const searchableText = queryTokens.length
        ? [
            project.title,
            formatBriefTitle(project.title),
            project.description,
            project.category,
            getMaterialTypeLabel(project.material_type),
            project.material_type?.replace(/_/g, " "),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
        : "";
      const matchesText =
        queryTokens.length === 0 ||
        queryTokens.every((token) => searchableText.includes(token));
      const matchesCategory =
        !selectedCategory || (project.category || "General") === selectedCategory;
      const matchesType =
        !selectedType ||
        (selectedType === "study_resources" &&
          ["study_guide", "reference_book", "other"].includes(project.material_type || "")) ||
        project.material_type === selectedType;
      return matchesText && matchesCategory && matchesType;
    });

    return [...filtered].sort((a, b) => {
      if (sort === "downloads") return Number(b.download_count || 0) - Number(a.download_count || 0);
      if (sort === "rating") {
        return (ratingByProject.get(b.id)?.rating_average || 0) - (ratingByProject.get(a.id)?.rating_average || 0);
      }
      if (sort === "price_low") return Number(a.price_kes) - Number(b.price_kes);
      if (sort === "price_high") return Number(b.price_kes) - Number(a.price_kes);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [projects, queryTokens, selectedCategory, selectedType, sort, ratingByProject]);

  const resultCount = visibleProjects.length;
  const pageCount = Math.max(1, Math.ceil(resultCount / PAGE_SIZE));
  const pageNumber = Math.min(pageCount, Math.max(1, page));
  const pageProjects = visibleProjects.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE);
  const showShelves = !normalizedQuery && !selectedType && !selectedCategory;
  const hasActiveFilterChips = Boolean(normalizedQuery || selectedType || selectedCategory || sort !== "newest");
  const filterCategories = browseCategories.filter((cat) => cat.label === "All materials" || cat.count > 0);

  return (
    <section className="min-w-0 w-full">
      {/* Compact Top Row: Interlocking Breadcrumb + Resource Count */}
      <div className="mb-1.5 sm:mb-2 flex items-center justify-between gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex w-fit items-center gap-0.5 rounded-lg border border-slate-200 bg-[#e8f1f8] p-0.5 sm:p-1 text-[10.5px] sm:text-[11px] font-semibold text-slate-700"
        >
          <Link href="/" className="rounded-md bg-white px-2 py-0.5 sm:px-2.5 sm:py-1 text-indigo-700 shadow-xs hover:text-indigo-800">
            Home
          </Link>
          <ChevronRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
          <span className="rounded-md px-2 py-0.5 sm:px-2.5 sm:py-1 text-slate-900">Resource Store</span>
        </nav>

        <span className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-0.5 sm:px-2.5 sm:py-1 font-mono text-[11px] font-medium text-slate-700 tabular-nums">
          {resultCount} <span className="hidden sm:inline">{resultCount === 1 ? "resource" : "resources"}</span>
          <span className="sm:hidden">{resultCount === 1 ? "item" : "items"}</span>
        </span>
      </div>

      {/* Compact Heading Row */}
      <div className="mb-2.5 sm:mb-3.5 flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl font-semibold tracking-tight text-slate-900">
            Resource Store
          </h1>
          <p className="hidden sm:block mt-0.5 text-xs sm:text-sm text-slate-600">
            Verified learning resources and project tools.
          </p>
        </div>
        {isPublisher && (
          <Link
            href="/admin"
            className="sm:hidden inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Layers className="h-3.5 w-3.5 text-[#092B68]" />
            Admin
          </Link>
        )}
      </div>

      {/* Single-Row Enterprise Search + Filter/Sort Bar */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          applyFilters({ q: queryInput, page: 1 });
        }}
        className="mb-2.5 sm:mb-3 flex items-center gap-2"
      >
        <label htmlFor="marketplace-search" className="sr-only">
          Search learning materials
        </label>
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="marketplace-search"
            name="q"
            type="search"
            value={queryInput}
            onChange={(event) => applyFilters({ q: event.target.value, page: 1 })}
            placeholder="Search materials..."
            className="h-10 w-full rounded-lg border border-slate-200/90 bg-white pl-9 pr-8 text-[13px] sm:text-sm text-slate-900 shadow-xs placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 [&::-webkit-search-cancel-button]:hidden"
          />
          {queryInput && (
            <button
              type="button"
              onClick={() => applyFilters({ q: "", page: 1 })}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Mobile Compact Filter & Sort Drawer Trigger */}
        <button
          type="button"
          onClick={() => filterDialogRef.current?.showModal()}
          aria-label="Open filters and sort options"
          className={`relative inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold shadow-xs transition-colors sm:hidden ${
            activeFilterCount > 0
              ? "border-indigo-300 bg-indigo-50 text-indigo-700"
              : "border-slate-200/90 bg-white text-slate-800 hover:bg-slate-50"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Desktop Inline Sort Select */}
        <label htmlFor="marketplace-sort" className="sr-only">
          Sort materials
        </label>
        <select
          id="marketplace-sort"
          name="sort"
          value={sort}
          onChange={(event) => applyFilters({ sort: event.target.value, page: 1 })}
          className="hidden h-10 shrink-0 rounded-lg border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-800 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 sm:block sm:w-44"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {isPublisher && (
          <Link
            href="/admin"
            className="hidden h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3.5 text-xs font-semibold text-slate-800 shadow-xs hover:bg-slate-50 whitespace-nowrap sm:inline-flex"
          >
            <Layers className="h-4 w-4 text-[#092B68]" />
            Admin
          </Link>
        )}
      </form>

      {/* Crisp Scrollbar-Free Category Chip Rail (wraps on tablet/desktop, peeks + optional chevrons on mobile) */}
      <div className="relative mb-4 sm:mb-6">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollChips("left")}
            aria-label="Scroll categories left"
            className="absolute left-0 top-1/2 z-10 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 sm:hidden"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        <div
          ref={chipRailRef}
          role="region"
          aria-label="Filter by material category"
          className="bp-chip-rail flex items-center gap-1.5 py-0.5 sm:flex-wrap sm:overflow-visible"
        >
          {filterCategories.map((cat) => {
            const isActive = selectedType === cat.value;
            const isAll = !cat.value;
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => applyFilters({ type: cat.value, category: "", page: 1 })}
                aria-pressed={isActive}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11.5px] sm:px-3 sm:text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                {isAll ? (
                  <>
                    <span className="sm:hidden">All</span>
                    <span className="hidden sm:inline">{cat.label}</span>
                  </>
                ) : (
                  <span>{cat.label}</span>
                )}
                <span
                  className={`font-mono text-[10.5px] tabular-nums ${
                    isActive ? "text-indigo-100" : "text-slate-500"
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollChips("right")}
            aria-label="Scroll categories right"
            className="absolute right-0 top-1/2 z-10 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 sm:hidden"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Removable Applied-Filter Chips (shown only when filtered or non-default sorted) */}
      {hasActiveFilterChips && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          {normalizedQuery && (
            <button
              type="button"
              onClick={() => applyFilters({ q: "", page: 1 })}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800 hover:bg-indigo-100"
            >
              <span className="max-w-[140px] truncate">&ldquo;{queryInput.trim()}&rdquo;</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          )}
          {selectedType && (
            <button
              type="button"
              onClick={() => applyFilters({ type: "", page: 1 })}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800 hover:bg-indigo-100"
            >
              <span>{selectedTypeLabel}</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          )}
          {selectedCategory && (
            <button
              type="button"
              onClick={() => applyFilters({ category: "", page: 1 })}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-medium text-indigo-800 hover:bg-indigo-100"
            >
              <span>{selectedCategory}</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          )}
          {sort !== "newest" && (
            <button
              type="button"
              onClick={() => applyFilters({ sort: "newest", page: 1 })}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>{currentSortLabel}</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          )}
          <button
            type="button"
            onClick={() => applyFilters({ q: "", category: "", type: "", sort: "newest", page: 1 })}
            className="cursor-pointer px-1.5 py-0.5 font-semibold text-indigo-700 hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      {showShelves ? (
        visibleProjects.length ? (
          <div className="space-y-6 sm:space-y-10">
            {browseCategories
              .filter((category) => category.value)
              .map((category) => ({
                category,
                shelfProjects: visibleProjects.filter((project) =>
                  category.types?.includes(project.material_type || "")
                ),
              }))
              .filter(({ shelfProjects }) => shelfProjects.length > 0)
              .map(({ category, shelfProjects }, shelfIdx) => {
                const colorOffset = shelfIdx * 4;
                return (
                  <section key={category.value} aria-labelledby={`shelf-${category.value}`} className="min-w-0 w-full">
                    <div className="mb-2.5 sm:mb-3.5 flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-2">
                      <div className="flex min-w-0 items-baseline gap-2">
                        <h2 id={`shelf-${category.value}`} className="truncate text-[15px] sm:text-base font-semibold tracking-tight text-slate-900">
                          {category.label}
                        </h2>
                        <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                          {shelfProjects.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyFilters({ type: category.value, category: "", page: 1 })}
                        className="shrink-0 cursor-pointer text-xs font-semibold text-indigo-700 hover:underline transition-colors"
                      >
                        See all <span aria-hidden="true">→</span>
                      </button>
                    </div>
                    <div className="grid w-full min-w-0 grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                      {shelfProjects.map((project, index) => (
                        <MarketplaceProjectCard
                          key={project.id}
                          project={project}
                          viewerId={viewerId}
                          viewerHasAccount={viewerHasAccount}
                          rating={ratingByProject.get(project.id)}
                          thumbnailUrl={thumbnailUrlByProject.get(project.id)}
                          colorIndex={colorOffset + index}
                          prioritizeImage={shelfIdx === 0 && index < 4}
                          className="w-full min-w-0"
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
          </div>
        ) : (
          <div className="bp-card border-dashed px-4 py-16 text-center">
            <Layers className="mx-auto mb-3 h-9 w-9 text-slate-400" />
            <h3 className="text-sm font-semibold tracking-tight text-slate-900">No materials yet</h3>
          </div>
        )
      ) : (
        <>
          <div className="mb-2.5 sm:mb-3.5 flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-2">
            <div className="flex min-w-0 items-baseline gap-2">
              <h2 className="truncate text-[15px] sm:text-base font-semibold tracking-tight text-slate-900">
                {selectedType ? selectedTypeLabel : selectedCategory || "Results"}
              </h2>
              <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                {resultCount}
              </span>
            </div>
            <button
              type="button"
              onClick={() => applyFilters({ q: "", category: "", type: "", sort: "newest", page: 1 })}
              className="shrink-0 cursor-pointer text-xs font-semibold text-indigo-700 hover:underline transition-colors"
            >
              Browse all
            </button>
          </div>
          {visibleProjects.length ? (
            <div className="grid w-full min-w-0 grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
              {pageProjects.map((project, index) => (
                <MarketplaceProjectCard
                  key={project.id}
                  project={project}
                  viewerId={viewerId}
                  viewerHasAccount={viewerHasAccount}
                  rating={ratingByProject.get(project.id)}
                  thumbnailUrl={thumbnailUrlByProject.get(project.id)}
                  colorIndex={index}
                  prioritizeImage={index < 4}
                  className="w-full min-w-0"
                />
              ))}
            </div>
          ) : (
            <div className="bp-card border-dashed px-4 py-16 text-center">
              <Layers className="mx-auto mb-3 h-9 w-9 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-900">No matching materials</h3>
              <button
                type="button"
                onClick={() => applyFilters({ q: "", category: "", type: "", sort: "newest", page: 1 })}
                className="mt-4 inline-flex cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear filters
              </button>
            </div>
          )}
          {resultCount > PAGE_SIZE && (
            <nav aria-label="Marketplace pages" className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-xs">
              <span className="text-xs text-slate-600 tabular-nums">
                Page {pageNumber} of {pageCount}
              </span>
              <div className="flex gap-2">
                {pageNumber > 1 && (
                  <button
                    type="button"
                    onClick={() => applyFilters({ page: pageNumber - 1 })}
                    className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Previous
                  </button>
                )}
                {pageNumber < pageCount && (
                  <button
                    type="button"
                    onClick={() => applyFilters({ page: pageNumber + 1 })}
                    className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Next
                  </button>
                )}
              </div>
            </nav>
          )}
        </>
      )}

      {/* Native <dialog> Filter & Sort Bottom Sheet (Mobile-First) */}
      <dialog
        ref={filterDialogRef}
        aria-labelledby="filter-dialog-title"
        onClick={(event) => {
          if (event.target === filterDialogRef.current) {
            filterDialogRef.current.close();
          }
        }}
        className="m-0 mt-auto max-h-[85dvh] w-full max-w-full overflow-hidden rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl sm:m-auto sm:max-w-md sm:rounded-xl"
      >
        <div className="flex max-h-[85dvh] flex-col">
          {/* Sheet Header */}
          <div className="shrink-0 border-b border-slate-200 px-4 pt-2 pb-3">
            <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2">
              <h2 id="filter-dialog-title" className="text-sm font-semibold text-slate-900">
                Filter &amp; Sort
              </h2>
              <button
                type="button"
                onClick={() => filterDialogRef.current?.close()}
                aria-label="Close filters"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
            <fieldset>
              <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Sort by
              </legend>
              <div className="grid grid-cols-1 gap-1">
                {SORT_OPTIONS.map((option) => {
                  const selected = sort === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => applyFilters({ sort: option.value, page: 1 })}
                      aria-pressed={selected}
                      className={`flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>{option.label}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Category
              </legend>
              <div className="grid grid-cols-2 gap-1.5">
                {filterCategories.map((cat) => {
                  const selected = selectedType === cat.value;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => applyFilters({ type: cat.value, category: "", page: 1 })}
                      aria-pressed={selected}
                      className={`flex min-h-10 cursor-pointer items-center justify-between gap-1.5 rounded-lg border px-2.5 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="truncate">{cat.value ? cat.label : "All"}</span>
                      <span
                        className={`shrink-0 font-mono text-[10.5px] tabular-nums ${
                          selected ? "text-indigo-100" : "text-slate-500"
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {/* Sticky Footer CTA */}
          <div className="shrink-0 flex items-center gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
            <button
              type="button"
              onClick={() => applyFilters({ q: "", category: "", type: "", sort: "newest", page: 1 })}
              className="h-10 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => filterDialogRef.current?.close()}
              className="h-10 flex-1 cursor-pointer rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Show {resultCount} {resultCount === 1 ? "result" : "results"}
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
