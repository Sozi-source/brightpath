import fs from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  computeBusinessPlanLayout,
  createBusinessPlanDocx,
} from "../src/lib/studio/business-plan/businessPlanDocx";
import { computeBusinessPlanFinancials } from "../src/lib/studio/business-plan/businessPlanMath";
import {
  JAEL_DAIRY_BASE_SPECS,
  MARKETPLACE_DAIRY_SPECS,
  PREVIEW_DAIRY_SPECS,
  buildJaelBusinessPlanSections,
} from "./data/jaelLimitlessDairyBusinessPlan";
import {
  JAEL_RESEARCH_IDENTITY,
  MARKETPLACE_PREGNANCY_RESEARCH_IDENTITY,
  PREVIEW_PREGNANCY_RESEARCH_IDENTITY,
  buildPregnancyDietaryResearchSections,
} from "./data/jaelPregnancyDietaryResearchProject";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

interface UpsertProjectInput {
  supabase: SupabaseClient;
  adminId: string;
  institutionId: string | null;
  workspaceType: "business_plan" | "research_secondary";
  workspaceTitle: string;
  problemArea: string;
  businessPlanSpecs: Record<string, unknown> | null;
  personalSections: { section_key: string; title: string; content: string }[];
  marketTitle: string;
  marketDescription: string;
  category: string;
  materialType: "business_plan" | "research_project";
  priceKes: number;
  originalPriceKes: number;
  previewLocalPdfPath: string;
  previewStoragePath: string;
  marketSections: { title: string; content: string }[];
}

