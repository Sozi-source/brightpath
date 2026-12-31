import {
  generateJson,
  isBusinessPlanProviderConfigured,
  type BusinessPlanAIProvider,
} from "../business-plan/businessPlanGeneration";
import { buildStudyConceptualFrameworkSpec } from "./diagramPresets";
import { renderDiagramSvg, renderFrameworkSvg } from "./diagramSvg";
import type {
  DiagramNodeShape,
  DiagramTone,
  FrameworkDiagramSpec,
  FrameworkEdge,
  FrameworkNode,
  FrameworkTier,
  RenderedDiagram,
} from "./diagramTypes";

const VALID_SHAPES = new Set<DiagramNodeShape>(["oval", "rect", "rounded", "pill"]);
const VALID_TONES = new Set<DiagramTone>([
  "teal",
  "green",
  "sky",
  "mint",
  "lilac",
  "aqua",
  "indigo",
  "amber",
  "rose",
  "slate",
]);

function normalizeFrameworkSpec(
  raw: Record<string, unknown>,
  fallbackTitle?: string
): FrameworkDiagramSpec | null {
  const rawTiers = Array.isArray(raw.tiers) ? raw.tiers : [];
  if (rawTiers.length < 2 || rawTiers.length > 5) return null;

  const validNodeIds = new Set<string>();
  const tiers: FrameworkTier[] = [];

  for (let tIdx = 0; tIdx < rawTiers.length; tIdx += 1) {
    const tObj = rawTiers[tIdx] as Record<string, unknown> | null;
    if (!tObj || typeof tObj !== "object" || !Array.isArray(tObj.nodes)) continue;

    const nodes: FrameworkNode[] = [];
    for (let nIdx = 0; nIdx < Math.min(tObj.nodes.length, 4); nIdx += 1) {
      const nObj = tObj.nodes[nIdx] as Record<string, unknown> | null;
      if (!nObj || typeof nObj !== "object") continue;
      const text = typeof nObj.text === "string" ? nObj.text.trim().slice(0, 90) : "";
      if (!text) continue;
      const rawId =
        typeof nObj.id === "string" && nObj.id.trim()
          ? nObj.id.trim().replace(/[^a-zA-Z0-9_-]/g, "")
          : `t${tIdx}_n${nIdx}`;
      const id = validNodeIds.has(rawId) ? `${rawId}_${tIdx}_${nIdx}` : rawId;
      validNodeIds.add(id);

      const shape =
        typeof nObj.shape === "string" && VALID_SHAPES.has(nObj.shape as DiagramNodeShape)
          ? (nObj.shape as DiagramNodeShape)
          : undefined;
      const tone =
        typeof nObj.tone === "string" && VALID_TONES.has(nObj.tone as DiagramTone)
          ? (nObj.tone as DiagramTone)
          : undefined;
      const subtitle =
        typeof nObj.subtitle === "string" && nObj.subtitle.trim()
          ? nObj.subtitle.trim().slice(0, 110)
          : undefined;

      nodes.push({ id, text, subtitle, shape, tone });
    }

    if (nodes.length > 0) {
      tiers.push({
        id: typeof tObj.id === "string" ? tObj.id : `tier_${tIdx}`,
        label: typeof tObj.label === "string" ? tObj.label.trim().slice(0, 32) : undefined,
        brace: tObj.brace !== false,
        overlap: Boolean(tObj.overlap && nodes.length > 1),
        nodes,
      });
    }
  }

  if (tiers.length < 2) return null;

  const rawEdges = Array.isArray(raw.edges) ? raw.edges : [];
  const edges: FrameworkEdge[] = [];
  for (const eRaw of rawEdges.slice(0, 20)) {
    const eObj = eRaw as Record<string, unknown> | null;
    if (!eObj || typeof eObj !== "object") continue;
    const from = typeof eObj.from === "string" ? eObj.from.trim() : "";
    const to = typeof eObj.to === "string" ? eObj.to.trim() : "";
    if (!validNodeIds.has(from) || !validNodeIds.has(to) || from === to) continue;
    edges.push({
      from,
      to,
      dir: eObj.dir === "both" ? "both" : "one",
      label: typeof eObj.label === "string" && eObj.label.trim() ? eObj.label.trim().slice(0, 40) : undefined,
      tone:
        eObj.tone === "teal" || eObj.tone === "accent" || eObj.tone === "muted"
          ? eObj.tone
          : undefined,
    });
  }

  return {
    kind: "framework",
    title:
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title.trim().slice(0, 90)
        : fallbackTitle,
    caption:
      typeof raw.caption === "string" && raw.caption.trim()
        ? raw.caption.trim().slice(0, 140)
        : undefined,
    theme: "academic",
    tiers,
    edges,
  };
}

