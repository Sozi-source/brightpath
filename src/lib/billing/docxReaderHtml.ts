import PizZip from "pizzip";

export interface ReaderInlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export type CalloutVariant = "definition" | "tip" | "example" | "activity" | "objectives" | "review";

export interface StudyCoverMeta {
  programLabel?: string;
  unitLabel?: string;
  subtitle?: string;
}

export type ReaderBlock =
  | { kind: "heading"; level: 2 | 3 | 4; text: string }
  | { kind: "paragraph"; spans: ReaderInlineSpan[] }
  | { kind: "callout"; variant: CalloutVariant; label: string; spans: ReaderInlineSpan[]; lines?: ReaderInlineSpan[][] }
  | { kind: "objectives"; label: string; lead?: string; items: string[]; ordered: boolean }
  | { kind: "answer"; label: string; spans: ReaderInlineSpan[] }
  | { kind: "list"; ordered: boolean; items: ReaderInlineSpan[][] }
  | { kind: "table"; headers: string[]; rows: string[][] }
  | { kind: "image"; src: string; alt: string };

export interface ReaderSection {
  id: string;
  index: number;
  title: string;
  blocks: ReaderBlock[];
  readingMinutes?: number;
  locked?: boolean;
}

export interface StructuredStudyDocument {
  title: string;
  cover?: StudyCoverMeta;
  sections: ReaderSection[];
  sampleMode?: boolean;
  totalSections?: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

function mimeFromMediaPath(target: string): string {
  const lower = target.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

function buildRelMap(zip: PizZip): Map<string, string> {
  const relsFile = zip.file("word/_rels/document.xml.rels");
  const map = new Map<string, string>();
  if (!relsFile) return map;

  const relsXml = relsFile.asText();
  const relTags = relsXml.match(/<Relationship\b[^>]*>/g) || [];
  for (const tag of relTags) {
    const id = tag.match(/\bId="([^"]+)"/)?.[1];
    const target = tag.match(/\bTarget="([^"]+)"/)?.[1];
    if (!id || !target || /^https?:/i.test(target)) continue;
    const normalized = target.replace(/^\/+/, "").startsWith("word/")
      ? target.replace(/^\/+/, "")
      : `word/${target.replace(/^\/+/, "")}`;
    const entry = zip.file(normalized);
    if (!entry) continue;
    const mime = mimeFromMediaPath(normalized);
    if (mime === "application/octet-stream") continue;
    const b64 = Buffer.from(entry.asUint8Array()).toString("base64");
    map.set(id, `data:${mime};base64,${b64}`);
  }
  return map;
}

type RawRunPiece =
  | { kind: "text"; span: ReaderInlineSpan; sz: number }
  | { kind: "image"; src: string };

function extractRunPieces(runXml: string, relMap: Map<string, string>): RawRunPiece[] {
  const pieces: RawRunPiece[] = [];
  const embedId =
    runXml.match(/r:embed="([^"]+)"/)?.[1] ||
    runXml.match(/r:id="([^"]+)"/)?.[1];
  if (embedId && relMap.has(embedId)) {
    pieces.push({ kind: "image", src: relMap.get(embedId)! });
    return pieces;
  }

  const withBreaks = runXml
    .replace(/<w:tab[^>]*\/>/g, "  ")
    .replace(/<w:br[^>]*\/>/g, "\n");
  const tokens = withBreaks.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>|\n/g) || [];
  if (tokens.length === 0) return pieces;

  const text = tokens
    .map((tok) =>
      tok === "\n" ? "\n" : decodeXmlEntities(tok.replace(/<\/?w:t[^>]*>/g, ""))
    )
    .join("");
  if (!text) return pieces;

  const rPr = runXml.match(/<w:rPr\b[\s\S]*?<\/w:rPr>/)?.[0] || "";
  const bold = /<w:b(?:\s+w:val="(?!false|0)[^"]*")?\s*\/>/.test(rPr);
  const italic = /<w:i(?:\s+w:val="(?!false|0)[^"]*")?\s*\/>/.test(rPr);
  const szMatch = rPr.match(/<w:sz\b[^>]*w:val="(\d+)"/);
  const sz = szMatch ? parseInt(szMatch[1], 10) : 0;

  pieces.push({
    kind: "text",
    span: { text, ...(bold ? { bold: true } : {}), ...(italic ? { italic: true } : {}) },
    sz,
  });
  return pieces;
}

function mergeAdjacentSpans(spans: ReaderInlineSpan[]): ReaderInlineSpan[] {
  const merged: ReaderInlineSpan[] = [];
  for (const span of spans) {
    if (!span.text) continue;
    const prev = merged[merged.length - 1];
    if (prev && Boolean(prev.bold) === Boolean(span.bold) && Boolean(prev.italic) === Boolean(span.italic)) {
      prev.text += span.text;
    } else {
      merged.push({ ...span });
    }
  }
  return merged;
}

function spansPlainText(spans: ReaderInlineSpan[]): string {
  return spans.map((s) => s.text).join("").replace(/\s+/g, " ").trim();
}