async function upsertWorkspaceAndListing(input: UpsertProjectInput) {
  const {
    supabase,
    adminId,
    institutionId,
    workspaceType,
    workspaceTitle,
    problemArea,
    businessPlanSpecs,
    personalSections,
    marketTitle,
    marketDescription,
    category,
    materialType,
    priceKes,
    originalPriceKes,
    previewLocalPdfPath,
    previewStoragePath,
    marketSections,
  } = input;

  if (!fs.existsSync(previewLocalPdfPath)) {
    throw new Error(
      `Missing sample preview PDF at ${previewLocalPdfPath}. Export DOCX -> PDF first before running --publish.`
    );
  }

  // 1. Upsert workspace under Jael's course metadata
  const { data: existingWs } = await supabase
    .from("project_workspaces")
    .select("id")
    .eq("title", workspaceTitle)
    .eq("workspace_type", workspaceType)
    .limit(1)
    .maybeSingle();

  let workspaceId: string;
  if (existingWs?.id) {
    workspaceId = existingWs.id;
    const { error: updateErr } = await supabase
      .from("project_workspaces")
      .update({
        student_id: adminId,
        institution_id: institutionId,
        level: "diploma",
        course: "Diploma in Nutrition and Dietetics",
        problem_area: problemArea,
        business_plan_specs: businessPlanSpecs,
        status: "approved",
        final_project_status: "not_submitted",
        marketplace_price_kes: priceKes,
      })
      .eq("id", workspaceId);
    if (updateErr) throw updateErr;
  } else {
    const { data: insertedWs, error: insertErr } = await supabase
      .from("project_workspaces")
      .insert({
        student_id: adminId,
        supervisor_id: null,
        institution_id: institutionId,
        workspace_type: workspaceType,
        level: "diploma",
        course: "Diploma in Nutrition and Dietetics",
        title: workspaceTitle,
        problem_area: problemArea,
        business_plan_specs: businessPlanSpecs,
        status: "approved",
        final_project_status: "not_submitted",
        marketplace_price_kes: priceKes,
      })
      .select("id")
      .single();
    if (insertErr) throw insertErr;
    workspaceId = insertedWs.id;
  }

  // 2. Replace workspace sections cleanly
  const { error: delSecErr } = await supabase
    .from("workspace_sections")
    .delete()
    .eq("workspace_id", workspaceId);
  if (delSecErr) throw delSecErr;

  const sectionRows = personalSections.map((sec, idx) => ({
    workspace_id: workspaceId,
    section_key: sec.section_key,
    phase: "project",
    position: idx + 1,
    current_text: sec.content,
    status: "final",
  }));

  const { error: insSecErr } = await supabase
    .from("workspace_sections")
    .insert(sectionRows);
  if (insSecErr) throw insSecErr;

  const { error: approveWsErr } = await supabase
    .from("project_workspaces")
    .update({
      final_project_status: "approved",
      final_project_approved_at: new Date().toISOString(),
    })
    .eq("id", workspaceId);
  if (approveWsErr) throw approveWsErr;

  // 3. Upload sample preview PDF
  const pdfBytes = fs.readFileSync(previewLocalPdfPath);
  const { error: uploadErr } = await supabase.storage
    .from("project-files")
    .upload(previewStoragePath, pdfBytes, {
      contentType: "application/pdf",
      upsert: true,
    });
  if (uploadErr) throw uploadErr;

  // 4. Upsert marketplace project row
  const filePath = `workspace-export:${workspaceId}`;
  const { data: existingByFile } = await supabase
    .from("projects")
    .select("id")
    .eq("file_path", filePath)
    .limit(1)
    .maybeSingle();
  const { data: existingByTitle } = existingByFile?.id
    ? { data: existingByFile }
    : await supabase
        .from("projects")
        .select("id")
        .eq("title", marketTitle)
        .limit(1)
        .maybeSingle();
  const existingProj = existingByFile ?? existingByTitle;

  let projectId: string;
  const projectPayload = {
    trainer_id: adminId,
    title: marketTitle,
    description: marketDescription,
    category,
    material_type: materialType,
    price_kes: priceKes,
    original_price_kes: originalPriceKes,
    file_path: filePath,
    preview_path: previewStoragePath,
    status: "published",
  };

  if (existingProj?.id) {
    projectId = existingProj.id;
    const { error: projUpdErr } = await supabase
      .from("projects")
      .update(projectPayload)
      .eq("id", projectId);
    if (projUpdErr) throw projUpdErr;
  } else {
    const { data: insertedProj, error: projInsErr } = await supabase
      .from("projects")
      .insert(projectPayload)
      .select("id")
      .single();
    if (projInsErr) throw projInsErr;
    projectId = insertedProj.id;
  }

  // 5. Upsert tokenized marketplace snapshot
  const { error: snapErr } = await supabase
    .from("project_plan_snapshots")
    .upsert(
      {
        project_id: projectId,
        workspace_id: workspaceId,
        title: marketTitle,
        course: "Diploma in Nutrition and Dietetics",
        level: "diploma",
        sections: marketSections.map((s) => ({
          title: s.title,
          content: s.content,
        })),
      },
      { onConflict: "project_id" }
    );
  if (snapErr) throw snapErr;

  return { workspaceId, projectId, marketTitle, previewStoragePath, priceKes };
}

