import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { createBusinessPlanHtml, type BusinessPlanDocumentDetails } from "@/lib/studio/businessPlanHtml";
import { NextResponse } from "next/server";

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

type SnapshotSection = { title?: string | null; content?: string | null };

function applyPreviewValues(content: string): string {
  let resolved = content || "";
  for (const [token, value] of Object.entries(PREVIEW_VALUES)) {
    resolved = resolved.replaceAll(token, value);
  }

  return resolved
    .replace(/\{\{[A-Z0-9_]+\}\}/g, "Preview field")
    .replace(/\[(?:TBD|TODO|INSERT[^\]]*|TO BE [^\]]*)\]/gi, "Preview content withheld")
    .replace(/\[(?:Write|Enter)[^\]]*\]/gi, "Preview field");
}

function selectPreviewSections(sections: SnapshotSection[]): { title: string; content: string }[] {
  const usable = sections
    .filter((section) => section.title?.trim() && section.content?.trim())
    .map((section) => ({ title: section.title!.trim(), content: applyPreviewValues(section.content!.trim()) }));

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

function addPreviewNotice(html: string, outline: string[]): string {
  const style = `
.sample-preview-notice { margin: 12px auto 0; max-width: 170mm; padding: 10px 14px; border: 1px solid #f5a000; border-left: 4px solid #f5a000; background: #fffbeb; color: #78350f; font-family: Arial, sans-serif; font-size: 10pt; line-height: 1.45; }
.sample-preview-notice strong { color: #0f172a; }
.sample-preview-outline { max-width: 170mm; margin: 0 auto; padding: 20mm 0 10mm; page-break-after: always; break-after: page; }
.sample-preview-outline h1 { color: #0f172a; font-size: 15pt; text-align: center; margin: 0 0 18pt; }
.sample-preview-outline p { color: #475569; font-family: Arial, sans-serif; font-size: 10pt; text-align: center; margin-bottom: 18pt; }
.sample-preview-outline ul { list-style: none; margin: 0; padding: 0; font-family: Arial, sans-serif; }
.sample-preview-outline li { border-bottom: 1px solid #cbd5e1; color: #0f172a; font-size: 11pt; padding: 9pt 0; }
`;
  const notice = `<div class="sample-preview-notice"><strong>Sample preview.</strong> Required student fields use demo values for illustration. Replace them before submission.</div>`;
  const outlineMarkup = `<section class="sample-preview-outline"><h1>Document Outline</h1><p>The complete document includes the following sections.</p><ul>${outline.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>`;
  return html
    .replace("</style>", `${style}</style>`)
    .replace("<body>", `<body>${notice}`)
    .replace('<div class="page-break" style="page-break-after: always; break-after: page;"></div>', `$&${outlineMarkup}`);
}

function buildGeneratedPreview(
  snapshot: { title?: string | null; course?: string | null; level?: string | null; sections?: unknown },
  projectTitle: string,
  kind: PreviewKind,
): string {
  const rawSections = Array.isArray(snapshot.sections) ? (snapshot.sections as SnapshotSection[]) : [];
  const sections = selectPreviewSections(rawSections);
  const document: BusinessPlanDocumentDetails = {
    title: snapshot.title?.trim() || projectTitle,
    candidate: "Sample Student",
    admissionNumber: "SAMPLE-0000",
    institution: "Example TVET Institute",
    supervisor: "Project Supervisor",
    businessName: snapshot.title?.trim() || projectTitle,
    course: snapshot.course?.trim() || "TVET Business Studies",
    level: snapshot.level === "craft" ? "Certificate" : snapshot.level || "Diploma",
    documentKind: kind,
    sections,
  };

  return addPreviewNotice(createBusinessPlanHtml(document), PREVIEW_OUTLINES[kind]);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: project } = await supabase.from("projects")
    .select("preview_path, file_path, title, material_type, status, trainer_id").eq("id", id).maybeSingle();
  const previewKind = previewKindFor(project?.material_type);
  const isWorkspaceExport = Boolean(previewKind) && Boolean(project?.file_path?.startsWith("workspace-export:"));
  if (!project || (!project.preview_path && !isWorkspaceExport)) {
    return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
  }
  if (project.status !== "published") {
    if (!user) return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (project.trainer_id !== user.id && profile?.role !== "admin") return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
  }

  if (project.preview_path && !project.preview_path.startsWith("workspace-export:")) {
    const { data, error } = await createAdminClient().storage.from("project-files")
      .createSignedUrl(project.preview_path, 900, { download: false });
    if (error || !data?.signedUrl) return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });
    return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, no-store" } });
  }

  const workspaceId = project.file_path.replace("workspace-export:", "").trim();
  const { data: snapshot } = await createAdminClient()
    .from("project_plan_snapshots")
    .select("title, course, level, sections")
    .eq("project_id", id)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!snapshot) return NextResponse.json({ error: "Preview unavailable." }, { status: 404 });

  return new NextResponse(buildGeneratedPreview(snapshot, project.title, previewKind ?? "business_plan"), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": project.status === "published" ? "public, max-age=300, s-maxage=300" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
