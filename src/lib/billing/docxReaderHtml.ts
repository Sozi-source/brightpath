import PizZip from "pizzip";

export interface ReaderInlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export type CalloutVariant = "definition" | "tip" | "example" | "activity";

export type ReaderBlock =
  | { kind: "heading"; level: 2 | 3 | 4; text: string }
  | { kind: "paragraph"; spans: ReaderInlineSpan[] }
  | { kind: "callout"; variant: CalloutVariant; label: string; spans: ReaderInlineSpan[] }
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
  | { kind: "text"; span: ReaderInlineSpan }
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

  pieces.push({
    kind: "text",
    span: { text, ...(bold ? { bold: true } : {}), ...(italic ? { italic: true } : {}) },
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

function parseTableBlock(tblXml: string, relMap: Map<string, string>): ReaderBlock | null {
  const rows = tblXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
  if (rows.length === 0) return null;

  const parsedRows = rows.map((rowXml) => {
    const cells = rowXml.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
    return cells.map((cellXml) => {
      const paras = cellXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
      return paras
        .map((p) => {
          const runs = p.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
          const spans = runs
            .flatMap((r) => extractRunPieces(r, relMap))
            .filter((x): x is { kind: "text"; span: ReaderInlineSpan } => x.kind === "text")
            .map((x) => x.span);
          return spansPlainText(spans);
        })
        .filter(Boolean)
        .join("\n");
    });
  });

  const nonEmpty = parsedRows.filter((r) => r.some((c) => c.trim().length > 0));
  if (nonEmpty.length === 0) return null;

  const colCount = Math.max(...nonEmpty.map((r) => r.length), 1);
  const normalize = (row: string[]) => Array.from({ length: colCount }, (_, i) => row[i] || "");
  return {
    kind: "table",
    headers: normalize(nonEmpty[0]),
    rows: nonEmpty.slice(1).map(normalize),
  };
}

type RawDocBlock =
  | { kind: "sectionTitle"; level: 1 | 2 | 3 | 4; text: string }
  | { kind: "paragraph"; spans: ReaderInlineSpan[]; isList: boolean; ordered: boolean }
  | { kind: "image"; src: string }
  | { kind: "table"; headers: string[]; rows: string[][] };

function extractDocxRawBlocks(buffer: Buffer): RawDocBlock[] {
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
  let cursor = 0;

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

      const tbl = parseTableBlock(tblXml, relMap);
      if (tbl && tbl.kind === "table") {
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
    const textSpans = mergeAdjacentSpans(
      pieces.filter((p): p is { kind: "text"; span: ReaderInlineSpan } => p.kind === "text").map((p) => p.span)
    );
    const plain = spansPlainText(textSpans);

    const styleVal = pXml.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/)?.[1] || "";
    const isList = /<w:numPr\b/.test(pXml);

    if (plain) {
      if (/^Title$/i.test(styleVal)) {
        // Document title shown in header; skip duplicate title line unless no other headings
      } else if (/^Heading\s*1$/i.test(styleVal)) {
        rawBlocks.push({ kind: "sectionTitle", level: 1, text: plain });
      } else if (/^Heading\s*2$/i.test(styleVal)) {
        rawBlocks.push({ kind: "sectionTitle", level: 2, text: plain });
      } else if (/^Heading\s*3$/i.test(styleVal)) {
        rawBlocks.push({ kind: "sectionTitle", level: 3, text: plain });
      } else if (/^Heading\s*[4-6]$/i.test(styleVal)) {
        rawBlocks.push({ kind: "sectionTitle", level: 4, text: plain });
      } else {
        const ordered = /^\d+[.)]\s+/.test(plain);
        rawBlocks.push({ kind: "paragraph", spans: textSpans, isList, ordered });
      }
    }

    for (const img of images) {
      rawBlocks.push({ kind: "image", src: img.src });
    }
  }

  return rawBlocks;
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
      words += block.spans.map((s) => s.text).join("").split(/\s+/).filter(Boolean).length;
    } else if (block.kind === "list") {
      words += block.items.map((r) => r.map((s) => s.text).join("")).join(" ").split(/\s+/).filter(Boolean).length;
    } else if (block.kind === "table") {
      words += [...block.headers, ...block.rows.flat()].join(" ").split(/\s+/).filter(Boolean).length;
    }
  }
  return Math.max(1, Math.round(words / 180));
}

