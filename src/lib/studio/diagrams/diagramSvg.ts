import {
  cleanDiagramLines,
  parseFlowSteps,
  parseOrgDiagram,
} from "../business-plan/businessPlanDiagrams";
import type {
  DiagramNodeShape,
  DiagramTone,
  FrameworkDiagramSpec,
  FrameworkEdge,
  FrameworkNode,
  FrameworkTier,
  RenderedDiagram,
} from "./diagramTypes";

interface TonePalette {
  fill: string;
  stroke: string;
  text: string;
  subText: string;
  badgeFill: string;
  badgeText: string;
}

const TONE_PALETTES: Record<DiagramTone, TonePalette> = {
  teal: {
    fill: "#0D7377",
    stroke: "#095256",
    text: "#FFFFFF",
    subText: "#CCFBF1",
    badgeFill: "#115E59",
    badgeText: "#FFFFFF",
  },
  green: {
    fill: "#82C354",
    stroke: "#6BA840",
    text: "#0F172A",
    subText: "#1E293B",
    badgeFill: "#4D7C0F",
    badgeText: "#FFFFFF",
  },
  sky: {
    fill: "#BED8EE",
    stroke: "#FFFFFF",
    text: "#0F172A",
    subText: "#334155",
    badgeFill: "#1D4ED8",
    badgeText: "#FFFFFF",
  },
  mint: {
    fill: "#A9DFD6",
    stroke: "#FFFFFF",
    text: "#0F172A",
    subText: "#334155",
    badgeFill: "#0F766E",
    badgeText: "#FFFFFF",
  },
  lilac: {
    fill: "#D4B6D8",
    stroke: "#FFFFFF",
    text: "#0F172A",
    subText: "#334155",
    badgeFill: "#7E22CE",
    badgeText: "#FFFFFF",
  },
  aqua: {
    fill: "#2EC4B6",
    stroke: "#1B9C90",
    text: "#0F172A",
    subText: "#0F172A",
    badgeFill: "#0F766E",
    badgeText: "#FFFFFF",
  },
  indigo: {
    fill: "#EEF2FF",
    stroke: "#1E40AF",
    text: "#0F172A",
    subText: "#334155",
    badgeFill: "#1E40AF",
    badgeText: "#FFFFFF",
  },
  amber: {
    fill: "#FEF3C7",
    stroke: "#D97706",
    text: "#0F172A",
    subText: "#78350F",
    badgeFill: "#B45309",
    badgeText: "#FFFFFF",
  },
  rose: {
    fill: "#FFE4E6",
    stroke: "#BE123C",
    text: "#0F172A",
    subText: "#881337",
    badgeFill: "#BE123C",
    badgeText: "#FFFFFF",
  },
  slate: {
    fill: "#F8FAFC",
    stroke: "#475569",
    text: "#0F172A",
    subText: "#475569",
    badgeFill: "#1E3A8A",
    badgeText: "#FFFFFF",
  },
};

const FONT_STACK = "Geist, Inter, 'Segoe UI', Arial, sans-serif";

