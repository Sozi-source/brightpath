import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import {
  createBusinessPlanDocx,
  computeBusinessPlanLayout,
} from "../src/lib/studio/business-plan/businessPlanDocx";
import type { GeneratedSectionPayload } from "../src/lib/studio/business-plan/businessPlanBuilder";
import type { BusinessPlanSpecs } from "../src/lib/studio/business-plan/businessPlanTypes";
import {
  ADHI_RESEARCH_IDENTITY,
  PREVIEW_DIABETES_RESEARCH_IDENTITY,
  MARKETPLACE_DIABETES_RESEARCH_IDENTITY,
  buildDiabetesDietaryResearchSections,
} from "./data/adhiDiabetesDietaryResearchProject";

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
  const outDir = path.join(process.cwd(), "adhi");
  fs.mkdirSync(outDir, { recursive: true });

  const researchTitle =
    "Knowledge and Practice of Dietary Recommendations Among Type 2 Diabetic Patients Attending the Diabetic Clinic at Isiolo County Referral Hospital, Isiolo County, Kenya";

  // 1. Build Personal, Preview, and Marketplace T2DM Dietary Recommendations Research Project
  const personalSections = buildDiabetesDietaryResearchSections(ADHI_RESEARCH_IDENTITY);
  const previewSections = buildDiabetesDietaryResearchSections(PREVIEW_DIABETES_RESEARCH_IDENTITY);
  const marketSections = buildDiabetesDietaryResearchSections(MARKETPLACE_DIABETES_RESEARCH_IDENTITY);

  const researchLayout = computeBusinessPlanLayout(
    personalSections.map((s) => ({ title: s.title, content: s.content })),
    "research"
  );

  const personalDocx = createBusinessPlanDocx({
    title: researchTitle,
    documentKind: "research",
    candidate: ADHI_RESEARCH_IDENTITY.candidateName,
    admissionNumber: ADHI_RESEARCH_IDENTITY.admissionNumber,
    institution: ADHI_RESEARCH_IDENTITY.institutionName,
    supervisor: ADHI_RESEARCH_IDENTITY.supervisorName,
    course: "Diploma in Nutrition and Dietetics",
    level: "Diploma",
    sections: personalSections.map((s) => ({ title: s.title, content: s.content })),
  });

  const personalDocxPath = path.join(
    outDir,
    "Adhi_Malicha_Galma_T2DM_Dietary_Recommendations_Isiolo_KNEC_Final.docx"
  );
  fs.writeFileSync(personalDocxPath, personalDocx);

  const previewDocx = createBusinessPlanDocx({
    title: researchTitle,
    documentKind: "research",
    candidate: PREVIEW_DIABETES_RESEARCH_IDENTITY.candidateName,
    admissionNumber: PREVIEW_DIABETES_RESEARCH_IDENTITY.admissionNumber,
    institution: PREVIEW_DIABETES_RESEARCH_IDENTITY.institutionName,
    supervisor: PREVIEW_DIABETES_RESEARCH_IDENTITY.supervisorName,
    course: "Diploma in Nutrition and Dietetics",
    level: "Diploma",
    sections: previewSections.map((s) => ({ title: s.title, content: s.content })),
  });

  const previewSourceDocxPath = path.join(
    outDir,
    "T2DM_Dietary_Recommendations_Preview_Source.docx"
  );
  if (!shouldPublish) {
    fs.writeFileSync(previewSourceDocxPath, previewDocx);
  } else if (fs.existsSync(previewSourceDocxPath)) {
    fs.unlinkSync(previewSourceDocxPath);
  }

  const totalWords = personalSections.reduce((a, b) => a + b.wordCount, 0);
  const nonAppendixWords = personalSections
    .filter((s) => !s.section_key.startsWith("app."))
    .reduce((a, b) => a + b.wordCount, 0);

  console.log("=== T2DM DIETARY RECOMMENDATIONS RESEARCH PROJECT ===");
  console.log(
    "Sections:",
    personalSections.length,
    "| Total words:",
    totalWords,
    "| Body+Prelims+Refs words:",
    nonAppendixWords
  );
  console.log(
    "Estimated pages -> Prelim:",
    researchLayout.prelimPages,
    "| Body:",
    researchLayout.mainPages,
    "| Total:",
    researchLayout.totalPages
  );
  console.log("Saved Final DOCX:", personalDocxPath);
  console.log("Saved Preview Source DOCX:", previewSourceDocxPath);

  if (!shouldPublish) {
    console.log("\nDry build complete. Convert DOCX to PDF & generate preview PDF, then run with --publish.");
    return;
  }

  // 2. Publish to Supabase Marketplace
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

    const { error: delSecErr } = await db
      .from("workspace_sections")
      .delete()
      .eq("workspace_id", workspaceId);
    if (delSecErr) throw new Error(delSecErr.message);

    const { error: secErr } = await db.from("workspace_sections").insert(
      opts.marketSections.map((sec, idx) => ({
        workspace_id: workspaceId,
        section_key: sec.section_key,
        phase: "project" as const,
        position: idx + 1,
        current_text: sec.content,
        status: "final",
      }))
    );
    if (secErr) throw new Error(secErr.message);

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

  const res = await upsertMarketplacePackage({
    workspaceTitle: researchTitle,
    workspaceType: "research_secondary",
    course: "Diploma in Nutrition and Dietetics",
    level: "diploma",
    problemArea:
      "Complete 5-chapter KNEC & Medical College Diploma Research Project assessing knowledge and practice of dietary recommendations, 24-hour energy intake, 7-day PDAQ adherence, BMI nutritional status, and blood glucose control among 141 Type 2 diabetic patients, 5 Focus Group Discussions, and 15 clinical Key Informants at Isiolo County Referral Hospital, Kenya. Includes Health Belief Model, Social Cognitive & Socio-Ecological frameworks, Fisher's sampling calculation (n = 152), SPSS Chi-Square findings, APA 7th references, work plan, budget, PDAQ questionnaire, and FGD/KII guides. Personalizes automatically to your name, admission number, college, and supervisor upon download.",
    businessPlanSpecs: null,
    marketSections,
    listingTitle:
      "Knowledge and Practice of Dietary Recommendations Among Type 2 Diabetic Patients Attending Isiolo County Referral Hospital - Complete TVET Research Project (Diploma)",
    listingDescription:
      "Complete 5-chapter KNEC & Medical College Diploma Research Project (Nutrition and Dietetics) assessing dietary knowledge, PDAQ adherence, 24-hour caloric intake, BMI status, blood glucose control, and behavioural/comorbidity barriers among 141 Type 2 diabetic patients, 5 patient FGDs, and 15 multidisciplinary key informants (nutritionists, doctors, nurses, pharmacists) at Isiolo County Referral Hospital, Kenya. Includes Health Belief Model, Social Cognitive Theory, and Socio-Ecological Model frameworks, Fisher's sample size derivation (n = 152), Kenyan MOH/KNDEM/ADA dietary guidelines, complete APA 7th references, work plan, budget, PDAQ questionnaire, and FGD/KII guides. Instant editable Word (.docx) personalized with your candidate and college details.",
    category: "Research Project",
    materialType: "research_project",
    priceKes: 1000,
    originalPriceKes: 1500,
    previewPdfLocalPath: path.join(outDir, "T2DM_Dietary_Recommendations_Sample_Preview.pdf"),
    previewStoragePath: "marketplace/previews/t2dm-dietary-recommendations-research-preview.pdf",
  });

  console.log("\n=== PUBLISHED TO MARKETPLACE ===");
  console.log("T2DM Dietary Recommendations Research Project ->", JSON.stringify(res));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
