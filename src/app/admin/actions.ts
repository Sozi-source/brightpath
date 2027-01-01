"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { queueApprovedBusinessPlanListing } from "@/lib/studio/drafts/marketplaceListing";
import { isMarketplaceMaterialType } from "@/lib/marketplace";
import type { ContentStatus } from "@/types/database";
import { BUSINESS_PLAN_PRESETS, resolveBusinessPlanModel, type BusinessPlanSpecs } from "@/lib/studio/business-plan/businessPlanTypes";
import { getWorkspaceSections, getSectionStarterContent } from "@/lib/studio/templates";
import { unlockWorkspaceExport } from "@/lib/billing/paystack";
import { grantCreditsBulk, grantCreditsToStudent } from "@/lib/billing/adminCredits";
import { normalizeMpesaReceiptCode, parseTillReceiptFromReference } from "@/lib/billing/mpesaTill";
import { buildReviewInviteUrl } from "@/lib/billing/reviewInvites";

async function verifyAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    throw new Error("Admin privileges required.");
  }

  return { supabase, user };
}

export async function updateCommission(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const raw = formData.get("commissionPercent");
  const commission = parseFloat(raw?.toString() || "");

  if (isNaN(commission) || commission < 0 || commission > 100) {
    throw new Error("Invalid commission percentage. Must be between 0 and 100.");
  }

  const { error } = await supabase
    .from("platform_settings")
    .update({ commission_percent: commission })
    .eq("id", 1);

  if (error) throw error;
  revalidatePath("/admin");
}

export async function updatePlatformAccessSettings(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const commissionPercent = Number(formData.get("commissionPercent"));
  const productionExportFee = Number(formData.get("productionExportFee"));
  const productionPass7dFee = Number(formData.get("productionPass7dFee"));
  const productionPass30dFee = Number(formData.get("productionPass30dFee"));
  const productionPass90dFee = Number(formData.get("productionPass90dFee"));
  const singleNoteReadFee = Number(formData.get("singleNoteReadFee"));
  const fullNotesReadFee = Number(formData.get("fullNotesReadFee"));
  const readPassHours = Number(formData.get("readPassHours"));

  if (![commissionPercent, productionExportFee].every(Number.isFinite)) {
    throw new Error("Enter valid numeric settings.");
  }
  if (commissionPercent < 0 || commissionPercent > 100) {
    throw new Error("Commission must be between 0 and 100 percent.");
  }
  if (productionExportFee <= 0 || productionExportFee > 1_000_000) {
    throw new Error("The production document fee must be between KES 1 and KES 1,000,000.");
  }

  const updatePayload: Record<string, number> = {
    commission_percent: commissionPercent,
    production_export_kes: Math.round(productionExportFee),
  };
  if (Number.isFinite(productionPass7dFee) && productionPass7dFee > 0) {
    updatePayload.production_pass_7d_kes = Math.round(productionPass7dFee);
  }
  if (Number.isFinite(productionPass30dFee) && productionPass30dFee > 0) {
    updatePayload.production_pass_30d_kes = Math.round(productionPass30dFee);
  }
  if (Number.isFinite(productionPass90dFee) && productionPass90dFee > 0) {
    updatePayload.production_pass_90d_kes = Math.round(productionPass90dFee);
  }
  if (Number.isFinite(singleNoteReadFee) && singleNoteReadFee > 0) {
    updatePayload.single_note_read_kes = Math.round(singleNoteReadFee);
  }
  if (Number.isFinite(fullNotesReadFee) && fullNotesReadFee > 0) {
    updatePayload.full_notes_read_kes = Math.round(fullNotesReadFee);
  }
  if (Number.isFinite(readPassHours) && readPassHours > 0 && readPassHours <= 720) {
    updatePayload.read_pass_hours = Math.round(readPassHours);
  }

  const { error } = await supabase.from("platform_settings").update(updatePayload).eq("id", 1);
  if (error) throw error;
  revalidatePath("/admin/control");
  revalidatePath("/studio");
  revalidatePath("/projects");
  revalidatePath("/projects/[id]", "page");
}

export type AdminCreditActionState = {
  status: "idle" | "done" | "error";
  message?: string;
};

export async function grantStudentCreditsAction(
  _prevState: AdminCreditActionState,
  formData: FormData
): Promise<AdminCreditActionState> {
  await verifyAdmin();
  const userId = formData.get("userId")?.toString() || "";
  const walletDeltaKes = Number(formData.get("walletDeltaKes") || 0);
  const polishDelta = Number(formData.get("polishDelta") || 0);
  const reason = formData.get("reason")?.toString() || "";

  const res = await grantCreditsToStudent({
    userId,
    walletDeltaKes: Number.isFinite(walletDeltaKes) ? walletDeltaKes : 0,
    polishDelta: Number.isFinite(polishDelta) ? polishDelta : 0,
    reason,
  });

  if (!res.success) {
    return { status: "error", message: res.error || "Failed to update credits." };
  }

  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  revalidatePath("/studio");
  revalidatePath("/learn");
  return {
    status: "done",
    message: `Updated: KES ${res.walletCreditsKes.toLocaleString()} · ${res.bonusPolishCredits} Polishes`,
  };
}

export async function grantBulkStudentCreditsAction(
  _prevState: AdminCreditActionState,
  formData: FormData
): Promise<AdminCreditActionState> {
  await verifyAdmin();
  const rawScope = formData.get("targetScope")?.toString();
  const scope = rawScope === "institution" ? "institution" : "all_existing";
  const institutionId = formData.get("institutionId")?.toString() || null;
  const walletKes = Number(formData.get("walletKes") || 0);
  const polishCredits = Number(formData.get("polishCredits") || 0);
  const reason = formData.get("reason")?.toString() || "";

  const res = await grantCreditsBulk({
    scope,
    institutionId,
    walletKes: Number.isFinite(walletKes) ? walletKes : 0,
    polishCredits: Number.isFinite(polishCredits) ? polishCredits : 0,
    reason,
  });

  if (!res.success) {
    return { status: "error", message: res.error || "Bulk grant failed." };
  }

  revalidatePath("/admin/control");
  revalidatePath("/admin/users");
  revalidatePath("/studio");
  revalidatePath("/learn");
  return {
    status: "done",
    message: `Applied to ${res.affectedCount} active ${res.affectedCount === 1 ? "student" : "students"}.`,
  };
}

