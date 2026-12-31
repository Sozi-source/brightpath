import type { WorkspaceLevel, WorkspaceType } from "@/types/database";

export interface TopicPolishBrief {
  engine: "deterministic-topic-polisher-v1";
  title: string;
  problemStatement: string;
  generalObjective: string;
  specificObjectives: string[];
  studyDesign: string;
  scope: string;
  evidencePlan: string[];
}

function tidy(value: string | null | undefined) {
  return (value || "").replace(/\s+/g, " ").trim();
}

export function polishApprovedTopic(input: {
  workspaceType: WorkspaceType;
  level: WorkspaceLevel;
  course: string;
  title: string | null;
  problemArea: string | null;
}): TopicPolishBrief {
  const title = tidy(input.title) || "Approved project topic";
  const problemStatement = tidy(input.problemArea) || "Problem statement evidence to be confirmed by the student.";
  const levelLabel = input.level === "craft" ? "Certificate / Craft" : "Diploma";

  if (input.workspaceType === "trade_fabrication") {
    return {
      engine: "deterministic-topic-polisher-v1",
      title,
      problemStatement,
      generalObjective: `To develop and document a practical formulation project for ${title}.`,
      specificObjectives: [
        "To define the product specification, intended use, and quality requirements stated in the approved topic.",
        "To document the formulation, processing method, equipment, materials, and safety controls required for the project.",
        "To identify verification tests, evidence gaps, and practical limitations before final submission.",
      ],
      studyDesign: `Applied formulation project at ${levelLabel} level under ${tidy(input.course) || "the approved course"}.`,
      scope: "The project is limited to the approved product, process, setting, and evidence supplied by the student.",
      evidencePlan: [
        "Add the student’s formulation rationale and local operating assumptions.",
        "Attach dated supplier, process, safety, or quality references where available.",
        "Mark unverified measurements, approvals, and performance claims for confirmation.",
      ],
    };
  }

  return {
    engine: "deterministic-topic-polisher-v1",
    title,
    problemStatement,
    generalObjective: `To examine the approved topic using structured secondary evidence: ${title}.`,
    specificObjectives: [
      "To define the study population, setting, variables, and timeframe stated in the approved topic.",
      "To synthesize relevant evidence from approved secondary sources.",
      "To identify evidence gaps and practical implications linked to the approved problem.",
    ],
    studyDesign: "Descriptive cross-sectional research using secondary data only.",
    scope: `The study is limited to the approved topic, ${levelLabel} standard, stated course context, and verified secondary evidence.`,
    evidencePlan: [
      "Collect at least three approved sources relevant to the topic.",
      "Record each source’s title, year, setting, population, and relevant finding.",
      "Keep local assumptions separate from verified evidence and mark gaps for confirmation.",
    ],
  };
}
