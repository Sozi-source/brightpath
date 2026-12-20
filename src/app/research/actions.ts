"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, getServerDbClient } from "@/lib/supabase/admin";
import {
  extractPdfTextWithGeminiDetailed,
  generateJson,
  isBusinessPlanProviderConfigured,
  type BusinessPlanAIProvider,
} from "@/lib/studio/businessPlanGeneration";
import {
  buildResearchStoragePath,
  chunkResearchText,
  extractResearchQueryTerms,
  isValidResearchSourceId,
  maxResearchPdfBytes,
  rankResearchChunks,
  RESEARCH_SOURCE_BUCKET,
  RESEARCH_SOURCE_MAX_TEXT_CHARS,
  RESEARCH_SOURCE_OCR_MAX_BYTES,
  STUDENT_RESEARCH_TOTAL_LIMIT_BYTES,
  validateResearchPdf,
  validateResearchPdfMetadata,
  type ResearchSourceChunkDraft,
} from "@/lib/researchSources";
import type { ResearchSourceExtractionStatus, ResearchSourceOrigin, ResearchSourceScope } from "@/types/database";

export type ResearchActionResult =
  | {
      success: true;
      message?: string;
      answer?: string;
      citations?: ResearchCitation[];
      sourceId?: string;
      extractionStatus?: ResearchSourceExtractionStatus;
      needsOcr?: boolean;
    }
  | { success: false; error: string };

export type PrepareResearchUploadResult =
  | {
      success: true;
      sourceId: string;
      storagePath: string;
      token: string;
    }
  | { success: false; error: string };

export interface ResearchCitation {
  sourceId: string;
  title: string;
  fileName: string;
  pageNumber: number | null;
  excerpt: string;
  status: string;
}

const CHUNK_INSERT_BATCH_SIZE = 200;

function isPageCountConstraintError(message?: string | null): boolean {
  return Boolean(message && /page_count/i.test(message));
}

function cleanTitle(value: string, fallback: string) {
  const title = value.trim().replace(/\s+/g, " ");
  return (title || fallback).slice(0, 180);
}

function originForRole(role: string): ResearchSourceOrigin {
  return role === "admin" ? "admin" : role === "supervisor" ? "supervisor" : "student";
}

function revalidateSourcePaths(workspaceId: string | null) {
  if (workspaceId) revalidatePath(`/studio/${workspaceId}/research`);
  revalidatePath("/admin/sources");
}

async function checkStudentQuota(
  admin: ReturnType<typeof createAdminClient>,
  workspaceId: string,
  userId: string,
  additionalBytes: number
) {
  const { data: existing } = await admin
    .from("research_sources")
    .select("size_bytes")
    .eq("workspace_id", workspaceId)
    .eq("uploaded_by", userId);
  const totalBytes = (existing || []).reduce((sum, row) => sum + Number(row.size_bytes || 0), 0);
  if (totalBytes + additionalBytes > STUDENT_RESEARCH_TOTAL_LIMIT_BYTES) {
    return "Your workspace source limit is 50 MB. Remove an older source before adding this PDF.";
  }
  return null;
}

async function insertResearchChunks(
  admin: ReturnType<typeof createAdminClient>,
  sourceId: string,
  chunks: ResearchSourceChunkDraft[]
): Promise<{ error: string | null }> {
  for (let start = 0; start < chunks.length; start += CHUNK_INSERT_BATCH_SIZE) {
    const batch = chunks.slice(start, start + CHUNK_INSERT_BATCH_SIZE).map((chunk) => ({
      source_id: sourceId,
      chunk_index: chunk.chunkIndex,
      page_number: chunk.pageNumber,
      content: chunk.content,
    }));
    const { error } = await admin.from("research_source_chunks").insert(batch);
    if (error) return { error: error.message || "Failed to index source text." };
  }
  return { error: null };
}

