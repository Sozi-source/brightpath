import React from "react";

export type StatCardColor = "indigo" | "emerald" | "rose" | "amber" | "blue" | "purple";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  color?: StatCardColor;
  className?: string;
  subtext?: string;
}

const colorVariants: Record<StatCardColor, { iconBg: string; iconColor: string; accent: string }> = {
  indigo: { iconBg: "bg-indigo-50", iconColor: "text-indigo-700", accent: "bg-indigo-700" },
  emerald: { iconBg: "bg-emerald-50", iconColor: "text-emerald-700", accent: "bg-emerald-700" },
  rose: { iconBg: "bg-rose-50", iconColor: "text-rose-700", accent: "bg-rose-700" },
  amber: { iconBg: "bg-amber-50", iconColor: "text-amber-700", accent: "bg-[#F5A000]" },
  blue: { iconBg: "bg-blue-50", iconColor: "text-[#092B68]", accent: "bg-[#092B68]" },
  purple: { iconBg: "bg-purple-50", iconColor: "text-purple-700", accent: "bg-purple-700" },
};

const valueColor: Record<StatCardColor, string> = {
  indigo: "text-indigo-700",
  emerald: "text-emerald-700",
  rose: "text-rose-700",
  amber: "text-amber-700",
  blue: "text-[#092B68]",
  purple: "text-purple-700",
};

export function StatCard({ label, value, icon: Icon, color = "indigo", className = "", subtext }: StatCardProps) {
  const styles = colorVariants[color] || colorVariants.indigo;
  return (
    <article className={`bp-card bp-card-interactive relative flex min-w-0 items-center justify-between gap-3 overflow-hidden p-5 sm:p-6 ${className}`}>
      <div className={`absolute inset-x-0 top-0 h-1 ${styles.accent}`} />
      <div className="min-w-0 pt-1">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
        <div className={`mt-1 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${valueColor[color] || valueColor.indigo}`}>{value}</div>
        {subtext && <div className="mt-0.5 truncate text-[10.5px] font-medium text-slate-500 2xl:text-xs">{subtext}</div>}
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${styles.iconBg} ${styles.iconColor}`}>
        <Icon className="h-4 w-4 sm:h-5 sm:w-5 2xl:h-6 2xl:w-6" />
      </div>
    </article>
  );
}