function trimSpansPrefix(spans: ReaderInlineSpan[], charCount: number): ReaderInlineSpan[] {
  let remaining = charCount;
  const out: ReaderInlineSpan[] = [];
  for (const span of spans) {
    if (remaining <= 0) {
      out.push(span);
      continue;
    }
    if (span.text.length <= remaining) {
      remaining -= span.text.length;
      continue;
    }
    const sliced = span.text.slice(remaining).replace(/^\s+/, "");
    remaining = 0;
    if (sliced) {
      out.push({ ...span, text: sliced });
    }
  }
  return out;
}

type RawDocBlock =
  | { kind: "sectionTitle"; level: 1 | 2 | 3 | 4; text: string }
  | { kind: "paragraph"; spans: ReaderInlineSpan[]; isList: boolean; ordered: boolean }
  | { kind: "callout"; variant: CalloutVariant; label: string; spans: ReaderInlineSpan[]; lines: ReaderInlineSpan[][] }
  | { kind: "objectives"; label: string; lead?: string; items: string[]; ordered: boolean }
  | { kind: "image"; src: string }
  | { kind: "table"; headers: string[]; rows: string[][] };

const OBJECTIVES_TITLE_REGEX =
  /^(?:competence\s*(?:&|and)\s*)?(?:specific\s+)?learning\s+objectives?$|^competence\s*(?:&|and)\s*objectives?$/i;

const ACRONYMS = new Set([
  "HIV",
  "AIDS",
  "WHO",
  "KNEC",
  "TVET",
  "BMI",
  "MUAC",
  "CBHC",
  "PHC",
  "PH",
  "RNA",
  "DNA",
  "ATP",
  "ORS",
  "PEM",
  "NCD",
  "KEMSA",
  "ICU",
  "TPN",
  "EN",
  "RDA",
  "DRI",
  "UTI",
  "CVD",
  "CHD",
  "GIT",
  "FAO",
  "UNICEF",
  "UN",
  "USA",
  "UK",
  "KEPH",
  "KE",
  "KNH",
  "MOH",
  "NASCOP",
  "TB",
  "BP",
  "HB",
  "IV",
  "IM",
  "NG",
  "II",
  "III",
  "IV",
  "VI",
  "VII",
  "VIII",
  "IX",
]);

const LOWER_TITLE_WORDS = new Set([
  "a",
  "an",
  "and",
  "as",
  "at",
  "by",
  "for",
  "from",
  "in",
  "into",
  "of",
  "on",
  "or",
  "per",
  "the",
  "to",
  "via",
  "with",
]);

function toSmartTitleCase(input: string): string {
  const letters = input.replace(/[^A-Za-z]/g, "");
  const upperCount = (letters.match(/[A-Z]/g) || []).length;
  const isMostlyAllCaps = letters.length >= 4 && upperCount / letters.length >= 0.72;
  if (!isMostlyAllCaps) return input;

  const words = input.split(/(\s+|[:/\-–—()])/);
  let wordIndex = 0;
  let afterColon = false;

  return words
    .map((part) => {
      if (/^\s+$/.test(part) || part === "") return part;
      if (/^[:\-–—(]$/.test(part)) {
        if (part === ":" || part === "–" || part === "—") afterColon = true;
        return part;
      }
      if (/^[)/]$/.test(part)) return part;

      const bare = part.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "");
      const bareUpper = bare.toUpperCase();
      const idx = wordIndex;
      wordIndex += 1;

      if (bareUpper && (ACRONYMS.has(bareUpper) || /^(NCDs|STIs|RTIs|ARVs|Vit|pH)$/i.test(bare))) {
        afterColon = false;
        if (bareUpper === "NCDS") return part.replace(bare, "NCDs");
        if (bareUpper === "STIS") return part.replace(bare, "STIs");
        if (bareUpper === "RTIS") return part.replace(bare, "RTIs");
        if (bareUpper === "ARVS") return part.replace(bare, "ARVs");
        if (bareUpper === "PH") return part.replace(bare, "pH");
        return part.replace(bare, bareUpper);
      }

      const lower = part.toLowerCase();
      const isMinorWord = !afterColon && idx > 0 && LOWER_TITLE_WORDS.has(lower);
      afterColon = false;

      if (isMinorWord) return lower;
      return lower.replace(/[a-z]/, (c) => c.toUpperCase());
    })
    .join("");
}

function normalizeHeadingText(text: string): string {
  const clean = text
    .replace(/^[▸◆▪✓•]+\s*/, "")
    .replace(/\s+/g, " ")
    .replace(/\.$/, "")
    .trim();
  if (OBJECTIVES_TITLE_REGEX.test(clean)) {
    return "Learning Objectives";
  }
  const normalized = clean
    .replace(
      /\bcompetence\s*(?:&|and)\s*(?:specific\s+)?learning\s+objectives\b/gi,
      "Learning Objectives"
    )
    .replace(/\bspecific\s+learning\s+(?:objectives|outcomes)\b/gi, "Learning Objectives");
  return toSmartTitleCase(normalized);
}

