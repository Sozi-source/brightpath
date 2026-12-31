import { createAdminClient } from "@/lib/supabase/admin";
import {
  parseDocxToSampleReader,
  parseDocxToStructuredReader,
  type StructuredStudyDocument,
} from "./docxReaderHtml";

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 28;

interface CachedStudyEntry {
  doc: StructuredStudyDocument;
  expiresAt: number;
}

const globalForDocCache = globalThis as typeof globalThis & {
  __bpStudyDocCache?: Map<string, CachedStudyEntry>;
  __bpStudyDocInFlight?: Map<string, Promise<StructuredStudyDocument | null>>;
};

function getCache(): Map<string, CachedStudyEntry> {
  if (!globalForDocCache.__bpStudyDocCache) {
    globalForDocCache.__bpStudyDocCache = new Map();
  }
  return globalForDocCache.__bpStudyDocCache;
}

function getInFlight(): Map<string, Promise<StructuredStudyDocument | null>> {
  if (!globalForDocCache.__bpStudyDocInFlight) {
    globalForDocCache.__bpStudyDocInFlight = new Map();
  }
  return globalForDocCache.__bpStudyDocInFlight;
}

/**
 * Loads, parses, and caches a `.docx` study document in server memory (with
 * concurrent-request deduplication) so repeated or concurrent opens avoid
 * re-downloading from Storage and re-running PizZip XML parsing.
 */
export async function loadCachedDocxStudyDocument(params: {
  filePath: string;
  title: string;
  sampleTopicLimit?: number;
}): Promise<StructuredStudyDocument | null> {
  const modeKey = params.sampleTopicLimit ? `sample:${params.sampleTopicLimit}` : "full";
  const cacheKey = `${params.filePath}::${params.title}::${modeKey}::v2`;
  const now = Date.now();
  const cache = getCache();

  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > now) {
    // Refresh LRU order
    cache.delete(cacheKey);
    cache.set(cacheKey, hit);
    return hit.doc;
  }
  if (hit) {
    cache.delete(cacheKey);
  }

  const inFlight = getInFlight();
  const existingPromise = inFlight.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const task = (async (): Promise<StructuredStudyDocument | null> => {
    try {
      const { data, error } = await createAdminClient()
        .storage.from("project-files")
        .download(params.filePath);
      if (error || !data) return null;

      const buffer = Buffer.from(await data.arrayBuffer());
      const parsed = params.sampleTopicLimit
        ? parseDocxToSampleReader(buffer, params.title, params.sampleTopicLimit)
        : parseDocxToStructuredReader(buffer, params.title);

      if (cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey) cache.delete(oldestKey);
      }
      cache.set(cacheKey, {
        doc: parsed,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      return parsed;
    } catch {
      return null;
    } finally {
      inFlight.delete(cacheKey);
    }
  })();

  inFlight.set(cacheKey, task);
  return task;
}