async function verifyUploadedPdfMagicBytes(
  admin: ReturnType<typeof createAdminClient>,
  storagePath: string
): Promise<boolean> {
  const { data: signed, error } = await admin.storage.from(RESEARCH_SOURCE_BUCKET).createSignedUrl(storagePath, 60);
  if (error || !signed?.signedUrl) return true;
  try {
    const response = await fetch(signed.signedUrl, {
      headers: { Range: "bytes=0-4" },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok && response.status !== 206) return true;
    const head = new Uint8Array(await response.arrayBuffer());
    if (head.length < 5) return false;
    return new TextDecoder("ascii").decode(head.subarray(0, 5)) === "%PDF-";
  } catch {
    return true;
  }
}

async function getActor() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in to use the Research Desk.");
  const db = getServerDbClient(supabase);
  const { data: profile } = await db.from("profiles").select("id, role, institution_id").eq("id", user.id).maybeSingle();
  if (!profile) throw new Error("Your profile could not be loaded.");
  return { supabase, db, user, profile };
}

async function assertWorkspaceAccess(workspaceId: string, userId: string, role: string) {
  const admin = createAdminClient();
  const { data: workspace } = await admin
    .from("project_workspaces")
    .select("id, student_id, supervisor_id, institution_id, title")
    .eq("id", workspaceId)
    .maybeSingle();
  if (!workspace || (workspace.student_id !== userId && workspace.supervisor_id !== userId && role !== "admin")) {
    throw new Error("You do not have access to this workspace.");
  }
  return workspace;
}

export async function prepareResearchSourceUploadAction(input: {
  fileName: string;
  mimeType?: string;
  sizeBytes: number;
  pageCount?: number | null;
  scope: ResearchSourceScope;
  workspaceId?: string | null;
}): Promise<PrepareResearchUploadResult> {
  try {
    const { user, profile } = await getActor();
    const scope: ResearchSourceScope = input.scope === "global" ? "global" : "workspace";
    const workspaceId = input.workspaceId?.trim() || null;

    if (scope === "global" && profile.role !== "admin") {
      return { success: false, error: "Only administrators can publish institution-wide sources." };
    }
    if (scope === "workspace" && !workspaceId) {
      return { success: false, error: "Choose a workspace for this source." };
    }
    if (workspaceId) {
      await assertWorkspaceAccess(workspaceId, user.id, profile.role);
    }

    const origin = originForRole(profile.role);
    const validated = validateResearchPdfMetadata(
      { name: input.fileName, type: input.mimeType, sizeBytes: input.sizeBytes, pageCount: input.pageCount },
      origin
    );
    const admin = createAdminClient();

    if (origin === "student" && workspaceId) {
      const quotaError = await checkStudentQuota(admin, workspaceId, user.id, validated.sizeBytes);
      if (quotaError) return { success: false, error: quotaError };
    }

    const sourceId = crypto.randomUUID();
    const storagePath = buildResearchStoragePath(scope, workspaceId, sourceId);
    const { data, error } = await admin.storage
      .from(RESEARCH_SOURCE_BUCKET)
      .createSignedUploadUrl(storagePath, { upsert: false });
    if (error || !data?.token) {
      return { success: false, error: error?.message || "Could not prepare upload." };
    }

    return { success: true, sourceId, storagePath, token: data.token };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not prepare upload." };
  }
}