export async function approveTrainer(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const userId = formData.get("userId")?.toString();
  if (!userId) throw new Error("Missing trainer user id.");

  const { error } = await supabase
    .from("trainer_profiles")
    .update({ status: "approved", approved_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("status", "pending");

  if (error) throw error;
  revalidatePath("/admin");
  revalidatePath("/admin/control");
}

export async function createIcmhsInstitutionalPlan() {
  const { supabase, user } = await verifyAdmin();
  const db = createAdminClient();
  const preset = BUSINESS_PLAN_PRESETS.imperial_college_new_courses;
  const businessSpecs = { ...preset, candidateName: "", admissionNumber: "", supervisorName: "" } as Partial<BusinessPlanSpecs>;
  const { data: profile } = await supabase.from("profiles").select("institution_id").eq("id", user.id).maybeSingle();
  const { data: workspace, error } = await db.from("project_workspaces").insert({
    student_id: user.id,
    supervisor_id: null,
    institution_id: profile?.institution_id || null,
    workspace_type: "business_plan",
    level: "diploma",
    course: "Institutional Course Expansion Feasibility",
    title: businessSpecs.businessName,
    problem_area: businessSpecs.institutionalPlanObjective,
    business_plan_specs: businessSpecs,
    status: "approved",
  }).select("id").single();
  if (error || !workspace) throw new Error(error?.message || "Could not create the ICMHS institutional plan.");

  const definitions = getWorkspaceSections("business_plan", "diploma", resolveBusinessPlanModel(businessSpecs));
  const { error: sectionsError } = await db.from("workspace_sections").insert(definitions.map((definition, index) => ({
    workspace_id: workspace.id,
    section_key: definition.key,
    phase: definition.phase,
    position: index + 1,
    current_text: getSectionStarterContent("business_plan", "diploma", definition.key, resolveBusinessPlanModel(businessSpecs)),
    status: "draft",
  })));
  if (sectionsError) throw new Error(sectionsError.message || "Could not initialize institutional plan sections.");
  revalidatePath("/admin");
  redirect(`/studio/${workspace.id}`);
}

export async function updateProjectStatus(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const projectId = formData.get("projectId")?.toString();
  const status = formData.get("status")?.toString();

  if (!projectId || !status) throw new Error("Missing projectId or status");

  const { data: project } = await supabase.from("projects").select("file_path").eq("id", projectId).maybeSingle();
  if (project?.file_path?.startsWith("workspace-export:")) {
    const workspaceId = project.file_path.replace("workspace-export:", "");
    const { data: workspace } = await supabase
      .from("project_workspaces")
      .select("id, final_project_status, business_plan_specs")
      .eq("id", workspaceId)
      .maybeSingle();

    if (status === "published") {
      if (
        (workspace?.business_plan_specs as { isInstitutional?: boolean; adminOnly?: boolean } | null)?.isInstitutional ||
        (workspace?.business_plan_specs as { isInstitutional?: boolean; adminOnly?: boolean } | null)?.adminOnly
      ) {
        throw new Error("Institutional and admin-only plans cannot be published to the marketplace.");
      }
      if (workspace && workspace.final_project_status !== "approved") {
        await supabase
          .from("project_workspaces")
          .update({
            status: "approved",
            final_project_status: "approved",
            final_project_approved_at: new Date().toISOString(),
          })
          .eq("id", workspace.id);
      }
    } else if (status === "rejected" && workspace) {
      await supabase
        .from("project_workspaces")
        .update({
          final_project_status: "changes_requested",
          final_project_approved_at: null,
        })
        .eq("id", workspace.id);
    }
  }

  const { error } = await supabase
    .from("projects")
    .update({ status })
    .eq("id", projectId);

  if (error) throw error;
  revalidatePath("/admin");
  revalidatePath("/supervisor");
  revalidatePath("/projects");
}

export async function queueApprovedBusinessPlanForPublishing(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const workspaceId = formData.get("workspaceId")?.toString();
  const rawPrice = formData.get("priceKes")?.toString().trim() || "";
  if (!workspaceId) throw new Error("Missing business plan workspace.");
  const priceKes = Number(rawPrice);
  if (!rawPrice || !Number.isFinite(priceKes) || priceKes < 0 || priceKes > 1_000_000) {
    throw new Error("Enter a valid marketplace price in KES.");
  }

  const { data: workspace, error: workspaceError } = await supabase.from("project_workspaces")
    .select("id, workspace_type, final_project_status").eq("id", workspaceId).maybeSingle();
  if (workspaceError || !workspace || workspace.workspace_type !== "business_plan") {
    throw new Error(workspaceError?.message || "Approved business plan not found.");
  }
  if (workspace.final_project_status !== "approved") {
    throw new Error("Supervisor final approval is required before queueing this plan.");
  }

  const { error: priceError } = await supabase.from("project_workspaces")
    .update({ marketplace_price_kes: priceKes }).eq("id", workspaceId).eq("final_project_status", "approved");
  if (priceError) throw new Error(priceError.message || "Could not save the marketplace price.");
  await queueApprovedBusinessPlanListing(workspaceId);
  revalidatePath("/admin");
  revalidatePath("/projects");
}

export async function adminUpdateMarketplaceProduct(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const projectId = formData.get("projectId")?.toString().trim();
  if (!projectId) throw new Error("Missing projectId");

  const title = formData.get("title")?.toString().trim();
  if (!title) throw new Error("Product title is required.");
  if (title.length > 180) throw new Error("Product title must be 180 characters or fewer.");

  const description = formData.get("description")?.toString().trim() || null;
  if (description && description.length > 5000) throw new Error("Description must be 5,000 characters or fewer.");

  const category = formData.get("category")?.toString().trim() || "General";
  if (category.length > 100) throw new Error("Category must be 100 characters or fewer.");

  const materialType = formData.get("materialType")?.toString().trim() || "business_plan";
  if (!isMarketplaceMaterialType(materialType)) {
    throw new Error("Invalid resource type.");
  }

  const rawPrice = formData.get("priceKes")?.toString().trim() || "0";
  const priceKes = parseFloat(rawPrice);
  if (!Number.isFinite(priceKes) || priceKes < 0 || priceKes > 1_000_000) {
    throw new Error("Enter a valid price between KES 0 and KES 1,000,000.");
  }

  const rawOriginalPrice = formData.get("originalPriceKes")?.toString().trim() || "";
  let originalPriceKes: number | null = null;
  if (rawOriginalPrice !== "") {
    const parsedOriginal = parseFloat(rawOriginalPrice);
    if (!Number.isFinite(parsedOriginal) || parsedOriginal < 0 || parsedOriginal > 1_000_000) {
      throw new Error("Enter a valid previous price between KES 0 and KES 1,000,000.");
    }
    if (parsedOriginal > priceKes) {
      originalPriceKes = Math.round(parsedOriginal);
    }
  }

  const status = formData.get("status")?.toString().trim() || "published";
  const validStatuses: ContentStatus[] = ["published", "draft", "pending_review", "rejected"];
  if (!validStatuses.includes(status as ContentStatus)) {
    throw new Error("Invalid publication status.");
  }

  // Fetch current project to verify and get existing file/cover/thumbnail paths
  const { data: currentProject, error: fetchErr } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single();

  if (fetchErr || !currentProject) {
    throw new Error("Product not found.");
  }

  // Sync workspace final approval status when publishing or rejecting a workspace export
  if (currentProject.file_path?.startsWith("workspace-export:")) {
    const workspaceId = currentProject.file_path.replace("workspace-export:", "");
    const { data: workspace } = await supabase
      .from("project_workspaces")
      .select("id, final_project_status, business_plan_specs")
      .eq("id", workspaceId)
      .maybeSingle();

    if (status === "published") {
      if (
        (workspace?.business_plan_specs as { isInstitutional?: boolean; adminOnly?: boolean } | null)?.isInstitutional ||
        (workspace?.business_plan_specs as { isInstitutional?: boolean; adminOnly?: boolean } | null)?.adminOnly
      ) {
        throw new Error("Institutional and admin-only plans cannot be published to the marketplace.");
      }
      if (workspace && workspace.final_project_status !== "approved") {
        await supabase
          .from("project_workspaces")
          .update({
            status: "approved",
            final_project_status: "approved",
            final_project_approved_at: new Date().toISOString(),
          })
          .eq("id", workspace.id);
      }
    } else if (status === "rejected" && workspace) {
      await supabase
        .from("project_workspaces")
        .update({
          final_project_status: "changes_requested",
          final_project_approved_at: null,
        })
        .eq("id", workspace.id);
    }
  }

  const adminClient = createAdminClient();
  let updatedCoverPath: string | null | undefined = undefined;

  const removeCover = formData.get("removeCover")?.toString() === "true";
  const coverFile = formData.get("coverFile");
  const isFile = (val: unknown): val is File => typeof File !== "undefined" && val instanceof File && val.size > 0;

  if (removeCover) {
    if (currentProject.cover_path) {
      await adminClient.storage.from("project-files").remove([currentProject.cover_path]);
    }
    updatedCoverPath = null;
  } else if (isFile(coverFile)) {
    if (coverFile.size > 5 * 1024 * 1024) {
      throw new Error("Cover image must be 5 MB or smaller.");
    }
    const ext = coverFile.name.split(".").pop()?.toLowerCase() || "jpg";
    if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
      throw new Error("Cover image must be a JPG, PNG, or WebP file.");
    }

    const storagePath = `marketplace/covers/${projectId}/${Date.now()}.${ext}`;
    const fileBuffer = Buffer.from(await coverFile.arrayBuffer());
    const { error: uploadErr } = await adminClient.storage.from("project-files").upload(storagePath, fileBuffer, {
      contentType: coverFile.type || "image/jpeg",
      upsert: true,
    });

    if (uploadErr) {
      throw new Error(uploadErr.message || "Failed to upload cover image.");
    }

    // Remove old cover if it existed and is different
    if (currentProject.cover_path && currentProject.cover_path !== storagePath) {
      await adminClient.storage.from("project-files").remove([currentProject.cover_path]);
    }

    updatedCoverPath = storagePath;
  }

  let updatedThumbnailPath: string | null | undefined = undefined;
  const removeThumbnail = formData.get("removeThumbnail")?.toString() === "true";
  const thumbnailFile = formData.get("thumbnailFile");

  if (removeThumbnail) {
    if (currentProject.thumbnail_path) {
      await adminClient.storage.from("project-files").remove([currentProject.thumbnail_path]);
    }
    updatedThumbnailPath = null;
  } else if (isFile(thumbnailFile)) {
    if (thumbnailFile.size > 5 * 1024 * 1024) {
      throw new Error("Thumbnail image must be 5 MB or smaller.");
    }
    const ext = thumbnailFile.name.split(".").pop()?.toLowerCase() || "png";
    if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
      throw new Error("Thumbnail image must be a JPG, PNG, or WebP file.");
    }

    const thumbPath = `marketplace/thumbnails/${projectId}/${Date.now()}.${ext}`;
    const thumbBuffer = Buffer.from(await thumbnailFile.arrayBuffer());
    const { error: thumbErr } = await adminClient.storage.from("project-files").upload(thumbPath, thumbBuffer, {
      contentType: thumbnailFile.type || "image/png",
      upsert: true,
    });
    if (thumbErr) {
      throw new Error(thumbErr.message || "Failed to upload thumbnail image.");
    }
    if (currentProject.thumbnail_path && currentProject.thumbnail_path !== thumbPath) {
      await adminClient.storage.from("project-files").remove([currentProject.thumbnail_path]);
    }
    updatedThumbnailPath = thumbPath;
  }

  const rawPageCount = formData.get("pageCount")?.toString().trim() || "";
  let updatedPageCount: number | null | undefined = undefined;
  if (rawPageCount !== "") {
    const parsedPages = Number.parseInt(rawPageCount, 10);
    if (!Number.isFinite(parsedPages) || parsedPages < 1 || parsedPages > 5000) {
      throw new Error("Page count must be between 1 and 5,000.");
    }
    updatedPageCount = parsedPages;
  } else if (currentProject.page_count != null) {
    updatedPageCount = null;
  }

  let updatedPreviewPath: string | null | undefined = undefined;
  const removePreview = formData.get("removePreview")?.toString() === "true";
  const previewFile = formData.get("previewFile");
  const isWorkspaceExport = Boolean(currentProject.file_path?.startsWith("workspace-export:"));

  if (!isWorkspaceExport) {
    if (removePreview) {
      if (currentProject.preview_path) {
        await adminClient.storage.from("project-files").remove([currentProject.preview_path]);
      }
      updatedPreviewPath = null;
    } else if (isFile(previewFile)) {
      if (previewFile.size > 15 * 1024 * 1024) {
        throw new Error("Preview must be 15 MB or smaller.");
      }
      if (previewFile.type !== "application/pdf" && !previewFile.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("Preview must be a PDF file.");
      }
      const previewStoragePath = `marketplace/previews/${projectId}/${Date.now()}.pdf`;
      const { error: previewUploadErr } = await adminClient.storage
        .from("project-files")
        .upload(previewStoragePath, Buffer.from(await previewFile.arrayBuffer()), {
          contentType: "application/pdf",
          upsert: true,
        });
      if (previewUploadErr) {
        throw new Error(previewUploadErr.message || "Failed to upload preview.");
      }
      if (currentProject.preview_path && currentProject.preview_path !== previewStoragePath) {
        await adminClient.storage.from("project-files").remove([currentProject.preview_path]);
      }
      updatedPreviewPath = previewStoragePath;
    }
  }

  const updatePayload: Record<string, unknown> = {
    title,
    description,
    category,
    material_type: materialType,
    price_kes: priceKes,
    original_price_kes: originalPriceKes,
    status,
  };

  if (updatedCoverPath !== undefined) {
    updatePayload.cover_path = updatedCoverPath;
  }
  if (updatedThumbnailPath !== undefined) {
    updatePayload.thumbnail_path = updatedThumbnailPath;
  }
  if (updatedPageCount !== undefined) {
    updatePayload.page_count = updatedPageCount;
  }
  if (updatedPreviewPath !== undefined) {
    updatePayload.preview_path = updatedPreviewPath;
  }

  const { error: updateErr } = await supabase
    .from("projects")
    .update(updatePayload)
    .eq("id", projectId);

  if (updateErr) {
    throw new Error(updateErr.message || "Failed to update project.");
  }

  // If this was an export from a workspace, also synchronize marketplace_price_kes in project_workspaces
  if (currentProject.file_path?.startsWith("workspace-export:")) {
    const { data: snapshot } = await supabase
      .from("project_plan_snapshots")
      .select("workspace_id")
      .eq("project_id", projectId)
      .maybeSingle();

    if (snapshot?.workspace_id) {
      await supabase
        .from("project_workspaces")
        .update({ marketplace_price_kes: priceKes })
        .eq("id", snapshot.workspace_id);
    }
  }

  revalidatePath("/admin");
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/trainer");

  return { success: true };
}

