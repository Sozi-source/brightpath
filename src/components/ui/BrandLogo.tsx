import Image from "next/image";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  compactMobile?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: { mark: "h-11 w-[50px]", name: "text-[15px]", descriptor: "text-[7px]", gap: "gap-2" },
  md: { mark: "h-14 w-[64px]", name: "text-[18px]", descriptor: "text-[8px]", gap: "gap-2.5" },
  lg: { mark: "h-16 w-[73px]", name: "text-[21px]", descriptor: "text-[9px]", gap: "gap-3" },
} as const;

export function BrandLogo({ size = "md", compactMobile = false, className = "" }: BrandLogoProps) {
  const styles = SIZE_CLASSES[size];

  return (
    <span
      className={`inline-flex min-w-0 items-center ${compactMobile ? "gap-1.5 sm:gap-2" : styles.gap} ${className}`.trim()}
      aria-label="BrightPath Learning Portal"
      role="img"
    >
      <Image
        src="/logo/brightpath-mark.svg"
        alt=""
        width={128}
        height={112}
        className={`${compactMobile ? "h-8 w-9 sm:h-11 sm:w-[50px]" : styles.mark} shrink-0 object-contain`}
        priority
        unoptimized
      />

      <span className="min-w-0 leading-none">
        <span className={`block whitespace-nowrap font-semibold tracking-[-0.04em] text-[#092B68] ${compactMobile ? "text-[14.5px] sm:text-[15px]" : styles.name}`}>
          Bright<span className="text-[#F5A000]">Path</span>
        </span>
        <span className={`${compactMobile ? "hidden sm:block" : "block"} mt-0.5 whitespace-nowrap font-semibold uppercase tracking-[0.16em] text-slate-500 ${styles.descriptor}`}>
          Learning Portal
        </span>
      </span>
    </span>
  );
}
