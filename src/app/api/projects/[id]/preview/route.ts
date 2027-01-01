import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { createBusinessPlanHtml, type BusinessPlanDocumentDetails } from "@/lib/studio/business-plan/businessPlanHtml";
import { loadCachedDocxStudyDocument } from "@/lib/billing/docxStudyLoader";
import { isPassIncludedMaterial, isReadableMaterialFile } from "@/lib/billing/studentPass";
import { verifyReviewInviteToken } from "@/lib/billing/reviewInvites";
import { NextResponse, type NextRequest } from "next/server";

const PREVIEW_VALUES: Record<string, string> = {
  "{{CANDIDATE_NAME}}": "Sample Student",
  "{{ADMISSION_NUMBER}}": "SAMPLE-0000",
  "{{INSTITUTION_NAME}}": "Example TVET Institute",
  "{{SUPERVISOR_NAME}}": "Project Supervisor",
  "{{TARGET_TOWN}}": "Example Town",
  "{{TARGET_COUNTY}}": "Example County",
  "{{STREET_ADDRESS}}": "Example Business Centre",
  "{{POSTAL_ADDRESS}}": "P.O. Box 000, Example Town",
  "{{PHONE_NUMBER}}": "+254 700 000 000",
  "{{EMAIL_ADDRESS}}": "example@brightpath.test",
  "[Candidate name]": "Sample Student",
  "[Enter candidate name]": "Sample Student",
  "[Index or admission number]": "SAMPLE-0000",
  "[Enter index number]": "SAMPLE-0000",
  "[Admission number withheld]": "SAMPLE-0000",
  "[Institution name]": "Example TVET Institute",
  "[Enter institution name]": "Example TVET Institute",
  "[Supervisor name]": "Project Supervisor",
  "[Enter supervisor name]": "Project Supervisor",
  "[Name]": "Project Supervisor",
};

const PREVIEW_COURSE = "Example TVET Programme";
const PREVIEW_DEPARTMENT = "Example Academic Department";

type SnapshotSection = { title?: string | null; content?: string | null };