export async function adminDeleteMarketplaceProduct(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const projectId = formData.get("projectId")?.toString().trim();
  if (!projectId) throw new Error("Missing projectId");

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle();

  if (!project) throw new Error("Project not found.");

  const { error: deleteErr } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId);

  if (deleteErr) throw new Error(deleteErr.message || "Failed to delete project.");

  // Clean up storage files if not workspace-export
  const pathsToRemove: string[] = [];
  if (project.cover_path) pathsToRemove.push(project.cover_path);
  if (project.thumbnail_path) pathsToRemove.push(project.thumbnail_path);
  if (project.file_path && !project.file_path.startsWith("workspace-export:")) {
    pathsToRemove.push(project.file_path);
  }
  if (project.preview_path) pathsToRemove.push(project.preview_path);

  if (pathsToRemove.length > 0) {
    await createAdminClient().storage.from("project-files").remove(pathsToRemove);
  }

  revalidatePath("/admin");
  revalidatePath("/projects");
  revalidatePath("/trainer");

  return { success: true };
}

export async function updateUserRole(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const userId = formData.get("userId")?.toString();
  const role = formData.get("role")?.toString();

  if (!userId || !role) throw new Error("Missing userId or role");

  const { error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId);

  if (error) throw error;
  revalidatePath("/admin");
}

