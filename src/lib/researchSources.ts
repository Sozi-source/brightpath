import type { ResearchSourceOrigin, ResearchSourceScope, ResearchSourceStatus } from "@/types/database";

export const STUDENT_RESEARCH_PDF_LIMIT_BYTES = 8 * 1024 * 1024;
export const FACULTY_RESEARCH_PDF_LIMIT_BYTES = 20 * 1024 * 1024;
export const RESEARCH_SOURCE_MAX_PAGES = 1000;
export const STUDENT_RESEARCH_TOTAL_LIMIT_BYTES = 50 * 1024 * 1024;
export const RESEARCH_SOURCE_BUCKET = "research-sources";
export const RESEARCH_SOURCE_OCR_MAX_BYTES = 14 * 1024 * 1024;
export const RESEARCH_SOURCE_MAX_TEXT_CHARS = 2_500_000;
export const RESEARCH_SOURCE_LIST_COLUMNS =
  "id, workspace_id, institution_id, uploaded_by, reviewed_by, scope, origin, status, extraction_status, title, file_name, storage_path, mime_type, size_bytes, page_count, extraction_error, review_note, reviewed_at, created_at, updated_at";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidResearchSourceId(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function buildResearchStoragePath(
  scope: ResearchSourceScope,
  workspaceId: string | null,
  sourceId: string
): string {
  return `${scope}/${scope === "workspace" && workspaceId ? workspaceId : "institution"}/${sourceId}.pdf`;
}

export interface ResearchSourceChunkDraft {
  chunkIndex: number;
  pageNumber: number | null;
  content: string;
}

export function maxResearchPdfBytes(origin: ResearchSourceOrigin): number {
  return origin === "student" ? STUDENT_RESEARCH_PDF_LIMIT_BYTES : FACULTY_RESEARCH_PDF_LIMIT_BYTES;
}

export function formatResearchSourceStatus(status: ResearchSourceStatus): string {
  return status === "verified" ? "Verified" : status === "rejected" ? "Rejected" : "Needs review";
}

export function validateResearchPdfMetadata(
  file: { name?: string; type?: string; sizeBytes: number; pageCount?: number | null },
  origin: ResearchSourceOrigin
) {
  const maxBytes = maxResearchPdfBytes(origin);
  const fileName = (file.name || "reference.pdf").trim().slice(0, 240);
  const type = (file.type || "").toLowerCase();

  if (!fileName.toLowerCase().endsWith(".pdf") || (type && type !== "application/pdf")) {
    throw new Error("Only PDF reference files are supported.");
  }
  if (!Number.isFinite(file.sizeBytes) || file.sizeBytes <= 0) {
    throw new Error("This file is empty.");
  }
  if (file.sizeBytes > maxBytes) {
    throw new Error(`This PDF exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB ${origin} upload limit.`);
  }
  const normalizedPageCount =
    typeof file.pageCount === "number" && Number.isInteger(file.pageCount) && file.pageCount > 0
      ? file.pageCount
      : null;
  if (normalizedPageCount && normalizedPageCount > RESEARCH_SOURCE_MAX_PAGES) {
    throw new Error(`This PDF has more than ${RESEARCH_SOURCE_MAX_PAGES} pages. Upload a focused reference instead.`);
  }
  return { fileName, sizeBytes: Math.floor(file.sizeBytes), pageCount: normalizedPageCount };
}

export function validateResearchPdf(file: { name?: string; type?: string; size?: number; buffer: Buffer }, origin: ResearchSourceOrigin) {
  if (!file.buffer.length || file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error("This file is not a valid PDF.");
  }
  const meta = validateResearchPdfMetadata(
    { name: file.name, type: file.type, sizeBytes: file.buffer.byteLength },
    origin
  );

  const pageCount = countPdfPages(file.buffer);
  if (pageCount > RESEARCH_SOURCE_MAX_PAGES) {
    throw new Error(`This PDF has more than ${RESEARCH_SOURCE_MAX_PAGES} pages. Upload a focused reference instead.`);
  }
  if (/\/Encrypt\b/.test(file.buffer.subarray(0, Math.min(file.buffer.length, 2_000_000)).toString("latin1"))) {
    throw new Error("Password-protected PDFs are not supported. Upload an unlocked copy.");
  }
  return { ...meta, pageCount: pageCount || null };
}

function countPdfPages(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page\b/g);
  return matches?.length || 0;
}