type Redaction = { pattern: RegExp; value: string };

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Build redaction rules from the source student's real details so they never reach another user. */
function buildRedactions(source: {
  names: (string | null | undefined)[];
  admissions: (string | null | undefined)[];
  institutions: (string | null | undefined)[];
  courses: (string | null | undefined)[];
  supervisors: (string | null | undefined)[];
  towns: (string | null | undefined)[];
  counties: (string | null | undefined)[];
}): Redaction[] {
  const rules: Redaction[] = [];
  const add = (raw: string | null | undefined, value: string, splitWords = false) => {
    const text = (raw || "").trim();
    if (text.length < 3) return;
    const variants = new Set<string>([text]);
    if (splitWords) text.split(/\s+/).filter((part) => part.replace(/[^A-Za-z]/g, "").length >= 4).forEach((part) => variants.add(part));
    // Longest first so full names are replaced before their parts.
    [...variants].sort((a, b) => b.length - a.length).forEach((variant) => {
      rules.push({ pattern: new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(variant).replace(/\s+/g, "\\s+")}(?![A-Za-z0-9])`, "gi"), value });
    });
  };
  source.institutions.forEach((v) => add(v, "Example TVET Institute"));
  source.courses.forEach((v) => add(v, PREVIEW_COURSE));
  source.names.forEach((v) => add(v, "Sample Student", true));
  source.supervisors.forEach((v) => add(v, "Project Supervisor", true));
  source.admissions.forEach((v) => add(v, "SAMPLE-0000"));
  source.towns.forEach((v) => add(v, "Example Town"));
  source.counties.forEach((v) => add(v, "Example County"));
  return rules;
}

function redactAcademicDepartment(content: string): string {
  return content.replace(
    /\b(?:the\s+)?(?:department|school|faculty)\s+of\s+(?:[A-Za-z][A-Za-z&/-]*)(?:\s+(?:and|of|the|[A-Za-z][A-Za-z&/-]*)){0,5}/gi,
    PREVIEW_DEPARTMENT,
  );
}

function redactPersonalDetails(content: string, rules: Redaction[]): string {
  let text = content;
  for (const rule of rules) text = text.replace(rule.pattern, rule.value);
  return redactAcademicDepartment(text)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "example@brightpath.test")
    .replace(/(?:\+?254|\b0)[\s-]?[17]\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/g, "+254 700 000 000")
    .replace(/P\.?\s?O\.?\s?Box\s+\d+(?:[\s-]+\d+)?(?:,?\s*[A-Z][A-Za-z]+)?/gi, "P.O. Box 000, Example Town");
}

function applyPreviewValues(content: string, rules: Redaction[]): string {
  let resolved = redactPersonalDetails(content || "", rules);
  for (const [token, value] of Object.entries(PREVIEW_VALUES)) {
    resolved = resolved.replaceAll(token, value);
  }

  return resolved
    .replace(/\{\{[A-Z0-9_]+\}\}/g, "Preview field")
    .replace(/\[(?:TBD|TODO|INSERT[^\]]*|TO BE [^\]]*)\]/gi, "Preview content withheld")
    .replace(/\[(?:Write|Enter)[^\]]*\]/gi, "Preview field");
}

function redactAllSections(sections: SnapshotSection[], rules: Redaction[]): { title: string; content: string }[] {
  return sections
    .filter((section) => section.title?.trim() && section.content?.trim())
    .map((section) => ({
      title: redactPersonalDetails(section.title!.trim(), rules),
      content: applyPreviewValues(section.content!.trim(), rules),
    }));
}

function selectPreviewSections(sections: SnapshotSection[], rules: Redaction[]): { title: string; content: string }[] {
  const usable = redactAllSections(sections, rules);

  const selected: { title: string; content: string }[] = [];
  const add = (section: { title: string; content: string } | undefined) => {
    if (section && !selected.some((item) => item.title === section.title)) selected.push(section);
  };

  add(usable.find((section) => /executive summary|synopsis|abstract/i.test(section.title)));
  add(usable.find((section) => /declaration|approval/i.test(section.title)));
  usable.filter((section) => /^1\./.test(section.title)).slice(0, 2).forEach(add);

  if (!selected.length) usable.slice(0, 3).forEach(add);
  return selected;
}

type PreviewKind = "business_plan" | "research" | "trade";

const PREVIEW_OUTLINES: Record<PreviewKind, string[]> = {
  business_plan: [
    "Chapter 1 — Business Description",
    "Chapter 2 — Marketing Plan",
    "Chapter 3 — Organization and Management Plan",
    "Chapter 4 — Operational and Production Plan",
    "Chapter 5 — Financial Plan",
    "References and Appendices",
  ],
  research: [
    "Chapter 1 — Introduction",
    "Chapter 2 — Literature Review",
    "Chapter 3 — Research Methodology",
    "Chapter 4 — Data Analysis and Findings",
    "Chapter 5 — Summary, Conclusions and Recommendations",
    "References and Appendices",
  ],
  trade: [
    "Chapter 1 — Project Introduction",
    "Chapter 2 — Design and Specifications",
    "Chapter 3 — Materials, Tools and Costing",
    "Chapter 4 — Construction / Implementation",
    "Chapter 5 — Testing, Evaluation and Conclusion",
    "References and Appendices",
  ],
};

function previewKindFor(materialType: string | null | undefined): PreviewKind | null {
  if (materialType === "business_plan") return "business_plan";
  if (materialType === "research_project") return "research";
  if (materialType === "technical_project") return "trade";
  return null;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function addPreviewNotice(html: string, outline: string[] | null): string {
  const style = `
.sample-preview-notice { margin: 12px auto 16px; max-width: 794px; padding: 10px 14px; border: 1px solid #f5a000; border-left: 4px solid #f5a000; background: #fffbeb; color: #78350f; font-family: Arial, sans-serif; font-size: 10pt; line-height: 1.45; }
.sample-preview-notice strong { color: #0f172a; }
.sample-preview-outline { max-width: 170mm; margin: 0 auto; padding: 20mm 0 10mm; page-break-after: always; break-after: page; }
.sample-preview-outline h1 { color: #0f172a; font-size: 15pt; text-align: center; margin: 0 0 18pt; }
.sample-preview-outline p { color: #475569; font-family: Arial, sans-serif; font-size: 10pt; text-align: center; margin-bottom: 18pt; }
.sample-preview-outline ul { list-style: none; margin: 0; padding: 0; font-family: Arial, sans-serif; }
.sample-preview-outline li { border-bottom: 1px solid #cbd5e1; color: #0f172a; font-size: 11pt; padding: 9pt 0; }
body { -webkit-user-select: none; user-select: none; }
body { background: #e8eef5; padding: 16px; }
body > .title-page,
body > .sample-preview-outline,
body > .toc,
body > .section { box-sizing: border-box; width: min(100%, 794px); min-height: 1000px; margin: 0 auto 16px; padding: 72px 64px; background: #fff; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12); page-break-after: always; break-after: page; }
body > .toc,
body > .section { page-break-before: always; break-before: page; }
body > .toc ul { font-size: 10pt; line-height: 1.35; }
body > .toc li { padding: 2pt 0; }
body > .section .section-content { font-size: 12pt; line-height: 1.6; }
body > .section .section-content table { max-width: 100%; font-size: 10pt; }
@media (max-width: 640px) {
  body { padding: 8px; }
  body > .title-page,
  body > .sample-preview-outline,
  body > .toc,
  body > .section { min-height: 760px; margin-bottom: 10px; padding: 36px 22px; }
  body > .toc ul { font-size: 9pt; line-height: 1.3; }
  body > .section .section-content { font-size: 11pt; line-height: 1.5; }
  body > .section .section-content table { font-size: 8.5pt; }
}
@media print { body { display: none !important; } }
`;
  const notice = `<div class="sample-preview-notice"><strong>Sample preview.</strong> Student, institution and location details are placeholders.</div>`;
  const outlineMarkup = outline
    ? `<section class="sample-preview-outline"><h1>Document Outline</h1><p>The complete document includes the following sections.</p><ul>${outline.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>`
    : "";
  return html
    .replace("</style>", `${style}</style>`)
    .replace("<body>", `<body oncontextmenu="return false" ondragstart="return false" oncopy="return false">${notice}`)
    .replace('<div class="page-break" style="page-break-after: always; break-after: page;"></div>', outlineMarkup ? `$&${outlineMarkup}` : "");
}

function buildGeneratedPreview(
  snapshot: { title?: string | null; course?: string | null; level?: string | null; sections?: unknown },
  projectTitle: string,
  kind: PreviewKind,
  rules: Redaction[],
): string {
  const rawSections = Array.isArray(snapshot.sections) ? (snapshot.sections as SnapshotSection[]) : [];
  // Business plans preview the entire preliminary section through Executive Summary,
  // with the full Table of Contents computed from all sections (body chapters remain omitted).
  const sections = kind === "business_plan"
    ? redactAllSections(rawSections, rules)
    : selectPreviewSections(rawSections, rules);
  const safeTitle = redactPersonalDetails(snapshot.title?.trim() || projectTitle, rules);
  const document: BusinessPlanDocumentDetails = {
    title: safeTitle,
    candidate: "Sample Student",
    admissionNumber: "SAMPLE-0000",
    institution: "Example TVET Institute",
    supervisor: "Project Supervisor",
    businessName: safeTitle,
    course: PREVIEW_COURSE,
    level: snapshot.level === "craft" ? "Certificate" : snapshot.level || "Diploma",
    documentKind: kind,
    sections,
    previewOnly: true,
  };

  return addPreviewNotice(
    createBusinessPlanHtml(document),
    kind === "business_plan" ? null : PREVIEW_OUTLINES[kind]
  );
}

const PREVIEW_PROTECTION_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  // Only the app itself may embed the preview.
  "Content-Security-Policy": "frame-ancestors 'self'",
  "Referrer-Policy": "same-origin",
};

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  // In-app viewing only: reject direct navigation (new tab, address bar, link download).
  const format = request.nextUrl.searchParams.get("format");
  const isViewerRequest = request.headers.get("x-brightpath-viewer") === "1";
  const fetchDest = request.headers.get("sec-fetch-dest");
  const isIframeRequest = fetchDest === "iframe";
  if ((!isViewerRequest && !isIframeRequest) || (isViewerRequest && fetchDest && fetchDest !== "empty")) {
    return NextResponse.json({ error: "Preview is available inside the app only." }, { status: 403 });
  }

  const { id } = await context.params;
  const reviewToken = request.nextUrl.searchParams.get("review");
  const supabase = await createClient();
  const adminClient = createAdminClient();
  const [{ data: { user } }, { data: project }] = await Promise.all([
    supabase.auth.getUser(),
    adminClient
      .from("projects")
      .select("preview_path, file_path, title, material_type, status, trainer_id")
      .eq("id", id)
      .maybeSingle(),
  ]);
  const previewKind = previewKindFor(project?.material_type);
  const isWorkspaceExport = Boolean(previewKind) && Boolean(project?.file_path?.startsWith("workspace-export:"));
  const isReadableDocxSample =
    format === "json" &&
    Boolean(project) &&
    isPassIncludedMaterial(project?.material_type) &&
    isReadableMaterialFile(project?.file_path);

  if (!project || (!project.preview_path && !isWorkspaceExport && !isReadableDocxSample)) {
    return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
  }
  const hasValidReviewToken = verifyReviewInviteToken(id, project.trainer_id, reviewToken);
  if (project.status !== "published" && !hasValidReviewToken) {
    if (!user) return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (project.trainer_id !== user.id && profile?.role !== "admin") return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
  }

  if (isReadableDocxSample) {
    if (!isViewerRequest) {
      return NextResponse.json({ error: "Preview is available inside the app only." }, { status: 403 });
    }
    const targetDocxPath = project.file_path.toLowerCase().endsWith(".docx")
      ? project.file_path
      : project.file_path.replace(/\.pdf$/i, ".docx");
    const sample = await loadCachedDocxStudyDocument({
      filePath: targetDocxPath,
      title: project.title,
      sampleTopicLimit: 2,
    });
    if (!sample) return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
    return NextResponse.json(sample, {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  // Workspace exports must pass through the redaction renderer even when a stored
  // PDF preview exists; streaming that PDF can expose the source institution/course.
  if (project.preview_path && !project.preview_path.startsWith("workspace-export:") && !isWorkspaceExport) {
    // Stream inline through the app instead of exposing a storage URL the browser could save.
    const { data, error } = await createAdminClient().storage.from("project-files").download(project.preview_path);
    if (error || !data) return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
    return new NextResponse(await data.arrayBuffer(), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline",
        ...PREVIEW_PROTECTION_HEADERS,
      },
    });
  }

  const workspaceId = project.file_path.replace("workspace-export:", "").trim();
  const admin = createAdminClient();
  const { data: snapshot } = await admin
    .from("project_plan_snapshots")
    .select("title, course, level, sections")
    .eq("project_id", id)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!snapshot) return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });

  const { data: sourceWorkspace } = await admin
    .from("project_workspaces")
    .select("student_id, course, business_plan_specs, student:student_id(full_name, admission_number), supervisor:supervisor_id(full_name), institution:institution_id(name)")
    .eq("id", workspaceId)
    .maybeSingle();
  const specs = ((sourceWorkspace?.business_plan_specs as Record<string, unknown> | null) || {}) as Record<string, string | undefined>;
  const student = sourceWorkspace?.student as unknown as { full_name?: string | null; admission_number?: string | null } | null;
  const supervisor = sourceWorkspace?.supervisor as unknown as { full_name?: string | null } | null;
  const institution = sourceWorkspace?.institution as unknown as { name?: string | null } | null;
  const { data: sourceStudentProfile } = sourceWorkspace?.student_id
    ? await admin.from("profiles").select("institution, institution_id, course").eq("id", sourceWorkspace.student_id).maybeSingle()
    : { data: null };
  const { data: linkedInstitution } = sourceStudentProfile?.institution_id
    ? await admin.from("institutions").select("name").eq("id", sourceStudentProfile.institution_id).maybeSingle()
    : { data: null };
  const rules = buildRedactions({
    names: [specs.candidateName, student?.full_name],
    admissions: [specs.admissionNumber, student?.admission_number],
    institutions: [specs.institutionName, institution?.name, sourceStudentProfile?.institution, linkedInstitution?.name],
    courses: [snapshot.course, sourceWorkspace?.course, specs.course, sourceStudentProfile?.course],
    supervisors: [specs.supervisorName, supervisor?.full_name],
    towns: [specs.townOrMarket],
    counties: [specs.county],
  });

  return new NextResponse(buildGeneratedPreview(snapshot, project.title, previewKind ?? "business_plan", rules), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      ...PREVIEW_PROTECTION_HEADERS,
    },
  });
}