export async function finalizeResearchSourceUploadAction(input: {
  sourceId: string;
  fileName: string;
  title?: string;
  scope: ResearchSourceScope;
  workspaceId?: string | null;
  pageCount?: number | null;
  extractedText?: string;
}): Promise<ResearchActionResult> {
  try {
    const { user, profile } = await getActor();
    const scope: ResearchSourceScope = input.scope === "global" ? "global" : "workspace";
    const workspaceId = scope === "workspace" ? input.workspaceId?.trim() || null : null;

    if (!isValidResearchSourceId(input.sourceId)) {
      return { success: false, error: "Invalid upload reference." };
    }
    if (scope === "global" && profile.role !== "admin") {
      return { success: false, error: "Only administrators can publish institution-wide sources." };
    }
    if (scope === "workspace" && !workspaceId) {
      return { success: false, error: "Choose a workspace for this source." };
    }

    const workspace = workspaceId ? await assertWorkspaceAccess(workspaceId, user.id, profile.role) : null;
    const origin = originForRole(profile.role);
    const storagePath = buildResearchStoragePath(scope, workspaceId, input.sourceId);
    const admin = createAdminClient();

    const { data: fileInfo, error: infoError } = await admin.storage.from(RESEARCH_SOURCE_BUCKET).info(storagePath);
    if (infoError || !fileInfo) {
      return { success: false, error: "Uploaded file could not be verified in storage." };
    }

    const actualSize = Number(fileInfo.size || 0);
    const maxBytes = maxResearchPdfBytes(origin);
    if (actualSize <= 0 || actualSize > maxBytes) {
      await admin.storage.from(RESEARCH_SOURCE_BUCKET).remove([storagePath]);
      return {
        success: false,
        error: actualSize <= 0
          ? "The uploaded PDF is empty."
          : `This PDF exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB ${origin} upload limit.`,
      };
    }

    if (origin === "student" && workspaceId) {
      const quotaError = await checkStudentQuota(admin, workspaceId, user.id, actualSize);
      if (quotaError) {
        await admin.storage.from(RESEARCH_SOURCE_BUCKET).remove([storagePath]);
        return { success: false, error: quotaError };
      }
    }

    const isPdf = await verifyUploadedPdfMagicBytes(admin, storagePath);
    if (!isPdf) {
      await admin.storage.from(RESEARCH_SOURCE_BUCKET).remove([storagePath]);
      return { success: false, error: "This file is not a valid PDF." };
    }

    const validatedMeta = validateResearchPdfMetadata(
      { name: input.fileName, type: "application/pdf", sizeBytes: actualSize, pageCount: input.pageCount },
      origin
    );
    const normalizedText = (input.extractedText || "").slice(0, RESEARCH_SOURCE_MAX_TEXT_CHARS).trim();
    const chunks = chunkResearchText(normalizedText);
    const status = profile.role === "student" ? "pending_review" : "verified";
    let extractionStatus: ResearchSourceExtractionStatus = chunks.length ? "ready" : "pending";
    let extractionError: string | null = null;

    const rowPayload = {
      id: input.sourceId,
      workspace_id: workspaceId,
      institution_id: workspace?.institution_id || profile.institution_id || null,
      uploaded_by: user.id,
      scope,
      origin,
      status,
      extraction_status: extractionStatus,
      title: cleanTitle(input.title || "", validatedMeta.fileName.replace(/\.pdf$/i, "")),
      file_name: validatedMeta.fileName,
      storage_path: storagePath,
      mime_type: "application/pdf",
      size_bytes: validatedMeta.sizeBytes,
      page_count: validatedMeta.pageCount,
      extracted_text: normalizedText || null,
    };
    let { error: insertError } = await admin.from("research_sources").insert(rowPayload);
    if (insertError && isPageCountConstraintError(insertError.message)) {
      ({ error: insertError } = await admin.from("research_sources").insert({ ...rowPayload, page_count: null }));
    }
    if (insertError) {
      await admin.storage.from(RESEARCH_SOURCE_BUCKET).remove([storagePath]);
      return { success: false, error: insertError.message || "Could not register this source." };
    }

    if (chunks.length) {
      const chunkResult = await insertResearchChunks(admin, input.sourceId, chunks);
      if (chunkResult.error) {
        extractionStatus = "failed";
        extractionError = chunkResult.error.slice(0, 500);
        await admin.from("research_sources").update({
          extraction_status: "failed",
          extraction_error: extractionError,
          updated_at: new Date().toISOString(),
        }).eq("id", input.sourceId);
      }
    }

    revalidateSourcePaths(workspaceId);
    return {
      success: true,
      sourceId: input.sourceId,
      extractionStatus,
      needsOcr: !chunks.length,
      message: extractionStatus === "ready"
        ? profile.role === "student"
          ? "Source uploaded and indexed. Awaiting supervisor verification for final citation use."
          : "Source uploaded, indexed, and marked verified."
        : extractionStatus === "failed"
          ? "Source uploaded, but text indexing failed. Use Retry to re-index."
          : "Source uploaded. Extracting text from scanned PDF...",
    };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not finalize this upload." };
  }
}

