import type { ResearchSourceOrigin, ResearchSourceScope, ResearchSourceStatus } from "@/types/database";

export const STUDENT_RESEARCH_PDF_LIMIT_BYTES = 8 * 1024 * 1024;
export const FACULTY_RESEARCH_PDF_LIMIT_BYTES = 20 * 1024 * 1024;
export const RESEARCH_SOURCE_MAX_PAGES = 300;
export const STUDENT_RESEARCH_TOTAL_LIMIT_BYTES = 50 * 1024 * 1024;
export const RESEARCH_SOURCE_BUCKET = "research-sources";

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

export function validateResearchPdf(file: { name?: string; type?: string; size?: number; buffer: Buffer }, origin: ResearchSourceOrigin) {
  const maxBytes = maxResearchPdfBytes(origin);
  const fileName = (file.name || "reference.pdf").trim();
  const type = (file.type || "").toLowerCase();

  if (!fileName.toLowerCase().endsWith(".pdf") || (type && type !== "application/pdf")) {
    throw new Error("Only PDF reference files are supported.");
  }
  if (!file.buffer.length || file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error("This file is not a valid PDF.");
  }
  if (file.buffer.byteLength > maxBytes) {
    throw new Error(`This PDF exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB ${origin} upload limit.`);
  }

  const pageCount = countPdfPages(file.buffer);
  if (pageCount > RESEARCH_SOURCE_MAX_PAGES) {
    throw new Error(`This PDF has more than ${RESEARCH_SOURCE_MAX_PAGES} pages. Upload a focused reference instead.`);
  }
  if (/\/Encrypt\b/.test(file.buffer.subarray(0, Math.min(file.buffer.length, 2_000_000)).toString("latin1"))) {
    throw new Error("Password-protected PDFs are not supported. Upload an unlocked copy.");
  }
  return { fileName, sizeBytes: file.buffer.byteLength, pageCount: pageCount || null };
}

function countPdfPages(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page\b/g);
  return matches?.length || 0;
}

export function chunkResearchText(text: string, maxCharacters = 2_400): ResearchSourceChunkDraft[] {
  const normalized = text
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!normalized) return [];

  const paragraphs = normalized.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const chunks: ResearchSourceChunkDraft[] = [];
  let current = "";
  for (const paragraph of paragraphs) {
    if (current && current.length + paragraph.length + 2 > maxCharacters) {
      chunks.push({ chunkIndex: chunks.length, pageNumber: inferPageNumber(current), content: current });
      current = "";
    }
    current = current ? `${current}\n\n${paragraph}` : paragraph;
  }
  if (current) chunks.push({ chunkIndex: chunks.length, pageNumber: inferPageNumber(current), content: current });
  return chunks;
}

function inferPageNumber(text: string): number | null {
  const match = text.match(/\[page\s+(\d+)\]/i) || text.match(/\bpage\s+(\d+)\b/i);
  const page = match ? Number(match[1]) : NaN;
  return Number.isInteger(page) && page > 0 ? page : null;
}

export function rankResearchChunks<T extends { content: string }>(chunks: T[], query: string, limit = 8): T[] {
  const terms = Array.from(new Set(
    query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((term) => term.length > 2)
  ));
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
