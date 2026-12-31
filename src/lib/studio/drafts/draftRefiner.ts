import type { WorkspaceLevel, WorkspaceType } from "@/types/database";
import { buildCompleteBusinessPlan } from "../business-plan/businessPlanBuilder";
import {
  generateJson,
  resolveAvailableBusinessPlanProvider,
  type BusinessPlanAIProvider,
} from "../business-plan/businessPlanGeneration";
import { getBusinessModelConflictFindings } from "../business-plan/businessPlanProfiles";
import {
  resolveBusinessPlanModel,
  type BusinessPlanModel,
  type BusinessPlanSpecs,
} from "../business-plan/businessPlanTypes";
import { getWorkspaceSections, type SectionDef } from "../templates";

export interface DraftSectionInput {
  key: string;
  title: string;
  guidance: string;
  minWords: number;
  matchedText: string;
}

export interface RefinedSectionOutput {
  section_key: string;
  title: string;
  content: string;
  rawDraftText: string;
  wordCount: number;
  usedAi: boolean;
}

export interface RefineDraftParams {
  workspaceType: WorkspaceType;
  level: WorkspaceLevel;
  course: string;
  title: string;
  problemArea: string;
  candidateName: string;
  admissionNumber: string;
  institutionName: string;
  supervisorName: string;
  isAdminMaster?: boolean;
  mappedSections: DraftSectionInput[];
  unmappedText: string;
  businessSpecs?: Partial<BusinessPlanSpecs> | null;
  aiProvider?: BusinessPlanAIProvider;
}

export interface RefineDraftResult {
  sections: RefinedSectionOutput[];
  resolvedBusinessSpecs: BusinessPlanSpecs | null;
  usedAi: boolean;
  aiRefinedCount: number;
  warnings: string[];
}

function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
}

