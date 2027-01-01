"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient, getServerDbClient } from "@/lib/supabase/admin";
import { verifyReviewInviteToken } from "@/lib/billing/reviewInvites";
import { revalidatePath } from "next/cache";

export type ReviewActionState = {
  status: "idle" | "saved" | "error";
  message?: string;
};

async function saveProjectReview(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in to submit a review.");

  const projectId = formData.get("projectId")?.toString();
  const rating = Number(formData.get("rating"));
  const comment = formData.get("comment")?.toString().trim() || "";
  const reviewToken = formData.get("reviewToken")?.toString().trim() || null;
  if (!projectId || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 1000) {
    throw new Error("Choose a rating from 1 to 5 stars.");
  }

  const adminClient = createAdminClient();
  const { data: project } = await adminClient
    .from("projects")
    .select("trainer_id, status")
    .eq("id", projectId)
    .maybeSingle();
  if (!project) throw new Error("Resource not found.");

  const hasValidReviewInvite = verifyReviewInviteToken(projectId, project.trainer_id, reviewToken);
  if (project.trainer_id === user.id) throw new Error("You cannot review your own listing.");
  if (project.status !== "published" && !hasValidReviewInvite) {
    throw new Error("This resource is not open for public reviews.");
  }

  const db = getServerDbClient(supabase);
  const { data: order } = await db
    .from("orders")
    .select("id")
    .eq("student_id", user.id)
    .eq("project_id", projectId)
    .eq("status", "paid")
    .maybeSingle();
  if (!order && !hasValidReviewInvite) throw new Error("Only buyers can review this project.");

  const writeClient = hasValidReviewInvite ? adminClient : db;
  const { error } = await writeClient.from("project_reviews").upsert(
    {
      project_id: projectId,
      student_id: user.id,
      rating,
      comment,
    },
    { onConflict: "project_id,student_id" }
  );
  if (error) throw new Error(error.message || "Could not save your review.");
  revalidatePath("/library");
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
}

export async function submitProjectReview(formData: FormData) {
  await saveProjectReview(formData);
}

export async function submitProjectReviewStateAction(
  _prevState: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    await saveProjectReview(formData);
    return { status: "saved", message: "Review saved" };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not save your review.",
    };
  }
}

export async function updateStudentPersonalizationAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in required.");

  const fullName = formData.get("fullName")?.toString().trim();
  const admissionNumber = formData.get("admissionNumber")?.toString().trim();
  const institution = formData.get("institution")?.toString().trim();
  const phone = formData.get("phone")?.toString().trim();
  const course = formData.get("course")?.toString().trim();
  const rawLevel = formData.get("level")?.toString().trim().toLowerCase();

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!currentProfile || currentProfile.role === "admin") {
    return { success: true };
  }

  const updates: Record<string, string> = {};
  if (fullName) updates.full_name = fullName;
  if (admissionNumber) updates.admission_number = admissionNumber;
  if (institution) updates.institution = institution;
  if (phone) updates.phone = phone;
  if (course) updates.course = course;
  if (rawLevel === "craft" || rawLevel === "certificate") {
    updates.level = "craft";
  } else if (rawLevel === "diploma") {
    updates.level = "diploma";
  }

  if (Object.keys(updates).length > 0) {
    const { error } = await supabase.from("profiles").update(updates).eq("id", user.id);
    if (error) console.error("Could not update profile:", error);
  }

  revalidatePath("/library");
  return { success: true };
}
