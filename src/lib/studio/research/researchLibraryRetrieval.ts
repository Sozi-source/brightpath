import type { SupabaseClient } from "@supabase/supabase-js";
import { extractResearchQueryTerms, rankResearchChunks } from "@/lib/studio/research/researchSources";

export interface LibraryEvidenceItem {
  tokenId: string;
  sourceId: string;
  title: string;
  fileName: string;
  status: "verified" | "pending_review" | "rejected";
  scope: "global" | "workspace";
  pageNumber: number | null;
  excerpt: string;
  inText: string;
  reference: string;
}

export interface LibraryEvidenceResult {
  items: LibraryEvidenceItem[];
  sourceCount: number;
}

const NON_EVIDENCE_SECTION_RE = /^(prelim\.|cover\.|toc|table_of_contents|references|bibliography|app)/i;

export function shouldAttachLibraryEvidence(sectionKey: string, workspaceType: string): boolean {
  if (NON_EVIDENCE_SECTION_RE.test(sectionKey)) return false;
  if (workspaceType === "business_plan") {
    return /market|background|problem|rationale|justification|overview|industry|customer|intro|executive/i.test(
      sectionKey
    );
  }
  return true;
}

export function formatLibraryInText(title: string, pageNumber: number | null): string {
  const clean = title.replace(/\s+/g, " ").trim().slice(0, 80);
  return pageNumber ? `(${clean}, p. ${pageNumber})` : `(${clean})`;
}

export function formatLibraryReference(title: string, fileName: string, pageNumber: number | null): string {
  const cleanTitle = title.replace(/\s+/g, " ").trim();
  const pageLabel = pageNumber ? ` · p. ${pageNumber}` : "";
  return `${cleanTitle} (${fileName}${pageLabel})`;
}

/**
 * Retrieves matching passages from the uploaded PDF source library via Postgres FTS
 * (with SQL ILIKE fallback). For automated writing/citation, keep
 * `includePendingWorkspace` false so only verified sources enter student drafts.
 */
export async function retrieveWorkspaceLibraryEvidence(params: {
  admin: SupabaseClient;
  workspaceId: string;
  query: string;
  limit?: number;
  charBudget?: number;
  includePendingWorkspace?: boolean;
}): Promise<LibraryEvidenceResult> {
  const {
    admin,
    workspaceId,
    query,
    limit = 8,
    charBudget = 12_000,
    includePendingWorkspace = false,
  } = params;

  const cleanQuery = query.trim().slice(0, 1_000);
  if (!cleanQuery) return { items: [], sourceCount: 0 };

  const workspaceStatuses = includePendingWorkspace ? ["verified", "pending_review"] : ["verified"];

  const [{ data: globalSources }, { data: workspaceSources }] = await Promise.all([
    admin
      .from("research_sources")
      .select("id, title, file_name, status, scope")
      .eq("scope", "global")
      .eq("status", "verified")
      .eq("extraction_status", "ready")
      .order("created_at", { ascending: false })
      .limit(40),
    admin
      .from("research_sources")
      .select("id, title, file_name, status, scope")
      .eq("workspace_id", workspaceId)
      .in("status", workspaceStatuses)
      .eq("extraction_status", "ready")
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const sources = [...(globalSources || []), ...(workspaceSources || [])] as Array<{
    id: string;
    title: string;
    file_name: string;
    status: "verified" | "pending_review" | "rejected";
    scope: "global" | "workspace";
  }>;

  if (!sources.length) return { items: [], sourceCount: 0 };

  const sourceIds = sources.map((source) => source.id);
  const sourceMap = new Map(sources.map((source) => [source.id, source]));
  type ChunkRow = { source_id: string; chunk_index: number; page_number: number | null; content: string };
  let ranked: ChunkRow[] = [];

  const { data: ftsChunks, error: ftsError } = await admin.rpc("search_research_source_chunks", {
    p_source_ids: sourceIds,
    p_query: cleanQuery,
    p_limit: limit,
  });

  if (!ftsError && Array.isArray(ftsChunks)) {
    ranked = ftsChunks as ChunkRow[];
  } else {
    const terms = extractResearchQueryTerms(cleanQuery, 12);
    let queryBuilder = admin
      .from("research_source_chunks")
      .select("source_id, chunk_index, page_number, content")
      .in("source_id", sourceIds);
    if (terms.length) {
      queryBuilder = queryBuilder.or(terms.map((term) => `content.ilike.%${term}%`).join(","));
    }
    const { data: chunks } = await queryBuilder.limit(240);
    ranked = rankResearchChunks((chunks || []) as ChunkRow[], cleanQuery, limit);
  }

  if (!ranked.length) return { items: [], sourceCount: sources.length };

  const items: LibraryEvidenceItem[] = [];
  let usedChars = 0;

  for (const chunk of ranked) {
    const source = sourceMap.get(chunk.source_id);
    if (!source) continue;
    const remaining = charBudget - usedChars;
    if (remaining < 240 && items.length > 0) break;

    const maxExcerpt = Math.max(remaining, 240);
    const trimmed =
      chunk.content.length > maxExcerpt
        ? `${chunk.content.slice(0, maxExcerpt).trim()}...`
        : chunk.content.trim();
    if (!trimmed) continue;

    const tokenId = `lib_${items.length + 1}`;
    items.push({
      tokenId,
      sourceId: source.id,
      title: source.title,
      fileName: source.file_name,
      status: source.status,
      scope: source.scope,
      pageNumber: chunk.page_number,
      excerpt: trimmed,
      inText: formatLibraryInText(source.title, chunk.page_number),
      reference: formatLibraryReference(source.title, source.file_name, chunk.page_number),
    });
    usedChars += trimmed.length;
    if (usedChars >= charBudget) break;
  }

  return { items, sourceCount: sources.length };
}