export async function grantModuleAccess(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const userId = formData.get("userId")?.toString();
  const moduleId = formData.get("moduleId")?.toString();

  if (!userId || !moduleId) throw new Error("Missing userId or moduleId");

  const { error } = await supabase.from("module_access").upsert({
    user_id: userId,
    module_id: moduleId,
    granted_by: "admin",
  });

  if (error) throw error;
  revalidatePath("/admin");
  revalidatePath("/learn");
}

export async function revokeModuleAccess(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const userId = formData.get("userId")?.toString();
  const moduleId = formData.get("moduleId")?.toString();

  if (!userId || !moduleId) throw new Error("Missing userId or moduleId");

  const { error } = await supabase
    .from("module_access")
    .delete()
    .eq("user_id", userId)
    .eq("module_id", moduleId);

  if (error) throw error;
  revalidatePath("/admin");
  revalidatePath("/learn");
}

export async function createInstitution(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const name = formData.get("name")?.toString().trim();
  const code = formData.get("code")?.toString().trim() || null;
  const aiMode = formData.get("aiMode")?.toString() || "feedback_and_polish";

  if (!name) throw new Error("Institution name is required.");

  const { error } = await supabase.from("institutions").insert({
    name,
    code,
    ai_mode: aiMode,
  });

  if (error) throw error;
  revalidatePath("/admin");
}

export async function updateInstitutionAiMode(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const institutionId = formData.get("institutionId")?.toString();
  const aiMode = formData.get("aiMode")?.toString();

  if (!institutionId || !aiMode) throw new Error("Missing institutionId or aiMode");

  const { error } = await supabase
    .from("institutions")
    .update({ ai_mode: aiMode })
    .eq("id", institutionId);

  if (error) throw error;
  revalidatePath("/admin");
}

export async function assignUserInstitution(formData: FormData) {
  const { supabase } = await verifyAdmin();
  const userId = formData.get("userId")?.toString();
  const institutionId = formData.get("institutionId")?.toString() || null;
  const admissionNumber = formData.get("admissionNumber")?.toString().trim() || null;

  if (!userId) throw new Error("Missing userId");

  const updateData: { institution_id: string | null; admission_number?: string | null } = {
    institution_id: institutionId,
  };
  if (admissionNumber !== null) {
    updateData.admission_number = admissionNumber;
  }

  const { error } = await supabase
    .from("profiles")
    .update(updateData)
    .eq("id", userId);

  if (error) throw error;
  revalidatePath("/admin");
}

export async function purgePendingOrdersAction() {
  await verifyAdmin();
  const adminClient = createAdminClient();
  const { error } = await adminClient
    .from("orders")
    .delete()
    .eq("status", "pending")
    .not("paystack_reference", "like", "TILL-%")
    .not("paystack_reference", "like", "MPESA_STK_%");

  if (error) throw error;
  revalidatePath("/admin");
}

function getStkPrefixFromReference(reference: string): string | null {
  if (!reference.startsWith("MPESA_STK_")) return null;
  return reference.replace(/_\d+$/, "");
}

export async function approveTillOrderAction(formData: FormData) {
  await verifyAdmin();
  const reference = formData.get("reference")?.toString().trim();
  const orderId = formData.get("orderId")?.toString().trim();
  if (!reference && !orderId) throw new Error("Missing reference or orderId");

  const adminClient = createAdminClient();
  const receipt = reference ? parseTillReceiptFromReference(reference) : null;
  const stkPrefix = reference ? getStkPrefixFromReference(reference) : null;
  const nowIso = new Date().toISOString();

  if (receipt) {
    const { error } = await adminClient
      .from("orders")
      .update({ status: "paid", paid_at: nowIso })
      .eq("status", "pending")
      .ilike("paystack_reference", `TILL-${receipt}%`);
    if (error) throw error;
  } else if (stkPrefix) {
    const { error } = await adminClient
      .from("orders")
      .update({ status: "paid", paid_at: nowIso })
      .eq("status", "pending")
      .ilike("paystack_reference", `${stkPrefix}%`);
    if (error) throw error;
  } else if (orderId) {
    const { error } = await adminClient
      .from("orders")
      .update({ status: "paid", paid_at: nowIso })
      .eq("id", orderId)
      .eq("status", "pending");
    if (error) throw error;
  }

  revalidatePath("/admin");
  revalidatePath("/library");
}