function splitInlineObjectiveItems(raw: string): { items: string[]; ordered: boolean } {
  const text = raw.replace(/\r/g, "").trim();
  if (!text) return { items: [], ordered: false };

  const bulletSplit = text
    .split(/\s*[•◆▪✓]\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (bulletSplit.length > 1) {
    return { items: bulletSplit, ordered: false };
  }

  const numMatches = text.match(/(?:^|\s)\d+[.)]\s+/g);
  if (numMatches && numMatches.length > 1) {
    const parts = text
      .split(/(?:^|\s)\d+[.)]\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 1) {
      return { items: parts, ordered: true };
    }
  }

  if (text.includes(";")) {
    const semiParts = text
      .split(/\s*;\s*/)
      .map((s) => s.trim())
      .filter((s) => s.length > 3);
    if (semiParts.length > 1) {
      return { items: semiParts, ordered: false };
    }
  }

  return {
    items: [text.replace(/^(?:[•\-*✓◆▪–]|\d+[.)])\s+/, "").trim()],
    ordered: /^\d+[.)]\s+/.test(text),
  };
}

function buildObjectivesRawBlock(lines: string[]): RawDocBlock | null {
  const leadParts: string[] = [];
  const items: string[] = [];
  let ordered = false;

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+/g, " ").trim();
    if (!line || OBJECTIVES_TITLE_REGEX.test(line)) continue;

    if (/^competence\s*:/i.test(line)) {
      const cleanedComp = line.replace(/^competence\s*:\s*/i, "").trim();
      if (cleanedComp) leadParts.push(cleanedComp);
      continue;
    }

    const ableToMatch = line.match(/^(.*?should\s+be\s+able\s+to\s*:)\s*(.*)$/i);
    if (ableToMatch) {
      const leadLine = ableToMatch[1].trim();
      if (leadLine) leadParts.push(leadLine);
      if (ableToMatch[2]?.trim()) {
        const split = splitInlineObjectiveItems(ableToMatch[2]);
        if (split.ordered) ordered = true;
        items.push(...split.items);
      }
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) ordered = true;
    const split = splitInlineObjectiveItems(line);
    if (split.ordered) ordered = true;
    items.push(...split.items.filter(Boolean));
  }

  const cleanItems = items
    .map((item) => item.replace(/^(?:[•\-*✓◆▪–]|\d+[.)])\s+/, "").trim())
    .filter(Boolean);

  if (cleanItems.length === 0 && leadParts.length === 0) return null;
  return {
    kind: "objectives",
    label: "Learning Objectives",
    lead: leadParts.length > 0 ? leadParts.join(" ") : undefined,
    items: cleanItems,
    ordered,
  };
}

function classifyCalloutTitle(title: string): CalloutVariant | null {
  const t = title.trim().toLowerCase();
  if (/competence|learning objective|learning outcome/.test(t)) return "objectives";
  if (/review question|self[- ]test|revision question/.test(t)) return "review";
  if (/worked example|clinical case|case example/.test(t)) return "example";
  if (/delivery methods|confidentiality|safety|note|alert|caution|warning/.test(t)) return "tip";
  if (/practical|activity/.test(t)) return "activity";
  if (/definition|key term/.test(t)) return "definition";
  return null;
}

function parseTableBlock(tblXml: string, relMap: Map<string, string>): RawDocBlock | null {
  const rows = tblXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
  if (rows.length === 0) return null;

  // Check if this is a single-row BrightPath callout box (1x1 or 1x2 where cell 0 is empty/icon-only)
  if (rows.length === 1) {
    const cells = rows[0].match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
    const cellParas = cells.map((cellXml) => {
      const paras = cellXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
      return paras
        .map((p) => {
          const runs = p.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
          const spans = mergeAdjacentSpans(
            runs
              .flatMap((r) => extractRunPieces(r, relMap))
              .filter((x): x is { kind: "text"; span: ReaderInlineSpan; sz: number } => x.kind === "text")
              .map((x) => x.span)
          );
          return spans;
        })
        .filter((spans) => spansPlainText(spans).length > 0);
    });

    const nonEmptyCells = cellParas.filter((c) => c.length > 0);
    if (nonEmptyCells.length === 0) {
      // Check if it's a single-cell figure container (has an image and no text)
      const allRuns = rows[0].match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
      const imgs = allRuns
        .flatMap((r) => extractRunPieces(r, relMap))
        .filter((x): x is { kind: "image"; src: string } => x.kind === "image");
      if (imgs.length === 1 && cells.length === 1) {
        return { kind: "image", src: imgs[0].src };
      }
      return null;
    }

    if (nonEmptyCells.length === 1 && cells.length <= 2) {
      const paraSpansList = nonEmptyCells[0];
      if (paraSpansList.length >= 2) {
        const firstLine = spansPlainText(paraSpansList[0]);
        const variant = classifyCalloutTitle(firstLine);
        if (variant === "objectives") {
          const objBlock = buildObjectivesRawBlock(
            paraSpansList.slice(1).map((sp) => spansPlainText(sp))
          );
          if (objBlock) return objBlock;
        }
        if (variant || firstLine.length <= 80) {
          return {
            kind: "callout",
            variant: variant ?? "tip",
            label: normalizeHeadingText(firstLine),
            spans: paraSpansList[1],
            lines: paraSpansList.slice(1),
          };
        }
      }
    }
  }

  const parsedRows = rows.map((rowXml) => {
    const cells = rowXml.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
    return cells.map((cellXml) => {
      const paras = cellXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
      return paras
        .map((p) => {
          const runs = p.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
          const spans = runs
            .flatMap((r) => extractRunPieces(r, relMap))
            .filter((x): x is { kind: "text"; span: ReaderInlineSpan; sz: number } => x.kind === "text")
            .map((x) => x.span);
          return spansPlainText(spans);
        })
        .filter(Boolean)
        .join("\n");
    });
  });

  const nonEmpty = parsedRows.filter((r) => r.some((c) => c.trim().length > 0));
  if (nonEmpty.length === 0) return null;

  // Skip 3-column decorative hero stat cards from cover pages (e.g. "9 TOPICS | COMPLETE EDITION | 45 GROUP TASKS")
  if (nonEmpty.length === 1 && nonEmpty[0].some((c) => /\b\d+\s+TOPICS\b/i.test(c))) {
    return null;
  }

  const colCount = Math.max(...nonEmpty.map((r) => r.length), 1);
  const normalize = (row: string[]) => Array.from({ length: colCount }, (_, i) => row[i] || "");
  return {
    kind: "table",
    headers: normalize(nonEmpty[0]),
    rows: nonEmpty.slice(1).map(normalize),
  };
}