function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function stripMd(text: string): string {
  return text
    .replace(/<\/?(?:strong|b|em|i|code)>/gi, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(?<!\*)\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function hashSeed(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const clean = stripMd(text);
  if (!clean) return [""];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function renderMultilineText(params: {
  lines: string[];
  cx: number;
  cy: number;
  fontSize: number;
  lineHeight: number;
  fill: string;
  fontWeight?: number;
  textAnchor?: "start" | "middle" | "end";
}): string {
  const {
    lines,
    cx,
    cy,
    fontSize,
    lineHeight,
    fill,
    fontWeight = 600,
    textAnchor = "middle",
  } = params;
  const totalHeight = (lines.length - 1) * lineHeight;
  const startY = cy - totalHeight / 2 + fontSize * 0.35;
  return lines
    .map(
      (line, idx) =>
        `<text x="${cx.toFixed(1)}" y="${(startY + idx * lineHeight).toFixed(
          1
        )}" text-anchor="${textAnchor}" font-family="${FONT_STACK}" font-size="${fontSize}" font-weight="${fontWeight}" fill="${fill}">${escapeXml(
          line
        )}</text>`
    )
    .join("");
}

/**
 * Ray-perimeter intersection so connectors land cleanly on ovals or rectangles
 * without poking inside text or stopping short.
 */
function intersectNodePerimeter(
  cx: number,
  cy: number,
  w: number,
  h: number,
  shape: DiagramNodeShape,
  targetX: number,
  targetY: number,
  pad = 2
): { x: number; y: number } {
  const dx = targetX - cx;
  const dy = targetY - cy;
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    return { x: cx, y: cy };
  }
  const rx = w / 2 + pad;
  const ry = h / 2 + pad;

  if (shape === "oval") {
    const t = 1 / Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
    return { x: cx + dx * t, y: cy + dy * t };
  }

  const tx = Math.abs(dx) > 0.0001 ? rx / Math.abs(dx) : Number.POSITIVE_INFINITY;
  const ty = Math.abs(dy) > 0.0001 ? ry / Math.abs(dy) : Number.POSITIVE_INFINITY;
  const t = Math.min(tx, ty);
  return { x: cx + dx * t, y: cy + dy * t };
}

function renderCurlyBrace(
  x: number,
  yTop: number,
  yBottom: number,
  braceW = 14,
  strokeColor = "#0D7377"
): string {
  const h = Math.max(24, yBottom - yTop);
  const yMid = (yTop + yBottom) / 2;
  const r = Math.min(12, h / 4);
  const xTip = x + braceW;
  const xMid = x + braceW * 0.55;
  const d = [
    `M ${x.toFixed(1)} ${yTop.toFixed(1)}`,
    `Q ${xMid.toFixed(1)} ${yTop.toFixed(1)} ${xMid.toFixed(1)} ${(yTop + r).toFixed(1)}`,
    `L ${xMid.toFixed(1)} ${(yMid - r).toFixed(1)}`,
    `Q ${xMid.toFixed(1)} ${yMid.toFixed(1)} ${xTip.toFixed(1)} ${yMid.toFixed(1)}`,
    `Q ${xMid.toFixed(1)} ${yMid.toFixed(1)} ${xMid.toFixed(1)} ${(yMid + r).toFixed(1)}`,
    `L ${xMid.toFixed(1)} ${(yBottom - r).toFixed(1)}`,
    `Q ${xMid.toFixed(1)} ${yBottom.toFixed(1)} ${x.toFixed(1)} ${yBottom.toFixed(1)}`,
  ].join(" ");
  return `<path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function renderArrowDefs(idPrefix: string): string {
  const colors = [
    { key: "muted", hex: "#94A3B8" },
    { key: "slate", hex: "#475569" },
    { key: "blue", hex: "#2563EB" },
    { key: "teal", hex: "#0D7377" },
  ];
  return `<defs>${colors
    .map(
      (c) =>
        `<marker id="${idPrefix}-end-${c.key}" viewBox="0 0 12 12" refX="10.5" refY="6" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M 1 1.5 L 11 6 L 1 10.5 z" fill="${c.hex}"/></marker>` +
        `<marker id="${idPrefix}-start-${c.key}" viewBox="0 0 12 12" refX="1.5" refY="6" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M 11 1.5 L 1 6 L 11 10.5 z" fill="${c.hex}"/></marker>`
    )
    .join("")}</defs>`;
}

function wrapSvgDocument(params: {
  width: number;
  height: number;
  body: string;
  title?: string;
  background?: string;
  border?: string;
}): string {
  const {
    width,
    height,
    body,
    title,
    background = "#F8FAFC",
    border = "#E2E8F0",
  } = params;
  const aria = title ? ` aria-label="${escapeXml(title)}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"${aria}><rect x="0.5" y="0.5" width="${
    width - 1
  }" height="${height - 1}" rx="12" fill="${background}" stroke="${border}" stroke-width="1"/>${body}</svg>`;
}

interface PositionedFrameworkNode {
  node: FrameworkNode;
  tierIdx: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  shape: DiagramNodeShape;
  tone: DiagramTone;
  lines: string[];
  subLines: string[];
}

const DEFAULT_TIER_TONES: DiagramTone[] = ["teal", "green", "sky", "aqua", "indigo"];

export function renderFrameworkSvg(spec: FrameworkDiagramSpec): RenderedDiagram {
  const tiers = spec.tiers.filter((t) => t.nodes.length > 0);
  if (tiers.length === 0) {
    return renderFlowSvg(["Conceptual Inputs", "Mediating Processes", "Study Outcomes"]);
  }

  const hasBraces = tiers.some((t) => t.brace !== false && Boolean(t.label));
  const diagramLeft = 36;
  const diagramContentW = hasBraces ? 690 : 810;
  const braceAreaW = hasBraces ? 174 : 24;
  const totalWidth = diagramLeft + diagramContentW + braceAreaW;
  const topPad = spec.title ? 54 : 26;
  const tierGap = 54;

  const positionedById = new Map<string, PositionedFrameworkNode>();
  const positionedList: PositionedFrameworkNode[] = [];
  const tierBounds: Array<{ tier: FrameworkTier; yTop: number; yBottom: number }> = [];

  let cursorY = topPad;

  tiers.forEach((tier, tIdx) => {
    const count = tier.nodes.length;
    const isOverlap = Boolean(tier.overlap && count > 1);
    const maxCols = Math.min(count, 4);
    const colGap = isOverlap ? -14 : count === 2 ? 96 : 26;
    const rawSlotW = (diagramContentW - colGap * (maxCols - 1)) / maxCols;
    const nodeMaxW =
      count === 1
        ? Math.min(480, diagramContentW - 40)
        : count === 2
          ? Math.max(170, Math.min(230, rawSlotW))
          : Math.max(150, Math.min(240, rawSlotW));

    const measured = tier.nodes.map((node, nIdx) => {
      const shape: DiagramNodeShape =
        node.shape || (tIdx === 0 || (tIdx === 2 && count >= 2) ? "oval" : "rect");
      const defaultTone: DiagramTone =
        tIdx === 2
          ? (["sky", "mint", "lilac", "amber"][nIdx % 4] as DiagramTone)
          : DEFAULT_TIER_TONES[Math.min(tIdx, DEFAULT_TIER_TONES.length - 1)];
      const tone: DiagramTone = node.tone || defaultTone;
      const charsPerLine = shape === "oval" ? Math.max(16, Math.floor(nodeMaxW / 8.8)) : Math.max(18, Math.floor(nodeMaxW / 7.8));
      const lines = wrapText(node.text, charsPerLine);
      const subLines = node.subtitle ? wrapText(node.subtitle, charsPerLine + 2) : [];
      const lineCount = lines.length + subLines.length;
      const minW = shape === "oval" ? Math.min(nodeMaxW, 195) : Math.min(nodeMaxW, 190);
      const longestLine = Math.max(...lines.map((l) => l.length), ...subLines.map((l) => l.length), 10);
      const estimatedW = Math.max(minW, Math.min(nodeMaxW, longestLine * 8.4 + (shape === "oval" ? 56 : 36)));
      const w =
        count === 1 && node.subtitle
          ? Math.min(470, Math.max(estimatedW, 380))
          : count === 1
            ? Math.max(estimatedW, 210)
            : count === 2
              ? Math.max(minW, Math.min(nodeMaxW, estimatedW))
              : nodeMaxW;
      const h = Math.max(shape === "oval" ? 68 : 54, lineCount * 18 + (shape === "oval" ? 32 : 24));
      return { node, shape, tone, lines, subLines, w, h };
    });

    const rowH = Math.max(...measured.map((m) => m.h));
    const totalRowW =
      measured.reduce((sum, m) => sum + m.w, 0) + colGap * (measured.length - 1);
    let cursorX = diagramLeft + (diagramContentW - totalRowW) / 2;

    const yTop = cursorY;
    const yBottom = cursorY + rowH;
    const cy = (yTop + yBottom) / 2;

    measured.forEach((m) => {
      const cx = cursorX + m.w / 2;
      const pos: PositionedFrameworkNode = {
        node: m.node,
        tierIdx: tIdx,
        cx,
        cy,
        w: m.w,
        h: m.h,
        shape: m.shape,
        tone: m.tone,
        lines: m.lines,
        subLines: m.subLines,
      };
      positionedById.set(m.node.id, pos);
      positionedList.push(pos);
      cursorX += m.w + colGap;
    });

    tierBounds.push({ tier, yTop, yBottom });
    cursorY = yBottom + tierGap;
  });

  const bottomPad = spec.caption ? 42 : 24;
  const totalHeight = Math.round(cursorY - tierGap + bottomPad);
  const idPrefix = `fw-${hashSeed(JSON.stringify(spec))}`;

  const parts: string[] = [renderArrowDefs(idPrefix)];

  if (spec.title) {
    parts.push(
      `<text x="${(totalWidth / 2).toFixed(
        1
      )}" y="30" text-anchor="middle" font-family="${FONT_STACK}" font-size="14.5" font-weight="700" fill="#0F172A">${escapeXml(
        spec.title
      )}</text>`
    );
  }

  // Render edges behind nodes (cleanly trimmed at node perimeters)
  for (const edge of spec.edges) {
    const fromNode = positionedById.get(edge.from);
    const toNode = positionedById.get(edge.to);
    if (!fromNode || !toNode) continue;

    const dx = toNode.cx - fromNode.cx;
    const dy = toNode.cy - fromNode.cy;
    const len = Math.hypot(dx, dy) || 1;
    const perpX = (-dy / len) * (edge.offset || 0);
    const perpY = (dx / len) * (edge.offset || 0);

    const startPt = intersectNodePerimeter(
      fromNode.cx + perpX,
      fromNode.cy + perpY,
      fromNode.w,
      fromNode.h,
      fromNode.shape,
      toNode.cx + perpX,
      toNode.cy + perpY,
      edge.dir === "both" ? 2.5 : 1
    );
    const endPt = intersectNodePerimeter(
      toNode.cx + perpX,
      toNode.cy + perpY,
      toNode.w,
      toNode.h,
      toNode.shape,
      fromNode.cx + perpX,
      fromNode.cy + perpY,
      2.5
    );

    const strokeKey = edge.tone === "teal" ? "teal" : edge.tone === "accent" ? "blue" : "muted";
    const strokeHex =
      strokeKey === "teal" ? "#0D7377" : strokeKey === "blue" ? "#2563EB" : "#94A3B8";
    const markerStart =
      edge.dir === "both" ? ` marker-start="url(#${idPrefix}-start-${strokeKey})"` : "";
    const markerEnd = ` marker-end="url(#${idPrefix}-end-${strokeKey})"`;

    parts.push(
      `<line x1="${startPt.x.toFixed(1)}" y1="${startPt.y.toFixed(
        1
      )}" x2="${endPt.x.toFixed(1)}" y2="${endPt.y.toFixed(
        1
      )}" stroke="${strokeHex}" stroke-width="2.8" stroke-linecap="round"${markerStart}${markerEnd}/>`
    );

    if (edge.label) {
      const mx = (startPt.x + endPt.x) / 2;
      const my = (startPt.y + endPt.y) / 2;
      const labelLines = wrapText(edge.label, 24);
      const pillW = Math.max(...labelLines.map((l) => l.length)) * 6.8 + 16;
      const pillH = labelLines.length * 14 + 4;
      parts.push(
        `<rect x="${(mx - pillW / 2).toFixed(1)}" y="${(my - pillH / 2).toFixed(
          1
        )}" width="${pillW.toFixed(1)}" height="${pillH.toFixed(
          1
        )}" rx="4" fill="#F8FAFC" fill-opacity="0.95"/>`
      );
      parts.push(
        renderMultilineText({
          lines: labelLines,
          cx: mx,
          cy: my,
          fontSize: 10.5,
          lineHeight: 14,
          fill: "#0F172A",
          fontWeight: 600,
        })
      );
    }
  }

  // Render nodes on top of edge endpoints
  for (const item of positionedList) {
    const palette = TONE_PALETTES[item.tone];
    const x = item.cx - item.w / 2;
    const y = item.cy - item.h / 2;
    const isOverlappingOval = item.shape === "oval" && tiers[item.tierIdx]?.overlap;
    const stroke = isOverlappingOval ? "#FFFFFF" : palette.stroke;
    const strokeW = isOverlappingOval ? 3.5 : 1.5;

    if (item.shape === "oval") {
      parts.push(
        `<ellipse cx="${item.cx.toFixed(1)}" cy="${item.cy.toFixed(1)}" rx="${(
          item.w / 2
        ).toFixed(1)}" ry="${(item.h / 2).toFixed(1)}" fill="${
          palette.fill
        }" stroke="${stroke}" stroke-width="${strokeW}"/>`
      );
    } else {
      const rx = item.shape === "pill" ? item.h / 2 : item.shape === "rounded" ? 10 : 4;
      parts.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${item.w.toFixed(
          1
        )}" height="${item.h.toFixed(1)}" rx="${rx}" fill="${
          palette.fill
        }" stroke="${stroke}" stroke-width="${strokeW}"/>`
      );
    }

    const combinedLines = [...item.lines, ...item.subLines];
    if (item.subLines.length === 0) {
      parts.push(
        renderMultilineText({
          lines: item.lines,
          cx: item.cx,
          cy: item.cy,
          fontSize: 12.5,
          lineHeight: 16.5,
          fill: palette.text,
          fontWeight: 600,
        })
      );
    } else {
      const titleH = item.lines.length * 16;
      const subH = item.subLines.length * 14.5;
      const blockH = titleH + subH + 3;
      const titleCy = item.cy - blockH / 2 + titleH / 2;
      const subCy = item.cy + blockH / 2 - subH / 2;
      parts.push(
        renderMultilineText({
          lines: item.lines,
          cx: item.cx,
          cy: titleCy,
          fontSize: 12.5,
          lineHeight: 16,
          fill: palette.text,
          fontWeight: 700,
        })
      );
      parts.push(
        renderMultilineText({
          lines: item.subLines,
          cx: item.cx,
          cy: subCy,
          fontSize: 11.2,
          lineHeight: 14.5,
          fill: palette.subText,
          fontWeight: 500,
        })
      );
      void combinedLines;
    }
  }

  // Right-side curly braces & tier labels
  if (hasBraces) {
    const braceX = diagramLeft + diagramContentW + 12;
    const labelX = braceX + 24;
    for (const tb of tierBounds) {
      if (tb.tier.brace === false || !tb.tier.label) continue;
      parts.push(renderCurlyBrace(braceX, tb.yTop + 4, tb.yBottom - 4, 14, "#0D7377"));
      const labelLines = wrapText(tb.tier.label, 14);
      parts.push(
        renderMultilineText({
          lines: labelLines,
          cx: labelX,
          cy: (tb.yTop + tb.yBottom) / 2,
          fontSize: 12,
          lineHeight: 15,
          fill: "#0D7377",
          fontWeight: 600,
          textAnchor: "start",
        })
      );
    }
  }

  if (spec.caption) {
    parts.push(
      `<text x="${(totalWidth / 2).toFixed(1)}" y="${(totalHeight - 14).toFixed(
        1
      )}" text-anchor="middle" font-family="${FONT_STACK}" font-size="11" font-weight="500" fill="#475569">${escapeXml(
        spec.caption
      )}</text>`
    );
  }

  return {
    kind: "framework",
    svg: wrapSvgDocument({
      width: totalWidth,
      height: totalHeight,
      body: parts.join(""),
      title: spec.title || spec.caption || "Conceptual Framework",
      background: "#F5F7FA",
      border: "#CBD5E1",
    }),
    width: totalWidth,
    height: totalHeight,
    title: spec.title,
    caption: spec.caption,
  };
}