export async function rejectTillOrderAction(formData: FormData) {
  await verifyAdmin();
  const reference = formData.get("reference")?.toString().trim();
  const orderId = formData.get("orderId")?.toString().trim();
  if (!reference && !orderId) throw new Error("Missing reference or orderId");

  const adminClient = createAdminClient();
  const receipt = reference ? parseTillReceiptFromReference(reference) : null;
  const stkPrefix = reference ? getStkPrefixFromReference(reference) : null;

  if (receipt) {
    const { error } = await adminClient
      .from("orders")
      .update({ status: "failed" })
      .eq("status", "pending")
      .ilike("paystack_reference", `TILL-${receipt}%`);
    if (error) throw error;
  } else if (stkPrefix) {
    const { error } = await adminClient
      .from("orders")
      .update({ status: "failed" })
      .eq("status", "pending")
      .ilike("paystack_reference", `${stkPrefix}%`);
    if (error) throw error;
  } else if (orderId) {
    const { error } = await adminClient
      .from("orders")
      .update({ status: "failed" })
      .eq("id", orderId)
      .eq("status", "pending");
    if (error) throw error;
  }

  revalidatePath("/admin");
}

export async function approveWorkspaceTillUnlockAction(formData: FormData) {
  await verifyAdmin();
  const workspaceId = formData.get("workspaceId")?.toString().trim();
  const code = formData.get("code")?.toString().trim();
  if (!workspaceId) throw new Error("Missing workspaceId");

  const adminClient = createAdminClient();
  const { data: ws, error: wsErr } = await adminClient
    .from("project_workspaces")
    .select("id, business_plan_specs")
    .eq("id", workspaceId)
    .maybeSingle();

  if (wsErr || !ws) throw new Error("Workspace not found.");
  const specs = (ws.business_plan_specs as Record<string, unknown>) || {};
  const existingReq = (specs.till_unlock_request as Record<string, unknown>) || {};
  const normalizedCode = code ? normalizeMpesaReceiptCode(code) : null;
  const unlockRef = normalizedCode
    ? `TILL-${normalizedCode}`
    : code
    ? `MPESA_STK_${code}`
    : undefined;

  const res = await unlockWorkspaceExport(workspaceId, unlockRef);
  if (!res.success) throw new Error(res.error || "Could not unlock workspace.");

  const { data: refreshed } = await adminClient
    .from("project_workspaces")
    .select("business_plan_specs")
    .eq("id", workspaceId)
    .maybeSingle();
  const nextSpecs = ((refreshed?.business_plan_specs as Record<string, unknown>) || specs);
  await adminClient
    .from("project_workspaces")
    .update({
      business_plan_specs: {
        ...nextSpecs,
        till_unlock_request: {
          ...existingReq,
          status: "approved",
          reviewed_at: new Date().toISOString(),
        },
      },
    })
    .eq("id", workspaceId);

  revalidatePath("/admin");
  revalidatePath(`/studio/${workspaceId}`);
}

export async function rejectWorkspaceTillUnlockAction(formData: FormData) {
  await verifyAdmin();
  const workspaceId = formData.get("workspaceId")?.toString().trim();
  if (!workspaceId) throw new Error("Missing workspaceId");

  const adminClient = createAdminClient();
  const { data: ws } = await adminClient
    .from("project_workspaces")
    .select("id, business_plan_specs")
    .eq("id", workspaceId)
    .maybeSingle();

  if (!ws) throw new Error("Workspace not found.");
  const specs = (ws.business_plan_specs as Record<string, unknown>) || {};
  const existingReq = (specs.till_unlock_request as Record<string, unknown>) || {};

  await adminClient
    .from("project_workspaces")
    .update({
      business_plan_specs: {
        ...specs,
        till_unlock_request: {
          ...existingReq,
          status: "rejected",
          reviewed_at: new Date().toISOString(),
        },
      },
    })
    .eq("id", workspaceId);

  revalidatePath("/admin");
  revalidatePath(`/studio/${workspaceId}`);
}

