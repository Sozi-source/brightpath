import Image from "next/image";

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
      <Image
        src="/logo/brightpath-icon-512.png"
        alt=""
        width={512}
        height={512}
        className={`${styles.mark} shrink-0 object-contain`}
        priority
      />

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