export async function saveResearchSourceExtractionAction(input: {
  sourceId: string;
  extractedText: string;
  pageCount?: number | null;
}): Promise<ResearchActionResult> {
  try {
    const { user, profile } = await getActor();
    if (!input.sourceId || !isValidResearchSourceId(input.sourceId)) {
      return { success: false, error: "Invalid source." };
    }
    const admin = createAdminClient();
    const { data: source } = await admin
      .from("research_sources")
      .select("id, workspace_id, uploaded_by, page_count")
      .eq("id", input.sourceId)
      .maybeSingle();
    if (!source) return { success: false, error: "Source not found." };

    let allowed = profile.role === "admin" || source.uploaded_by === user.id;
    if (!allowed && source.workspace_id) {
      await assertWorkspaceAccess(source.workspace_id, user.id, profile.role);
      allowed = true;
    }
    if (!allowed) return { success: false, error: "You cannot update text for this source." };

    const normalizedText = (input.extractedText || "").slice(0, RESEARCH_SOURCE_MAX_TEXT_CHARS).trim();
    const chunks = chunkResearchText(normalizedText);
    if (!chunks.length) {
      return { success: false, error: "No readable text found in this PDF." };
    }

    await admin.from("research_source_chunks").delete().eq("source_id", input.sourceId);
    const chunkResult = await insertResearchChunks(admin, input.sourceId, chunks);
    if (chunkResult.error) {
      await admin.from("research_sources").update({
        extraction_status: "failed",
        extraction_error: chunkResult.error.slice(0, 500),
        updated_at: new Date().toISOString(),
      }).eq("id", input.sourceId);
      revalidateSourcePaths(source.workspace_id);
      return { success: false, error: chunkResult.error };
    }

    const nextPageCount =
      typeof input.pageCount === "number" && Number.isInteger(input.pageCount) && input.pageCount > 0
        ? input.pageCount
        : source.page_count;
    const updatePayload = {
      extraction_status: "ready" as const,
      extracted_text: normalizedText,
      extraction_error: null,
      page_count: nextPageCount,
      updated_at: new Date().toISOString(),
    };
    let { error: updateError } = await admin.from("research_sources").update(updatePayload).eq("id", input.sourceId);
    if (updateError && isPageCountConstraintError(updateError.message)) {
      ({ error: updateError } = await admin.from("research_sources").update({
        ...updatePayload,
        page_count: source.page_count,
      }).eq("id", input.sourceId));
    }
    if (updateError) {
      return { success: false, error: updateError.message || "Could not save extracted text." };
    }

    revalidateSourcePaths(source.workspace_id);
    return {
      success: true,
      sourceId: input.sourceId,
      extractionStatus: "ready",
      message: `Indexed ${chunks.length} searchable passages.`,
    };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not save extracted text." };
  }
}

