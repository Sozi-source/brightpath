import type { SupabaseClient } from "@supabase/supabase-js";
import {
  assessProjectUniqueness,
  type ProjectUniquenessAssessment,
  type ProjectUniquenessInput,
} from "./projectUniqueness";

type WorkspaceRow = {
  id: string;
  workspace_type: ProjectUniquenessInput["workspaceType"];
  level: string | null;
  course: string | null;
  title: string | null;
  problem_area: string | null;
  student_evidence: ProjectUniquenessInput["studentEvidence"];
  business_plan_specs: Record<string, unknown> | null;
};

export async function assessWorkspaceUniqueness(
  db: SupabaseClient,
  candidate: ProjectUniquenessInput
): Promise<ProjectUniquenessAssessment> {
  const { data: rows, error } = await db
    .from("project_workspaces")
    .select("id, workspace_type, level, course, title, problem_area, student_evidence, business_plan_specs")
    .eq("workspace_type", candidate.workspaceType)
    .neq("id", candidate.id || "00000000-0000-0000-0000-000000000000")
    .limit(500);
  if (error) throw new Error(error.message || "Could not compare project uniqueness.");

  const workspaces = (rows || []) as WorkspaceRow[];
  const ids = workspaces.map((row) => row.id);
  let sectionsByWorkspace = new Map<string, string>();
  if (candidate.manuscript && ids.length > 0) {
    const { data: sections, error: sectionError } = await db
      .from("workspace_sections")
      .select("workspace_id, current_text")
      .in("workspace_id", ids);
    if (sectionError) throw new Error(sectionError.message || "Could not compare project manuscripts.");
    sectionsByWorkspace = new Map<string, string>();
    for (const section of sections || []) {
      const prior = sectionsByWorkspace.get(section.workspace_id) || "";
      sectionsByWorkspace.set(section.workspace_id, `${prior}\n${section.current_text || ""}`);
    }
  }

  return assessProjectUniqueness(
    candidate,
    workspaces.map((row) => ({
      id: row.id,
      workspaceType: row.workspace_type,
      level: row.level,
      course: row.course,
      title: row.title,
      problemArea: row.problem_area,
      studentEvidence: row.student_evidence,
      specs: row.business_plan_specs,
      manuscript: sectionsByWorkspace.get(row.id) || null,
    }))
  );
}

export async function saveWorkspaceUniqueness(
  db: SupabaseClient,
  workspaceId: string,
  assessment: ProjectUniquenessAssessment
) {
  const { error } = await db
    .from("project_workspaces")
    .update({
      project_fingerprint: assessment.fingerprint,
      uniqueness_status: assessment.status,
      uniqueness_score: assessment.score,
      uniqueness_matches: assessment.matches,
    })
    .eq("id", workspaceId);
  if (error) throw new Error(error.message || "Could not save project uniqueness review.");
}