function normalizeSectionMarkdown(title: string, body: string): string {
  const trimmed = body.trim();
  if (!trimmed) return `### ${title}\n\n[Add verified content aligned to: ${title}]`;

  // Strip redundant leading heading if it duplicates the section title
  const lines = trimmed.split("\n");
  const firstLine = lines[0].trim();
  const cleanTitle = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  const cleanFirst = firstLine.replace(/^#{1,4}\s+/, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const rest =
    cleanFirst && (cleanFirst === cleanTitle || cleanFirst.includes(cleanTitle))
      ? lines.slice(1).join("\n").trim()
      : trimmed;

  // Promote subheadings inside body to #### if they duplicate ###
  const normalizedBody = rest.replace(/^###\s+(?!\d+\.\d+\b)/gm, "#### ");
  return `### ${title}\n\n${normalizedBody}`.trim();
}

function buildAcademicPreliminaryFallback(
  def: SectionDef,
  matchedText: string,
  params: RefineDraftParams
): string {
  const cleanDraft = matchedText.replace(/^#{1,4}\s+[^\n]+\n+/, "").trim();
  const isMaster = Boolean(params.isAdminMaster || params.candidateName === "{{CANDIDATE_NAME}}");
  if (def.key === "prelim.declaration") {
    if (!isMaster && cleanDraft.length >= 80) {
      return normalizeSectionMarkdown(def.title, cleanDraft);
    }
    return [
      `### ${def.title}`,
      "",
      "**DECLARATION BY CANDIDATE**",
      `I declare that this ${params.workspaceType === "trade_fabrication" ? "trade project" : "research project"} report titled **" + params.title + "** is my original work and has not been presented for examination or award in any other institution.`,
      "",
      `Candidate Name: **${params.candidateName}**`,
      `Admission Number: **${params.admissionNumber}**`,
      `Course: **${params.course}**`,
      `Institution: **${params.institutionName}**`,
      "Signature: __________________________  Date: ________________",
      "",
      "**APPROVAL BY SUPERVISOR**",
      "This project report has been submitted for examination with my approval as the institutional supervisor.",
      "",
      `Supervisor Name: **${params.supervisorName}**`,
      `Institution: **${params.institutionName}**`,
      "Signature: __________________________  Date: ________________",
    ].join("\n");
  }

  if (def.key === "prelim.dedication") {
    return normalizeSectionMarkdown(
      def.title,
      (!isMaster && cleanDraft) ||
        "This work is dedicated to my family, mentors, and trainers for their steadfast encouragement throughout my studies."
    );
  }

  if (def.key === "prelim.acknowledgements") {
    return normalizeSectionMarkdown(
      def.title,
      (!isMaster && cleanDraft) ||
        `I express sincere gratitude to ${params.institutionName}, my supervisor ${params.supervisorName}, and all colleagues who supported the completion of this project.`
    );
  }

  if (def.key === "prelim.acronyms") {
    if (cleanDraft) return normalizeSectionMarkdown(def.title, cleanDraft);
    return [
      `### ${def.title}`,
      "",
      "| Acronym / Abbreviation | Full Meaning |",
      "| :--- | :--- |",
      "| **KNEC** | Kenya National Examinations Council |",
      "| **TVET** | Technical and Vocational Education and Training |",
      "| **MOH** | Ministry of Health |",
      "| **WHO** | World Health Organization |",
      "| **KEBS** | Kenya Bureau of Standards |",
    ].join("\n");
  }

  return "";
}

function buildDeterministicAcademicFallback(
  def: SectionDef,
  matchedText: string,
  params: RefineDraftParams
): string {
  if (
    ["prelim.declaration", "prelim.dedication", "prelim.acknowledgements", "prelim.acronyms"].includes(def.key)
  ) {
    return buildAcademicPreliminaryFallback(def, matchedText, params);
  }

  if (matchedText.trim()) {
    const base = normalizeSectionMarkdown(def.title, matchedText);
    const words = countWords(base);
    if (words >= Math.max(40, Math.floor((def.minWords || 60) * 0.75))) {
      return base;
    }
    return `${base}\n\n#### KNEC Alignment Note\n- **Section Requirement:** ${def.guidance}\n- **Action Needed:** Expand the draft above with verified evidence for **${params.title}** (${params.level === "diploma" ? "Diploma" : "Certificate"} standard, target ${def.minWords || 60}+ words). [Confirm locally]`;
  }

  const secNum = def.title.match(/^(\d+\.\d+)\b/)?.[1];
  const sub1 = secNum ? `${secNum}.1` : "1.";
  const levelNote =
    params.level === "diploma"
      ? "Apply Diploma-level analytical depth (including descriptive and inferential statistical framing where empirical data is presented)."
      : "Apply Certificate-level clarity using concise descriptive summaries and structured tables where applicable.";

  return [
    `### ${def.title}`,
    "",
    `#### ${sub1} Scope and Candidate Context`,
    `This section addresses **${def.title}** for **${params.title}** (${params.course}). ${def.guidance}`,
    "",
    `1. **Draft Requirement:** ${def.guidance}`,
    `2. **Academic Standard:** ${levelNote}`,
    `3. **Evidence Status:** This section was not explicitly identified in the uploaded draft. Populate candidate-collected findings, measurements, or verified citations here. [Confirm locally]`,
  ].join("\n");
}

function buildFullBusinessSpecs(params: RefineDraftParams): BusinessPlanSpecs {
  const incoming = params.businessSpecs || {};
  const businessModel: BusinessPlanModel = resolveBusinessPlanModel({
    ...incoming,
    industrySector: incoming.industrySector || "Nutrition, Health & Applied Enterprise",
    primaryProduct: incoming.primaryProduct || params.title,
  });

  const isMaster = Boolean(params.isAdminMaster || params.candidateName === "{{CANDIDATE_NAME}}");
  const cleanBusinessName =
    incoming.businessName?.trim() ||
    params.title.replace(/^business\s+plan\s+for\s+/i, "").trim() ||
    "Candidate Enterprise";

  const sellingPrice =
    typeof incoming.unitSellingPrice === "number" && incoming.unitSellingPrice > 0
      ? incoming.unitSellingPrice
      : 0;
  const unitCost =
    typeof incoming.unitCostOfProduction === "number" && incoming.unitCostOfProduction >= 0
      ? incoming.unitCostOfProduction
      : 0;
  const monthlyUnits =
    typeof incoming.monthlyProductionUnitsYear1 === "number" && incoming.monthlyProductionUnitsYear1 > 0
      ? incoming.monthlyProductionUnitsYear1
      : 0;

  return {
    businessModel,
    businessName: cleanBusinessName,
    tagline: incoming.tagline?.trim() || `${cleanBusinessName} — Quality Value-Added Solutions`,
    industrySector: incoming.industrySector?.trim() || "Applied Enterprise & Services",
    formOfOwnership: incoming.formOfOwnership || "Sole Proprietorship",
    registrationType: incoming.registrationType?.trim() || "Business Name Registration (Cap 499)",
    candidateName: isMaster ? "{{CANDIDATE_NAME}}" : incoming.candidateName?.trim() || params.candidateName || "Candidate",
    admissionNumber: isMaster ? "{{ADMISSION_NUMBER}}" : incoming.admissionNumber?.trim() || params.admissionNumber || "ADM/2026/001",
    institutionName: isMaster ? "{{INSTITUTION_NAME}}" : incoming.institutionName?.trim() || params.institutionName || "TVET Training Institute",
    supervisorName: isMaster ? "{{SUPERVISOR_NAME}}" : incoming.supervisorName?.trim() || params.supervisorName || "Project Supervisor",
    course: incoming.course?.trim() || params.course,
    level: params.level,
    ownerQualifications: incoming.ownerQualifications?.trim() || `${params.level === "diploma" ? "Diploma" : "Certificate"} in ${params.course}`,
    dedicationText: isMaster ? "" : incoming.dedicationText?.trim() || "",
    acknowledgementsText: isMaster ? "" : incoming.acknowledgementsText?.trim() || "",
    county: incoming.county?.trim() || (isMaster ? "{{TARGET_COUNTY}}" : "Kiambu"),
    townOrMarket: incoming.townOrMarket?.trim() || (isMaster ? "{{TARGET_TOWN}}" : "Thika"),
    streetOrBuilding: incoming.streetOrBuilding?.trim() || (isMaster ? "{{STREET_ADDRESS}}" : "[Confirm local premises]"),
    postalAddress: incoming.postalAddress?.trim() || (isMaster ? "{{POSTAL_ADDRESS}}" : "[Confirm postal address]"),
    email: incoming.email?.trim() || (isMaster ? "{{EMAIL_ADDRESS}}" : "[Confirm business email]"),
    phone: incoming.phone?.trim() || (isMaster ? "{{PHONE_NUMBER}}" : "[Confirm business phone]"),
    locationRationale:
      incoming.locationRationale?.trim() ||
      params.problemArea ||
      "Selected for accessible customer footfall, transport linkages, and utility availability. [Confirm locally]",
    primaryProduct: incoming.primaryProduct?.trim() || cleanBusinessName,
    productDescription:
      incoming.productDescription?.trim() ||
      params.problemArea ||
      `Core offering delivered by ${cleanBusinessName}. [Confirm specifications locally]`,
    productPackaging: incoming.productPackaging?.trim() || "Standardized packaging / service delivery format [Confirm locally]",
    unitSellingPrice: sellingPrice,
    unitCostOfProduction: unitCost,
    monthlyProductionUnitsYear1: monthlyUnits,
    annualGrowthRateYear2: typeof incoming.annualGrowthRateYear2 === "number" ? incoming.annualGrowthRateYear2 : 0.15,
    annualGrowthRateYear3: typeof incoming.annualGrowthRateYear3 === "number" ? incoming.annualGrowthRateYear3 : 0.15,
    targetCustomersDescription:
      incoming.targetCustomersDescription?.trim() ||
      "Local households, walk-in retail buyers, and institutional clients in the target catchment. [Confirm locally]",
    totalMarketPopulation: incoming.totalMarketPopulation?.trim() || "[Confirm local catchment population]",
    projectedMarketSharePercentage:
      typeof incoming.projectedMarketSharePercentage === "number" ? incoming.projectedMarketSharePercentage : 2,
    competitors: Array.isArray(incoming.competitors) ? incoming.competitors : [],
    marketingPromotionBudgetMonthly:
      typeof incoming.marketingPromotionBudgetMonthly === "number" ? incoming.marketingPromotionBudgetMonthly : 0,
    machinery: Array.isArray(incoming.machinery) ? incoming.machinery : [],
    rawMaterials: Array.isArray(incoming.rawMaterials) ? incoming.rawMaterials : [],
    workshopSquareMeters: typeof incoming.workshopSquareMeters === "number" ? incoming.workshopSquareMeters : 30,
    monthlyRent: typeof incoming.monthlyRent === "number" ? incoming.monthlyRent : 0,
    staffing: Array.isArray(incoming.staffing) ? incoming.staffing : [],
    preOperationalCosts: typeof incoming.preOperationalCosts === "number" ? incoming.preOperationalCosts : 0,
    workingCapitalBuffer: typeof incoming.workingCapitalBuffer === "number" ? incoming.workingCapitalBuffer : 0,
    ownerEquityAmount: typeof incoming.ownerEquityAmount === "number" ? incoming.ownerEquityAmount : 0,
    loanAmount: typeof incoming.loanAmount === "number" ? incoming.loanAmount : 0,
    loanInterestRateAnnual: typeof incoming.loanInterestRateAnnual === "number" ? incoming.loanInterestRateAnnual : 14,
    loanTenureMonths: typeof incoming.loanTenureMonths === "number" ? incoming.loanTenureMonths : 24,
    monthlyOverheads: incoming.monthlyOverheads || {
      rent: typeof incoming.monthlyRent === "number" ? incoming.monthlyRent : 0,
      electricity: 0,
      water: 0,
      transport: 0,
      marketing: 0,
      stationeryMisc: 0,
    },
  };
}

function mergeBusinessDraftWithBaseline(
  title: string,
  studentDraft: string,
  baseline: string
): string {
  const cleanDraft = studentDraft.trim();
  if (!cleanDraft) return baseline;
  const formattedDraft = normalizeSectionMarkdown(title, cleanDraft);
  if (countWords(formattedDraft) >= 90) {
    return formattedDraft;
  }
  const baselineBody = baseline.replace(/^###\s+[^\n]+\n+/, "").trim();
  return `${formattedDraft}\n\n#### KNEC Template Guidance & Structure\n${baselineBody}`;
}

/**
 * Refines a student's uploaded/parsed draft into the approved KNEC template structure.
 * Preserves candidate facts, tables, and deterministic financial math; uses AI when available
 * and falls back cleanly to deterministic KNEC structure when offline or rate-limited.
 */
export async function refineDraftToKnecTemplate(
  params: RefineDraftParams
): Promise<RefineDraftResult> {
  const warnings: string[] = [];
  const draftMap = new Map(params.mappedSections.map((s) => [s.key, s]));

  let resolvedSpecs: BusinessPlanSpecs | null = null;
  const baselineMap = new Map<string, string>();
  const sectionDefs: SectionDef[] =
    params.workspaceType === "business_plan"
      ? (() => {
          resolvedSpecs = buildFullBusinessSpecs(params);
          const built = buildCompleteBusinessPlan(resolvedSpecs);
          for (const item of built) {
            baselineMap.set(item.section_key, item.content);
          }
          return getWorkspaceSections("business_plan", params.level, resolvedSpecs.businessModel);
        })()
      : getWorkspaceSections(params.workspaceType, params.level);

  let activeProvider: BusinessPlanAIProvider | null = null;
  let fallbackProvider: BusinessPlanAIProvider | null = null;
  try {
    const resolved = resolveAvailableBusinessPlanProvider(params.aiProvider || "groq");
    activeProvider = resolved.primary;
    fallbackProvider = resolved.fallback;
  } catch {
    warnings.push("No AI provider key configured; refined the uploaded draft using deterministic KNEC templates.");
  }

  // Sections that must remain deterministic (preliminary forms, Ch5 financial math, supplier quote register)
  const deterministicOnlyKeys = new Set([
    "prelim.declaration",
    "prelim.dedication",
    "prelim.acknowledgements",
    "prelim.acronyms",
    ...(params.workspaceType === "business_plan"
      ? [
          "ch5.startup",
          "ch5.sources",
          "ch5.assumptions",
          "ch5.cashflow",
          "ch5.income",
          "ch5.balance",
          "ch5.breakeven",
          "ch5.ratios",
          "app.invoices",
        ]
      : []),
  ]);

  const aiCandidates = sectionDefs.filter((def) => !deterministicOnlyKeys.has(def.key));
  const aiOutputMap = new Map<string, string>();

  if (activeProvider) {
    const deadline = Date.now() + 24_000;
    let providerExhausted = false;
    const unmappedExcerpt = params.unmappedText.slice(0, 2800);

    for (let offset = 0; offset < aiCandidates.length; offset += 3) {
      if (providerExhausted || Date.now() >= deadline) {
        if (Date.now() >= deadline) {
          warnings.push("Time limit reached during AI refinement; remaining sections used deterministic KNEC alignment.");
        }
        break;
      }

      const batch = aiCandidates.slice(offset, offset + 3);
      const batchPayload = batch.map((def) => {
        const mapped = draftMap.get(def.key);
        return {
          key: def.key,
          title: def.title,
          minWords: def.minWords || 60,
          guidance: def.guidance,
          studentDraft: (mapped?.matchedText || "").slice(0, 4000),
          ...(baselineMap.has(def.key) ? { knecBaseline: baselineMap.get(def.key)!.slice(0, 2500) } : {}),
        };
      });

      const trackInstruction =
        params.workspaceType === "business_plan"
          ? `Follow Kenyan TVET KNEC Business Plan standards: preserve every candidate figure, price, location, and product detail from the student's draft and specs; never invent competitors, supplier quotes, survey results, licenses, or financial figures; mark unverified local details as [Confirm locally] or [Quotation required]. In Executive Summary, retain exact KES figures from knecBaseline.`
          : params.workspaceType === "research_secondary"
          ? `Follow Kenyan TVET Secondary-Data Research standards (${params.level === "diploma" ? "Diploma: descriptive + inferential statistical framing" : "Certificate: simple descriptive statistics"}). Preserve all real data, figures, and citations from studentDraft. Never invent statistics, p-values, sample sizes, or URLs. Mark missing empirical data as [Add verified data / Confirm locally].`
          : `Follow Kenyan TVET Trade & Food Formulation Project standards (${params.level === "diploma" ? "Diploma" : "Certificate"} level). Preserve all formulation ratios, AOAC/sensory data, procedures, and costs from studentDraft. Never fabricate lab results or sensory scores; mark uncollected experimental data as [Add laboratory/sensory data].`;

      const prompt = `You are an expert Kenyan TVET academic editor refining a student's uploaded draft into the approved KNEC project template.

PROJECT CONTEXT:
- Template Track: ${params.workspaceType}
- Qualification Level: ${params.level}
- Course: ${params.course}
- Title: ${params.title}
- Summary / Problem Focus: ${params.problemArea || "See draft"}
${resolvedSpecs ? `- Business Specs: ${JSON.stringify({ businessName: resolvedSpecs.businessName, sector: resolvedSpecs.industrySector, model: resolvedSpecs.businessModel, location: resolvedSpecs.townOrMarket.includes("{{") ? "Target Kenyan Urban/Town Market" : `${resolvedSpecs.townOrMarket}, ${resolvedSpecs.county}`, product: resolvedSpecs.primaryProduct })}` : ""}

UNMAPPED STUDENT DRAFT NOTES (use only if relevant to a section missing its own draft):
${unmappedExcerpt || "None"}

SECTIONS TO REFINE:
${JSON.stringify(batchPayload)}

INSTRUCTIONS:
1. ${trackInstruction}
2. Refine and elevate the student's own wording from "studentDraft" into clear, professional KNEC Markdown starting with "### {title}".
3. Use numbered third-level headings ("#### {num}.1 ...", "#### {num}.2 ...") where a section has multiple subtopics, concise paragraphs, numbered procedures/objectives, bullets for grouped items, and Markdown tables where structured comparisons or data exist.
4. Meet each section's minWords expectation when the student draft or project context supports it, without padding or repeating generic boilerplate.
5. Return JSON only: {"sections":[{"key":"exact key","content":"refined Markdown"}]}.`;

      const tryBatch = async (provider: BusinessPlanAIProvider) => {
        const parsed = await generateJson(prompt, provider, { maxTokens: 4500 });
        const list = Array.isArray(parsed.sections) ? parsed.sections : [];
        for (const item of list) {
          if (!item || typeof item !== "object") continue;
          const rec = item as { key?: unknown; content?: unknown };
          if (typeof rec.key !== "string" || typeof rec.content !== "string") continue;
          const def = batch.find((d) => d.key === rec.key);
          if (!def) continue;
          const trimmed = rec.content.trim();
          if (trimmed.length < 40 || trimmed.length > 30_000) continue;

          if (resolvedSpecs && getBusinessModelConflictFindings(resolvedSpecs, [{ key: def.key, content: trimmed }]).length) {
            continue;
          }
          aiOutputMap.set(def.key, normalizeSectionMarkdown(def.title, trimmed));
        }
      };

      try {
        await tryBatch(activeProvider);
      } catch {
        if (fallbackProvider && Date.now() < deadline) {
          try {
            await tryBatch(fallbackProvider);
            activeProvider = fallbackProvider;
            fallbackProvider = null;
          } catch {
            providerExhausted = true;
            warnings.push("AI provider rate-limited or unavailable; remaining sections used deterministic KNEC templates.");
          }
        } else {
          providerExhausted = true;
          warnings.push("AI provider unavailable; remaining sections used deterministic KNEC templates.");
        }
      }
    }
  }

  let aiRefinedCount = 0;
  const sections: RefinedSectionOutput[] = sectionDefs.map((def) => {
    const mapped = draftMap.get(def.key);
    const rawDraftText = mapped?.matchedText?.trim() || "";
    const aiContent = aiOutputMap.get(def.key);

    if (aiContent) {
      aiRefinedCount += 1;
      return {
        section_key: def.key,
        title: def.title,
        content: aiContent,
        rawDraftText,
        wordCount: countWords(aiContent),
        usedAi: true,
      };
    }

    let content = "";
    if (params.workspaceType === "business_plan") {
      const baseline = baselineMap.get(def.key) || `### ${def.title}\n\n[Confirm locally]`;
      if (def.key === "prelim.dedication" && resolvedSpecs?.dedicationText) {
        content = baseline;
      } else if (def.key === "prelim.acknowledgements" && resolvedSpecs?.acknowledgementsText) {
        content = baseline;
      } else if (def.key.startsWith("ch5.") && rawDraftText && (!resolvedSpecs || resolvedSpecs.unitSellingPrice === 0)) {
        // When candidate did not enter Chapter 5 numeric inputs, preserve their uploaded Ch5 draft + deterministic notes
        content = mergeBusinessDraftWithBaseline(def.title, rawDraftText, baseline);
      } else if (def.key.startsWith("ch5.")) {
        content = rawDraftText
          ? `${baseline}\n\n#### Candidate Uploaded Financial Notes\n${rawDraftText.replace(/^#{1,4}\s+[^\n]+\n+/, "")}`
          : baseline;
      } else if (deterministicOnlyKeys.has(def.key)) {
        const isPersonalPrelim = ["prelim.declaration", "prelim.dedication", "prelim.acknowledgements"].includes(def.key);
        const keepDraft = rawDraftText && def.key !== "prelim.declaration" && !(params.isAdminMaster && isPersonalPrelim);
        content = keepDraft
          ? mergeBusinessDraftWithBaseline(def.title, rawDraftText, baseline)
          : baseline;
      } else {
        content = mergeBusinessDraftWithBaseline(def.title, rawDraftText, baseline);
      }
    } else {
      content = buildDeterministicAcademicFallback(def, rawDraftText, params);
    }

    return {
      section_key: def.key,
      title: def.title,
      content,
      rawDraftText,
      wordCount: countWords(content),
      usedAi: false,
    };
  });

  return {
    sections,
    resolvedBusinessSpecs: resolvedSpecs,
    usedAi: aiRefinedCount > 0,
    aiRefinedCount,
    warnings,
  };
}
