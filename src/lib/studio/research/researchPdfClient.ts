import {
  maxResearchPdfBytes,
  RESEARCH_SOURCE_MAX_PAGES,
  RESEARCH_SOURCE_MAX_TEXT_CHARS,
} from "@/lib/studio/research/researchSources";
import type { ResearchSourceOrigin } from "@/types/database";

export interface ClientPdfExtractionResult {
  fileName: string;
  sizeBytes: number;
  pageCount: number | null;
  extractedText: string;
  hasText: boolean;
  clientError?: string;
}

const MIN_READABLE_TEXT_CHARS = 40;

function extractPageText(items: Array<{ str?: string; hasEOL?: boolean; transform?: number[] }>): string {
  const lines: string[] = [];
  let lineParts: string[] = [];
  let lastY: number | null = null;

  const flushLine = () => {
    const joined = lineParts.join(" ").replace(/\s+/g, " ").trim();
    if (joined) lines.push(joined);
    lineParts = [];
  };

  for (const item of items) {
    if (typeof item.str !== "string") continue;
    const text = item.str;
    const y = Array.isArray(item.transform) && typeof item.transform[5] === "number" ? item.transform[5] : null;

    if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
      flushLine();
      if (Math.abs(y - lastY) > 18) lines.push("");
    }

    if (text.trim()) {
      lineParts.push(text.trim());
    }
    if (item.hasEOL) {
      flushLine();
      lastY = null;
    } else if (y !== null) {
      lastY = y;
    }
  }
  flushLine();

  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

async function extractTextFromPdfBuffer(
  buffer: ArrayBuffer,
  onProgress?: (label: string) => void
): Promise<{ pageCount: number | null; extractedText: string; hasText: boolean; clientError?: string }> {
  let pdfDocument: {
    numPages: number;
    getPage: (pageNum: number) => Promise<{
      getTextContent: () => Promise<{ items: unknown[] }>;
      cleanup: () => void;
    }>;
    destroy: () => Promise<void>;
  } | null = null;

  try {
    const data = new Uint8Array(buffer);
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

    const loadingTask = pdfjs.getDocument({ data, verbosity: 0 });
    pdfDocument = await loadingTask.promise;

    const pageCount = pdfDocument.numPages || null;
    if (pageCount && pageCount > RESEARCH_SOURCE_MAX_PAGES) {
      throw new Error(`This PDF has more than ${RESEARCH_SOURCE_MAX_PAGES} pages. Upload a focused reference instead.`);
    }

    const pages: string[] = [];
    let totalChars = 0;

    if (pageCount) {
      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
        if (pageNumber === 1 || pageNumber % 10 === 0 || pageNumber === pageCount) {
          onProgress?.(`Reading page ${pageNumber} of ${pageCount}...`);
        }
        const page = await pdfDocument.getPage(pageNumber);
        const content = await page.getTextContent();
        const pageText = extractPageText(
          content.items as Array<{ str?: string; hasEOL?: boolean; transform?: number[] }>
        );
        page.cleanup();
        if (pageText) {
          const entry = `[page ${pageNumber}]\n${pageText}`;
          pages.push(entry);
          totalChars += entry.length + 2;
          if (totalChars >= RESEARCH_SOURCE_MAX_TEXT_CHARS) break;
        }
      }
    }

    const extractedText = pages.join("\n\n").slice(0, RESEARCH_SOURCE_MAX_TEXT_CHARS).trim();
    const plainChars = extractedText.replace(/\[page\s+\d+\]/gi, "").trim().length;

    return {
      pageCount,
      extractedText: plainChars >= MIN_READABLE_TEXT_CHARS ? extractedText : "",
      hasText: plainChars >= MIN_READABLE_TEXT_CHARS,
    };
  } catch (error) {
    const err = error as { name?: string; message?: string };
    if (err?.name === "PasswordException") {
      throw new Error("Password-protected PDFs are not supported. Upload an unlocked copy.");
    }
    if (err?.message?.includes(`more than ${RESEARCH_SOURCE_MAX_PAGES} pages`)) {
      throw error;
    }
    return {
      pageCount: null,
      extractedText: "",
      hasText: false,
      clientError: err?.message ? err.message.slice(0, 240) : "Local PDF reader failed.",
    };
  } finally {
    if (pdfDocument) {
      await pdfDocument.destroy().catch(() => {});
    }
  }
}

/**
 * Validates a PDF locally and extracts embedded text via pdfjs-dist so normal
 * digital PDFs upload immediately without waiting on server-side AI OCR.
 */
export async function inspectAndExtractPdfClient(
  file: File,
  origin: ResearchSourceOrigin,
  onProgress?: (label: string) => void
): Promise<ClientPdfExtractionResult> {
  const fileName = (file.name || "reference.pdf").trim().slice(0, 240);
  const type = (file.type || "").toLowerCase();
  const maxBytes = maxResearchPdfBytes(origin);

  if (!fileName.toLowerCase().endsWith(".pdf") || (type && type !== "application/pdf")) {
    throw new Error("Only PDF reference files are supported.");
  }
  if (file.size <= 0) {
    throw new Error("This file is empty.");
  }
  if (file.size > maxBytes) {
    throw new Error(`This PDF exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB ${origin} upload limit.`);
  }

  const headerText = new TextDecoder("ascii").decode(await file.slice(0, 5).arrayBuffer());
  if (headerText !== "%PDF-") {
    throw new Error("This file is not a valid PDF.");
  }

  onProgress?.("Reading PDF...");
  const buffer = await file.arrayBuffer();
  const result = await extractTextFromPdfBuffer(buffer, onProgress);
  return {
    fileName,
    sizeBytes: file.size,
    ...result,
  };
}

/**
 * Downloads an already-stored source PDF over same-origin streaming and extracts
 * embedded text locally with pdfjs-dist (used by Retry/Extract before trying OCR).
 */
export async function extractStoredSourcePdfClient(
  sourceId: string,
  onProgress?: (label: string) => void
): Promise<{ pageCount: number | null; extractedText: string; hasText: boolean; clientError?: string }> {
  onProgress?.("Loading PDF...");
  const response = await fetch(`/api/research/sources/${sourceId}?stream=1`, {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) {
    let reason = "Could not load stored PDF.";
    try {
      const body = await response.json();
      if (body?.error) reason = body.error;
    } catch {
      // keep default
    }
    throw new Error(reason);
  }
  const buffer = await response.arrayBuffer();
  onProgress?.("Reading PDF...");
  return extractTextFromPdfBuffer(buffer, onProgress);
}