export async function toggleStudentStudioAccess(formData: FormData) {
  await verifyAdmin();
  const userId = formData.get("userId")?.toString();
  const grant = formData.get("grant")?.toString() === "true";
  if (!userId) throw new Error("Missing userId");

  const adminClient = createAdminClient();
  if (grant) {
    let { data: inst } = await adminClient
      .from("institutions")
      .select("id, name")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (!inst) {
      const { data: created, error: createErr } = await adminClient
        .from("institutions")
        .insert({
          name: "Imperial College of Medical and Health Sciences",
          code: "ICMHS-2026",
          ai_mode: "feedback_and_polish",
        })
        .select("id, name")
        .single();
      if (createErr) throw createErr;
      inst = created;
    }

    const { error } = await adminClient
      .from("profiles")
      .update({
        institution_id: inst.id,
        institution: inst.name,
      })
      .eq("id", userId);
    if (error) throw error;
  } else {
    const { error } = await adminClient
      .from("profiles")
      .update({
        institution_id: null,
      })
      .eq("id", userId);
    if (error) throw error;
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/studio");
  revalidatePath("/learn");
}

export async function updateClassStudioCode(formData: FormData) {
  await verifyAdmin();
  const classCode = formData.get("classCode")?.toString().trim().toUpperCase();
  if (!classCode) throw new Error("Class Access Code cannot be empty.");

  const adminClient = createAdminClient();
  const { data: inst } = await adminClient
    .from("institutions")
    .select("id")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (inst) {
    const { error } = await adminClient
      .from("institutions")
      .update({ code: classCode })
      .eq("id", inst.id);
    if (error) throw error;
  } else {
    const { error } = await adminClient.from("institutions").insert({
      name: "Imperial College of Medical and Health Sciences",
      code: classCode,
      ai_mode: "feedback_and_polish",
    });
    if (error) throw error;
  }

  revalidatePath("/admin");
  revalidatePath("/admin/control");
}

export async function deletePendingOrderAction(formData: FormData) {
  await verifyAdmin();
  const orderId = formData.get("orderId")?.toString().trim();
  if (!orderId) throw new Error("Missing orderId");

  const adminClient = createAdminClient();
  const { error } = await adminClient
    .from("orders")
    .delete()
    .eq("id", orderId)
    .neq("status", "paid");

  if (error) throw error;
  revalidatePath("/admin");
}

export async function toggleArchiveStudentAction(formData: FormData) {
  const { user } = await verifyAdmin();
  const userId = formData.get("userId")?.toString().trim();
  const archive = formData.get("archive")?.toString() === "true";
  if (!userId) throw new Error("Missing userId");
  if (userId === user.id) throw new Error("You cannot archive your own account.");

  const adminClient = createAdminClient();
  const { data: targetProfile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (targetProfile?.role === "admin") {
    throw new Error("Admin accounts cannot be archived here.");
  }

  const { error } = await adminClient
    .from("profiles")
    .update({ archived_at: archive ? new Date().toISOString() : null })
    .eq("id", userId);

  if (error) throw error;
  revalidatePath("/admin");
  revalidatePath(`/admin/users/${userId}`);
}

export async function deleteStudentAction(formData: FormData) {
  const { user } = await verifyAdmin();
  const userId = formData.get("userId")?.toString().trim();
  const redirectTo = formData.get("redirectTo")?.toString().trim();
  if (!userId) throw new Error("Missing userId");
  if (userId === user.id) throw new Error("You cannot delete your own account.");

  const adminClient = createAdminClient();
  const { data: targetProfile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (targetProfile?.role === "admin") {
    throw new Error("Admin accounts cannot be deleted here.");
  }

  const { error: authErr } = await adminClient.auth.admin.deleteUser(userId);
  if (authErr) {
    const { error: profErr } = await adminClient.from("profiles").delete().eq("id", userId);
    if (profErr) throw authErr;
  }

  revalidatePath("/admin");
  if (redirectTo) {
    redirect(redirectTo);
  }
}

export interface AdminPasswordActionResult {
  ok: boolean;
  message?: string;
  error?: string;
  recoveryLink?: string;
  actionType?: "direct" | "link" | "email";
}

async function getAdminSiteOrigin(): Promise<string> {
  const hdrs = await headers();
  const forwardedHost = hdrs.get("x-forwarded-host");
  const host = forwardedHost || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || (host?.includes("localhost") ? "http" : "https");
  const baseUrl = host
    ? `${proto}://${host}`
    : process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.tvethub.co.ke";
  return baseUrl.replace(/\/$/, "");
}

async function resolveTargetAuthUser(userId: string) {
  await verifyAdmin();
  const adminClient = createAdminClient();
  const { data, error } = await adminClient.auth.admin.getUserById(userId);
  if (error || !data?.user) {
    throw new Error(error?.message || "Target user account not found.");
  }
  return { adminClient, targetUser: data.user };
}

export async function adminResetUserPassword(
  _prevState: AdminPasswordActionResult | null,
  formData: FormData
): Promise<AdminPasswordActionResult> {
  try {
    const userId = formData.get("userId")?.toString().trim() || "";
    const newPassword = formData.get("newPassword")?.toString() || "";
    const confirmPassword = formData.get("confirmPassword")?.toString() ?? "";

    if (!userId) {
      return { ok: false, error: "Missing target user ID.", actionType: "direct" };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: "Password must be at least 6 characters.", actionType: "direct" };
    }
    if (newPassword.length > 128) {
      return { ok: false, error: "Password must be 128 characters or fewer.", actionType: "direct" };
    }
    if (confirmPassword !== newPassword) {
      return { ok: false, error: "Passwords do not match.", actionType: "direct" };
    }

    const { adminClient, targetUser } = await resolveTargetAuthUser(userId);
    const { error } = await adminClient.auth.admin.updateUserById(userId, {
      password: newPassword,
    });

    if (error) {
      return { ok: false, error: error.message || "Failed to update password.", actionType: "direct" };
    }

    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);
    return {
      ok: true,
      actionType: "direct",
      message: `Password updated for ${targetUser.email || "user"}.`,
    };
  } catch (err) {
    return {
      ok: false,
      actionType: "direct",
      error: err instanceof Error ? err.message : "Could not reset user password.",
    };
  }
}

export async function adminGeneratePasswordResetLink(
  _prevState: AdminPasswordActionResult | null,
  formData: FormData
): Promise<AdminPasswordActionResult> {
  try {
    const userId = formData.get("userId")?.toString().trim() || "";
    if (!userId) {
      return { ok: false, error: "Missing target user ID.", actionType: "link" };
    }

    const { adminClient, targetUser } = await resolveTargetAuthUser(userId);
    if (!targetUser.email) {
      return { ok: false, error: "This account has no email address.", actionType: "link" };
    }

    const origin = await getAdminSiteOrigin();
    const { data, error } = await adminClient.auth.admin.generateLink({
      type: "recovery",
      email: targetUser.email,
      options: { redirectTo: `${origin}/reset-password` },
    });

    if (error || !data?.properties) {
      return {
        ok: false,
        actionType: "link",
        error: error?.message || "Failed to generate recovery link.",
      };
    }

    const recoveryLink = data.properties.hashed_token
      ? `${origin}/auth/callback?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery&next=/reset-password`
      : data.properties.action_link;

    return {
      ok: true,
      actionType: "link",
      recoveryLink,
      message: `One-time recovery link ready for ${targetUser.email}.`,
    };
  } catch (err) {
    return {
      ok: false,
      actionType: "link",
      error: err instanceof Error ? err.message : "Could not generate recovery link.",
    };
  }
}

export async function adminSendPasswordResetEmail(
  _prevState: AdminPasswordActionResult | null,
  formData: FormData
): Promise<AdminPasswordActionResult> {
  try {
    const userId = formData.get("userId")?.toString().trim() || "";
    if (!userId) {
      return { ok: false, error: "Missing target user ID.", actionType: "email" };
    }

    const { adminClient, targetUser } = await resolveTargetAuthUser(userId);
    if (!targetUser.email) {
      return { ok: false, error: "This account has no email address.", actionType: "email" };
    }

    const origin = await getAdminSiteOrigin();
    const { error } = await adminClient.auth.resetPasswordForEmail(targetUser.email, {
      redirectTo: `${origin}/reset-password`,
    });

    if (error) {
      return {
        ok: false,
        actionType: "email",
        error: error.message || "Failed to send password reset email.",
      };
    }

    return {
      ok: true,
      actionType: "email",
      message: `Password reset email sent to ${targetUser.email}.`,
    };
  } catch (err) {
    return {
      ok: false,
      actionType: "email",
      error: err instanceof Error ? err.message : "Could not send password reset email.",
    };
  }
}

const MATERIAL_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_MATERIAL_EXTS = new Set(["pdf", "docx", "pptx"]);
const ALLOWED_COVER_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);
const MAX_MATERIAL_BYTES = 50 * 1024 * 1024;
const MAX_PREVIEW_BYTES = 15 * 1024 * 1024;
const MAX_COVER_BYTES = 5 * 1024 * 1024;

