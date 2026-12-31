import { createAdminClient } from "@/lib/supabase/admin";

const STARTER_BOILERPLATE_MAX_WORDS = 45;

export interface SectionOriginInput {
  id: string;
  current_text?: string | null;
  starterTemplate?: string | null;
}

/**
 * Determines which workspace sections were populated by an automated AI/template
 * builder (e.g., Set & Build, Research Builder, Draft Refiner, or prebuilt blueprint)
 * rather than manually written by the student.
 *
 * Manual student writing remains readable & editable in Sandbox, while
 * bulk-generated content stays redacted until Production is unlocked.
 */
export async function getBulkGeneratedSectionIds(
  sections: SectionOriginInput[]
): Promise<Set<string>> {
  const bulkIds = new Set<string>();
  const nonEmptySections = sections.filter((s) => Boolean(s.current_text?.trim()));
  if (nonEmptySections.length === 0) {
    return bulkIds;
  }

  const admin = createAdminClient();
  const sectionIds = nonEmptySections.map((s) => s.id);

  const { data: versions, error } = await admin
    .from("section_versions")
    .select("section_id, source")
    .in("section_id", sectionIds)
    .in("source", ["ai_generated_draft", "student_typed", "student_accepted_suggestion"]);

  if (error) {
    // Fail safe: if audit versions cannot be read, treat substantial existing text as generated.
    for (const sec of nonEmptySections) {
      const text = (sec.current_text || "").trim();
      const words = text.split(/\s+/).filter(Boolean).length;
      if (text !== (sec.starterTemplate || "").trim() && words >= STARTER_BOILERPLATE_MAX_WORDS) {
        bulkIds.add(sec.id);
      }
    }
    return bulkIds;
  }

  const hasAiDraft = new Set<string>();
  const hasStudentTyped = new Set<string>();

  for (const row of versions || []) {
    if (row.source === "ai_generated_draft") {
      hasAiDraft.add(row.section_id);
    } else if (row.source === "student_typed" || row.source === "student_accepted_suggestion") {
      hasStudentTyped.add(row.section_id);
    }
  }

  for (const sec of nonEmptySections) {
    if (hasAiDraft.has(sec.id)) {
      bulkIds.add(sec.id);
      continue;
    }
    if (hasStudentTyped.has(sec.id)) {
      // Student wrote/saved this section manually -> stays readable & editable in Sandbox.
      continue;
    }
    // No version history: allow short boilerplate starterTemplate, redact large prebuilt sections.
    const text = (sec.current_text || "").trim();
    const starter = (sec.starterTemplate || "").trim();
    if (starter && text === starter) {
      continue;
    }
    const words = text.split(/\s+/).filter(Boolean).length;
    if (words >= STARTER_BOILERPLATE_MAX_WORDS) {
      bulkIds.add(sec.id);
    }
  }

  return bulkIds;
}

export async function isSectionBulkGenerated(section: SectionOriginInput): Promise<boolean> {
  if (!section.current_text?.trim()) return false;
  const set = await getBulkGeneratedSectionIds([section]);
  return set.has(section.id);
}