export function renderOrgSvg(lines: string[], mode: "org" | "channels" = "org"): RenderedDiagram {
  const cleaned = cleanDiagramLines(lines);
  const { manager, reports } =
    mode === "channels"
      ? {
          manager: cleaned[0] || "Enterprise Distribution Hub",
          reports: cleaned.slice(1),
        }
      : parseOrgDiagram(lines);

  const branches = (reports.length ? reports : cleaned.slice(1)).slice(0, 6);
  const rootBadge = mode === "channels" ? "DISTRIBUTION HUB" : "EXECUTIVE LEADERSHIP";
  const width = 820;
  const idPrefix = `org-${hashSeed(cleaned.join("|"))}`;

  const rootLines = wrapText(manager, 36);
  const rootW = 360;
  const rootH = Math.max(66, rootLines.length * 17 + 36);
  const rootX = (width - rootW) / 2;
  const rootY = 26;

  const parts: string[] = [renderArrowDefs(idPrefix)];

  // Root node card
  parts.push(
    `<rect x="${rootX}" y="${rootY}" width="${rootW}" height="${rootH}" rx="10" fill="#EEF2FF" stroke="#1E40AF" stroke-width="1.8"/>`
  );
  parts.push(
    `<rect x="${rootX}" y="${rootY}" width="${rootW}" height="6" rx="3" fill="#1E40AF"/>`
  );
  parts.push(
    `<text x="${width / 2}" y="${rootY + 23}" text-anchor="middle" font-family="${FONT_STACK}" font-size="10" font-weight="700" letter-spacing="0.8" fill="#1E40AF">${rootBadge}</text>`
  );
  parts.push(
    renderMultilineText({
      lines: rootLines,
      cx: width / 2,
      cy: rootY + 28 + (rootH - 28) / 2,
      fontSize: 13,
      lineHeight: 16.5,
      fill: "#0F172A",
      fontWeight: 700,
    })
  );

  if (branches.length === 0) {
    const height = rootY + rootH + 26;
    return {
      kind: mode,
      svg: wrapSvgDocument({ width, height, body: parts.join(""), title: manager }),
      width,
      height,
    };
  }

  const cols = branches.length;
  const gap = cols <= 3 ? 22 : 14;
  const sidePad = 32;
  const cardW = Math.floor((width - sidePad * 2 - gap * (cols - 1)) / cols);
  const charsPerCard = Math.max(14, Math.floor(cardW / 7.8));

  const parsedBranches = branches.map((raw, idx) => {
    const cleanItem = stripMd(raw).replace(/^[-*>]+\s*/, "");
    const splitParts = cleanItem.split(/\s*(?:—|--|:)\s*/);
    const dept =
      splitParts.length > 1
        ? splitParts[0]
        : mode === "channels"
          ? `CHANNEL 0${idx + 1}`
          : `UNIT 0${idx + 1}`;
    const role = splitParts.length > 1 ? splitParts.slice(1).join(" — ") : cleanItem;
    const deptLines = wrapText(dept.toUpperCase(), charsPerCard);
    const roleLines = wrapText(role, charsPerCard);
    const h = Math.max(82, deptLines.length * 14 + roleLines.length * 16 + 34);
    return { deptLines, roleLines, h };
  });

  const maxBranchH = Math.max(...parsedBranches.map((b) => b.h));
  const stemTop = rootY + rootH;
  const busY = stemTop + 26;
  const branchTop = busY + 26;
  const totalCardsW = cardW * cols + gap * (cols - 1);
  const startX = (width - totalCardsW) / 2;

  // Trunk line
  parts.push(
    `<line x1="${width / 2}" y1="${stemTop}" x2="${width / 2}" y2="${busY}" stroke="#475569" stroke-width="2.2"/>`
  );

  if (cols > 1) {
    const firstCx = startX + cardW / 2;
    const lastCx = startX + (cols - 1) * (cardW + gap) + cardW / 2;
    parts.push(
      `<line x1="${firstCx.toFixed(1)}" y1="${busY}" x2="${lastCx.toFixed(
        1
      )}" y2="${busY}" stroke="#475569" stroke-width="2.2"/>`
    );
  }

  parsedBranches.forEach((branch, idx) => {
    const x = startX + idx * (cardW + gap);
    const cx = x + cardW / 2;

    parts.push(
      `<line x1="${cx.toFixed(1)}" y1="${busY}" x2="${cx.toFixed(1)}" y2="${
        branchTop - 3
      }" stroke="#2563EB" stroke-width="2.2" marker-end="url(#${idPrefix}-end-blue)"/>`
    );

    parts.push(
      `<rect x="${x.toFixed(1)}" y="${branchTop}" width="${cardW}" height="${maxBranchH}" rx="9" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>`
    );
    parts.push(
      `<rect x="${x.toFixed(1)}" y="${branchTop}" width="${cardW}" height="5" rx="2.5" fill="#2563EB"/>`
    );

    const deptH = branch.deptLines.length * 13.5;
    const roleH = branch.roleLines.length * 16;
    const deptCy = branchTop + 14 + deptH / 2;
    const roleCy = branchTop + 18 + deptH + (maxBranchH - 22 - deptH) / 2;
    void roleH;

    parts.push(
      renderMultilineText({
        lines: branch.deptLines,
        cx,
        cy: deptCy,
        fontSize: 9.8,
        lineHeight: 13.5,
        fill: "#1E40AF",
        fontWeight: 700,
      })
    );
    parts.push(
      renderMultilineText({
        lines: branch.roleLines,
        cx,
        cy: roleCy,
        fontSize: 11.8,
        lineHeight: 15.5,
        fill: "#0F172A",
        fontWeight: 600,
      })
    );
  });

  const height = branchTop + maxBranchH + 26;
  return {
    kind: mode,
    svg: wrapSvgDocument({ width, height, body: parts.join(""), title: manager }),
    width,
    height,
  };
}

