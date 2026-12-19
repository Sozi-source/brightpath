import React from "react";
import Link from "next/link";
import { BrandIcon, type BrandIconName } from "./BrandIcon";

interface FeatureCardProps {
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  brandIcon?: BrandIconName;
  href?: string;
  meta?: string;
  actionLabel?: string;
  className?: string;
}

export function FeatureCard({
  title,
  description,
  icon: Icon,
  brandIcon,
  href,
  meta,
  actionLabel = "Open workspace",
  className = "",
}: FeatureCardProps) {
  const content = (
    <div className={`bp-card bp-card-interactive flex h-full min-w-0 flex-col gap-1 p-5 sm:p-6 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <span
          className={
            brandIcon
              ? "inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-slate-200 bg-white shadow-2xs sm:h-11 sm:w-11"
              : "inline-flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-700"
          }
        >
          {brandIcon ? (
            <BrandIcon name={brandIcon} size="sm" />
          ) : Icon ? (
            <Icon className="h-5 w-5" />
          ) : null}
        </span>
        {meta && <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">{meta}</span>}
      </div>
      <div className="mt-5 min-w-0">
        <h3 className="text-base font-semibold tracking-tight text-slate-900">{title}</h3>
        {description && <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-slate-600">{description}</p>}
      </div>
      {href && <div className="mt-auto pt-5 text-xs font-semibold text-blue-700">{actionLabel} <span aria-hidden="true">→</span></div>}
    </div>
  );
  return href ? <Link href={href} className="block h-full rounded-xl focus-visible:outline-indigo-600">{content}</Link> : content;
}