export async function extractResearchSourceOcrAction(sourceId: string): Promise<ResearchActionResult> {
  try {
    const { user, profile } = await getActor();
    if (!sourceId || !isValidResearchSourceId(sourceId)) {
      return { success: false, error: "Invalid source." };
    }
    const admin = createAdminClient();
    const { data: source } = await admin
      .from("research_sources")
      .select("id, workspace_id, uploaded_by, storage_path, size_bytes, extraction_status, extracted_text")
      .eq("id", sourceId)
      .maybeSingle();
    if (!source) return { success: false, error: "Source not found." };

    let allowed = profile.role === "admin" || source.uploaded_by === user.id;
    if (!allowed && source.workspace_id) {
      await assertWorkspaceAccess(source.workspace_id, user.id, profile.role);
      allowed = true;
    }
    if (!allowed) return { success: false, error: "You cannot extract text for this source." };
    if (source.extraction_status === "ready") {
      return { success: true, sourceId, extractionStatus: "ready", message: "Source is already searchable." };
    }

    // Fast path: if text was already stored from an earlier run, just re-index chunks.
    const existingText = typeof source.extracted_text === "string" ? source.extracted_text.trim() : "";
    let extractedText = existingText;
    let extractionError = "";

    if (!extractedText) {
      if (Number(source.size_bytes || 0) > RESEARCH_SOURCE_OCR_MAX_BYTES) {
        extractionError = "This scanned PDF exceeds the 14 MB automatic OCR limit. Upload a text-selectable PDF instead.";
      } else {
        const { data: blob, error: downloadError } = await admin.storage
          .from(RESEARCH_SOURCE_BUCKET)
          .download(source.storage_path);
        if (downloadError || !blob) {
          extractionError = downloadError?.message || "Could not load stored PDF for text extraction.";
        } else {
          try {
            const buffer = Buffer.from(await blob.arrayBuffer());
            const ocrResult = await extractPdfTextWithGeminiDetailed(buffer.toString("base64"), { timeoutMs: 25000, maxModels: 2 });
            extractedText = ocrResult.text || "";
            if (!extractedText.trim()) {
              extractionError = ocrResult.error || "No readable text was extracted from this PDF.";
            }
          } catch (error) {
            extractionError = error instanceof Error ? error.message.slice(0, 500) : "PDF extraction failed.";
          }
        }
      }
    }

    const chunks = chunkResearchText(extractedText);
    let extractionStatus: ResearchSourceExtractionStatus = chunks.length ? "ready" : "failed";

    if (chunks.length) {
      await admin.from("research_source_chunks").delete().eq("source_id", sourceId);
      const chunkResult = await insertResearchChunks(admin, sourceId, chunks);
      if (chunkResult.error) {
        extractionStatus = "failed";
        extractionError = chunkResult.error.slice(0, 500);
      }
    }

    await admin.from("research_sources").update({
      extraction_status: extractionStatus,
      extracted_text: extractedText ? extractedText.slice(0, RESEARCH_SOURCE_MAX_TEXT_CHARS) : null,
      extraction_error: extractionStatus === "ready" ? null : (extractionError || "No readable text found.").slice(0, 500),
      updated_at: new Date().toISOString(),
    }).eq("id", sourceId);

    revalidateSourcePaths(source.workspace_id);
    if (extractionStatus === "ready") {
      return { success: true, sourceId, extractionStatus, message: "Text extracted and source is now searchable." };
    }
    return { success: false, error: extractionError || "Could not extract readable text from this PDF." };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not extract source text." };
  }
}