export function renderFlowSvg(lines: string[]): RenderedDiagram {
  const steps = parseFlowSteps(lines)
    .map((step) => stripMd(step).replace(/^\d+[.)]\s*/, ""))
    .filter(Boolean);
  if (steps.length === 0) {
    return {
      kind: "flow",
      svg: wrapSvgDocument({ width: 640, height: 120, body: "" }),
      width: 640,
      height: 120,
    };
  }

  const idPrefix = `flow-${hashSeed(steps.join("|"))}`;
  const parts: string[] = [renderArrowDefs(idPrefix)];

  // Compact vertical flow for <= 4 steps; balanced 2-column serpentine flow for 5+ steps
  if (steps.length <= 4) {
    const width = 680;
    const cardW = 540;
    const cardX = (width - cardW) / 2;
    const badgeW = 92;
    const gapY = 30;
    let cursorY = 26;

    const measured = steps.map((step) => {
      const wrapped = wrapText(step, 46);
      const h = Math.max(54, wrapped.length * 16.5 + 22);
      return { wrapped, h };
    });

    measured.forEach((m, idx) => {
      const y = cursorY;
      parts.push(
        `<rect x="${cardX}" y="${y}" width="${cardW}" height="${m.h}" rx="9" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>`
      );
      parts.push(
        `<rect x="${cardX}" y="${y}" width="${badgeW}" height="${m.h}" rx="9" fill="#1E40AF"/>`
      );
      parts.push(
        `<rect x="${cardX + badgeW - 10}" y="${y}" width="10" height="${m.h}" fill="#1E40AF"/>`
      );
      parts.push(
        `<text x="${cardX + badgeW / 2}" y="${(y + m.h / 2 + 4).toFixed(
          1
        )}" text-anchor="middle" font-family="${FONT_STACK}" font-size="11" font-weight="700" fill="#FFFFFF">STEP 0${
          idx + 1
        }</text>`
      );
      parts.push(
        renderMultilineText({
          lines: m.wrapped,
          cx: cardX + badgeW + 18,
          cy: y + m.h / 2,
          fontSize: 12.2,
          lineHeight: 16.5,
          fill: "#0F172A",
          fontWeight: 600,
          textAnchor: "start",
        })
      );

      if (idx < measured.length - 1) {
        const arrowStartY = y + m.h;
        const arrowEndY = arrowStartY + gapY - 4;
        parts.push(
          `<line x1="${width / 2}" y1="${arrowStartY}" x2="${width / 2}" y2="${arrowEndY}" stroke="#2563EB" stroke-width="2.4" marker-end="url(#${idPrefix}-end-blue)"/>`
        );
      }
      cursorY += m.h + gapY;
    });

    const height = cursorY - gapY + 26;
    return {
      kind: "flow",
      svg: wrapSvgDocument({ width, height, body: parts.join(""), title: "Process Workflow" }),
      width,
      height,
    };
  }

  // Serpentine 2-column grid (row 0: 1 -> 2, row 1: 4 <- 3, row 2: 5 -> 6 ...)
  const width = 820;
  const padX = 32;
  const colGap = 44;
  const rowGap = 32;
  const cardW = (width - padX * 2 - colGap) / 2;
  const badgeW = 74;
  const charsPerLine = Math.max(24, Math.floor((cardW - badgeW - 26) / 7.2));

  const rows: Array<Array<{ idx: number; lines: string[]; h: number }>> = [];
  for (let i = 0; i < steps.length; i += 2) {
    const pair = steps.slice(i, i + 2).map((text, offset) => {
      const linesWrapped = wrapText(text, charsPerLine);
      const h = Math.max(60, linesWrapped.length * 16 + 24);
      return { idx: i + offset, lines: linesWrapped, h };
    });
    rows.push(pair);
  }

  let cursorY = 26;
  const rowBoxes: Array<{
    y: number;
    h: number;
    left?: { idx: number; lines: string[]; x: number };
    right?: { idx: number; lines: string[]; x: number };
    reversed: boolean;
  }> = [];

  rows.forEach((pair, rIdx) => {
    const h = Math.max(...pair.map((p) => p.h));
    const reversed = rIdx % 2 === 1;
    const leftX = padX;
    const rightX = padX + cardW + colGap;

    if (!reversed) {
      rowBoxes.push({
        y: cursorY,
        h,
        reversed,
        left: pair[0] ? { ...pair[0], x: leftX } : undefined,
        right: pair[1] ? { ...pair[1], x: rightX } : undefined,
      });
    } else {
      rowBoxes.push({
        y: cursorY,
        h,
        reversed,
        left: pair[1] ? { ...pair[1], x: leftX } : undefined,
        right: pair[0] ? { ...pair[0], x: rightX } : undefined,
      });
    }
    cursorY += h + rowGap;
  });

  const drawCard = (
    card: { idx: number; lines: string[]; x: number },
    y: number,
    h: number
  ) => {
    parts.push(
      `<rect x="${card.x}" y="${y}" width="${cardW}" height="${h}" rx="9" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>`
    );
    parts.push(
      `<rect x="${card.x}" y="${y}" width="${badgeW}" height="${h}" rx="9" fill="#0D7377"/>`
    );
    parts.push(
      `<rect x="${card.x + badgeW - 10}" y="${y}" width="10" height="${h}" fill="#0D7377"/>`
    );
    parts.push(
      `<text x="${card.x + badgeW / 2}" y="${(y + h / 2 + 4).toFixed(
        1
      )}" text-anchor="middle" font-family="${FONT_STACK}" font-size="11" font-weight="700" fill="#FFFFFF">STEP 0${
        card.idx + 1
      }</text>`
    );
    parts.push(
      renderMultilineText({
        lines: card.lines,
        cx: card.x + badgeW + 14,
        cy: y + h / 2,
        fontSize: 11.6,
        lineHeight: 15.5,
        fill: "#0F172A",
        fontWeight: 600,
        textAnchor: "start",
      })
    );
  };

  rowBoxes.forEach((rb, rIdx) => {
    if (rb.left) drawCard(rb.left, rb.y, rb.h);
    if (rb.right) drawCard(rb.right, rb.y, rb.h);

    // Horizontal connector within row
    if (rb.left && rb.right) {
      const midY = rb.y + rb.h / 2;
      if (!rb.reversed) {
        parts.push(
          `<line x1="${rb.left.x + cardW}" y1="${midY}" x2="${
            rb.right.x - 4
          }" y2="${midY}" stroke="#0D7377" stroke-width="2.4" marker-end="url(#${idPrefix}-end-teal)"/>`
        );
      } else {
        parts.push(
          `<line x1="${rb.right.x}" y1="${midY}" x2="${
            rb.left.x + cardW + 4
          }" y2="${midY}" stroke="#0D7377" stroke-width="2.4" marker-end="url(#${idPrefix}-end-teal)"/>`
        );
      }
    }

    // Vertical connector to next row
    const nextRow = rowBoxes[rIdx + 1];
    if (nextRow) {
      const dropOnRight = !rb.reversed;
      const dropCard = dropOnRight ? rb.right || rb.left : rb.left || rb.right;
      if (dropCard) {
        const cx = dropCard.x + cardW / 2;
        parts.push(
          `<line x1="${cx}" y1="${rb.y + rb.h}" x2="${cx}" y2="${
            nextRow.y - 4
          }" stroke="#0D7377" stroke-width="2.4" marker-end="url(#${idPrefix}-end-teal)"/>`
        );
      }
    }
  });

  const height = cursorY - rowGap + 26;
  return {
    kind: "flow",
    svg: wrapSvgDocument({ width, height, body: parts.join(""), title: "Operational Workflow" }),
    width,
    height,
  };
}

