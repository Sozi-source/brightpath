"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock3,
  FileText,
  FolderOpen,
  Plus,
  Search,
  ShieldAlert,
  UploadCloud,
  Wrench,
} from "lucide-react";
import { DeleteDraftButton } from "./DeleteDraftButton";

export interface StudioProjectItem {
  id: string;
  title: string;
  workspaceType: "business_plan" | "research_secondary" | "trade_fabrication";
  typeLabel: string;
  levelLabel: string;
  workspaceMode: "sandbox" | "production";
  lifecycle: "draft" | "review" | "revisions" | "completed";
  completedSections: number;
  totalSections: number;
  progressPct: number;
  updatedLabel: string;
}

type TabKey = "all" | "drafts" | "completed";

function LifecycleBadge({ lifecycle }: { lifecycle: StudioProjectItem["lifecycle"] }) {
  if (lifecycle === "completed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        Completed
      </span>
    );
  }
  if (lifecycle === "review") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
        <Clock3 className="h-3 w-3 shrink-0" aria-hidden="true" />
        In Review
      </span>
    );
  }
  if (lifecycle === "revisions") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
        <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
        Revisions
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
      Draft
    </span>
  );
}

function TypeIcon({ workspaceType }: { workspaceType: StudioProjectItem["workspaceType"] }) {
  if (workspaceType === "business_plan") {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
        <Briefcase className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (workspaceType === "trade_fabrication") {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
        <Wrench className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
      <BookOpen className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

export function StudioWorkspaceClient({ items }: { items: StudioProjectItem[] }) {
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const draftsCount = useMemo(
    () => items.filter((item) => item.lifecycle !== "completed").length,
    [items]
  );
  const completedCount = useMemo(
    () => items.filter((item) => item.lifecycle === "completed").length,
    [items]
  );

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (tab === "drafts" && item.lifecycle === "completed") return false;
      if (tab === "completed" && item.lifecycle !== "completed") return false;
      if (typeFilter !== "all" && item.workspaceType !== typeFilter) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.typeLabel.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, tab, typeFilter, query]);

  return (
    <div className="space-y-4">
      {/* Compact Institutional Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#092B68] text-white">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Project Studio
            </h1>
            <p className="text-xs text-slate-500">
              Drafts, revisions, and completed manuscripts
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/studio/upload"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <UploadCloud className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Upload Draft</span>
          </Link>
          <Link
            href="/studio/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Business Plan</span>
          </Link>
          <Link
            href="/studio/research/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Research Project</span>
          </Link>
        </div>
      </header>

      {/* Main Storage Panel: Drafts vs Completed */}
      {items.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          {/* Segmented Tabs + Compact Search/Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(
                [
                  { key: "all", label: "All", count: items.length },
                  { key: "drafts", label: "Drafts", count: draftsCount },
                  { key: "completed", label: "Completed", count: completedCount },
                ] as const
              ).map((entry) => {
                const active = tab === entry.key;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => setTab(entry.key)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span>{entry.label}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? "text-indigo-600" : "text-slate-400"
                      }`}
                    >
                      {entry.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {items.length > 3 && (
              <div className="flex flex-1 flex-wrap items-center justify-end gap-2 min-w-[220px]">
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter projects..."
                    aria-label="Filter studio projects"
                    className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  aria-label="Filter by project type"
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="all">All types</option>
                  <option value="business_plan">Business Plan</option>
                  <option value="research_secondary">Research Project</option>
                  <option value="trade_fabrication">Trade Fabrication</option>
                </select>
              </div>
            )}
          </div>

          {/* Project Rows */}
          {visibleItems.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {visibleItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/60 transition-colors sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <TypeIcon workspaceType={item.workspaceType} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/studio/${item.id}`}
                          className="truncate text-sm font-semibold tracking-tight text-slate-900 hover:text-indigo-700 transition-colors"
                          title={item.title}
                        >
                          {item.title}
                        </Link>
                        <LifecycleBadge lifecycle={item.lifecycle} />
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-slate-500">
                        <span>{item.typeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.levelLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {item.completedSections}/{item.totalSections} sections
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.updatedLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="hidden items-center gap-2 sm:flex">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            item.lifecycle === "completed" ? "bg-emerald-600" : "bg-indigo-600"
                          }`}
                          style={{ width: `${item.progressPct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                        {item.progressPct}%
                      </span>
                    </div>

                    <Link
                      href={`/studio/${item.id}`}
                      className={`inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors ${
                        item.lifecycle === "completed"
                          ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      <span>{item.lifecycle === "completed" ? "Open" : "Continue"}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>

                    {item.lifecycle !== "completed" && (
                      <DeleteDraftButton
                        workspaceId={item.id}
                        title={item.title}
                        iconOnly
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <FolderOpen className="mx-auto mb-2.5 h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800">
                {tab === "completed"
                  ? "No completed projects yet"
                  : tab === "drafts"
                  ? "No active drafts"
                  : "No matching projects"}
              </p>
              {(query || typeFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setTypeFilter("all");
                  }}
                  className="mt-3 inline-flex rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </section>
      ) : (
        /* Clean Empty Workspace Starter (No 35-card dump) */
        <section className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/studio/new"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
          >
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3.5 text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                Business Plan
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Pick from 35 KNEC enterprise areas
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
              Start plan <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/studio/research/new"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-teal-300 hover:shadow-md transition-all"
          >
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3.5 text-sm font-semibold text-slate-900 group-hover:text-teal-700">
                Research Project
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                5-chapter KNEC &amp; KMTC research track
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
              Start research <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/studio/upload"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
          >
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <UploadCloud className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3.5 text-sm font-semibold text-slate-900">
                Upload Existing Draft
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Import Word, PDF, or text into chapters
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
              Import file <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </section>
      )}
    </div>
  );
}
