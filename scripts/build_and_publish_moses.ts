import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import {
  createBusinessPlanDocx,
  computeBusinessPlanLayout,
} from "../src/lib/studio/business-plan/businessPlanDocx";
import { computeBusinessPlanFinancials } from "../src/lib/studio/business-plan/businessPlanMath";
import type { GeneratedSectionPayload } from "../src/lib/studio/business-plan/businessPlanBuilder";
import type { BusinessPlanSpecs } from "../src/lib/studio/business-plan/businessPlanTypes";
import {
  CHOWC_BASE_SPECS,
  buildChowcBusinessPlanSections,
} from "./data/mosesChowcBusinessPlan";
import {
  MOSES_RESEARCH_IDENTITY,
  MARKETPLACE_RESEARCH_IDENTITY,
  buildFoodHygieneResearchSections,
} from "./data/mosesFoodHygieneResearchProject";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { createClient } = require("@supabase/supabase-js");

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

async function main() {
  const shouldPublish = process.argv.includes("--publish");
  const outDir = path.join(process.cwd(), "moses");
  fs.mkdirSync(outDir, { recursive: true });

  // 1. Build Personal & Marketplace CHOWC Business Plan
  const chowcPersonalSections = buildChowcBusinessPlanSections(CHOWC_BASE_SPECS, "personal");
  const chowcMarketSections = buildChowcBusinessPlanSections(CHOWC_BASE_SPECS, "marketplace");
  const chowcFin = computeBusinessPlanFinancials(CHOWC_BASE_SPECS);
  const chowcLayout = computeBusinessPlanLayout(
    chowcPersonalSections.map((s) => ({ title: s.title, content: s.content })),
    "business_plan"
  );

  const chowcDocx = createBusinessPlanDocx({
    title: `Business Plan for ${CHOWC_BASE_SPECS.businessName} in ${CHOWC_BASE_SPECS.townOrMarket}, ${CHOWC_BASE_SPECS.county}`,
    businessName: CHOWC_BASE_SPECS.businessName,
    tagline: CHOWC_BASE_SPECS.tagline,
    industrySector: CHOWC_BASE_SPECS.industrySector,
    primaryProduct: CHOWC_BASE_SPECS.primaryProduct,
    documentKind: "business_plan",
    candidate: CHOWC_BASE_SPECS.candidateName,
    admissionNumber: CHOWC_BASE_SPECS.admissionNumber,
    institution: CHOWC_BASE_SPECS.institutionName,
    supervisor: CHOWC_BASE_SPECS.supervisorName,
    course: CHOWC_BASE_SPECS.course,
    level: "Diploma",
    sections: chowcPersonalSections.map((s) => ({ title: s.title, content: s.content })),
  });

  const chowcDocxPath = path.join(outDir, "Moses_Esipila_Bulimo_CHOWC_Business_Plan_Ngong_KNEC_Final.docx");
  fs.writeFileSync(chowcDocxPath, chowcDocx);

  const chowcTotalWords = chowcPersonalSections.reduce((a, b) => a + b.wordCount, 0);
  console.log("=== CHOWC BUSINESS PLAN ===");
  console.log("Sections:", chowcPersonalSections.length, "| Total words:", chowcTotalWords);
  console.log("Estimated pages -> Prelim:", chowcLayout.prelimPages, "| Body:", chowcLayout.mainPages, "| Total:", chowcLayout.totalPages);
  console.log(
    "Financial check -> Startup:",
    chowcFin.totalStartupCapital,
    "| Y1 Sales:",
    chowcFin.annualSalesYear1,
    "| Y1 Net Profit:",
    chowcFin.netProfitYear1,
    "| Break-even units/mo:",
    chowcFin.breakEvenUnitsMonthly
  );
  console.log("Saved DOCX:", chowcDocxPath);

  // 2. Build Personal & Marketplace Food Hygiene Research Project
  const researchPersonalSections = buildFoodHygieneResearchSections(MOSES_RESEARCH_IDENTITY);
  const researchMarketSections = buildFoodHygieneResearchSections(MARKETPLACE_RESEARCH_IDENTITY);
  const researchLayout = computeBusinessPlanLayout(
    researchPersonalSections.map((s) => ({ title: s.title, content: s.content })),
    "research"
  );

  const researchTitle =
    "Assessment of Knowledge, Practices, and Factors Influencing Food Hygiene Among Food Vendors in Ngong, Kajiado County, Kenya";

  const researchDocx = createBusinessPlanDocx({
    title: researchTitle,
    documentKind: "research",
    candidate: MOSES_RESEARCH_IDENTITY.candidateName,
    admissionNumber: MOSES_RESEARCH_IDENTITY.admissionNumber,
    institution: MOSES_RESEARCH_IDENTITY.institutionName,
    supervisor: MOSES_RESEARCH_IDENTITY.supervisorName,
    course: "Diploma in Community Health and Development",
    level: "Diploma",
    sections: researchPersonalSections.map((s) => ({ title: s.title, content: s.content })),
  });

  const researchDocxPath = path.join(
    outDir,
    "Bulimo_Moses_Esipila_Food_Hygiene_Research_Project_Ngong_Kajiado_KNEC_Final.docx"
  );
  fs.writeFileSync(researchDocxPath, researchDocx);

  const researchTotalWords = researchPersonalSections.reduce((a, b) => a + b.wordCount, 0);
  console.log("\n=== FOOD HYGIENE RESEARCH PROJECT ===");
  console.log("Sections:", researchPersonalSections.length, "| Total words:", researchTotalWords);
  console.log("Estimated pages -> Prelim:", researchLayout.prelimPages, "| Body:", researchLayout.mainPages, "| Total:", researchLayout.totalPages);
  console.log("Saved DOCX:", researchDocxPath);

  if (!shouldPublish) {
    console.log("\nDry build complete. Run with --publish after PDF conversion & verification.");
    return;
  }

  // 3. Publish to Supabase Marketplace
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  }

  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  const { data: adminProfile, error: adminErr } = await db
    .from("profiles")
    .select("id, full_name")
    .eq("role", "admin")
    .order("created_at", { ascending: true })
    .limit(1)
    .single();
  if (adminErr || !adminProfile) throw new Error("Admin profile not found in profiles table.");

  const { data: icmhsInst } = await db
    .from("institutions")
    .select("id")
    .ilike("name", "%Imperial College%")
    .limit(1)
    .maybeSingle();

  const phaseForKey = (key: string) => "project" as const;

  async function upsertMarketplacePackage(opts: {
    workspaceTitle: string;
    workspaceType: "business_plan" | "research_secondary";
    course: string;
    level: "diploma" | "craft";
    problemArea: string;
    businessPlanSpecs: BusinessPlanSpecs | null;
    marketSections: GeneratedSectionPayload[];
    listingTitle: string;
    listingDescription: string;
    category: string;
    materialType: "business_plan" | "research_project";
    priceKes: number;
    originalPriceKes: number;
    previewPdfLocalPath?: string;
    previewStoragePath?: string;
  }) {
    // Check if already created by exact listingTitle or workspaceTitle
    const { data: existingProj } = await db
      .from("projects")
      .select("id, file_path")
      .eq("title", opts.listingTitle)
      .maybeSingle();

    let workspaceId = existingProj?.file_path?.startsWith("workspace-export:")
      ? existingProj.file_path.replace("workspace-export:", "").trim()
      : "";

    if (!workspaceId) {
      const { data: orphanWs } = await db
        .from("project_workspaces")
        .select("id")
        .eq("student_id", adminProfile.id)
        .eq("title", opts.workspaceTitle)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (orphanWs?.id) workspaceId = orphanWs.id;
    }

    if (!workspaceId) {
      const { data: ws, error: wsErr } = await db
        .from("project_workspaces")
        .insert({
          student_id: adminProfile.id,
          supervisor_id: null,
          institution_id: icmhsInst?.id || null,
          workspace_type: opts.workspaceType,
          level: opts.level,
          course: opts.course,
          title: opts.workspaceTitle,
          problem_area: opts.problemArea,
          business_plan_specs: opts.businessPlanSpecs,
          status: "approved",
          final_project_status: "not_submitted",
          marketplace_price_kes: opts.priceKes,
        })
        .select("id")
        .single();
      if (wsErr || !ws) throw new Error(wsErr?.message || "Failed to insert workspace");
      workspaceId = ws.id;
    } else {
      const { error: wsUpdErr } = await db
        .from("project_workspaces")
        .update({
          title: opts.workspaceTitle,
          problem_area: opts.problemArea,
          business_plan_specs: opts.businessPlanSpecs,
          status: "approved",
          final_project_status: "not_submitted",
          marketplace_price_kes: opts.priceKes,
        })
        .eq("id", workspaceId);
      if (wsUpdErr) throw new Error(wsUpdErr.message);
    }

    // Replace workspace_sections cleanly while workspace is unlocked
    const { error: delSecErr } = await db.from("workspace_sections").delete().eq("workspace_id", workspaceId);
    if (delSecErr) throw new Error(delSecErr.message);
    const { error: secErr } = await db.from("workspace_sections").insert(
      opts.marketSections.map((sec, idx) => ({
        workspace_id: workspaceId,
        section_key: sec.section_key,
        phase: phaseForKey(sec.section_key),
        position: idx + 1,
        current_text: sec.content,
        status: "final",
      }))
    );
    if (secErr) throw new Error(secErr.message);

    // Lock workspace as final approved once sections are populated
    const { error: lockErr } = await db
      .from("project_workspaces")
      .update({
        status: "approved",
        final_project_status: "approved",
        final_project_approved_at: new Date().toISOString(),
      })
      .eq("id", workspaceId);
    if (lockErr) throw new Error(lockErr.message);

    let uploadedPreviewPath: string | null = null;
    if (opts.previewPdfLocalPath && opts.previewStoragePath && fs.existsSync(opts.previewPdfLocalPath)) {
      const pdfBytes = fs.readFileSync(opts.previewPdfLocalPath);
      const { error: upErr } = await db.storage
        .from("project-files")
        .upload(opts.previewStoragePath, pdfBytes, {
          contentType: "application/pdf",
          upsert: true,
        });
      if (upErr) {
        console.warn("Preview upload warning:", upErr.message);
      } else {
        uploadedPreviewPath = opts.previewStoragePath;
      }
    }

    const filePath = `workspace-export:${workspaceId}`;
    let projectId = existingProj?.id;
    if (!projectId) {
      const { data: proj, error: projErr } = await db
        .from("projects")
        .insert({
          trainer_id: adminProfile.id,
          title: opts.listingTitle,
          description: opts.listingDescription,
          category: opts.category,
          material_type: opts.materialType,
          price_kes: opts.priceKes,
          original_price_kes: opts.originalPriceKes,
          file_path: filePath,
          preview_path: uploadedPreviewPath,
          status: "published",
        })
        .select("id")
        .single();
      if (projErr || !proj) throw new Error(projErr?.message || "Failed to insert project");
      projectId = proj.id;
    } else {
      const { error: updProjErr } = await db
        .from("projects")
        .update({
          title: opts.listingTitle,
          description: opts.listingDescription,
          category: opts.category,
          material_type: opts.materialType,
          price_kes: opts.priceKes,
          original_price_kes: opts.originalPriceKes,
          file_path: filePath,
          ...(uploadedPreviewPath ? { preview_path: uploadedPreviewPath } : {}),
          status: "published",
        })
        .eq("id", projectId);
      if (updProjErr) throw new Error(updProjErr.message);
    }

    const { error: snapErr } = await db.from("project_plan_snapshots").upsert(
      {
        project_id: projectId,
        workspace_id: workspaceId,
        title: opts.listingTitle,
        course: opts.course,
        level: opts.level,
        sections: opts.marketSections.map((sec) => ({
          title: sec.title,
          content: sec.content,
        })),
      },
      { onConflict: "project_id" }
    );
    if (snapErr) throw new Error(snapErr.message);

    return { projectId, workspaceId, uploadedPreviewPath };
  }

  const chowcMarketSpecs: BusinessPlanSpecs = {
    ...CHOWC_BASE_SPECS,
    candidateName: "{{CANDIDATE_NAME}}",
    admissionNumber: "{{ADMISSION_NUMBER}}",
    institutionName: "{{INSTITUTION_NAME}}",
    supervisorName: "{{SUPERVISOR_NAME}}",
    townOrMarket: "{{TARGET_TOWN}}",
    county: "{{TARGET_COUNTY}}",
    streetOrBuilding: "{{STREET_ADDRESS}}",
    postalAddress: "{{POSTAL_ADDRESS}}",
    email: "{{EMAIL_ADDRESS}}",
    phone: "{{PHONE_NUMBER}}",
  };

  const chowcRes = await upsertMarketplacePackage({
    workspaceTitle: `Business Plan for Community Health Outreach and Wellness Centre (CHOWC) in {{TARGET_TOWN}}, {{TARGET_COUNTY}}`,
    workspaceType: "business_plan",
    course: "Diploma in Community Health and Development",
    level: "diploma",
    problemArea:
      "Complete 5-chapter KNEC & Medical College Business Plan for Community Health Outreach and Wellness Centre (CHOWC) — a preventive healthcare, NCD screening, point-of-care diagnostic, maternal-child wellness, and mobile outreach enterprise. Includes deterministic 12-month cash flow, 3-year P&L, balanced balance sheet, break-even analysis, Kenyan statutory compliance (BRS, KRA eTIMS, County SBP, KMPDC/NCK/KMLTTB, NEMA, ODPC, SHIF/NSSF), and APA 7th references. Automatically personalizes to your name, admission number, college, town, and county upon download.",
    businessPlanSpecs: chowcMarketSpecs,
    marketSections: chowcMarketSections,
    listingTitle: "Community Health Outreach and Wellness Centre (CHOWC) - Complete TVET Business Plan (Diploma)",
    listingDescription:
      "Complete KNEC & Medical College Business Plan for Community Health Outreach and Wellness Centre (CHOWC) - Diploma in Community Health and Development. Built to Kenya TVET standards with reconciled KES 650,000 start-up budget, 12-month & 3-year financial statements, break-even & ratio analysis, Kenyan statutory licensing (KMPDC/NCK/KMLTTB, NEMA, ODPC, County SBP, KRA eTIMS), and APA 7th references. Instant editable Word (.docx) download auto-personalized to your college, admission number, and target town.",
    category: "Business Plan",
    materialType: "business_plan",
    priceKes: 1000,
    originalPriceKes: 1500,
    previewPdfLocalPath: path.join(outDir, "CHOWC_Business_Plan_Sample_Preview.pdf"),
    previewStoragePath: "marketplace/previews/chowc-business-plan-preview.pdf",
  });

  const researchRes = await upsertMarketplacePackage({
    workspaceTitle: researchTitle,
    workspaceType: "research_secondary",
    course: "Diploma in Community Health and Development",
    level: "diploma",
    problemArea:
      "Complete 5-chapter KNEC Diploma Research Project assessing food hygiene knowledge, observed stall practices, and determinants among 144 food vendors and 6 key informants in Ngong, Kajiado County, Kenya. Includes theoretical & conceptual frameworks, Yamane (1967) stratified sampling, SPSS Chi-square & Multiple Linear Regression tables (R² = 0.652, p < 0.001), Kenyan WASH & Cap 242/254 context, APA 7th references, questionnaire, and KII guide. Personalizes cleanly to your name, admission number, college, and supervisor upon download.",
    businessPlanSpecs: null,
    marketSections: researchMarketSections,
    listingTitle:
      "Assessment of Knowledge, Practices, and Factors Influencing Food Hygiene Among Food Vendors in Ngong, Kajiado County - Complete TVET Research Project (Diploma)",
    listingDescription:
      "Complete 5-chapter KNEC & Medical College Diploma Research Project (Community Health & Development / Public Health) examining knowledge, observed stall practices, and predictors of food hygiene among 144 food vendors and 6 key informants in Ngong, Kajiado County, Kenya. Features Bandura, Maslow & Bronfenbrenner frameworks, Yamane (1967) proportionate stratified sampling, SPSS Chi-Square and Multiple Linear Regression tables (R² = 0.652), Kenyan statutory analysis (Public Health Act Cap 242, Cap 254, KNBS 2019, KDHS 2022), APA 7th references, work plan, budget, questionnaire, and KII guide. Instant editable Word (.docx) personalized with your candidate and college details.",
    category: "Research Project",
    materialType: "research_project",
    priceKes: 1000,
    originalPriceKes: 1500,
    previewPdfLocalPath: path.join(outDir, "Food_Hygiene_Research_Project_Sample_Preview.pdf"),
    previewStoragePath: "marketplace/previews/food-hygiene-research-preview.pdf",
  });

  console.log("\n=== PUBLISHED TO MARKETPLACE ===");
  console.log("CHOWC Business Plan ->", JSON.stringify(chowcRes));
  console.log("Food Hygiene Research Project ->", JSON.stringify(researchRes));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
