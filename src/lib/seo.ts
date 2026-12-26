export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.tvethub.co.ke"
).replace(/\/+$/, "");

export const SITE_NAME = "TVET Hub";
export const SITE_DESCRIPTION =
  "Kenya TVET colleges, KNEC and KMTC examination projects, business plans, lecture notes, past papers, and guided project studio.";

export function truncateSeoText(text: string, maxLen = 158): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const boundary = lastSpace > Math.floor(maxLen * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${boundary.replace(/[,:;.\-–—\s]+$/, "")}…`;
}