export async function uploadResearchSourceAction(formData: FormData): Promise<ResearchActionResult> {
  try {
    const { user, profile } = await getActor();
    const workspaceId = formData.get("workspaceId")?.toString().trim() || null;
    const scope: ResearchSourceScope = formData.get("scope")?.toString() === "global" ? "global" : "workspace";
    const requestedTitle = formData.get("title")?.toString() || "";
    const providedText = formData.get("extractedText")?.toString() || "";
    const upload = formData.get("file");
    if (!upload || typeof upload !== "object" || !("arrayBuffer" in upload) || !(upload as File).size) {
      return { success: false, error: "Choose a PDF reference first." };
    }
    if (scope === "global" && profile.role !== "admin") {
      return { success: false, error: "Only administrators can publish institution-wide sources." };
    }
    if (scope === "workspace" && !workspaceId) {
      return { success: false, error: "Choose a workspace for this source." };
    }

    const workspace = workspaceId ? await assertWorkspaceAccess(workspaceId, user.id, profile.role) : null;
    const origin = originForRole(profile.role);
    const file = upload as File;
    const buffer = Buffer.from(await file.arrayBuffer());
    const validated = validateResearchPdf({ name: file.name, type: file.type, size: file.size, buffer }, origin);
    const admin = createAdminClient();

    if (origin === "student" && workspaceId) {
      const quotaError = await checkStudentQuota(admin, workspaceId, user.id, validated.sizeBytes);
      if (quotaError) return { success: false, error: quotaError };
    }

    const sourceId = crypto.randomUUID();
    const storagePath = buildResearchStoragePath(scope, workspaceId, sourceId);
    const { error: uploadError } = await admin.storage.from(RESEARCH_SOURCE_BUCKET).upload(storagePath, buffer, {
      contentType: "application/pdf",
      upsert: false,
    });
    if (uploadError) return { success: false, error: uploadError.message || "Could not store this PDF." };

    const normalizedText = providedText.slice(0, RESEARCH_SOURCE_MAX_TEXT_CHARS).trim();
    const chunks = chunkResearchText(normalizedText);
    const status = profile.role === "student" ? "pending_review" : "verified";
    let extractionStatus: ResearchSourceExtractionStatus = chunks.length ? "ready" : "pending";

    const { error: insertError } = await admin.from("research_sources").insert({
      id: sourceId,
      workspace_id: workspaceId,
      institution_id: workspace?.institution_id || profile.institution_id || null,
      uploaded_by: user.id,
      scope,
      origin,
      status,
      extraction_status: extractionStatus,
      title: cleanTitle(requestedTitle, file.name.replace(/\.pdf$/i, "")),
      file_name: file.name.slice(0, 240),
      storage_path: storagePath,
      mime_type: "application/pdf",
      size_bytes: validated.sizeBytes,
      page_count: validated.pageCount,
      extracted_text: normalizedText || null,
    });
    if (insertError) {
      await admin.storage.from(RESEARCH_SOURCE_BUCKET).remove([storagePath]);
      return { success: false, error: insertError.message || "Could not register this source." };
    }

    if (chunks.length) {
      const chunkResult = await insertResearchChunks(admin, sourceId, chunks);
      if (chunkResult.error) {
        extractionStatus = "failed";
        await admin.from("research_sources").update({
          extraction_status: "failed",
          extraction_error: chunkResult.error.slice(0, 500),
          updated_at: new Date().toISOString(),
        }).eq("id", sourceId);
      }
    }

    revalidateSourcePaths(workspaceId);
    return {
      success: true,
      sourceId,
      extractionStatus,
      needsOcr: !chunks.length,
      message: profile.role === "student"
        ? "Source uploaded. It is available for your notes and awaiting supervisor verification for final citation use."
        : "Source uploaded and marked verified for the permitted audience.",
    };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not upload this source." };
  }
}

export async function reviewResearchSourceAction(formData: FormData): Promise<ResearchActionResult> {
  try {
    const { user, profile } = await getActor();
    if (profile.role !== "admin" && profile.role !== "supervisor") return { success: false, error: "Only faculty can review sources." };
    const sourceId = formData.get("sourceId")?.toString().trim();
    const decision = formData.get("decision")?.toString() === "reject" ? "rejected" : "verified";
    const note = formData.get("reviewNote")?.toString().trim().slice(0, 1000) || null;
    if (!sourceId) return { success: false, error: "Missing source." };
    const admin = createAdminClient();
    const { data: source } = await admin.from("research_sources").select("id, workspace_id").eq("id", sourceId).maybeSingle();
    if (!source) return { success: false, error: "Source not found." };
    if (profile.role === "supervisor" && source.workspace_id) await assertWorkspaceAccess(source.workspace_id, user.id, profile.role);
    if (profile.role === "supervisor" && !source.workspace_id) return { success: false, error: "Supervisors can only review workspace sources." };
    const { error } = await admin.from("research_sources").update({
      status: decision,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      review_note: note,
      updated_at: new Date().toISOString(),
    }).eq("id", sourceId);
    if (error) return { success: false, error: error.message };
    if (source.workspace_id) revalidatePath(`/studio/${source.workspace_id}/research`);
    revalidatePath("/admin/sources");
    return { success: true, message: decision === "verified" ? "Source verified." : "Source rejected." };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not review this source." };
  }
}

