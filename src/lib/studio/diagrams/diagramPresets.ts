import type { FrameworkDiagramSpec, FrameworkNode } from "./diagramTypes";

/**
 * Publication-grade UNICEF Conceptual Framework of Malnutrition
 * (Manifestation -> Immediate Causes -> Underlying Causes -> Basic Causes)
 * modeled directly after the standard layered vector representation.
 */
export function buildUnicefMalnutritionFrameworkSpec(caption?: string): FrameworkDiagramSpec {
  return {
    kind: "framework",
    title: "UNICEF Conceptual Framework of Malnutrition",
    caption:
      caption ||
      "Figure 2.1: Conceptual Framework of Maternal and Child Malnutrition (Adapted from UNICEF, 2021)",
    theme: "unicef",
    tiers: [
      {
        id: "manifestation",
        label: "Manifestation",
        brace: true,
        nodes: [
          {
            id: "malnutrition",
            text: "Malnutrition",
            shape: "oval",
            tone: "teal",
          },
        ],
      },
      {
        id: "immediate",
        label: "Immediate Causes",
        brace: true,
        nodes: [
          {
            id: "intake",
            text: "Inadequate dietary intake",
            shape: "rect",
            tone: "green",
          },
          {
            id: "disease",
            text: "Disease",
            shape: "rect",
            tone: "green",
          },
        ],
      },
      {
        id: "underlying",
        label: "Underlying Causes",
        brace: true,
        overlap: true,
        nodes: [
          {
            id: "food",
            text: "Inadequate access to food",
            shape: "oval",
            tone: "sky",
          },
          {
            id: "care",
            text: "Inadequate care for children and women",
            shape: "oval",
            tone: "mint",
          },
          {
            id: "health",
            text: "Insufficient health services and unhealthy environment",
            shape: "oval",
            tone: "lilac",
          },
        ],
      },
      {
        id: "basic",
        label: "Basic Causes",
        brace: true,
        nodes: [
          {
            id: "resources",
            text: "Resources and control",
            subtitle: "Human, economic and organisational resources",
            shape: "rect",
            tone: "aqua",
          },
        ],
      },
    ],
    edges: [
      { from: "intake", to: "malnutrition", dir: "one" },
      { from: "disease", to: "malnutrition", dir: "one" },
      { from: "disease", to: "intake", dir: "one", offset: 7 },
      { from: "intake", to: "disease", dir: "one", offset: 7 },
      { from: "food", to: "intake", dir: "one" },
      { from: "care", to: "intake", dir: "one" },
      { from: "care", to: "disease", dir: "one" },
      { from: "health", to: "disease", dir: "one" },
      { from: "care", to: "malnutrition", dir: "both" },
      { from: "resources", to: "food", dir: "one" },
      { from: "resources", to: "care", dir: "one", label: "Inadequate Education" },
      { from: "resources", to: "health", dir: "one" },
    ],
  };
}

/**
 * Study-specific conceptual framework linking independent contextual drivers,
 * intervening health-system processes, and the study's dependent indicators.
 */
export function buildStudyConceptualFrameworkSpec(params: {
  topicTitle?: string;
  independentFactors?: string[];
  interveningProcesses?: string[];
  dependentOutcomes: string[];
  yearWindow?: string;
}): FrameworkDiagramSpec {
  const independents = (
    params.independentFactors?.length
      ? params.independentFactors
      : [
          "Household Food Access & Dietary Diversity",
          "Maternal Care & Feeding Practices",
          "WASH & Primary Health Environment",
        ]
  ).slice(0, 3);

  const intervening = (
    params.interveningProcesses?.length
      ? params.interveningProcesses
      : [
          "Kenya Nutrition Action Plan & County Health Cycles",
          params.yearWindow
            ? `Longitudinal Survey Window (${params.yearWindow})`
            : "Antenatal Counselling & Community Health Reach",
        ]
  ).slice(0, 2);

  const outcomes = (
    params.dependentOutcomes.length
      ? params.dependentOutcomes
      : ["Population Nutrition & Survival Status"]
  ).slice(0, 3);

  const indNodes: FrameworkNode[] = independents.map((text, idx) => ({
    id: `ind_${idx}`,
    text,
    shape: "oval",
    tone: (["sky", "mint", "lilac"][idx % 3] || "sky") as FrameworkNode["tone"],
  }));

  const intNodes: FrameworkNode[] = intervening.map((text, idx) => ({
    id: `int_${idx}`,
    text,
    shape: "rect",
    tone: "amber",
  }));

  const depNodes: FrameworkNode[] = outcomes.map((text, idx) => ({
    id: `dep_${idx}`,
    text,
    shape: "oval",
    tone: "teal",
  }));

  const edges: FrameworkDiagramSpec["edges"] = [];
  for (const ind of indNodes) {
    for (const iv of intNodes) {
      edges.push({ from: ind.id, to: iv.id, dir: "one" });
    }
  }
  for (const iv of intNodes) {
    for (const dep of depNodes) {
      edges.push({ from: iv.id, to: dep.id, dir: "one", tone: "teal" });
    }
  }

  return {
    kind: "framework",
    title: "Study Conceptual Framework",
    caption: params.topicTitle
      ? `Figure 2.2: Conceptual Variable Linkages for ${params.topicTitle}`
      : "Figure 2.2: Conceptual Variable Linkages Guiding the Study",
    theme: "academic",
    tiers: [
      {
        id: "dependent",
        label: "Dependent Outcomes",
        brace: true,
        nodes: depNodes,
      },
      {
        id: "intervening",
        label: "Intervening Context",
        brace: true,
        nodes: intNodes,
      },
      {
        id: "independent",
        label: "Independent Drivers",
        brace: true,
        overlap: indNodes.length > 1,
        nodes: indNodes,
      },
    ],
    edges,
  };
}