export function parseDocxToStructuredReader(
  buffer: Buffer,
  title: string
): StructuredStudyDocument {
  const rawBlocks = extractDocxRawBlocks(buffer);
  const hasH1 = rawBlocks.some((b) => b.kind === "sectionTitle" && b.level === 1);
  const splitLevel: 1 | 2 = hasH1 ? 1 : 2;

  const sections: ReaderSection[] = [];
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

  for (const block of rawBlocks) {
    if (block.kind === "sectionTitle") {
      if (block.level === splitLevel) {
        if (current.blocks.length > 0 || sections.length > 0) {
          if (current.blocks.length > 0) sections.push(current);
        }
        const nextIndex = sections.length;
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
    } else if (block.kind === "image") {
      current.blocks.push({ kind: "image", src: block.src, alt: "Diagram" });
    } else if (block.kind === "paragraph") {
      pushParagraphOrList(block);
    }
  }

  if (current.blocks.length > 0) {
    sections.push(current);
  }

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
          if (block.kind === "list") {
            const tag = block.ordered ? "ol" : "ul";
            return `<${tag}>${block.items.map((item) => `<li>${renderSpansHtml(item)}</li>`).join("")}</${tag}>`;
          }
          if (block.kind === "callout") {
            return `<p><strong>${escapeHtml(block.label)}:</strong> ${renderSpansHtml(block.spans)}</p>`;
          }
          if (block.kind === "answer") {
            return `<p><strong>${escapeHtml(block.label)}:</strong> ${renderSpansHtml(block.spans)}</p>`;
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
    html, body { margin: 0; padding: 0; background: #f8fafc; color: #1e293b; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.65; user-select: none; -webkit-user-select: none; }
    .doc-shell { max-width: 820px; margin: 0 auto; padding: 20px 18px 48px; background: #ffffff; min-height: 100vh; border-left: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; }
    h1 { font-size: 1.35rem; color: #0f172a; margin: 0 0 14px; font-weight: 600; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
    h2 { font-size: 1.12rem; color: #092b68; margin: 22px 0 8px; font-weight: 600; border-bottom: 1px solid #f1f5f9; padding-bottom: 4px; }
    h3 { font-size: 0.98rem; color: #0f172a; margin: 16px 0 6px; font-weight: 600; }
    h4 { font-size: 0.9rem; color: #334155; margin: 12px 0 4px; font-weight: 600; }
    p { margin: 0 0 10px; font-size: 0.9rem; }
    ul, ol { margin: 6px 0 12px 20px; padding: 0; font-size: 0.9rem; }
    li { margin-bottom: 4px; }
    .doc-figure { margin: 14px 0; text-align: center; }
    .doc-figure img { max-width: 100%; height: auto; border-radius: 8px; border: 1px solid #e2e8f0; pointer-events: none; }
    .table-wrap { overflow-x: auto; margin: 14px 0; border: 1px solid #e2e8f0; border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    th, td { border-bottom: 1px solid #e2e8f0; border-right: 1px solid #f1f5f9; padding: 7px 10px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; font-weight: 600; color: #0f172a; }
    @media print { body { display: none !important; } }
  </style>
</head>
<body oncontextmenu="return false" ondragstart="return false" oncopy="return false">
  <main class="doc-shell">
    <h1>${safeTitle}</h1>
    ${bodyHtml}
  </main>
</body>
</html>`;
}
