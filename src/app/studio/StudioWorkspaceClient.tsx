"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FolderOpen,
  Plus,
  Search,
  ShieldAlert,
  UploadCloud,
} from "lucide-react";
import { DeleteDraftButton } from "./DeleteDraftButton";
import {
  StudioWalkthrough,
  StudioWalkthroughDialogButton,
} from "@/components/studio/StudioWalkthrough";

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
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50/90 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
        <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        Completed
      </span>
    );
  }
  if (lifecycle === "review") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50/90 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200/80">
        <Clock3 className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        In Review
      </span>
    );
  }
  if (lifecycle === "revisions") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50/90 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-200/80">
        <ShieldAlert className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        Revisions
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-slate-100/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200/70">
      Draft
    </span>
  );
}

/** High-craft Canvas Instructure-style duotone fine-stroke icons (1.5px stroke + subtle tinted fill). */
function InstructureCourseIcon({
  workspaceType,
  completed = false,
}: {
  workspaceType: StudioProjectItem["workspaceType"];
  completed?: boolean;
}) {
  if (workspaceType === "business_plan") {
    const tone = completed
      ? "bg-emerald-50/80 text-emerald-700 ring-emerald-200/70"
      : "bg-indigo-50/80 text-indigo-600 ring-indigo-200/70";
    return (
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${tone}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M12 3.25 19.5 7.5v9L12 20.75 4.5 16.5v-9L12 3.25Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M4.8 7.7 12 11.9l7.2-4.2M12 11.9v8.7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  if (workspaceType === "trade_fabrication") {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50/80 text-amber-700 ring-1 ring-inset ring-amber-200/70">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <rect
            x="4"
            y="4"
            width="16"
            height="16"
            rx="3"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M8.5 15.5 15.5 8.5M9 9h2.5v2.5M12.5 15H15v-2.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50/80 text-teal-700 ring-1 ring-inset ring-teal-200/70">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path
          d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16H7a2.5 2.5 0 0 0-2.5 2.5V5.5Z"
          fill="currentColor"
          fillOpacity="0.12"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 19A2 2 0 0 1 6.5 17h13M9 7.5h6.5M9 11h4.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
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
      {/* Minimal Institutional Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50/80 text-indigo-600 ring-1 ring-inset ring-indigo-200/70">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <path
                d="M6.5 3.5h8l4 4v13h-12v-17Z"
                fill="currentColor"
                fillOpacity="0.12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M14.5 3.5v4h4M9.5 11.5h6M9.5 15h4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <h1 className="font-title text-lg font-normal tracking-tight text-slate-900">
            Project Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StudioWalkthroughDialogButton />
          <Link
            href="/studio/upload"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <UploadCloud className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
            <span>Upload Draft</span>
          </Link>
          <Link
            href="/studio/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 text-xs font-medium text-indigo-700 hover:bg-indigo-100/80 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Business Plan</span>
          </Link>
          <Link
            href="/studio/research/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-2xs hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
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
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-900"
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
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" strokeWidth={1.75} />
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

          {/* Clean Single-Line Project Rows (No subtitle clutter below title) */}
          {visibleItems.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {visibleItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2.5 px-3.5 py-3 hover:bg-slate-50/60 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-start sm:items-center gap-3">
                    <InstructureCourseIcon
                      workspaceType={item.workspaceType}
                      completed={item.lifecycle === "completed"}
                    />
                    <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                      <Link
                        href={`/studio/${item.id}`}
                        className="bp-project-title text-[13.5px] sm:text-[14.5px] leading-snug text-slate-800 hover:text-indigo-700 transition-colors break-words"
                      >
                        {item.title}
                      </Link>
                      <div className="shrink-0">
                        <LifecycleBadge lifecycle={item.lifecycle} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-[52px] sm:pl-0 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 sm:w-20 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            item.lifecycle === "completed" ? "bg-emerald-600" : "bg-indigo-600"
                          }`}
                          style={{ width: `${item.progressPct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-[11px] text-slate-500 tabular-nums">
                        {item.progressPct}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/studio/${item.id}`}
                        className={`inline-flex h-8 items-center gap-1 rounded-lg px-3 text-[11.5px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
                          item.lifecycle === "completed"
                            ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            : "bg-indigo-600 text-white hover:bg-indigo-700"
                        }`}
                      >
                        <span>{item.lifecycle === "completed" ? "Open" : "Continue"}</span>
                        <ArrowRight className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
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
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <FolderOpen className="mx-auto mb-2.5 h-8 w-8 text-slate-300" strokeWidth={1.5} aria-hidden="true" />
              <p className="font-title text-sm font-normal text-slate-700">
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
                  className="mt-3 inline-flex rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </section>
      ) : (
        /* Clean Empty Workspace Starter + Animated Walkthrough */
        <div className="space-y-4">
          <section className="grid gap-4 sm:grid-cols-3">
            <Link
              href="/studio/new"
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-3">
                <InstructureCourseIcon workspaceType="business_plan" />
                <h2 className="bp-project-title text-[15px] text-slate-900 group-hover:text-indigo-700">
                  Business Plan
                </h2>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
                Start plan <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/studio/research/new"
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-teal-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-3">
                <InstructureCourseIcon workspaceType="research_secondary" />
                <h2 className="bp-project-title text-[15px] text-slate-900 group-hover:text-teal-700">
                  Research Project
                </h2>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                Start research <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/studio/upload"
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/80">
                  <UploadCloud className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <h2 className="bp-project-title text-[15px] text-slate-900">
                  Upload Draft
                </h2>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                Import file <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </Link>
          </section>

          <StudioWalkthrough compact />
        </div>
      )}
    </div>
  );
}