const EYEBROW_RE = /^(?:COURSE OVERVIEW|MODULE OVERVIEW|END MATTER|APPENDIX|TOPIC\s+\d+(?:\s*·\s*[\d.]+)?)$/i;
const COVER_LINE_RE = /^(?:Diploma(?:\s*&\s*Certificate)?\s+in\s+(?:Human\s+)?Nutrition\s+and\s+Dietetics|Department\s+of\s+Human\s+Nutrition|Unit\s+[\d.]+\s*·|Complete\s+Digital\s+Study\s+Notes|Complete\s+Lecture\s+Notes|Compiled\s+Study\s+Handbook|COMPLETE\s+COURSE\s+LECTURE\s+NOTES|FOUNDATION\s+BIOCHEMICAL|RESEARCH\s+PROJECT\s+WORK|www\.tvethub\.co\.ke|BrightPath|(?:NUTRITION\s+EPIDEMIOLOGY|TRADE\s+PROJECT)\s*·\s*COURSE\s+OVERVIEW)/i;

function extractDocxRawBlocks(
  buffer: Buffer,
  title: string
): { rawBlocks: RawDocBlock[]; cover: StudyCoverMeta } {
  const zip = new PizZip(buffer);
  const docFile = zip.file("word/document.xml");
  if (!docFile) {
    throw new Error("Document content missing.");
  }

  const relMap = buildRelMap(zip);
  const xml = docFile.asText();
  const bodyMatch = xml.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/);
  const body = bodyMatch ? bodyMatch[1] : xml;

  const rawBlocks: RawDocBlock[] = [];
  const cover: StudyCoverMeta = {};
  let cursor = 0;
  let seenFirstSection = false;
  let seenVisualTopicBanner = false;

  while (cursor < body.length) {
    const nextP = body.indexOf("<w:p", cursor);
    const nextTbl = body.indexOf("<w:tbl", cursor);
    if (nextP === -1 && nextTbl === -1) break;

    const useTbl = nextTbl !== -1 && (nextP === -1 || nextTbl < nextP);
    if (useTbl) {
      const tblEnd = body.indexOf("</w:tbl>", nextTbl);
      if (tblEnd === -1) break;
      const tblXml = body.slice(nextTbl, tblEnd + 8);
      cursor = tblEnd + 8;

      if (!seenFirstSection) continue;
      const tbl = parseTableBlock(tblXml, relMap);
      if (tbl) {
        rawBlocks.push(tbl);
      }
      continue;
    }

    const pClose = body.indexOf(">", nextP);
    if (pClose === -1) break;
    const selfClosing = body[pClose - 1] === "/";
    let pXml = "";
    if (selfClosing) {
      pXml = body.slice(nextP, pClose + 1);
      cursor = pClose + 1;
    } else {
      const pEnd = body.indexOf("</w:p>", nextP);
      if (pEnd === -1) break;
      pXml = body.slice(nextP, pEnd + 6);
      cursor = pEnd + 6;
    }

    const runs = pXml.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
    const pieces = runs.flatMap((r) => extractRunPieces(r, relMap));
    const images = pieces.filter((p): p is { kind: "image"; src: string } => p.kind === "image");
    const textPieces = pieces.filter(
      (p): p is { kind: "text"; span: ReaderInlineSpan; sz: number } => p.kind === "text"
    );
    const textSpans = mergeAdjacentSpans(textPieces.map((p) => p.span));
    const plain = spansPlainText(textSpans);

    const styleVal = pXml.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/)?.[1] || "";
    const pPr = pXml.match(/<w:pPr\b[\s\S]*?<\/w:pPr>/)?.[0] || "";
    const hasBottomBorder = /<w:pBdr\b[\s\S]*?<w:bottom\b/.test(pPr);
    const isXmlList = /<w:numPr\b/.test(pXml);
    const maxSz = textPieces.reduce((mx, p) => Math.max(mx, p.sz), 0);
    const nonEmptyTextSpans = textSpans.filter((s) => s.text.trim().length > 0);
    const allBold = nonEmptyTextSpans.length > 0 && nonEmptyTextSpans.every((s) => Boolean(s.bold));

    if (plain) {
      const isCoverDisplayTitle = maxSz >= 50;
      const isTopicBannerVisual =
        (maxSz >= 32 && maxSz < 50 && allBold) ||
        (maxSz >= 28 && allBold && hasBottomBorder && /^(?:TOPIC\s+\d+|APPLIED\s+SECTION|Table\s+of\s+Contents)/i.test(plain)) ||
        (maxSz >= 24 && hasBottomBorder && /^(?:TOPIC\s+\d+\s*:|Appendix\s+[A-Z]:)/i.test(plain)) ||
        (maxSz >= 24 && allBold && /^TOPIC\s+5\s+OF\s+5$/i.test(plain)) ||
        (maxSz >= 24 && /^TOPIC\s+4:\s+PRESENTATION\s+AND\s+REPORT/i.test(plain));

      if (/^Title$/i.test(styleVal) || isCoverDisplayTitle) {
        // Cover page display title — skip
        continue;
      }

      // Skip Word-generated TOC entries and dot-leader TOC lines
      if (/^TOC(?:\s*\d+|Heading)?$/i.test(styleVal) || /(?:\.{4,}|(?:\.\s+){4,})\s*\d{1,4}\s*$/.test(plain)) {
        continue;
      }

      if (isTopicBannerVisual) {
        seenFirstSection = true;
        seenVisualTopicBanner = true;
        rawBlocks.push({ kind: "sectionTitle", level: 1, text: normalizeHeadingText(plain) });
        continue;
      }

      if (/^Heading\s*1$/i.test(styleVal)) {
        seenFirstSection = true;
        const looksLikeTopic = /^(?:TOPIC\s+\d+|Course\s+Overview|Table\s+of\s+Contents|Appendix|Abbreviations|References\s*&|Authoritative\s+References|Module\s+Overview)/i.test(plain);
        if (seenVisualTopicBanner && !looksLikeTopic) {
          rawBlocks.push({ kind: "sectionTitle", level: 2, text: normalizeHeadingText(plain) });
        } else {
          rawBlocks.push({ kind: "sectionTitle", level: 1, text: normalizeHeadingText(plain) });
        }
        continue;
      }

      if (!seenFirstSection) {
        // Capture cover page metadata before the first topic/overview banner
        if (COVER_LINE_RE.test(plain) || EYEBROW_RE.test(plain) || maxSz < 24) {
          if (!/^www\.tvethub\.co\.ke$/i.test(plain) && !/^BrightPath$/i.test(plain) && !EYEBROW_RE.test(plain)) {
            if (/^(?:diploma|craft|certificate|higher\s+diploma)\b/i.test(plain) && !plain.includes("·")) {
              cover.programLabel = cover.programLabel || plain;
            } else if (/^unit\s+/i.test(plain) || plain.includes("·")) {
              cover.unitLabel = cover.unitLabel || plain;
            } else if (plain.toUpperCase() !== (title || "").toUpperCase() && !cover.subtitle) {
              cover.subtitle = plain;
            }
          }
          continue;
        }
      }

      // Skip decorative eyebrow badges ("TOPIC 1", "COURSE OVERVIEW", "END MATTER")
      if (EYEBROW_RE.test(plain) && maxSz <= 19 && allBold) {
        continue;
      }

      const bulletMatch = plain.match(/^(?:[•▪✓◆–◦])\s+/);
      const numberedItemMatch = plain.match(/^(\d+\.)\s{2,}(.+)$/);

      if (/^Heading\s*2$/i.test(styleVal) || (maxSz >= 21 && maxSz < 32 && allBold && hasBottomBorder && !bulletMatch)) {
        rawBlocks.push({ kind: "sectionTitle", level: 2, text: normalizeHeadingText(plain) });
      } else if (
        /^Heading\s*3$/i.test(styleVal) ||
        /^▸\s+/.test(plain) ||
        (maxSz >= 19 && maxSz <= 22 && allBold && /^\d+\.\d+\.\d+\s{2,}/.test(plain))
      ) {
        rawBlocks.push({ kind: "sectionTitle", level: 3, text: normalizeHeadingText(plain.replace(/^▸\s+/, "").trim()) });
      } else if (
        /^Heading\s*[4-6]$/i.test(styleVal) ||
        (allBold && /^\([a-z]{1,2}\)\s{2,}/.test(plain)) ||
        (allBold && maxSz >= 18 && maxSz <= 20 && !hasBottomBorder && !bulletMatch && !numberedItemMatch && plain.length <= 75 && !/[.?!:]$/.test(plain) && !/^(?:Table|Figure)\s+\d+/i.test(plain))
      ) {
        rawBlocks.push({ kind: "sectionTitle", level: 4, text: normalizeHeadingText(plain) });
      } else if (bulletMatch) {
        const cleanedSpans = trimSpansPrefix(textSpans, bulletMatch[0].length);
        rawBlocks.push({ kind: "paragraph", spans: cleanedSpans, isList: true, ordered: false });
      } else if (numberedItemMatch) {
        const leadLen = numberedItemMatch[1].length;
        const restSpans = trimSpansPrefix(textSpans, leadLen);
        rawBlocks.push({ kind: "paragraph", spans: restSpans, isList: true, ordered: true });
      } else {
        const ordered = /^\d+[.)]\s+/.test(plain);
        rawBlocks.push({ kind: "paragraph", spans: textSpans, isList: isXmlList, ordered });
      }
    }

    if (seenFirstSection) {
      for (const img of images) {
        rawBlocks.push({ kind: "image", src: img.src });
      }
    }
  }

  return { rawBlocks, cover };
}