function splitLongText(text: string, maxCharacters: number): string[] {
  if (text.length <= maxCharacters) return [text];
  const parts: string[] = [];
  let remaining = text;
  while (remaining.length > maxCharacters) {
    let cut = remaining.lastIndexOf(". ", maxCharacters);
    if (cut < maxCharacters * 0.5) cut = remaining.lastIndexOf(" ", maxCharacters);
    if (cut < maxCharacters * 0.3) cut = maxCharacters;
    parts.push(remaining.slice(0, cut + 1).trim());
    remaining = remaining.slice(cut + 1).trim();
  }
  if (remaining) parts.push(remaining);
  return parts;
}

export function chunkResearchText(text: string, maxCharacters = 2_400): ResearchSourceChunkDraft[] {
  const normalized = text
    .slice(0, RESEARCH_SOURCE_MAX_TEXT_CHARS)
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!normalized) return [];

  const rawParagraphs = normalized.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const paragraphs = rawParagraphs.flatMap((part) => splitLongText(part, maxCharacters));
  const chunks: ResearchSourceChunkDraft[] = [];
  let current = "";
  let currentPage: number | null = null;
  let activePage: number | null = null;

  for (const paragraph of paragraphs) {
    const paragraphPage = inferPageNumber(paragraph);
    if (paragraphPage) activePage = paragraphPage;

    if (current && current.length + paragraph.length + 2 > maxCharacters) {
      chunks.push({
        chunkIndex: chunks.length,
        pageNumber: inferPageNumber(current) ?? currentPage,
        content: current,
      });
      current = "";
      currentPage = activePage;
    }

    if (!current) currentPage = paragraphPage ?? activePage;
    current = current ? `${current}\n\n${paragraph}` : paragraph;
  }

  if (current) {
    chunks.push({
      chunkIndex: chunks.length,
      pageNumber: inferPageNumber(current) ?? currentPage,
      content: current,
    });
  }
  return chunks;
}

function inferPageNumber(text: string): number | null {
  const match = text.match(/\[page\s+(\d+)\]/i);
  const page = match ? Number(match[1]) : NaN;
  return Number.isInteger(page) && page > 0 ? page : null;
}

const RESEARCH_STOP_WORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "all", "can", "had", "her", "was", "one", "our", "out",
  "has", "have", "from", "that", "this", "with", "they", "been", "what", "when", "where", "which", "while",
  "who", "whom", "why", "how", "does", "did", "will", "would", "could", "should", "into", "about", "there",
  "their", "them", "then", "than", "also", "more", "some", "such", "only", "over", "after", "before", "between",
  "under", "above", "being", "were", "your", "according", "report", "source", "pdf", "page", "pages",
]);

export function extractResearchQueryTerms(query: string, maxTerms = 12): string[] {
  const tokens = Array.from(new Set(
    query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((term) => term.length > 2)
  ));
  const meaningful = tokens.filter((term) => !RESEARCH_STOP_WORDS.has(term));
  return (meaningful.length ? meaningful : tokens).slice(0, maxTerms);
}

export function rankResearchChunks<T extends { content: string }>(chunks: T[], query: string, limit = 8): T[] {
  const terms = extractResearchQueryTerms(query, 32);
  if (!terms.length) return chunks.slice(0, limit);
  return chunks
    .map((chunk) => {
      const haystack = chunk.content.toLowerCase();
      const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
      return { chunk, score };
    })
    .sort((a, b) => b.score - a.score)
    .filter((item) => item.score > 0)
    .slice(0, limit)
    .map((item) => item.chunk);
}

export function sourceScopeLabel(scope: ResearchSourceScope): string {
  return scope === "global" ? "Institution library" : "Workspace source";
}