export function renderLayoutSvg(lines: string[]): RenderedDiagram {
  const labels = cleanDiagramLines(lines).map((l) => stripMd(l).replace(/^[-*>]+\s*/, ""));
  if (labels.length === 0) {
    return renderFlowSvg(["Receiving Zone", "Processing Zone", "Packaging & Dispatch"]);
  }

  const width = 820;
  const padX = 30;
  const framePad = 18;
  const headerH = 38;
  const colGap = 28;
  const rowGap = 26;
  const innerW = width - padX * 2 - framePad * 2;
  const zoneW = (innerW - colGap) / 2;
  const idPrefix = `layout-${hashSeed(labels.join("|"))}`;
  const parts: string[] = [renderArrowDefs(idPrefix)];

  const rows: Array<Array<{ idx: number; lines: string[]; h: number }>> = [];
  for (let i = 0; i < labels.length; i += 2) {
    const pair = labels.slice(i, i + 2).map((text, offset) => {
      const wrapped = wrapText(text, Math.max(24, Math.floor((zoneW - 28) / 7.3)));
      const h = Math.max(76, wrapped.length * 16 + 44);
      return { idx: i + offset, lines: wrapped, h };
    });
    rows.push(pair);
  }

  let cursorY = 24 + headerH + framePad;
  const measuredRows = rows.map((pair) => {
    const h = Math.max(...pair.map((p) => p.h));
    const y = cursorY;
    cursorY += h + rowGap;
    return { pair, y, h };
  });

  const frameBottom = cursorY - rowGap + framePad;
  const totalHeight = frameBottom + 24;

  // Outer blueprint frame
  parts.push(
    `<rect x="${padX}" y="24" width="${width - padX * 2}" height="${
      frameBottom - 24
    }" rx="10" fill="#FFFFFF" stroke="#64748B" stroke-width="1.6" stroke-dasharray="6 4"/>`
  );
  parts.push(
    `<rect x="${padX}" y="24" width="${
      width - padX * 2
    }" height="${headerH}" rx="10" fill="#0F172A"/>`
  );
  parts.push(
    `<rect x="${padX}" y="${24 + headerH - 10}" width="${
      width - padX * 2
    }" height="10" fill="#0F172A"/>`
  );
  parts.push(
    `<text x="${width / 2}" y="47" text-anchor="middle" font-family="${FONT_STACK}" font-size="11.5" font-weight="700" letter-spacing="1" fill="#F8FAFC">FACILITY ZONING &amp; UNIDIRECTIONAL WORKFLOW PLAN</text>`
  );

  measuredRows.forEach(({ pair, y, h }, rIdx) => {
    pair.forEach((zone, cIdx) => {
      const x = padX + framePad + cIdx * (zoneW + colGap);
      parts.push(
        `<rect x="${x}" y="${y}" width="${zoneW}" height="${h}" rx="8" fill="#F8FAFC" stroke="#475569" stroke-width="1.4"/>`
      );
      parts.push(
        `<rect x="${x + 12}" y="${y + 10}" width="70" height="20" rx="5" fill="#1E40AF"/>`
      );
      parts.push(
        `<text x="${x + 47}" y="${y + 24}" text-anchor="middle" font-family="${FONT_STACK}" font-size="10" font-weight="700" fill="#FFFFFF">ZONE 0${
          zone.idx + 1
        }</text>`
      );
      parts.push(
        renderMultilineText({
          lines: zone.lines,
          cx: x + 14,
          cy: y + 34 + (h - 38) / 2,
          fontSize: 11.8,
          lineHeight: 15.5,
          fill: "#0F172A",
          fontWeight: 600,
          textAnchor: "start",
        })
      );
    });

    if (pair.length === 2) {
      const x1 = padX + framePad + zoneW;
      const x2 = x1 + colGap - 4;
      const midY = y + h / 2;
      parts.push(
        `<line x1="${x1}" y1="${midY}" x2="${x2}" y2="${midY}" stroke="#2563EB" stroke-width="2.2" marker-end="url(#${idPrefix}-end-blue)"/>`
      );
    }

    const next = measuredRows[rIdx + 1];
    if (next) {
      // Connect Zone (2*rIdx + 2) down-and-across to Zone (2*rIdx + 3) so flow strictly follows 01 -> 02 -> 03 -> 04
      const fromRightX = padX + framePad + zoneW + colGap + zoneW / 2;
      const toLeftX = padX + framePad + zoneW / 2;
      const startY = y + h;
      const midY = y + h + rowGap / 2;
      const endY = next.y - 4;
      const targetX = pair.length === 2 ? toLeftX : toLeftX;
      const sourceX = pair.length === 2 ? fromRightX : toLeftX;
      if (Math.abs(sourceX - targetX) < 1) {
        parts.push(
          `<line x1="${sourceX}" y1="${startY}" x2="${targetX}" y2="${endY}" stroke="#2563EB" stroke-width="2.2" marker-end="url(#${idPrefix}-end-blue)"/>`
        );
      } else {
        parts.push(
          `<path d="M ${sourceX} ${startY} L ${sourceX} ${midY} L ${targetX} ${midY} L ${targetX} ${endY}" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linejoin="round" marker-end="url(#${idPrefix}-end-blue)"/>`
        );
      }
    }
  });

  return {
    kind: "layout",
    svg: wrapSvgDocument({
      width,
      height: totalHeight,
      body: parts.join(""),
      title: "Facility Layout Blueprint",
    }),
    width,
    height: totalHeight,
  };
}

