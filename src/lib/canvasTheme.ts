/**
 * Canvas LMS Institutional Theme & Palette Engine
 * Inspired by Instructure Canvas LMS Course Cards and Component Architecture.
 */

export interface CanvasPalette {
  id: string;
  name: string;
  bgGradient: string;       // Rich header banner background
  accentHex: string;        // Matching category text & icon color
  badgeBg: string;          // Soft pill background & border
  circleMenuBg: string;     // Floating circular action button on cover
  hoverBorder: string;      // Border color on card hover
  lightTint: string;        // Very soft background tint
}

export const CANVAS_PALETTES: CanvasPalette[] = [
  {
    id: "ruby",
    name: "Crimson Ruby",
    bgGradient: "from-[#be123c] via-[#e11d48] to-[#881337]",
    accentHex: "#be123c",
    badgeBg: "bg-[#be123c] text-white border-[#be123c]",
    circleMenuBg: "bg-[#be123c] text-white hover:bg-[#9f1239]",
    hoverBorder: "hover:border-[#be123c]",
    lightTint: "bg-white",
  },
  {
    id: "emerald",
    name: "Forest Emerald",
    bgGradient: "from-[#15803d] via-[#16a34a] to-[#14532d]",
    accentHex: "#15803d",
    badgeBg: "bg-[#15803d] text-white border-[#15803d]",
    circleMenuBg: "bg-[#15803d] text-white hover:bg-[#166534]",
    hoverBorder: "hover:border-[#15803d]",
    lightTint: "bg-white",
  },
  {
    id: "cyan",
    name: "Ocean Sapphire",
    bgGradient: "from-[#0369a1] via-[#0284c7] to-[#0c4a6e]",
    accentHex: "#0369a1",
    badgeBg: "bg-[#0369a1] text-white border-[#0369a1]",
    circleMenuBg: "bg-[#0369a1] text-white hover:bg-[#075985]",
    hoverBorder: "hover:border-[#0369a1]",
    lightTint: "bg-white",
  },
  {
    id: "terracotta",
    name: "Warm Terracotta",
    bgGradient: "from-[#c2410c] via-[#ea580c] to-[#9a3412]",
    accentHex: "#c2410c",
    badgeBg: "bg-[#c2410c] text-white border-[#c2410c]",
    circleMenuBg: "bg-[#c2410c] text-white hover:bg-[#9a3412]",
    hoverBorder: "hover:border-[#c2410c]",
    lightTint: "bg-white",
  },
  {
    id: "teal",
    name: "Institutional Teal",
    bgGradient: "from-[#0f766e] via-[#0d9488] to-[#134e4a]",
    accentHex: "#0f766e",
    badgeBg: "bg-[#0f766e] text-white border-[#0f766e]",
    circleMenuBg: "bg-[#0f766e] text-white hover:bg-[#115e59]",
    hoverBorder: "hover:border-[#0f766e]",
    lightTint: "bg-white",
  },
  {
    id: "ochre",
    name: "Kenyan Ochre",
    bgGradient: "from-[#b45309] via-[#d97706] to-[#78350f]",
    accentHex: "#b45309",
    badgeBg: "bg-[#b45309] text-white border-[#b45309]",
    circleMenuBg: "bg-[#b45309] text-white hover:bg-[#92400e]",
    hoverBorder: "hover:border-[#b45309]",
    lightTint: "bg-white",
  },
  {
    id: "navy",
    name: "Oxford Navy",
    bgGradient: "from-[#1e3a8a] via-[#2563eb] to-[#172554]",
    accentHex: "#092B68",
    badgeBg: "bg-[#092B68] text-white border-[#092B68]",
    circleMenuBg: "bg-[#092B68] text-white hover:bg-[#0c3780]",
    hoverBorder: "hover:border-[#092B68]",
    lightTint: "bg-white",
  },
  {
    id: "olive",
    name: "Botanical Olive",
    bgGradient: "from-[#3f6212] via-[#4d7c0f] to-[#365314]",
    accentHex: "#3f6212",
    badgeBg: "bg-[#3f6212] text-white border-[#3f6212]",
    circleMenuBg: "bg-[#3f6212] text-white hover:bg-[#365314]",
    hoverBorder: "hover:border-[#3f6212]",
    lightTint: "bg-white",
  },
  {
    id: "slate",
    name: "Executive Slate",
    bgGradient: "from-[#334155] via-[#475569] to-[#0f172a]",
    accentHex: "#334155",
    badgeBg: "bg-[#334155] text-white border-[#334155]",
    circleMenuBg: "bg-[#334155] text-white hover:bg-[#1e293b]",
    hoverBorder: "hover:border-[#334155]",
    lightTint: "bg-white",
  },
  {
    id: "amethyst",
    name: "Royal Amethyst",
    bgGradient: "from-[#6b21a8] via-[#7e22ce] to-[#581c87]",
    accentHex: "#6b21a8",
    badgeBg: "bg-[#6b21a8] text-white border-[#6b21a8]",
    circleMenuBg: "bg-[#6b21a8] text-white hover:bg-[#581c87]",
    hoverBorder: "hover:border-[#6b21a8]",
    lightTint: "bg-white",
  },
];

/**
 * Deterministically assign a Canvas jewel-tone palette from a sequence index or string seed.
 * Passing `colorIndex` guarantees neighboring cards in a grid never collide on the same color.
 */
export function getCanvasPalette(seed: string | number, colorIndex?: number): CanvasPalette {
  if (typeof colorIndex === "number" && Number.isFinite(colorIndex) && colorIndex >= 0) {
    return CANVAS_PALETTES[colorIndex % CANVAS_PALETTES.length];
  }
  const str = String(seed || "default").toLowerCase();
  // Keyword-based spread for common titles when rendered standalone without a grid index
  if (str.includes("nutrivital")) return CANVAS_PALETTES[0]; // Crimson Ruby
  if (str.includes("afya bora")) return CANVAS_PALETTES[1]; // Forest Emerald
  if (str.includes("sculpt")) return CANVAS_PALETTES[2]; // Ocean Sapphire
  if (str.includes("metabolic")) return CANVAS_PALETTES[3]; // Warm Terracotta
  if (str.includes("first 1000") || str.includes("maternal")) return CANVAS_PALETTES[4]; // Institutional Teal
  if (str.includes("memojo")) return CANVAS_PALETTES[5]; // Kenyan Ochre

  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % CANVAS_PALETTES.length;
  return CANVAS_PALETTES[index];
}
