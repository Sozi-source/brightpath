import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getWorkspaceSections } from "@/lib/studio/templates";
import { resolveBusinessPlanModel, type BusinessPlanSpecs } from "@/lib/studio/business-plan/businessPlanTypes";
import { getBusinessModelConflictFindings } from "@/lib/studio/business-plan/businessPlanProfiles";
import {
  buildVariedBusinessPlanPreliminaries,
  buildVariedBrandSymbolismBlock,
} from "@/lib/studio/business-plan/businessPlanPreliminaries";

export interface PublishListingOptions {
  autoPublish?: boolean;
  allowDraftLength?: boolean;
}

export async function queueApprovedBusinessPlanListing(
  workspaceId: string,
  options?: PublishListingOptions
) {
  const db = createAdminClient();
  const { data: workspace, error: workspaceError } = await db.from("project_workspaces")
    .select("id, student_id, workspace_type, level, title, course, problem_area, business_plan_specs, marketplace_price_kes, final_project_status, student:student_id(full_name, admission_number), supervisor:supervisor_id(full_name), institution:institution_id(name)")
    .eq("id", workspaceId).maybeSingle();
  if (workspaceError || !workspace) throw new Error(workspaceError?.message || "Workspace not found.");
  const isResearch = workspace.workspace_type === "research_secondary";
  const isTrade = workspace.workspace_type === "trade_fabrication";
  const isBusiness = workspace.workspace_type === "business_plan";
  if (
    (!isBusiness && !isResearch && !isTrade) ||
    (workspace.final_project_status !== "approved" && workspace.final_project_status !== "pending_review")
  ) {
    throw new Error("Only business plans, research projects, or technical projects submitted for review or approved can enter marketplace review.");
  }

  // Under Option A: All approved work remains 100% property of the platform/system.
  // Query platform admin profile to own the listing.
  const { data: adminProfile } = await db
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .limit(1)
    .maybeSingle();

  const platformOwnerId = adminProfile?.id || workspace.student_id;

  // Standard institutional pricing: Diploma = KES 2,500, Certificate/Craft = KES 1,500
  const defaultStandardPrice = workspace.level === "craft" ? 1500 : 2500;
  const rawPrice = Number(workspace.marketplace_price_kes);

  const planSpecs = workspace.business_plan_specs as (BusinessPlanSpecs & {
    isUploadedDraft?: boolean;
    isAdminMaster?: boolean;
  }) | null;
  if (planSpecs?.isInstitutional || planSpecs?.adminOnly) {
    throw new Error("Institutional and admin-only business plans cannot be published to the marketplace.");
  }
  const isUploadedDraft = Boolean(planSpecs?.isUploadedDraft || options?.allowDraftLength);
  const definitions = isResearch
    ? getWorkspaceSections("research_secondary", workspace.level)
    : isTrade
    ? getWorkspaceSections("trade_fabrication", workspace.level)
    : getWorkspaceSections("business_plan", workspace.level, resolveBusinessPlanModel(planSpecs));
  const { data: rows, error: sectionsError } = await db.from("workspace_sections")
    .select("section_key, current_text").eq("workspace_id", workspaceId);
  if (sectionsError) throw new Error(sectionsError.message || "Could not load approved plan sections.");
  if (isBusiness && planSpecs && !isUploadedDraft) {
    const conflicts = getBusinessModelConflictFindings(planSpecs, (rows || []).map((row) => ({
      key: row.section_key,
      content: row.current_text || "",
    })));
    if (conflicts.length) throw new Error(`Resolve the business-model mismatch in ${conflicts.map((item) => item.sectionKey).join(", ")} before marketplace review.`);
  }
  const sectionText = new Map((rows || []).map((row) => [row.section_key, row.current_text || ""]));
  const optionalTrimmedKeys = new Set([
    "app.invoices",
    "app.workplan",
    "app.budget",
    "app.sensory",
    "app.datasources",
  ]);
  const shortPrelimKeys = new Set([
    "prelim.dedication",
    "prelim.acknowledgements",
    "prelim.acronyms",
  ]);
  const incomplete = definitions.filter((definition) => {
    if (optionalTrimmedKeys.has(definition.key)) return false;
    const isShortPrelim = shortPrelimKeys.has(definition.key);
    const minReq =
      isResearch || isTrade || isUploadedDraft || workspace.level === "craft"
        ? Math.min(definition.minWords || 30, isShortPrelim ? 10 : 20)
        : (definition.minWords || 30);
    const words = (sectionText.get(definition.key) || "").trim().split(/\s+/).filter(Boolean).length;
    return words < minReq;
  });
  if (incomplete.length) throw new Error("The project no longer meets the completion requirements.");

  const specs = workspace.business_plan_specs as (Partial<BusinessPlanSpecs> & {
    candidateName?: string;
    admissionNumber?: string;
    institutionName?: string;
    supervisorName?: string;
    townOrMarket?: string;
    county?: string;
    streetOrBuilding?: string;
    phone?: string;
    email?: string;
    postalAddress?: string;
  }) | null;
  const student = workspace.student as unknown as { full_name?: string | null; admission_number?: string | null } | null;
  const supervisor = workspace.supervisor as unknown as { full_name?: string | null } | null;
  const institution = workspace.institution as unknown as { name?: string | null } | null;
  const isPlaceholderVal = (v: string | null | undefined) => {
    const t = (v || "").trim();
    return !t || /^\{\{[^}]+\}\}$/.test(t) || /^\[[^\]]+\]$/.test(t);
  };

  const redact = (content: string, value: string | null | undefined, replacement: string) => {
    const normalized = value?.trim();
    if (!normalized || normalized.length < 2 || isPlaceholderVal(normalized)) return content;
    const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return content.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu"), replacement);
  };

  // Extract student name tokens only when the owner is a real student (not an admin master author)
  const isAdminMasterWs = Boolean(planSpecs?.isAdminMaster);
  const studentNameWords = isAdminMasterWs
    ? []
    : (student?.full_name || "")
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !/^(and|the|for|with|from)$/i.test(w));

  const townBase = specs?.townOrMarket
    ?.replace(/\s+(?:Town|Market|Center|Centre|CBD|Municipality|Township)$/i, "")
    .trim();
  const countyBase = specs?.county
    ?.replace(/\s+County$/i, "")
    .trim();

  const redactPrivateDetails = (content: string) => {
    let text = [
      [specs?.candidateName, "{{CANDIDATE_NAME}}"],
      ...(isAdminMasterWs ? [] : [[student?.full_name, "{{CANDIDATE_NAME}}"]]),
      ...studentNameWords.map((namePart) => [namePart, "{{CANDIDATE_NAME}}"] as [string, string]),
      [specs?.admissionNumber, "{{ADMISSION_NUMBER}}"],
      ...(isAdminMasterWs ? [] : [[student?.admission_number, "{{ADMISSION_NUMBER}}"]]),
      [specs?.institutionName, "{{INSTITUTION_NAME}}"],
      [institution?.name, "{{INSTITUTION_NAME}}"],
      [specs?.supervisorName, "{{SUPERVISOR_NAME}}"],
      [supervisor?.full_name, "{{SUPERVISOR_NAME}}"],
      [specs?.streetOrBuilding, "{{STREET_ADDRESS}}"],
      [specs?.townOrMarket, "{{TARGET_TOWN}}"],
      [specs?.county, "{{TARGET_COUNTY}}"],
      ...(townBase && townBase.length >= 3 && townBase !== specs?.townOrMarket
        ? ([[townBase, "{{TARGET_TOWN}}"]] as [string, string][])
        : []),
      ...(countyBase &&
      countyBase.length >= 3 &&
      countyBase !== specs?.county &&
      countyBase.toLowerCase() !== townBase?.toLowerCase()
        ? ([[countyBase, "{{TARGET_COUNTY}}"]] as [string, string][])
        : []),
      [specs?.phone, "{{PHONE_NUMBER}}"],
      [specs?.email, "{{EMAIL_ADDRESS}}"],
      [specs?.postalAddress, "{{POSTAL_ADDRESS}}"],
    ].reduce((acc, [value, replacement]) => redact(acc, value, replacement as string), content);

    // Regex scrubbers for phone, email, postal address, labeled candidate fields, and admission patterns
    text = text
      .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi, "{{EMAIL_ADDRESS}}")
      .replace(/(?:\+254|0)[17]\d{8}\b/g, "{{PHONE_NUMBER}}")
      .replace(/\bP\.?O\.?\s*Box\s*\d+[a-zA-Z0-9\s,-]*/gi, "{{POSTAL_ADDRESS}}")
      .replace(/\b[A-Z]{2,6}(?:\/[A-Z0-9-]{1,10})*\/\d{2,6}(?:\/[A-Z0-9-]{1,10})*\b/gi, "{{ADMISSION_NUMBER}}")
      .replace(/\b(Candidate(?:\s+Full)?\s+Name\s*:\s*\*{0,2})(?!\{\{)([^\n*]{2,80})(\*{0,2})/gi, "$1{{CANDIDATE_NAME}}$3")
      .replace(/\b((?:Index|Admission|Adm|Reg)\.?\s*(?:Number|No\.?)?\s*:\s*\*{0,2})(?!\{\{)([^\n*]{2,50})(\*{0,2})/gi, "$1{{ADMISSION_NUMBER}}$3")
      .replace(/\b(Supervisor(?:\s+Name)?\s*:\s*\*{0,2})(?!\{\{)([^\n*]{2,80})(\*{0,2})/gi, "$1{{SUPERVISOR_NAME}}$3")
      .replace(/\[Candidate(?:\s+Full)?\s*(?:Name)?\]/gi, "{{CANDIDATE_NAME}}")
      .replace(/\[Enter candidate name\]/gi, "{{CANDIDATE_NAME}}")
      .replace(/\[Admission number withheld\]/gi, "{{ADMISSION_NUMBER}}")
      .replace(/\[Index or admission number\]/gi, "{{ADMISSION_NUMBER}}")
      .replace(/\[Enter index number\]/gi, "{{ADMISSION_NUMBER}}")
      .replace(/\[Institution(?:\s+Name)?\]/gi, "{{INSTITUTION_NAME}}")
      .replace(/\[Enter institution name\]/gi, "{{INSTITUTION_NAME}}")
      .replace(/\[Supervisor(?:\s+Full)?\s*(?:Name)?\]/gi, "{{SUPERVISOR_NAME}}")
      .replace(/\[Enter supervisor name\]/gi, "{{SUPERVISOR_NAME}}")
      .replace(/\bAccredited TVET Institution\b/gi, "{{INSTITUTION_NAME}}")
      .replace(/\bKenya Education Cloud TVET Institute\b/gi, "{{INSTITUTION_NAME}}")
      .replace(/\bProject Supervisor\b/gi, "{{SUPERVISOR_NAME}}")
      .replace(/\bInstitutional Supervisor\b/gi, "{{SUPERVISOR_NAME}}");

    return text;
  };

  const baseTitle = redactPrivateDetails(specs?.businessName || workspace.title || `${workspace.course} Enterprise`)
    .replace(/^Business\s+Plan\s+for\s+/i, "")
    .replace(/\s+in\s+\{\{TARGET_TOWN\}\}(?:,\s*\{\{TARGET_COUNTY\}\})?/gi, "")
    .replace(/\s+in\s+Regional(?:,\s*County)?/gi, "")
    .replace(/\{\{TARGET_TOWN\}\}/g, "")
    .replace(/\{\{TARGET_COUNTY\}\}/g, "")
    .replace(/\{\{INSTITUTION_NAME\}\}/g, "")
    .replace(/\{\{CANDIDATE_NAME\}\}/g, "")
    .replace(/\s*-\s*Complete (?:KNEC|TVET) (?:Business Plan|Research Project|Technical Project).*/i, "")
    .trim();
  const levelSuffix = workspace.level === "craft" ? " (Craft Certificate)" : " (Diploma)";
  const listingTitle = isResearch
    ? `${baseTitle} - Complete TVET Research Project${levelSuffix}`
    : isTrade
    ? `${baseTitle} - Complete TVET Technical Project${levelSuffix}`
    : `${baseTitle} - Complete TVET Business Plan${levelSuffix}`;

  const listingDescription = redactPrivateDetails(
    workspace.problem_area ||
    `Complete ${isResearch ? "research project" : isTrade ? "technical project" : "business plan"} for ${baseTitle}.`
  )
    .replace(/^(?:Location|Target Location)\s*:.*$/gim, "")
    .replace(/\{\{STREET_ADDRESS\}\},\s*\{\{TARGET_TOWN\}\},\s*\{\{TARGET_COUNTY\}\}/g, "Customizable upon download")
    .replace(/\{\{TARGET_TOWN\}\},\s*\{\{TARGET_COUNTY\}\}/g, "Customizable upon download")
    .replace(/\{\{TARGET_TOWN\}\}/g, "Target Town")
    .replace(/\{\{TARGET_COUNTY\}\}/g, "Target County")
    .replace(/\{\{INSTITUTION_NAME\}\}/g, "Accredited TVET Institution")
    .replace(/\{\{CANDIDATE_NAME\}\}/g, "Candidate")
    .replace(/\{\{ADMISSION_NUMBER\}\}/g, "")
    .replace(/\{\{SUPERVISOR_NAME\}\}/g, "Institutional Supervisor")
    .replace(/\{\{STREET_ADDRESS\}\}/g, "")
    .replace(/\{\{PHONE_NUMBER\}\}/g, "")
    .replace(/\{\{EMAIL_ADDRESS\}\}/g, "")
    .replace(/\{\{POSTAL_ADDRESS\}\}/g, "")
    .replace(/\s*\[Confirm exact plot\/street locally\]/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const filePath = `workspace-export:${workspaceId}`;
  const { data: existing, error: existingError } = await db.from("projects")
    .select("id, status, price_kes").eq("file_path", filePath).maybeSingle();
  if (existingError) throw new Error(existingError.message || "Could not check the marketplace queue.");

  const existingPrice = Number(existing?.price_kes);
  const priceKes =
    Number.isFinite(rawPrice) && rawPrice > 0
      ? rawPrice
      : Number.isFinite(existingPrice) && existingPrice > 0
      ? existingPrice
      : defaultStandardPrice;

  const listingCategory = isResearch
    ? "Research Project"
    : isTrade
    ? "Technical Project"
    : "Business Plan";
  const listingMaterialType = isResearch
    ? "research_project"
    : isTrade
    ? "technical_project"
    : "business_plan";

  let projectId = existing?.id;
  let createdProject = false;
  if (existing) {
    const nextListingStatus =
      options?.autoPublish || existing.status === "published" ? "published" : "pending_review";
    const { error } = await db.from("projects").update({
      trainer_id: platformOwnerId,
      title: listingTitle,
      description: listingDescription,
      category: listingCategory,
      material_type: listingMaterialType,
      price_kes: priceKes,
      status: nextListingStatus,
    }).eq("id", existing.id);
    if (error) throw new Error(error.message || "Could not update the marketplace listing.");
  } else {
    const { data: listing, error } = await db.from("projects").insert({
      trainer_id: platformOwnerId,
      title: listingTitle,
      description: listingDescription,
      category: listingCategory,
      material_type: listingMaterialType,
      price_kes: priceKes,
      file_path: filePath,
      status: options?.autoPublish ? "published" : "pending_review",
    }).select("id").single();
    if (error || !listing) throw new Error(error?.message || "Could not publish the project.");
    projectId = listing.id;
    createdProject = true;
  }

  const tokenizedPrelims = buildVariedBusinessPlanPreliminaries({
    seed: `${workspaceId}|${baseTitle}`,
    businessName: baseTitle,
    candidateName: "{{CANDIDATE_NAME}}",
    admissionNumber: "{{ADMISSION_NUMBER}}",
    institutionName: "{{INSTITUTION_NAME}}",
    supervisorName: "{{SUPERVISOR_NAME}}",
    townOrMarket: "{{TARGET_TOWN}}",
    county: "{{TARGET_COUNTY}}",
    course: workspace.course,
    level: workspace.level,
    industrySector: specs?.industrySector,
    primaryProduct: specs?.primaryProduct,
  });
  const academicReportLabel = isTrade ? "trade project report" : "research project report";
  const academicPreliminaries: Record<string, string> = {
    "prelim.declaration": [
      "### Declaration and Approval",
      "",
      "**CANDIDATE'S DECLARATION**",
      `I declare that this ${academicReportLabel} titled **${baseTitle}** is my original work and has not been presented for examination or award in any other institution.`,
      "",
      "Candidate Name: **{{CANDIDATE_NAME}}**",
      "Admission Number: **{{ADMISSION_NUMBER}}**",
      `Course: **${workspace.course}**`,
      "Institution: **{{INSTITUTION_NAME}}**",
      "Signature: __________________________  Date: ________________",
      "",
      "**APPROVAL BY SUPERVISOR**",
      `This ${academicReportLabel} has been submitted for examination with my approval as the institutional supervisor.`,
      "",
      "Supervisor Name: **{{SUPERVISOR_NAME}}**",
      "Institution: **{{INSTITUTION_NAME}}**",
      "Signature: __________________________  Date: ________________",
    ].join("\n"),
    "prelim.dedication":
      "### Dedication\n\nThis work is dedicated to my family, mentors, and trainers for their steadfast encouragement throughout my studies.",
    "prelim.acknowledgements":
      "### Acknowledgements\n\nI express sincere gratitude to {{INSTITUTION_NAME}}, my supervisor {{SUPERVISOR_NAME}}, and all colleagues who supported the completion of this project.",
  };
  const marketplacePreliminaries: Record<string, string> = {
    "prelim.declaration": tokenizedPrelims.declaration,
    "prelim.dedication": tokenizedPrelims.dedication,
    "prelim.acknowledgements": tokenizedPrelims.acknowledgements,
  };
  const { error: snapshotError } = await db.from("project_plan_snapshots").upsert({
    project_id: projectId,
    workspace_id: workspaceId,
    title: listingTitle,
    course: workspace.course,
    level: workspace.level,
    sections: definitions.map((definition) => {
      const rawContent = sectionText.get(definition.key) || "";
      if (isBusiness && marketplacePreliminaries[definition.key]) {
        return { title: definition.title, content: marketplacePreliminaries[definition.key] };
      }
      if ((isResearch || isTrade) && academicPreliminaries[definition.key]) {
        const redacted = redactPrivateDetails(rawContent);
        const alreadyTokenized =
          definition.key === "prelim.declaration"
            ? redacted.includes("{{CANDIDATE_NAME}}") && redacted.includes("{{ADMISSION_NUMBER}}")
            : definition.key === "prelim.acknowledgements"
            ? redacted.includes("{{SUPERVISOR_NAME}}") || !isUploadedDraft
            : !isUploadedDraft;
        return {
          title: definition.title,
          content: alreadyTokenized ? redacted : academicPreliminaries[definition.key],
        };
      }
      return {
        title: definition.title,
        content: redactPrivateDetails(rawContent),
      };
    }),
  }, { onConflict: "project_id" });
  if (snapshotError) {
    if (createdProject) await db.from("projects").delete().eq("id", projectId);
    throw new Error(snapshotError.message || "Could not save the private marketplace document.");
  }
  return projectId;
}

export interface BuyerPersonalDetails {
  seed?: string;
  businessName?: string;
  originalBusinessName?: string;
  documentKind?: "business_plan" | "research" | "trade";
  course?: string | null;
  level?: string | null;
  industrySector?: string | null;
  primaryProduct?: string | null;
  candidateName: string;
  admissionNumber: string;
  institutionName: string;
  supervisorName?: string;
  townOrMarket: string;
  county: string;
  streetOrBuilding?: string;
  postalAddress?: string;
  phone?: string;
  email?: string;
  submissionDate?: string;
  dedicationText?: string;
  acknowledgementsText?: string;
}

/**
 * Stamps a buyer's personal details, varied preliminary sections, and target location
 * into an anonymized marketplace business plan, research, or technical project snapshot.
 */
export function stampMarketplaceBusinessPlan(
  sections: Array<{ title: string; content: string }>,
  buyer: BuyerPersonalDetails
): Array<{ title: string; content: string }> {
  const supervisor = buyer.supervisorName?.trim() || "Project Supervisor";
  const prelims = buildVariedBusinessPlanPreliminaries({
    seed: `${buyer.seed || ""}|${buyer.businessName || ""}|${buyer.candidateName}|${buyer.admissionNumber}`,
    businessName: buyer.businessName || "Enterprise Business Plan",
    candidateName: buyer.candidateName,
    admissionNumber: buyer.admissionNumber,
    institutionName: buyer.institutionName,
    supervisorName: supervisor,
    townOrMarket: buyer.townOrMarket,
    county: buyer.county,
    course: buyer.course,
    level: buyer.level,
    industrySector: buyer.industrySector,
    primaryProduct: buyer.primaryProduct,
    dedicationText: buyer.dedicationText,
    acknowledgementsText: buyer.acknowledgementsText,
  });

  const cleanStreet = (buyer.streetOrBuilding || `${buyer.townOrMarket} Commercial Center`)
    .replace(/\s*\[Confirm exact plot\/street locally\]/gi, "")
    .trim();
  const cleanPostal = buyer.postalAddress?.trim() || "P.O. Box 100";
  const cleanPhone = buyer.phone?.trim() || "+254 700 000 000";
  const cleanEmail = buyer.email?.trim() || "info@enterprise.co.ke";

  const replacements: Record<string, string> = {
    "{{POSTAL_ADDRESS}}{{TARGET_TOWN}}": `${cleanPostal}, ${buyer.townOrMarket}`,
    "{{CANDIDATE_NAME}}": buyer.candidateName,
    "{{ADMISSION_NUMBER}}": buyer.admissionNumber,
    "{{INSTITUTION_NAME}}": buyer.institutionName,
    "{{SUPERVISOR_NAME}}": supervisor,
    "{{TARGET_TOWN}}": buyer.townOrMarket,
    "{{TARGET_COUNTY}}": buyer.county,
    "{{STREET_ADDRESS}}": cleanStreet || `${buyer.townOrMarket} Commercial Center`,
    "{{PHONE_NUMBER}}": cleanPhone,
    "{{EMAIL_ADDRESS}}": cleanEmail,
    "{{POSTAL_ADDRESS}}": cleanPostal,
    "[Confirm local premises]": cleanStreet || `${buyer.townOrMarket} Commercial Center`,
    "[Confirm postal address]": cleanPostal,
    "[Confirm business email]": cleanEmail,
    "[Confirm business phone]": cleanPhone,
    "[Candidate]": buyer.candidateName,
    "[Candidate Name]": buyer.candidateName,
    "[Candidate Full Name]": buyer.candidateName,
    "[Enter candidate name]": buyer.candidateName,
    "[Admission number withheld]": buyer.admissionNumber,
    "[Index or admission number]": buyer.admissionNumber,
    "[Index / Admission Number]": buyer.admissionNumber,
    "[Enter index number]": buyer.admissionNumber,
    "[Institution]": buyer.institutionName,
    "[Institution name]": buyer.institutionName,
    "[Institution Name]": buyer.institutionName,
    "[Enter institution name]": buyer.institutionName,
    "Accredited TVET Institution": buyer.institutionName,
    "Kenya Education Cloud TVET Institute": buyer.institutionName,
    "[Supervisor]": supervisor,
    "[Supervisor Name]": supervisor,
    "[Supervisor Full Name]": supervisor,
    "[Supervisor name]": supervisor,
    "[Enter supervisor name]": supervisor,
    "[Name]": supervisor,
    "Project Supervisor": supervisor,
    "Institutional Supervisor": supervisor,
  };

  const isNairobiTarget = /nairobi/i.test(buyer.townOrMarket) || /nairobi/i.test(buyer.county);
  const isAcademicProject =
    buyer.documentKind === "research" ||
    buyer.documentKind === "trade" ||
    (buyer.documentKind !== "business_plan" &&
      sections.some(
        (s) =>
          /1\.1\s+background|research project|trade project/i.test(s.title) ||
          /research project|trade project/i.test(s.content)
      ));
  if (buyer.submissionDate?.trim()) {
    replacements["{{SUBMISSION_DATE}}"] = buyer.submissionDate.trim();
    replacements["[Month, Year]"] = buyer.submissionDate.trim();
  }
  const oldBizName = buyer.originalBusinessName?.trim();
  const newBizName = buyer.businessName?.trim();
  const shouldRenameBusiness =
    Boolean(oldBizName && newBizName && oldBizName.toLowerCase() !== newBizName.toLowerCase());
  const renamePattern = shouldRenameBusiness
    ? new RegExp(
        `(?<![\\p{L}\\p{N}])${oldBizName!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`,
        "giu"
      )
    : null;

  return sections.map((sec) => {
    const titleNorm = sec.title.trim().toLowerCase();
    if (!isAcademicProject && /declaration|approval/i.test(titleNorm)) {
      return { title: sec.title, content: prelims.declaration };
    }
    if (!isAcademicProject && /^dedication$|prelim\.dedication/i.test(titleNorm)) {
      return { title: sec.title, content: prelims.dedication };
    }
    if (!isAcademicProject && /acknowledg/i.test(titleNorm)) {
      return { title: sec.title, content: prelims.acknowledgements };
    }
    if (isAcademicProject && /^dedication$|prelim\.dedication/i.test(titleNorm) && buyer.dedicationText?.trim()) {
      return {
        title: sec.title,
        content: `### DEDICATION\n\n${buyer.dedicationText.replace(/^\s*#{1,6}\s+DEDICATION\s*/i, "").trim()}`,
      };
    }
    if (isAcademicProject && /acknowledg/i.test(titleNorm) && buyer.acknowledgementsText?.trim()) {
      return {
        title: sec.title,
        content: `### ACKNOWLEDGEMENTS\n\n${buyer.acknowledgementsText.replace(/^\s*#{1,6}\s+ACKNOWLEDGEMENTS\s*/i, "").trim()}`,
      };
    }

    let text = sec.content;
    for (const [token, val] of Object.entries(replacements)) {
      text = text.replaceAll(token, val);
    }
    if (renamePattern && newBizName) {
      text = text.replace(renamePattern, newBizName);
    }
    if (!isNairobiTarget) {
      text = text
        .replace(/within the target Nairobi catchment/gi, `within the ${buyer.townOrMarket}, ${buyer.county} catchment`)
        .replace(/referrals in Nairobi/gi, `referrals in ${buyer.townOrMarket}, ${buyer.county}`)
        .replace(/corridor in Nairobi/gi, `corridor in ${buyer.townOrMarket}, ${buyer.county}`)
        .replace(/institutions in Nairobi/gi, `institutions in ${buyer.townOrMarket}, ${buyer.county}`);
    }
    text = text
      .replace(/\s*\[Confirm exact plot\/street locally\]/gi, "")
      .replace(/\s*\[Confirm lease terms and exact shop unit locally\]/gi, "")
      .replace(/\s*\[Confirm via local market survey\]/gi, "")
      .replace(/\s*\[Confirm site specifics locally\]/gi, "");
    if (/1\.1\b/i.test(titleNorm) && /Green Vitality Motif/i.test(text)) {
      const variedMotif = buildVariedBrandSymbolismBlock({
        seed: `${buyer.seed || ""}|${buyer.businessName || ""}|${buyer.candidateName}`,
        businessName: buyer.businessName || "Enterprise",
        county: buyer.county,
        townOrMarket: buyer.townOrMarket,
        industrySector: buyer.industrySector,
        primaryProduct: buyer.primaryProduct,
      });
      text = text.replace(
        /#### 1\.1\.1 Brand Positioning and Symbolism[\s\S]*?(?=\n#### 1\.1\.2|\n### |$)/i,
        `#### 1.1.1 Brand Positioning and Symbolism\n${variedMotif}\n`
      );
    }
    return {
      title: sec.title,
      content: text,
    };
  });
}