function parseFrameworkDsl(lines: string[]): FrameworkDiagramSpec {
  const tiers: FrameworkTier[] = [];
  const edges: FrameworkEdge[] = [];
  const nodeIds = new Map<string, string>();
  let title: string | undefined;
  let caption: string | undefined;
  let currentTier: FrameworkTier | null = null;
  let autoId = 1;

  const ensureNodeId = (label: string) => {
    const key = label.trim().toLowerCase();
    if (!nodeIds.has(key)) {
      nodeIds.set(key, `n${autoId++}`);
    }
    return nodeIds.get(key)!;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^title\s*:/i.test(line)) {
      title = line.replace(/^title\s*:/i, "").trim();
      continue;
    }
    if (/^caption\s*:/i.test(line)) {
      caption = line.replace(/^caption\s*:/i, "").trim();
      continue;
    }
    if (/^tier\s*:/i.test(line)) {
      const rest = line.replace(/^tier\s*:/i, "").trim();
      const [tierMeta, nodesPart] = rest.includes("=>")
        ? rest.split("=>", 2)
        : [rest, ""];
      currentTier = {
        label: tierMeta.trim() || undefined,
        brace: Boolean(tierMeta.trim()),
        nodes: [],
      };
      tiers.push(currentTier);
      if (nodesPart?.trim()) {
        const items = nodesPart.split("|").map((s) => s.trim()).filter(Boolean);
        for (const item of items) {
          const id = ensureNodeId(item);
          currentTier.nodes.push({ id, text: item });
        }
      }
      continue;
    }
    if (/^(?:link|edge)\s*:/i.test(line) || line.includes("<->") || line.includes("->")) {
      const clean = line.replace(/^(?:link|edge)\s*:/i, "").trim();
      const isBoth = clean.includes("<->");
      const [left, right] = clean.split(isBoth ? "<->" : "->", 2).map((s) => s.trim());
      if (left && right) {
        edges.push({
          from: ensureNodeId(left),
          to: ensureNodeId(right),
          dir: isBoth ? "both" : "one",
        });
      }
      continue;
    }
    const items = line.split("|").map((s) => s.trim()).filter(Boolean);
    if (items.length > 0) {
      const tier: FrameworkTier = { nodes: [] };
      for (const item of items) {
        const id = ensureNodeId(item);
        tier.nodes.push({ id, text: item });
      }
      tiers.push(tier);
    }
  }

  // If no explicit edges were provided, link adjacent tiers downward
  if (edges.length === 0 && tiers.length > 1) {
    for (let i = 0; i < tiers.length - 1; i += 1) {
      for (const a of tiers[i].nodes) {
        for (const b of tiers[i + 1].nodes) {
          edges.push({ from: b.id, to: a.id, dir: "one" });
        }
      }
    }
  }

  return { kind: "framework", title, caption, tiers, edges };
}