function classifyParagraphBlock(spans: ReaderInlineSpan[]): ReaderBlock {
  const fullText = spans.map((s) => s.text).join("");
  const answerMatch = fullText.match(/^\s*(Suggested\s+Answer|Model\s+Answer|Marking\s+Scheme|Answer|Solution)\s*[:\-–]\s*/i);
  if (answerMatch) {
    const body = trimSpansPrefix(spans, answerMatch[0].length);
    if (body.length > 0) {
      return { kind: "answer", label: answerMatch[1], spans: body };
    }
  }

  const calloutRules: { pattern: RegExp; variant: CalloutVariant }[] = [
    { pattern: /^\s*(Definition|Meaning|Key\s+Term)\s*[:\-–]\s*/i, variant: "definition" },
    { pattern: /^\s*(Key\s+Point|Exam\s+Tip|Clinical\s+Tip|Study\s+Tip|Important\s+Note|Remember|Note)\s*[:\-–]\s*/i, variant: "tip" },
    { pattern: /^\s*(Example|Case\s+Example|Worked\s+Example|Illustration)\s*[:\-–]\s*/i, variant: "example" },
    { pattern: /^\s*(Activity|Learning\s+Activity|Practice\s+Task|Exercise)\s*[:\-–]\s*/i, variant: "activity" },
  ];

  for (const rule of calloutRules) {
    const match = fullText.match(rule.pattern);
    if (match) {
      const body = trimSpansPrefix(spans, match[0].length);
      if (body.length > 0) {
        return { kind: "callout", variant: rule.variant, label: match[1], spans: body };
      }
    }
  }

  return { kind: "paragraph", spans };
}