function getExt(fileName: string): string {
  const parts = fileName.trim().toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() || "" : "";
}

function buildMaterialPaths(
  materialId: string,
  fileExt: string,
  coverExt?: string | null,
  hasPreview?: boolean,
  thumbnailExt?: string | null
) {
  return {
    filePath: `marketplace/materials/${materialId}/${materialId}.${fileExt}`,
    previewPath: hasPreview ? `marketplace/previews/${materialId}/sample.pdf` : null,
    coverPath: coverExt ? `marketplace/covers/${materialId}/cover.${coverExt}` : null,
    thumbnailPath: thumbnailExt ? `marketplace/thumbnails/${materialId}/thumb.${thumbnailExt}` : null,
  };
}

export type PrepareMaterialUploadResult =
  | {
      success: true;
      materialId: string;
      filePath: string;
      fileToken: string;
      previewPath: string | null;
      previewToken: string | null;
      coverPath: string | null;
      coverToken: string | null;
      thumbnailPath: string | null;
      thumbnailToken: string | null;
    }
  | { success: false; error: string };

export type FinalizeMaterialUploadResult =
  | { success: true; projectId: string; title: string; status: ContentStatus }
  | { success: false; error: string };

export async function prepareMarketplaceMaterialUploadAction(input: {
  materialType: string;
  fileName: string;
  fileSizeBytes: number;
  previewFileName?: string | null;
  previewSizeBytes?: number | null;
  coverFileName?: string | null;
  coverSizeBytes?: number | null;
  thumbnailFileName?: string | null;
  thumbnailSizeBytes?: number | null;
}): Promise<PrepareMaterialUploadResult> {
  try {
    await verifyAdmin();

    if (!isMarketplaceMaterialType(input.materialType)) {
      return { success: false, error: "Invalid resource type." };
    }
    const fileExt = getExt(input.fileName);
    if (!ALLOWED_MATERIAL_EXTS.has(fileExt)) {
      return { success: false, error: "Supported formats: PDF, DOCX, PPTX." };
    }
    if (!Number.isFinite(input.fileSizeBytes) || input.fileSizeBytes <= 0) {
      return { success: false, error: "Selected document is empty." };
    }
    if (input.fileSizeBytes > MAX_MATERIAL_BYTES) {
      return { success: false, error: "Document exceeds the 50 MB limit." };
    }

    let hasPreview = false;
    if (input.previewFileName) {
      if (getExt(input.previewFileName) !== "pdf") {
        return { success: false, error: "Sample preview must be a PDF." };
      }
      if (!input.previewSizeBytes || input.previewSizeBytes <= 0 || input.previewSizeBytes > MAX_PREVIEW_BYTES) {
        return { success: false, error: "Preview PDF must be between 1 B and 15 MB." };
      }
      hasPreview = true;
    }

    let coverExt: string | null = null;
    if (input.coverFileName) {
      const ext = getExt(input.coverFileName);
      if (!ALLOWED_COVER_EXTS.has(ext)) {
        return { success: false, error: "Cover must be JPG, PNG, or WebP." };
      }
      if (!input.coverSizeBytes || input.coverSizeBytes <= 0 || input.coverSizeBytes > MAX_COVER_BYTES) {
        return { success: false, error: "Cover image must be 5 MB or smaller." };
      }
      coverExt = ext;
    }

    let thumbnailExt: string | null = null;
    if (input.thumbnailFileName) {
      const ext = getExt(input.thumbnailFileName);
      if (!ALLOWED_COVER_EXTS.has(ext)) {
        return { success: false, error: "Thumbnail must be JPG, PNG, or WebP." };
      }
      if (!input.thumbnailSizeBytes || input.thumbnailSizeBytes <= 0 || input.thumbnailSizeBytes > MAX_COVER_BYTES) {
        return { success: false, error: "Thumbnail image must be 5 MB or smaller." };
      }
      thumbnailExt = ext;
    }

    const materialId = crypto.randomUUID();
    const paths = buildMaterialPaths(materialId, fileExt, coverExt, hasPreview, thumbnailExt);
    const adminClient = createAdminClient();
    const bucket = adminClient.storage.from("project-files");

    const fileSigned = await bucket.createSignedUploadUrl(paths.filePath, { upsert: false });
    if (fileSigned.error || !fileSigned.data?.token) {
      return { success: false, error: fileSigned.error?.message || "Could not prepare document upload." };
    }

    let previewToken: string | null = null;
    if (paths.previewPath) {
      const prevSigned = await bucket.createSignedUploadUrl(paths.previewPath, { upsert: false });
      if (prevSigned.error || !prevSigned.data?.token) {
        return { success: false, error: prevSigned.error?.message || "Could not prepare preview upload." };
      }
      previewToken = prevSigned.data.token;
    }

    let coverToken: string | null = null;
    if (paths.coverPath) {
      const covSigned = await bucket.createSignedUploadUrl(paths.coverPath, { upsert: false });
      if (covSigned.error || !covSigned.data?.token) {
        return { success: false, error: covSigned.error?.message || "Could not prepare cover upload." };
      }
      coverToken = covSigned.data.token;
    }

    let thumbnailToken: string | null = null;
    if (paths.thumbnailPath) {
      const thumbSigned = await bucket.createSignedUploadUrl(paths.thumbnailPath, { upsert: false });
      if (thumbSigned.error || !thumbSigned.data?.token) {
        return { success: false, error: thumbSigned.error?.message || "Could not prepare thumbnail upload." };
      }
      thumbnailToken = thumbSigned.data.token;
    }

    return {
      success: true,
      materialId,
      filePath: paths.filePath,
      fileToken: fileSigned.data.token,
      previewPath: paths.previewPath,
      previewToken,
      coverPath: paths.coverPath,
      coverToken,
      thumbnailPath: paths.thumbnailPath,
      thumbnailToken,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Could not prepare upload.",
    };
  }
}