async function main() {
  loadEnvLocal();
  const shouldPublish = process.argv.includes("--publish");
  const outDir = path.resolve(process.cwd(), "jael");
  fs.mkdirSync(outDir, { recursive: true });

  // -------------------- 1. BUILD BUSINESS PLAN --------------------
  const bpPersonalSections = buildJaelBusinessPlanSections(
    JAEL_DAIRY_BASE_SPECS,
    "personal"
  );
  const bpPreviewSections = buildJaelBusinessPlanSections(
    PREVIEW_DAIRY_SPECS,
    "preview"
  );
  const bpMarketSections = buildJaelBusinessPlanSections(
    MARKETPLACE_DAIRY_SPECS,
    "marketplace"
  );

  const fin = computeBusinessPlanFinancials(JAEL_DAIRY_BASE_SPECS);
  const bpTitlePersonal =
    "Business Plan for Limitless Dairy Suppliers in Molo Town, Nakuru County";
  const bpTitleMarket =
    "Limitless Dairy Suppliers - Complete TVET Business Plan (Diploma)";

  const bpLayout = computeBusinessPlanLayout(
    bpPersonalSections,
    "business_plan"
  );
  const bpTotalWords = bpPersonalSections.reduce((sum, s) => sum + s.wordCount, 0);

  const bpDocxBuffer = await createBusinessPlanDocx({
    title: bpTitlePersonal,
    candidate: JAEL_DAIRY_BASE_SPECS.candidateName,
    admissionNumber: JAEL_DAIRY_BASE_SPECS.admissionNumber,
    institution: JAEL_DAIRY_BASE_SPECS.institutionName,
    supervisor: JAEL_DAIRY_BASE_SPECS.supervisorName,
    businessName: JAEL_DAIRY_BASE_SPECS.businessName,
    tagline: JAEL_DAIRY_BASE_SPECS.tagline,
    industrySector: JAEL_DAIRY_BASE_SPECS.industrySector,
    primaryProduct: JAEL_DAIRY_BASE_SPECS.primaryProduct,
    documentKind: "business_plan",
    submissionDate: "December 2026",
    coverVariant: 1,
    course: JAEL_DAIRY_BASE_SPECS.course,
    level: JAEL_DAIRY_BASE_SPECS.level,
    sections: bpPersonalSections,
  });

  const bpFinalDocxPath = path.join(
    outDir,
    "Jael_Cherotich_Limitless_Dairy_Suppliers_Molo_KNEC_Final.docx"
  );
  fs.writeFileSync(bpFinalDocxPath, bpDocxBuffer);

  const bpPreviewSourcePath = path.join(
    outDir,
    "Limitless_Dairy_Suppliers_Preview_Source.docx"
  );
  if (!shouldPublish) {
    const bpPreviewBuffer = await createBusinessPlanDocx({
      title: bpTitlePersonal,
      candidate: PREVIEW_DAIRY_SPECS.candidateName,
      admissionNumber: PREVIEW_DAIRY_SPECS.admissionNumber,
      institution: PREVIEW_DAIRY_SPECS.institutionName,
      supervisor: PREVIEW_DAIRY_SPECS.supervisorName,
      businessName: PREVIEW_DAIRY_SPECS.businessName,
      tagline: PREVIEW_DAIRY_SPECS.tagline,
      industrySector: PREVIEW_DAIRY_SPECS.industrySector,
      primaryProduct: PREVIEW_DAIRY_SPECS.primaryProduct,
      documentKind: "business_plan",
      submissionDate: "December 2026",
      coverVariant: 1,
      course: PREVIEW_DAIRY_SPECS.course,
      level: PREVIEW_DAIRY_SPECS.level,
      sections: bpPreviewSections,
    });
    fs.writeFileSync(bpPreviewSourcePath, bpPreviewBuffer);
  }

  // -------------------- 2. BUILD RESEARCH PROJECT --------------------
  const rpPersonalSections = buildPregnancyDietaryResearchSections(
    JAEL_RESEARCH_IDENTITY,
    "personal"
  );
  const rpPreviewSections = buildPregnancyDietaryResearchSections(
    PREVIEW_PREGNANCY_RESEARCH_IDENTITY,
    "preview"
  );
  const rpMarketSections = buildPregnancyDietaryResearchSections(
    MARKETPLACE_PREGNANCY_RESEARCH_IDENTITY,
    "marketplace"
  );

  const rpTitlePersonal =
    "Dietary Behaviours of Pregnant Women Compared to Non-Pregnant Women of Reproductive Age in Kenya: A Comparative Secondary-Data Analysis";
  const rpTitleMarket =
    "Dietary Behaviours of Pregnant Women Compared to Non-Pregnant Women of Reproductive Age in Kenya - Complete TVET Research Project (Diploma)";

  const rpLayout = computeBusinessPlanLayout(
    rpPersonalSections,
    "research"
  );
  const rpTotalWords = rpPersonalSections.reduce((sum, s) => sum + s.wordCount, 0);

  const rpDocxBuffer = await createBusinessPlanDocx({
    title: rpTitlePersonal,
    candidate: JAEL_RESEARCH_IDENTITY.candidateName,
    admissionNumber: JAEL_RESEARCH_IDENTITY.admissionNumber,
    institution: JAEL_RESEARCH_IDENTITY.institutionName,
    supervisor: JAEL_RESEARCH_IDENTITY.supervisorName,
    industrySector: "Maternal & Reproductive Nutrition Epidemiology",
    primaryProduct: "Comparative Secondary-Data Research Project Report",
    documentKind: "research",
    submissionDate: JAEL_RESEARCH_IDENTITY.submissionDate,
    coverVariant: 5,
    course: "Diploma in Nutrition and Dietetics",
    level: "diploma",
    sections: rpPersonalSections,
  });

  const rpFinalDocxPath = path.join(
    outDir,
    "Jael_Cherotich_Dietary_Behaviours_Pregnant_vs_NonPregnant_KNEC_Final.docx"
  );
  fs.writeFileSync(rpFinalDocxPath, rpDocxBuffer);

  const rpPreviewSourcePath = path.join(
    outDir,
    "Pregnancy_Dietary_Behaviours_Preview_Source.docx"
  );
  if (!shouldPublish) {
    const rpPreviewBuffer = await createBusinessPlanDocx({
      title: rpTitlePersonal,
      candidate: PREVIEW_PREGNANCY_RESEARCH_IDENTITY.candidateName,
      admissionNumber: PREVIEW_PREGNANCY_RESEARCH_IDENTITY.admissionNumber,
      institution: PREVIEW_PREGNANCY_RESEARCH_IDENTITY.institutionName,
      supervisor: PREVIEW_PREGNANCY_RESEARCH_IDENTITY.supervisorName,
      industrySector: "Maternal & Reproductive Nutrition Epidemiology",
      primaryProduct: "Comparative Secondary-Data Research Project Report",
      documentKind: "research",
      submissionDate: PREVIEW_PREGNANCY_RESEARCH_IDENTITY.submissionDate,
      coverVariant: 5,
      course: "Diploma in Nutrition and Dietetics",
      level: "diploma",
      sections: rpPreviewSections,
    });
    fs.writeFileSync(rpPreviewSourcePath, rpPreviewBuffer);
  }

  console.log("=== JAEL BUSINESS PLAN METRICS ===");
  console.log({
    sections: bpPersonalSections.length,
    totalWords: bpTotalWords,
    estimatedPrelimPages: bpLayout.prelimPages,
    estimatedMainPages: bpLayout.mainPages,
    estimatedTotalPages: bpLayout.totalPages,
    totalStartupCapital: fin.totalStartupCapital,
    annualSalesYear1: fin.annualSalesYear1,
    netProfitYear1: fin.netProfitYear1,
    annualSalesYear2: fin.annualSalesYear2,
    netProfitYear2: fin.netProfitYear2,
    annualSalesYear3: fin.annualSalesYear3,
    netProfitYear3: fin.netProfitYear3,
    breakEvenUnitsMonthly: fin.breakEvenUnitsMonthly,
    breakEvenLevelPercent: fin.breakEvenLevelPercent,
    fileWritten: bpFinalDocxPath,
  });

  console.log("=== JAEL RESEARCH PROJECT METRICS ===");
  console.log({
    sections: rpPersonalSections.length,
    totalWords: rpTotalWords,
    estimatedPrelimPages: rpLayout.prelimPages,
    estimatedMainPages: rpLayout.mainPages,
    estimatedTotalPages: rpLayout.totalPages,
    fileWritten: rpFinalDocxPath,
  });

  if (!shouldPublish) {
    console.log(
      "\nDry build complete. Next: export DOCX -> PDF & slice sample previews, then run with --publish."
    );
    return;
  }

  // -------------------- 3. PUBLISH TO SUPABASE --------------------
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env.local."
    );
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const { data: adminProfile, error: adminErr } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "admin")
    .order("created_at", { ascending: true })
    .limit(1)
    .single();
  if (adminErr || !adminProfile) {
    throw new Error(`Could not resolve admin profile: ${adminErr?.message}`);
  }

  const { data: instRow } = await supabase
    .from("institutions")
    .select("id")
    .ilike("name", "%Imperial College%")
    .limit(1)
    .maybeSingle();

  const bpPublished = await upsertWorkspaceAndListing({
    supabase,
    adminId: adminProfile.id,
    institutionId: instRow?.id ?? null,
    workspaceType: "business_plan",
    workspaceTitle: bpTitlePersonal,
    problemArea:
      "Commercial milk pasteurization, cold-chain Milk ATM retail, and fermented dairy value addition (mala and probiotic yoghurt) addressing informal raw-milk contamination and affordability gaps in Kenyan peri-urban markets.",
    businessPlanSpecs: JAEL_DAIRY_BASE_SPECS as unknown as Record<string, unknown>,
    personalSections: bpPersonalSections,
    marketTitle: bpTitleMarket,
    marketDescription:
      "Complete KNEC Diploma in Nutrition and Dietetics Business Plan for a pasteurized milk, Milk ATM, cultured mala, and natural yoghurt processing venture. Includes Chapters 1–5, Kenya Dairy Board (Cap 336) and KEBS KS EAS 67/69/33 compliance, 52 m² hygienic floor plan, fully reconciled 3-year cash flow, income statement, balance sheet, break-even model (KES 470,000 startup capital), APA 7th references, Gantt chart, and instant {{TOKEN}} personalization.",
    category: "Business Plan",
    materialType: "business_plan",
    priceKes: 500,
    originalPriceKes: 1500,
    previewLocalPdfPath: path.join(
      outDir,
      "Limitless_Dairy_Suppliers_Sample_Preview.pdf"
    ),
    previewStoragePath:
      "marketplace/previews/limitless-dairy-suppliers-molo-preview.pdf",
    marketSections: bpMarketSections,
  });

  const rpPublished = await upsertWorkspaceAndListing({
    supabase,
    adminId: adminProfile.id,
    institutionId: instRow?.id ?? null,
    workspaceType: "research_secondary",
    workspaceTitle: rpTitlePersonal,
    problemArea:
      "Comparative secondary-data synthesis contrasting dietary diversity (MDD-W), unhealthy transition foods, iron-folic acid supplementation, and anaemia/BMI burdens between pregnant women and non-pregnant women of reproductive age (15–49 years) in Kenya using KDHS 2022, KNMS 2011, WHO 2025, Kiboi et al. (2017), and Gitagia et al. (2019).",
    businessPlanSpecs: null,
    personalSections: rpPersonalSections,
    marketTitle: rpTitleMarket,
    marketDescription:
      "Complete KNEC Diploma in Nutrition and Dietetics Research Project comparing dietary behaviours, Minimum Dietary Diversity for Women (MDD-W), sweet-beverage/ultra-processed food transition, micronutrient intake, and anaemia/nutritional status between pregnant and non-pregnant women (15–49 years) in Kenya. Built from verified KDHS 2022, KNMS 2011, WHO 2025, FAO/WHO, Kiboi et al. (2017), and Gitagia et al. (2019) datasets with Chapters 1–5, APA 7th citations/references, secondary data extraction matrix, and instant {{TOKEN}} personalization.",
    category: "Research Project",
    materialType: "research_project",
    priceKes: 500,
    originalPriceKes: 1500,
    previewLocalPdfPath: path.join(
      outDir,
      "Pregnancy_Dietary_Behaviours_Sample_Preview.pdf"
    ),
    previewStoragePath:
      "marketplace/previews/pregnancy-dietary-behaviours-kenya-preview.pdf",
    marketSections: rpMarketSections,
  });

  // Clean up temporary preview source DOCX files after successful publish
  for (const tmpDocx of [bpPreviewSourcePath, rpPreviewSourcePath]) {
    if (fs.existsSync(tmpDocx)) {
      fs.unlinkSync(tmpDocx);
    }
  }

  console.log("\n=== SUPABASE PUBLISH COMPLETE ===");
  console.log({ bpPublished, rpPublished });
}

main().catch((err) => {
  console.error("Failed:", err);
  process.exit(1);
});