function tryParseFrameworkJson(raw: string): FrameworkDiagramSpec | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(trimmed) as Partial<FrameworkDiagramSpec>;
    if (parsed && Array.isArray(parsed.tiers) && parsed.tiers.length > 0) {
      return {
        kind: "framework",
        title: typeof parsed.title === "string" ? parsed.title : undefined,
        caption: typeof parsed.caption === "string" ? parsed.caption : undefined,
        theme: parsed.theme,
        tiers: parsed.tiers,
        edges: Array.isArray(parsed.edges) ? parsed.edges : [],
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function isDiagramFenceLanguage(lang: string): boolean {
  const normalized = lang.trim().toLowerCase();
  return (
    normalized === "framework" ||
    normalized === "diagram:framework" ||
    normalized === "diagram" ||
    normalized === "org" ||
    normalized === "channels" ||
    normalized === "layout" ||
    normalized === "flow"
  );
}

export function renderDiagramSvg(
  language: string,
  rawCode: string | string[]
): RenderedDiagram {
  const lang = language.trim().toLowerCase();
  const rawText = Array.isArray(rawCode) ? rawCode.join("\n") : rawCode;
  const lines = Array.isArray(rawCode) ? rawCode : rawCode.replace(/\r/g, "").split("\n");

  const jsonSpec = tryParseFrameworkJson(rawText);
  if (jsonSpec) {
    return renderFrameworkSvg(jsonSpec);
  }

  if (lang === "framework" || lang === "diagram:framework") {
    return renderFrameworkSvg(parseFrameworkDsl(lines));
  }

  if (lang === "org" || lang === "channels" || /MANAGING DIRECTOR/i.test(rawText)) {
    return renderOrgSvg(lines, lang === "channels" ? "channels" : "org");
  }

  if (lang === "layout") {
    return renderLayoutSvg(lines);
  }

  return renderFlowSvg(lines);
}