function estimateSectionReadingMinutes(blocks: ReaderBlock[]): number {
  let words = 0;
  for (const block of blocks) {
    if (block.kind === "heading") {
      words += block.text.split(/\s+/).filter(Boolean).length;
    } else if (block.kind === "paragraph" || block.kind === "callout" || block.kind === "answer") {
      const lineText = block.kind === "callout" && block.lines
        ? block.lines.map((ln) => ln.map((s) => s.text).join("")).join(" ")
        : block.spans.map((s) => s.text).join("");
      words += lineText.split(/\s+/).filter(Boolean).length;
    } else if (block.kind === "objectives") {
      words += [block.lead || "", ...block.items].join(" ").split(/\s+/).filter(Boolean).length;
    } else if (block.kind === "list") {
      words += block.items.map((r) => r.map((s) => s.text).join("")).join(" ").split(/\s+/).filter(Boolean).length;
    } else if (block.kind === "table") {
      words += [...block.headers, ...block.rows.flat()].join(" ").split(/\s+/).filter(Boolean).length;
    }
  }
  return Math.max(1, Math.round(words / 180));
}

const OUTLINE_HEADING_RE =
  /^(?:content\s+outline|topic\s+allocation(?:\s+table)?|syllabus\s+outline|course\s+outline|table\s+of\s+contents)$/i;

