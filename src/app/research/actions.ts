"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, getServerDbClient } from "@/lib/supabase/admin";
import { extractPdfTextWithGemini, generateJson, type BusinessPlanAIProvider } from "@/lib/studio/businessPlanGeneration";
import {
  chunkResearchText,
  rankResearchChunks,
  RESEARCH_SOURCE_BUCKET,
  STUDENT_RESEARCH_TOTAL_LIMIT_BYTES,
  validateResearchPdf,
} from "@/lib/researchSources";
import type { ResearchSourceOrigin } from "@/types/database";

export type ResearchActionResult =
  | { success: true; message?: string; answer?: string; citations?: ResearchCitation[] }
  | { success: false; error: string };

export interface ResearchCitation {
  sourceId: string;
  title: string;
  fileName: string;
  pageNumber: number | null;
  excerpt: string;
  status: string;
}

function cleanTitle(value: string, fallback: string) {
  const title = value.trim().replace(/\s+/g, " ");
  return (title || fallback).slice(0, 180);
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

export async function uploadResearchSourceAction(formData: FormData): Promise<ResearchActionResult> {
  try {
    const { user, profile } = await getActor();
    const workspaceId = formData.get("workspaceId")?.toString().trim() || null;
    const scope = formData.get("scope")?.toString() === "global" ? "global" : "workspace";
    const requestedTitle = formData.get("title")?.toString() || "";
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
    const origin: ResearchSourceOrigin = profile.role === "admin" ? "admin" : profile.role === "supervisor" ? "supervisor" : "student";
    const file = upload as File;
    const buffer = Buffer.from(await file.arrayBuffer());
    const validated = validateResearchPdf({ name: file.name, type: file.type, size: file.size, buffer }, origin);
    const admin = createAdminClient();

    if (origin === "student" && workspaceId) {
      const { data: existing } = await admin
        .from("research_sources")
        .select("size_bytes")
        .eq("workspace_id", workspaceId)
        .eq("uploaded_by", user.id);
      const totalBytes = (existing || []).reduce((sum, row) => sum + Number(row.size_bytes || 0), 0);
      if (totalBytes + validated.sizeBytes > STUDENT_RESEARCH_TOTAL_LIMIT_BYTES) {
        return { success: false, error: "Your workspace source limit is 50 MB. Remove an older source before adding this PDF." };
      }
    }

    const sourceId = crypto.randomUUID();
    const storagePath = `${scope}/${workspaceId || "institution"}/${sourceId}.pdf`;
    const { error: uploadError } = await admin.storage.from(RESEARCH_SOURCE_BUCKET).upload(storagePath, buffer, {
      contentType: "application/pdf",
      upsert: false,
    });
    if (uploadError) return { success: false, error: uploadError.message || "Could not store this PDF." };

    const status = profile.role === "student" ? "pending_review" : "verified";
    const { error: insertError } = await admin.from("research_sources").insert({
      id: sourceId,
      workspace_id: workspaceId,
      institution_id: workspace?.institution_id || profile.institution_id || null,
      uploaded_by: user.id,
      scope,
      origin,
      status,
      extraction_status: "pending",
      title: cleanTitle(requestedTitle, file.name.replace(/\.pdf$/i, "")),
      file_name: file.name.slice(0, 240),
      storage_path: storagePath,
      mime_type: "application/pdf",
      size_bytes: validated.sizeBytes,
      page_count: validated.pageCount,
    });
    if (insertError) {
      await admin.storage.from(RESEARCH_SOURCE_BUCKET).remove([storagePath]);
      return { success: false, error: insertError.message || "Could not register this source." };
    }

    let extractedText = "";
    let extractionError = "";
    try {
      extractedText = (await extractPdfTextWithGemini(buffer.toString("base64"))) || "";
      if (!extractedText.trim()) extractionError = "No readable text was extracted. The PDF can remain stored, but the Research Desk cannot search it yet.";
    } catch (error) {
      extractionError = error instanceof Error ? error.message.slice(0, 500) : "PDF extraction failed.";
    }

    const chunks = chunkResearchText(extractedText);
    await admin.from("research_sources").update({
      extraction_status: chunks.length ? "ready" : "failed",
      extracted_text: extractedText || null,
      extraction_error: extractionError || null,
      updated_at: new Date().toISOString(),
    }).eq("id", sourceId);
    if (chunks.length) {
      await admin.from("research_source_chunks").insert(chunks.map((chunk) => ({
        source_id: sourceId,
        chunk_index: chunk.chunkIndex,
        page_number: chunk.pageNumber,
        content: chunk.content,
      })));
    }

    revalidatePath(workspaceId ? `/studio/${workspaceId}/research` : "/admin/sources");
    return {
      success: true,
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
    const { data: chunks } = await admin.from("research_source_chunks").select("source_id, chunk_index, page_number, content").in("source_id", sourceIds).limit(240);
    const sourceMap = new Map(sources.map((source) => [source.id, source]));
    const ranked = rankResearchChunks(chunks || [], question, 10);
    if (!ranked.length) return { success: false, error: "The available sources do not contain a matching passage. Try a more specific question or upload another source." };

    const evidence = ranked.map((chunk, index) => {
      const source = sourceMap.get(chunk.source_id);
      return `[E${index + 1}] source_id=${chunk.source_id}; title=${source?.title}; file=${source?.file_name}; status=${source?.status}; page=${chunk.page_number || "not available"}\n${chunk.content}`;
    }).join("\n\n");
    const result = await generateJson([
      "You are BrightPath Research Desk, a source-grounded academic assistant for Kenyan TVET students.",
      "Answer only from the evidence passages below. Do not use outside knowledge, invent numbers, or invent citations.",
      "If the evidence is insufficient, say so clearly. Keep the answer concise but useful.",
      "Return JSON with exactly: answer (string), citations (array of objects with evidenceId, claim, pageNumber).",
      `Student question: ${question}`,
      `Evidence:\n${evidence}`,
    ].join("\n\n"), provider, { maxTokens: 2200 });

    const answer = typeof result.answer === "string" ? result.answer.trim() : "The sources did not provide a supported answer.";
    const rawCitations = Array.isArray(result.citations) ? result.citations : [];
    const citations: ResearchCitation[] = rawCitations.map((item) => {
      const row = item as { evidenceId?: unknown; claim?: unknown; pageNumber?: unknown };
      const match = typeof row.evidenceId === "string" ? /^E(\d+)$/.exec(row.evidenceId) : null;
      const rankedIndex = match ? Number(match[1]) - 1 : -1;
      const chunk = ranked[rankedIndex];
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
      model: provider === "gemini" ? process.env.GEMINI_MODEL || "gemini" : process.env.GROQ_TEXT_MODEL || "groq",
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