export function formatFrameworkCodeBlock(spec: FrameworkDiagramSpec): string {
  return `\`\`\`framework\n${JSON.stringify(spec)}\n\`\`\``;
}

/**
 * Generates a structured conceptual/process framework using an LLM (strict JSON schema only,
 * never raster pixels) and renders it deterministically to crisp vector SVG.
 * Falls back to a deterministic study framework if no AI provider is configured or AI fails.
 */
export async function generateStructuredFrameworkDiagram(params: {
  topicTitle: string;
  contextSummary?: string;
  dependentOutcomes?: string[];
  preferredProvider?: BusinessPlanAIProvider;
}): Promise<{ spec: FrameworkDiagramSpec; rendered: RenderedDiagram; markdownBlock: string; usedAi: boolean }> {
  const provider: BusinessPlanAIProvider | null =
    params.preferredProvider && isBusinessPlanProviderConfigured(params.preferredProvider)
      ? params.preferredProvider
      : isBusinessPlanProviderConfigured("gemini")
        ? "gemini"
        : isBusinessPlanProviderConfigured("groq")
          ? "groq"
          : null;

  if (provider) {
    const prompt = [
      "You are designing a crisp, publication-grade academic conceptual framework diagram (like UNICEF / ResearchGate conceptual models).",
      "Output ONLY valid JSON matching this exact structure (no prose, no markdown fences, no coordinates):",
      '{',
      '  "kind": "framework",',
      '  "title": "Short diagram title (<= 8 words)",',
      '  "caption": "Figure 2.1: ...",',
      '  "tiers": [',
      '    { "label": "Dependent Outcomes", "brace": true, "nodes": [{ "id": "dep1", "text": "Short label (2-5 words)", "shape": "oval", "tone": "teal" }] },',
      '    { "label": "Immediate / Mediating", "brace": true, "nodes": [{ "id": "med1", "text": "...", "shape": "rect", "tone": "green" }, { "id": "med2", "text": "...", "shape": "rect", "tone": "green" }] },',
      '    { "label": "Underlying Drivers", "brace": true, "overlap": true, "nodes": [{ "id": "u1", "text": "...", "shape": "oval", "tone": "sky" }, { "id": "u2", "text": "...", "shape": "oval", "tone": "mint" }, { "id": "u3", "text": "...", "shape": "oval", "tone": "lilac" }] },',
      '    { "label": "Basic Determinants", "brace": true, "nodes": [{ "id": "b1", "text": "...", "subtitle": "Optional short sub-note", "shape": "rect", "tone": "aqua" }] }',
      '  ],',
      '  "edges": [',
      '    { "from": "med1", "to": "dep1", "dir": "one" },',
      '    { "from": "med1", "to": "med2", "dir": "both" }',
      '  ]',
      '}',
      "",
      "Rules:",
      "- Use 3 to 4 tiers ordered top-to-bottom from Manifestation/Outcomes down to Basic/Independent Determinants.",
      "- Maximum 3 nodes per tier. Keep node labels concise (2-7 words) so they fit cleanly inside shapes.",
      "- Allowed shapes: oval, rect, rounded, pill. Allowed tones: teal, green, sky, mint, lilac, aqua, indigo, amber, slate.",
      "- Every edge `from` and `to` must match an exact node `id` in `tiers`.",
      `Topic: ${params.topicTitle}`,
      params.dependentOutcomes?.length
        ? `Primary Outcomes: ${params.dependentOutcomes.join(", ")}`
        : "",
      params.contextSummary ? `Study Context: ${params.contextSummary.slice(0, 800)}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const json = await generateJson(prompt, provider, { maxTokens: 1600 });
      const spec = normalizeFrameworkSpec(json, params.topicTitle);
      if (spec) {
        const rendered = renderFrameworkSvg(spec);
        return {
          spec,
          rendered,
          markdownBlock: formatFrameworkCodeBlock(spec),
          usedAi: true,
        };
      }
    } catch (err) {
      console.warn("[diagramAi] Falling back to deterministic conceptual framework:", err);
    }
  }

  const fallbackSpec = buildStudyConceptualFrameworkSpec({
    topicTitle: params.topicTitle,
    dependentOutcomes: params.dependentOutcomes?.length
      ? params.dependentOutcomes
      : [params.topicTitle],
  });
  return {
    spec: fallbackSpec,
    rendered: renderDiagramSvg("framework", JSON.stringify(fallbackSpec)),
    markdownBlock: formatFrameworkCodeBlock(fallbackSpec),
    usedAi: false,
  };
}