export async function finalizeMarketplaceMaterialUploadAction(input: {
  materialId: string;
  fileName: string;
  hasPreview?: boolean;
  coverFileName?: string | null;
  thumbnailFileName?: string | null;
  pageCount?: number | null;
  title: string;
  description?: string;
  category: string;
  materialType: string;
  priceKes: number;
  originalPriceKes?: number | null;
  status: string;
}): Promise<FinalizeMaterialUploadResult> {
  const adminClient = createAdminClient();
  const cleanupPaths: string[] = [];

  try {
    const { user } = await verifyAdmin();

    if (!MATERIAL_UUID_RE.test(input.materialId)) {
      return { success: false, error: "Invalid upload reference." };
    }
    if (!isMarketplaceMaterialType(input.materialType)) {
      return { success: false, error: "Invalid resource type." };
    }

    const title = input.title.trim().replace(/\s+/g, " ");
    if (title.length < 3 || title.length > 200) {
      return { success: false, error: "Title must be between 3 and 200 characters." };
    }
    const description = input.description?.trim() || null;
    if (description && description.length > 5000) {
      return { success: false, error: "Description must be 5,000 characters or fewer." };
    }
    const category = input.category.trim() || "General";
    if (category.length > 100) {
      return { success: false, error: "Category must be 100 characters or fewer." };
    }

    const priceKes = Number(input.priceKes);
    if (!Number.isFinite(priceKes) || priceKes < 0 || priceKes > 1_000_000) {
      return { success: false, error: "Enter a valid price between KES 0 and KES 1,000,000." };
    }

    let originalPriceKes: number | null = null;
    if (input.originalPriceKes != null && Number.isFinite(input.originalPriceKes) && input.originalPriceKes > priceKes) {
      originalPriceKes = Math.round(input.originalPriceKes);
    }

    const validStatuses: ContentStatus[] = ["published", "draft", "pending_review"];
    if (!validStatuses.includes(input.status as ContentStatus)) {
      return { success: false, error: "Invalid publication status." };
    }

    const fileExt = getExt(input.fileName);
    if (!ALLOWED_MATERIAL_EXTS.has(fileExt)) {
      return { success: false, error: "Supported formats: PDF, DOCX, PPTX." };
    }

    const coverExt = input.coverFileName ? getExt(input.coverFileName) : null;
    if (coverExt && !ALLOWED_COVER_EXTS.has(coverExt)) {
      return { success: false, error: "Cover must be JPG, PNG, or WebP." };
    }

    const thumbnailExt = input.thumbnailFileName ? getExt(input.thumbnailFileName) : null;
    if (thumbnailExt && !ALLOWED_COVER_EXTS.has(thumbnailExt)) {
      return { success: false, error: "Thumbnail must be JPG, PNG, or WebP." };
    }

    let pageCount: number | null = null;
    if (input.pageCount != null && Number.isFinite(input.pageCount)) {
      const rounded = Math.round(input.pageCount);
      if (rounded < 1 || rounded > 5000) {
        return { success: false, error: "Page count must be between 1 and 5,000." };
      }
      pageCount = rounded;
    }

    const paths = buildMaterialPaths(input.materialId, fileExt, coverExt, Boolean(input.hasPreview), thumbnailExt);
    cleanupPaths.push(paths.filePath);
    if (paths.previewPath) cleanupPaths.push(paths.previewPath);
    if (paths.coverPath) cleanupPaths.push(paths.coverPath);
    if (paths.thumbnailPath) cleanupPaths.push(paths.thumbnailPath);

    const bucket = adminClient.storage.from("project-files");
    const { data: fileInfo, error: fileInfoErr } = await bucket.info(paths.filePath);
    if (fileInfoErr || !fileInfo || Number(fileInfo.size || 0) <= 0 || Number(fileInfo.size || 0) > MAX_MATERIAL_BYTES) {
      await bucket.remove(cleanupPaths);
      return { success: false, error: "Uploaded document could not be verified." };
    }

    if (paths.previewPath) {
      const { data: prevInfo } = await bucket.info(paths.previewPath);
      if (!prevInfo || Number(prevInfo.size || 0) <= 0 || Number(prevInfo.size || 0) > MAX_PREVIEW_BYTES) {
        await bucket.remove(cleanupPaths);
        return { success: false, error: "Uploaded preview PDF could not be verified." };
      }
    }

    if (paths.coverPath) {
      const { data: covInfo } = await bucket.info(paths.coverPath);
      if (!covInfo || Number(covInfo.size || 0) <= 0 || Number(covInfo.size || 0) > MAX_COVER_BYTES) {
        await bucket.remove(cleanupPaths);
        return { success: false, error: "Uploaded cover image could not be verified." };
      }
    }

    if (paths.thumbnailPath) {
      const { data: thumbInfo } = await bucket.info(paths.thumbnailPath);
      if (!thumbInfo || Number(thumbInfo.size || 0) <= 0 || Number(thumbInfo.size || 0) > MAX_COVER_BYTES) {
        await bucket.remove(cleanupPaths);
        return { success: false, error: "Uploaded thumbnail image could not be verified." };
      }
    }

    const insertRecord: Record<string, unknown> = {
      id: input.materialId,
      trainer_id: user.id,
      title,
      description,
      category,
      material_type: input.materialType,
      price_kes: Math.round(priceKes),
      original_price_kes: originalPriceKes,
      file_path: paths.filePath,
      preview_path: paths.previewPath,
      cover_path: paths.coverPath,
      status: input.status as ContentStatus,
    };
    if (paths.thumbnailPath) insertRecord.thumbnail_path = paths.thumbnailPath;
    if (pageCount != null) insertRecord.page_count = pageCount;

    const { data: created, error: insertErr } = await adminClient
      .from("projects")
      .insert(insertRecord)
      .select("id, title, status")
      .single();

    if (insertErr || !created) {
      await bucket.remove(cleanupPaths);
      return { success: false, error: insertErr?.message || "Could not create listing." };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/upload");
    revalidatePath("/projects");
    revalidatePath("/learn");

    return {
      success: true,
      projectId: created.id,
      title: created.title,
      status: created.status as ContentStatus,
    };
  } catch (err) {
    if (cleanupPaths.length) {
      await adminClient.storage.from("project-files").remove(cleanupPaths).catch(() => {});
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Could not save listing.",
    };
  }
}

export async function getProjectReviewInviteUrlAction(
  projectId: string
): Promise<{ success: true; url: string } | { success: false; error: string }> {
  try {
    await verifyAdmin();
    const adminClient = createAdminClient();
    const { data: project } = await adminClient
      .from("projects")
      .select("id, trainer_id")
      .eq("id", projectId)
      .maybeSingle();

    if (!project?.trainer_id) {
      return { success: false, error: "Listing not found." };
    }

    return {
      success: true,
      url: buildReviewInviteUrl(project.id, project.trainer_id),
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Could not generate reviewer link.",
    };
  }
}
