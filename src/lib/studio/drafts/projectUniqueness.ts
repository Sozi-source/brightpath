import { hashSeed, ngramOverlap } from "../research/researchSimilarity";
import type { StudentEvidencePacket, ProjectUniquenessMatch, WorkspaceType } from "@/types/database";

export interface ProjectUniquenessInput {
  id?: string;
  workspaceType: WorkspaceType;
  course?: string | null;
  level?: string | null;
  title?: string | null;
  problemArea?: string | null;
  studentEvidence?: StudentEvidencePacket | null;
  specs?: Record<string, unknown> | null;
  manuscript?: string | null;
}

export interface ProjectUniquenessAssessment {
  status: "clear" | "review" | "blocked";
  score: number;
  fingerprint: string;
  matches: ProjectUniquenessMatch[];
}

const STOP_WORDS = new Set([
  "a", "an", "and", "among", "are", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "using", "with",
]);

function clean(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function tokens(value: string): Set<string> {
  return new Set(
    clean(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
  );
}

function tokenOverlap(a: string, b: string): number {
  const left = tokens(a);
  const right = tokens(b);
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const word of left) if (right.has(word)) shared += 1;
  return shared / new Set([...left, ...right]).size;
}

function specText(specs: Record<string, unknown> | null | undefined): string {
  if (!specs) return "";
  const values = [
    specs.businessName,
    specs.industrySector,
    specs.primaryProduct,
    specs.productDescription,
    specs.locationRationale,
    specs.targetCustomersDescription,
    specs.totalMarketPopulation,
    specs.independentResearchNotes,
    specs.independentSources,
    specs.researchSetup && JSON.stringify(specs.researchSetup),
  ];
  return values.filter((value) => typeof value === "string").join(" ");
}

export function uniquenessCorpus(input: ProjectUniquenessInput): string {
  const evidence = input.studentEvidence || {};
  return [
    input.workspaceType,
    input.course,
    input.level,
    input.title,
    input.problemArea,
    evidence.researchNotes,
    evidence.localContext,
    evidence.evidenceGap,
    (evidence.sources || []).join(" "),
    specText(input.specs),
  ].filter(Boolean).join(" ");
}

export function buildProjectFingerprint(input: ProjectUniquenessInput): string {
  const corpus = uniquenessCorpus(input).toLowerCase().replace(/\s+/g, " ").trim();
  return hashSeed(corpus).toString(16).padStart(8, "0");
}

export function compareProjectUniqueness(candidate: ProjectUniquenessInput, other: ProjectUniquenessInput): number {
  const candidateTitle = clean(candidate.title);
  const otherTitle = clean(other.title);
  const candidateCorpus = uniquenessCorpus(candidate);
  const otherCorpus = uniquenessCorpus(other);
  const titleScore = Math.max(tokenOverlap(candidateTitle, otherTitle), ngramOverlap(candidateTitle, otherTitle, 3));
  const evidenceScore = tokenOverlap(candidateCorpus, otherCorpus);
  const manuscriptScore = candidate.manuscript && other.manuscript
    ? ngramOverlap(candidate.manuscript, other.manuscript, 8)
    : 0;
  const sameType = candidate.workspaceType === other.workspaceType ? 1 : 0;
  const sameCourse = clean(candidate.course).toLowerCase() === clean(other.course).toLowerCase() ? 1 : 0;
  return Math.min(1, (titleScore * 0.5) + (evidenceScore * 0.25) + (manuscriptScore * 0.15) + (sameType * 0.05) + (sameCourse * 0.05));
}

export function classifyUniqueness(score: number): ProjectUniquenessAssessment["status"] {
  if (score >= 0.78) return "blocked";
  if (score >= 0.58) return "review";
  return "clear";
}

export function assessProjectUniqueness(
  candidate: ProjectUniquenessInput,
  others: ProjectUniquenessInput[]
): ProjectUniquenessAssessment {
  const matches = others
    .filter((other) => other.id && other.id !== candidate.id)
    .map((other) => ({
      workspaceId: other.id as string,
      title: other.title || null,
      score: Number(compareProjectUniqueness(candidate, other).toFixed(3)),
      band: "review" as const,
    }))
    .filter((match) => match.score >= 0.58)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((match) => ({ ...match, band: match.score >= 0.78 ? "blocked" as const : "review" as const }));
  const score = matches[0]?.score || 0;
  return {
    status: classifyUniqueness(score),
    score,
    fingerprint: buildProjectFingerprint(candidate),
    matches,
  };
}
