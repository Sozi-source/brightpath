interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: { mark: "h-9 w-9", name: "text-[18px]", descriptor: "text-[8px]", gap: "gap-2.5" },
  md: { mark: "h-12 w-12", name: "text-[22px]", descriptor: "text-[9px]", gap: "gap-3" },
  lg: { mark: "h-14 w-14", name: "text-[25px]", descriptor: "text-[10px]", gap: "gap-3.5" },
} as const;

export function BrandLogo({ size = "md", className = "" }: BrandLogoProps) {
  const styles = SIZE_CLASSES[size];

  return (
    <span
      className={`inline-flex min-w-0 items-center ${styles.gap} ${className}`.trim()}
      aria-label="BrightPath Learning Portal"
      role="img"
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" className={`${styles.mark} shrink-0`} fill="none">
        <rect x="1" y="1" width="46" height="46" rx="13" fill="#092B68" />
        <path
          d="M9.5 29.5c4.8-2.8 9.7-2.8 14.5 0 4.8-2.8 9.7-2.8 14.5 0v7c-4.8-2.8-9.7-2.8-14.5 0-4.8-2.8-9.7-2.8-14.5 0v-7Z"
          fill="#fff"
        />
        <path d="M10.5 27.5c4.8-7.4 11.3-10.8 19.6-10.2" stroke="#F5A000" strokeLinecap="round" strokeWidth="3.2" />
        <path d="m29.2 13.6 1.6 3.8-4 .8" stroke="#F5A000" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.3" />
        <circle cx="11" cy="27" r="2.2" fill="#60A5FA" />
        <path d="M24 30v6.7" stroke="#092B68" strokeWidth="1.3" />
      </svg>

      <span className="min-w-0 leading-none">
        <span className={`block whitespace-nowrap font-semibold tracking-[-0.045em] text-[#092B68] ${styles.name}`}>
          Bright<span className="text-[#F5A000]">Path</span>
        </span>
        <span className={`mt-1 block whitespace-nowrap font-semibold uppercase tracking-[0.18em] text-slate-500 ${styles.descriptor}`}>
          Learning Portal
        </span>
      </span>
    </span>
  );
}