export async function askResearchDeskAction(formData: FormData): Promise<ResearchActionResult> {
  try {
    const { user, profile } = await getActor();
    const workspaceId = formData.get("workspaceId")?.toString().trim();
    const question = formData.get("question")?.toString().trim();
    const provider: BusinessPlanAIProvider = formData.get("aiProvider")?.toString() === "gemini" ? "gemini" : "groq";
    if (!workspaceId || !question) return { success: false, error: "Enter a question for the Research Desk." };
    if (question.length > 1000) return { success: false, error: "Keep the question below 1,000 characters." };
    await assertWorkspaceAccess(workspaceId, user.id, profile.role);

    const admin = createAdminClient();
    const [{ data: globalSources }, { data: workspaceSources }] = await Promise.all([
      admin.from("research_sources").select("id, title, file_name, status, extraction_status").eq("scope", "global").eq("status", "verified").eq("extraction_status", "ready").order("created_at", { ascending: false }).limit(40),
      admin.from("research_sources").select("id, title, file_name, status, extraction_status").eq("workspace_id", workspaceId).in("status", ["verified", "pending_review"]).eq("extraction_status", "ready").order("created_at", { ascending: false }).limit(40),
    ]);
    const sources = [...(globalSources || []), ...(workspaceSources || [])];
    if (!sources.length) return { success: false, error: "Upload a readable PDF source before asking a factual question." };
    const sourceIds = sources.map((source) => source.id);
    type ChunkRow = { source_id: string; chunk_index: number; page_number: number | null; content: string };
    let ranked: ChunkRow[] = [];

    const effectiveProvider: BusinessPlanAIProvider =
      provider === "gemini" && isBusinessPlanProviderConfigured("gemini") ? "gemini" : "groq";
    const chunkLimit = effectiveProvider === "gemini" ? 14 : 10;

    const { data: ftsChunks, error: ftsError } = await admin.rpc("search_research_source_chunks", {
      p_source_ids: sourceIds,
      p_query: question,
      p_limit: chunkLimit,
    });

    if (!ftsError && Array.isArray(ftsChunks)) {
      ranked = ftsChunks as ChunkRow[];
    } else {
      // Fallback before the FTS migration is applied: filter by query terms in SQL so
      // later pages of large PDFs are still reachable instead of taking the first 240 rows.
      const terms = extractResearchQueryTerms(question, 12);
      let queryBuilder = admin
        .from("research_source_chunks")
        .select("source_id, chunk_index, page_number, content")
        .in("source_id", sourceIds);
      if (terms.length) {
        queryBuilder = queryBuilder.or(terms.map((term) => `content.ilike.%${term}%`).join(","));
      }
      const { data: chunks } = await queryBuilder.limit(240);
      ranked = rankResearchChunks((chunks || []) as ChunkRow[], question, chunkLimit);
    }

    const sourceMap = new Map(sources.map((source) => [source.id, source]));
    if (!ranked.length) return { success: false, error: "The available sources do not contain a matching passage. Try a more specific question or upload another source." };

    const maxEvidenceChars = effectiveProvider === "gemini" ? 28_000 : 8_000;
    const maxCompletionTokens = effectiveProvider === "gemini" ? 2200 : 1200;

    const buildEvidence = (rows: ChunkRow[], charBudget: number) => {
      const selected: Array<{ row: ChunkRow; text: string }> = [];
      let used = 0;
      for (const chunk of rows) {
        const source = sourceMap.get(chunk.source_id);
        const header = `[E${selected.length + 1}] source_id=${chunk.source_id}; title=${source?.title}; file=${source?.file_name}; status=${source?.status}; page=${chunk.page_number || "not available"}\n`;
        const remaining = charBudget - used - header.length - 2;
        if (remaining < 240 && selected.length > 0) break;
        const body = chunk.content.length > Math.max(remaining, 240)
          ? `${chunk.content.slice(0, Math.max(remaining, 240)).trim()}...`
          : chunk.content;
        const block = `${header}${body}`;
        selected.push({ row: chunk, text: block });
        used += block.length + 2;
        if (used >= charBudget) break;
      }
      return selected;
    };

    const buildPrompt = (evidenceText: string) => [
      "You are BrightPath Research Desk, a source-grounded academic assistant for Kenyan TVET students.",
      "Answer only from the evidence passages below. Do not use outside knowledge, invent numbers, or invent citations.",
      "If the evidence is insufficient, say so clearly. Keep the answer concise but useful.",
      "Return JSON with exactly: answer (string), citations (array of objects with evidenceId, claim, pageNumber).",
      `Student question: ${question}`,
      `Evidence:\n${evidenceText}`,
    ].join("\n\n");

    let selectedEvidence = buildEvidence(ranked, maxEvidenceChars);
    let modelProvider: BusinessPlanAIProvider = effectiveProvider;
    let result: Record<string, unknown>;
    try {
      result = await generateJson(
        buildPrompt(selectedEvidence.map((item) => item.text).join("\n\n")),
        effectiveProvider,
        { maxTokens: maxCompletionTokens }
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (/request too large|tpm|itpm|413|context length/i.test(msg)) {
        modelProvider = "groq";
        selectedEvidence = buildEvidence(ranked.slice(0, 4), 4_200);
        result = await generateJson(
          buildPrompt(selectedEvidence.map((item) => item.text).join("\n\n")),
          "groq",
          { maxTokens: 900 }
        );
      } else {
        throw error;
      }
    }

    const answer = typeof result.answer === "string" ? result.answer.trim() : "The sources did not provide a supported answer.";
    const rawCitations = Array.isArray(result.citations) ? result.citations : [];
    const citations: ResearchCitation[] = rawCitations.map((item) => {
      const row = item as { evidenceId?: unknown; claim?: unknown; pageNumber?: unknown };
      const match = typeof row.evidenceId === "string" ? /^E(\d+)$/.exec(row.evidenceId) : null;
      const rankedIndex = match ? Number(match[1]) - 1 : -1;
      const chunk = selectedEvidence[rankedIndex]?.row;
      const source = chunk ? sourceMap.get(chunk.source_id) : null;
      return {
        sourceId: source?.id || "",
        title: source?.title || "Source",
        fileName: source?.file_name || "reference.pdf",
        pageNumber: chunk?.page_number || (Number.isInteger(Number(row.pageNumber)) ? Number(row.pageNumber) : null),
        excerpt: typeof row.claim === "string" ? row.claim.slice(0, 500) : chunk?.content.slice(0, 500) || "",
        status: source?.status || "pending_review",
      };
    }).filter((citation) => citation.sourceId);

    await admin.from("ai_events").insert({
      workspace_id: workspaceId,
      user_id: user.id,
      kind: "reference_check",
      student_input: question,
      response: { answer, citations, grounded: true },
      suggestions_accepted: 0,
      suggestions_total: citations.length,
      model: modelProvider === "gemini" ? process.env.GEMINI_MODEL || "gemini-2.5-flash" : process.env.GROQ_TEXT_MODEL || "openai/gpt-oss-20b",
    });
    return { success: true, answer, citations };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "The Research Desk could not answer this question." };
  }
}

export async function deleteResearchSourceAction(formData: FormData): Promise<ResearchActionResult> {
  try {
    const { user, profile } = await getActor();
    const sourceId = formData.get("sourceId")?.toString().trim();
    if (!sourceId) return { success: false, error: "Missing source." };
    const admin = createAdminClient();
    const { data: source } = await admin.from("research_sources").select("id, uploaded_by, storage_path, workspace_id").eq("id", sourceId).maybeSingle();
    if (!source || (source.uploaded_by !== user.id && profile.role !== "admin")) return { success: false, error: "You cannot remove this source." };
    await admin.storage.from(RESEARCH_SOURCE_BUCKET).remove([source.storage_path]);
    const { error } = await admin.from("research_sources").delete().eq("id", sourceId);
    if (error) return { success: false, error: error.message };
    if (source.workspace_id) revalidatePath(`/studio/${source.workspace_id}/research`);
    revalidatePath("/admin/sources");
    return { success: true, message: "Source removed." };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Could not remove this source." };
  }
}