function isInlineOutlineTable(block: ReaderBlock): boolean {
  if (block.kind !== "table" || block.headers.length < 2 || block.headers.length > 4) {
    return false;
  }
  const h0 = block.headers[0].replace(/\s+/g, " ").trim().toLowerCase();
  const h1 = block.headers[1].replace(/\s+/g, " ").trim().toLowerCase();
  const isSerialCol = /^(?:s\/?no\.?|no\.?|code|#)$/.test(h0);
  const isTopicCol = /(?:syllabus\s+topic|topic|unit|module|chapter|section)/.test(h1);
  return isSerialCol && isTopicCol;
}

function stripInlineCourseOutlines(inputSections: ReaderSection[]): ReaderSection[] {
  const cleaned: ReaderSection[] = [];
  for (const sec of inputSections) {
    if (OUTLINE_HEADING_RE.test(sec.title.trim())) {
      continue;
    }

    const nextBlocks: ReaderBlock[] = [];
    for (let i = 0; i < sec.blocks.length; i += 1) {
      const blk = sec.blocks[i];
      if (blk.kind === "heading" && OUTLINE_HEADING_RE.test(blk.text.trim())) {
        const following = sec.blocks[i + 1];
        if (following && (following.kind === "table" || following.kind === "list")) {
          i += 1;
        }
        continue;
      }
      if (isInlineOutlineTable(blk)) {
        continue;
      }
      nextBlocks.push(blk);
    }

    if (nextBlocks.length > 0) {
      cleaned.push({ ...sec, blocks: nextBlocks });
    }
  }
  return cleaned;
}

export function parseDocxToStructuredReader(
  buffer: Buffer,
  title: string
): StructuredStudyDocument {
  const { rawBlocks, cover } = extractDocxRawBlocks(buffer, title);
  const hasH1 = rawBlocks.some((b) => b.kind === "sectionTitle" && b.level === 1);
  const splitLevel: 1 | 2 = hasH1 ? 1 : 2;

  const rawSections: ReaderSection[] = [];
  let current: ReaderSection = {
    id: "section-0",
    index: 0,
    title: "Overview",
    blocks: [],
  };

  const pushParagraphOrList = (block: Extract<RawDocBlock, { kind: "paragraph" }>) => {
    if (block.isList) {
      const last = current.blocks[current.blocks.length - 1];
      if (last && last.kind === "list" && last.ordered === block.ordered) {
        last.items.push(block.spans);
      } else {
        current.blocks.push({
          kind: "list",
          ordered: block.ordered,
          items: [block.spans],
        });
      }
      return;
    }
    current.blocks.push(classifyParagraphBlock(block.spans));
  };

  for (let bIdx = 0; bIdx < rawBlocks.length; bIdx += 1) {
    const block = rawBlocks[bIdx];
    if (block.kind === "sectionTitle") {
      if (block.level === splitLevel) {
        if (current.blocks.length > 0) {
          rawSections.push(current);
        }
        const nextIndex = rawSections.length;
        current = {
          id: `section-${nextIndex}`,
          index: nextIndex,
          title: block.text,
          blocks: [],
        };
      } else {
        const headingLevel: 2 | 3 | 4 = block.level <= 2 ? 2 : block.level === 3 ? 3 : 4;
        current.blocks.push({ kind: "heading", level: headingLevel, text: block.text });
      }
      continue;
    }

    if (block.kind === "table") {
      current.blocks.push({ kind: "table", headers: block.headers, rows: block.rows });
    } else if (block.kind === "objectives") {
      current.blocks.push({
        kind: "objectives",
        label: block.label,
        lead: block.lead,
        items: block.items,
        ordered: block.ordered,
      });
    } else if (block.kind === "callout") {
      current.blocks.push({
        kind: "callout",
        variant: block.variant,
        label: block.label,
        spans: block.spans,
        lines: block.lines,
      });
    } else if (block.kind === "image") {
      let captionAlt = "Diagram";
      const nextRaw = rawBlocks[bIdx + 1];
      if (nextRaw && nextRaw.kind === "paragraph") {
        const nextText = spansPlainText(nextRaw.spans);
        if (/^Figure\s+\d+(?:\.\d+)?\s*[:.\-–]/i.test(nextText)) {
          captionAlt = nextText;
          bIdx += 1;
        }
      }
      current.blocks.push({ kind: "image", src: block.src, alt: captionAlt });
    } else if (block.kind === "paragraph") {
      pushParagraphOrList(block);
    }
  }

  if (current.blocks.length > 0) {
    rawSections.push(current);
  }

  const sections = stripInlineCourseOutlines(rawSections);

  if (sections.length === 0) {
    sections.push({
      id: "section-0",
      index: 0,
      title: title || "Study Resource",
      blocks: [{ kind: "paragraph", spans: [{ text: "No readable text found in this document." }] }],
      readingMinutes: 1,
    });
  } else {
    sections.forEach((sec, idx) => {
      sec.index = idx;
      sec.id = `section-${idx}`;
      sec.readingMinutes = estimateSectionReadingMinutes(sec.blocks);
    });
  }

  return {
    title: title || "Study Resource",
    cover,
    sections,
    totalSections: sections.length,
  };
}

/** Server-side truncated sample for previewing DOCX resources safely before payment. */
export function parseDocxToSampleReader(
  buffer: Buffer,
  title: string,
  unlockedTopicCount = 2
): StructuredStudyDocument {
  const full = parseDocxToStructuredReader(buffer, title);
  if (full.sections.length === 1) {
    const only = full.sections[0];
    const limit = Math.min(8, Math.max(4, Math.ceil(only.blocks.length * 0.3)));
    const isTruncated = only.blocks.length > limit;
    return {
      title: full.title,
      cover: full.cover,
      sampleMode: true,
      totalSections: 1,
      sections: [
        {
          ...only,
          blocks: only.blocks.slice(0, limit),
          locked: false,
        },
        ...(isTruncated
          ? [
              {
                id: "section-1",
                index: 1,
                title: "Full Notes & Remaining Content",
                blocks: [],
                locked: true,
              },
            ]
          : []),
      ],
    };
  }

  const maxUnlocked = Math.min(unlockedTopicCount, Math.max(1, full.sections.length - 1));
  return {
    title: full.title,
    cover: full.cover,
    sampleMode: true,
    totalSections: full.sections.length,
    sections: full.sections.map((sec, idx) =>
      idx < maxUnlocked
        ? { ...sec, locked: false }
        : {
            id: sec.id,
            index: sec.index,
            title: sec.title,
            readingMinutes: sec.readingMinutes,
            blocks: [],
            locked: true,
          }
    ),
  };
}

function renderSpansHtml(spans: ReaderInlineSpan[]): string {
  return spans
    .map((span) => {
      let out = escapeHtml(span.text).replace(/\n/g, "<br />");
      if (span.bold) out = `<strong>${out}</strong>`;
      if (span.italic) out = `<em>${out}</em>`;
      return out;
    })
    .join("");
}

export function renderDocxBufferToProtectedHtml(buffer: Buffer, title: string): string {
  const doc = parseDocxToStructuredReader(buffer, title);
  const bodyHtml = doc.sections
    .map((sec) => {
      const blocksHtml = sec.blocks
        .map((block) => {
          if (block.kind === "heading") {
            return `<h${block.level}>${escapeHtml(block.text)}</h${block.level}>`;
          }
          if (block.kind === "paragraph") {
            return `<p>${renderSpansHtml(block.spans)}</p>`;
          }
          if (block.kind === "objectives") {
            const listTag = block.ordered ? "ol" : "ul";
            const leadHtml = block.lead ? `<p>${escapeHtml(block.lead)}</p>` : "";
            const itemsHtml = block.items.length
              ? `<${listTag}>${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</${listTag}>`
              : "";
            return `<div class="callout"><strong>${escapeHtml(block.label)}:</strong>${leadHtml}${itemsHtml}</div>`;
          }
          if (block.kind === "callout") {
            const body = block.lines
              ? block.lines.map((ln) => `<p>${renderSpansHtml(ln)}</p>`).join("")
              : `<p>${renderSpansHtml(block.spans)}</p>`;
            return `<div class="callout"><strong>${escapeHtml(block.label)}:</strong>${body}</div>`;
          }
          if (block.kind === "answer") {
            return `<p><strong>${escapeHtml(block.label)}:</strong> ${renderSpansHtml(block.spans)}</p>`;
          }
          if (block.kind === "list") {
            const tag = block.ordered ? "ol" : "ul";
            return `<${tag}>${block.items.map((item) => `<li>${renderSpansHtml(item)}</li>`).join("")}</${tag}>`;
          }
          if (block.kind === "image") {
            return `<figure class="doc-figure"><img src="${block.src}" alt="${escapeHtml(block.alt)}" loading="lazy" /></figure>`;
          }
          const head = `<thead><tr>${block.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>`;
          const body = block.rows.length
            ? `<tbody>${block.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c).replace(/\n/g, "<br />") || "&nbsp;"}</td>`).join("")}</tr>`).join("")}</tbody>`
            : "";
          return `<div class="table-wrap"><table>${head}${body}</table></div>`;
        })
        .join("\n");
      return `<section><h2>${escapeHtml(sec.title)}</h2>${blocksHtml}</section>`;
    })
    .join("\n");

  const safeTitle = escapeHtml(doc.title);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    * { box-sizing: border-box; }
    :root {
      color-scheme: light dark;
      --doc-bg: light-dark(#f8fafc, #0d1118);
      --doc-sheet: light-dark(#ffffff, #131822);
      --doc-text: light-dark(#1e293b, #e5ecf6);
      --doc-h1: light-dark(#0f172a, #f8fafc);
      --doc-h2: light-dark(#092b68, #93c5fd);
      --doc-border: light-dark(#e2e8f0, #253042);
      --doc-surface-muted: light-dark(#f1f5f9, #1b2230);
    }
    html, body { margin: 0; padding: 0; background: var(--doc-bg); color: var(--doc-text); font-family: "Lexend", "Geist", ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.72; user-select: none; -webkit-user-select: none; }
    .doc-shell { max-width: 80rem; margin: 0 auto; padding: 24px clamp(16px, 3vw, 32px) 56px; background: var(--doc-sheet); min-height: 100vh; border-left: 1px solid var(--doc-border); border-right: 1px solid var(--doc-border); }
    h1 { font-size: 1.4rem; color: var(--doc-h1); margin: 0 0 16px; font-weight: 600; border-bottom: 2px solid var(--doc-border); padding-bottom: 10px; text-wrap: balance; }
    h2 { font-size: 1.15rem; color: var(--doc-h2); margin: 26px 0 10px; font-weight: 600; border-bottom: 1px solid var(--doc-border); padding-bottom: 5px; text-wrap: balance; }
    h3 { font-size: 1.0rem; color: var(--doc-h1); margin: 18px 0 6px; font-weight: 600; text-wrap: balance; }
    h4 { font-size: 0.92rem; color: var(--doc-text); margin: 14px 0 4px; font-weight: 600; }
    p { margin: 0 0 12px; font-size: 0.95rem; text-wrap: pretty; }
    ul, ol { margin: 0 0 14px; padding-left: 22px; font-size: 0.95rem; }
    li { margin-bottom: 6px; text-wrap: pretty; }
    .callout { margin: 16px 0; padding: 12px 14px; border-left: 4px solid var(--doc-h2); background: var(--doc-surface-muted); border-radius: 8px; }
    .table-wrap { overflow-x: auto; margin: 16px 0; border: 1px solid var(--doc-border); border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.85rem; font-variant-numeric: tabular-nums; }
    th, td { border-bottom: 1px solid var(--doc-border); border-right: 1px solid var(--doc-border); padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: var(--doc-surface-muted); color: var(--doc-h1); font-weight: 600; }
    .doc-figure { margin: 16px 0; text-align: center; }
    .doc-figure img { max-width: 100%; height: auto; border: 1px solid var(--doc-border); border-radius: 10px; background: #ffffff; padding: 6px; pointer-events: none; }
    @media print { body { display: none !important; } }
  </style>
  <script>
    document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    document.addEventListener("copy", function (e) { e.preventDefault(); });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && ["c", "s", "p", "a"].includes(e.key.toLowerCase())) e.preventDefault();
    });
  </script>
</head>
<body>
  <main class="doc-shell">
    <h1>${safeTitle}</h1>
    ${bodyHtml}
  </main>
</body>
</html>`;
}
