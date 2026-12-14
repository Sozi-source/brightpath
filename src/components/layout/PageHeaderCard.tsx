import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface MetadataItem {
  label: string;
  value: string;
}

interface PageHeaderCardProps {
  title: string;
  subtitle?: string;
  breadcrumbs: BreadcrumbItem[];
  metadata?: MetadataItem[];
  actions?: React.ReactNode;
  compact?: boolean;
  titleVariant?: "default" | "project";
}

export function PageHeaderCard({
  title,
  subtitle,
  breadcrumbs,
  metadata,
  actions,
  compact = false,
  titleVariant = "default",
}: PageHeaderCardProps) {
  return (
    <header className={`bp-card overflow-hidden ${compact ? "mb-4" : "mb-6"}`}>
      <div className="flex h-1.5 w-full" aria-hidden="true">
        <div className="w-[60%] bg-blue-600" />
        <div className="w-[40%] bg-amber-400" />
      </div>
      <div className={`space-y-3 ${compact ? "p-3.5" : "p-4 sm:p-5 2xl:p-6"}`}>
        {breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-[#e8f1f8] p-1 text-[11px] font-semibold"
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1 || crumb.active;
              return (
                <div key={`${crumb.label}-${idx}`} className="flex items-center gap-1">
                  {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-400" />}
                  {crumb.href && !isLast ? (
                    <Link
                      href={crumb.href}
                      className="rounded-md bg-white px-2.5 py-1 text-[#092B68] shadow-xs transition-colors hover:bg-[#092B68] hover:text-white"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      aria-current="page"
                      className={`rounded-md px-2.5 py-1 ${isLast ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`}
                    >
                      {crumb.label}
                    </span>
                  )}
                </div>
              );
            })}
          </nav>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1
              className={`${
                compact ? "text-lg sm:text-xl" : "text-xl sm:text-2xl 2xl:text-3xl"
              } ${
                titleVariant === "project"
                  ? "bp-project-title"
                  : "font-semibold tracking-tight text-slate-900"
              }`}
            >
              {title}
            </h1>
            {subtitle && (
              <p className="max-w-2xl text-xs leading-relaxed text-slate-600 2xl:text-sm">
                {subtitle}
              </p>
            )}
          </div>

          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>

        {metadata && metadata.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] 2xl:text-xs">
            {metadata.map((item) => (
              <div key={item.label} className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="font-medium text-slate-500">{item.label}:</span>
                <span className="font-semibold text-slate-900">{item.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
