import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createBusinessPlanDocxAsync } from "@/lib/studio/business-plan/businessPlanDocx";
import { stampMarketplaceBusinessPlan } from "@/lib/studio/drafts/marketplaceListing";
import { NextResponse, type NextRequest } from "next/server";

type InputBag = Record<string, string>;

const PLACEHOLDER_VALUE_PATTERNS = [
  /\{\{[A-Z0-9_]+\}\}/,
  /^\[[^\]]+\]$/,
  /^(Candidate|ADM\/2026\/001|Kenya Education Cloud TVET Institute|Regional Center|Regional County|Institutional Supervisor|Project Supervisor)$/i,
];

function sanitizeField(value?: string | null): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (PLACEHOLDER_VALUE_PATTERNS.some((re) => re.test(trimmed))) return "";
  return trimmed;
}

async function readRequestInputs(request: NextRequest): Promise<InputBag> {
  const inputs: InputBag = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    inputs[key] = value;
  });

  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    try {
      if (contentType.includes("application/json")) {
        const body = (await request.json()) as Record<string, unknown>;
        for (const [key, value] of Object.entries(body)) {
          if (typeof value === "string") inputs[key] = value;
        }
      } else {
        const fd = await request.formData();
        for (const [key, value] of fd.entries()) {
          if (typeof value === "string") inputs[key] = value;
        }
      }
    } catch {
      // Ignore empty/malformed body and keep query parameters
    }
  }

  return inputs;
}

async function handleDownload(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const inputs = await readRequestInputs(request);
  const projectId = inputs.projectId?.trim();
  if (!projectId) {
    return NextResponse.json({ error: "Missing projectId parameter." }, { status: 400 });
  }

  // Fetch project details
  const { data: project, error: projErr } = await supabase
    .from("projects")
    .select("id, trainer_id, title, file_path, material_type")
    .eq("id", projectId)
    .single();

  if (projErr || !project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  // Check admin privileges and buyer profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, admission_number, institution, phone, course, level, institutions(name)")
    .eq("id", user.id)
    .single();

  const isAdmin = profile?.role === "admin";
  const isOwner = project.trainer_id === user.id;

  // Check purchase status if not admin/owner
  let isPurchased = false;
  if (!isAdmin && !isOwner) {
    const { data: order } = await supabase
      .from("orders")
      .select("id")
      .eq("student_id", user.id)
      .eq("project_id", projectId)
      .eq("status", "paid")
      .maybeSingle();

    isPurchased = Boolean(order);
  }

  if (!isAdmin && !isOwner && !isPurchased) {
    return NextResponse.json(
      { error: "Access denied: Purchase required to download this project." },
      { status: 403 }
    );
  }

  const adminClient = createAdminClient();
  if (project.file_path.startsWith("workspace-export:")) {
    const cleanParam = (key: string, ignoreValues: string[] = []) => {
      const val = sanitizeField(inputs[key]);
      if (!val) return "";
      if (ignoreValues.some((ignored) => ignored.toLowerCase() === val.toLowerCase())) return "";
      return val;
    };

    // Redirect direct GET links from buyers without personalization params to the personalization studio
    if (
      request.method === "GET" &&
      !isAdmin &&
      !isOwner &&
      (!cleanParam("townOrMarket") || !cleanParam("county") || !cleanParam("candidateName"))
    ) {
      return NextResponse.redirect(
        new URL(`/library?personalize=${project.id}`, request.url)
      );
    }

    const workspaceIdFromPath = project.file_path.replace("workspace-export:", "").trim();
    const { data: snapshot } = await adminClient
      .from("project_plan_snapshots")
      .select("workspace_id, title, course, level, sections")
      .eq("project_id", project.id)
      .maybeSingle();
    if (!snapshot || !Array.isArray(snapshot.sections)) {
      return NextResponse.json(
        { error: "The published document snapshot is unavailable." },
        { status: 404 }
      );
    }

    const sourceWorkspaceId = snapshot.workspace_id || workspaceIdFromPath;
    const { data: sourceWorkspace } = sourceWorkspaceId
      ? await adminClient
          .from("project_workspaces")
          .select(
            "id, workspace_type, title, business_plan_specs, student:student_id(full_name, admission_number), supervisor:supervisor_id(full_name), institution:institution_id(name)"
          )
          .eq("id", sourceWorkspaceId)
          .maybeSingle()
      : { data: null };

    const specs = (sourceWorkspace?.business_plan_specs || null) as {
      businessName?: string;
      tagline?: string;
      industrySector?: string;
      primaryProduct?: string;
      candidateName?: string;
      admissionNumber?: string;
      institutionName?: string;
      supervisorName?: string;
      townOrMarket?: string;
      county?: string;
      streetOrBuilding?: string;
      postalAddress?: string;
      phone?: string;
      email?: string;
      dedicationText?: string;
      acknowledgementsText?: string;
      course?: string;
    } | null;
    const wsStudent = sourceWorkspace?.student as unknown as {
      full_name?: string | null;
      admission_number?: string | null;
    } | null;
    const wsSupervisor = sourceWorkspace?.supervisor as unknown as {
      full_name?: string | null;
    } | null;
    const wsInstitution = sourceWorkspace?.institution as unknown as {
      name?: string | null;
    } | null;

    const rawSections = snapshot.sections as { title: string; content: string }[];
    const buyerInstitution = profile?.institutions as
      | { name?: string }
      | { name?: string }[]
      | null;
    const buyerInstitutionName = Array.isArray(buyerInstitution)
      ? buyerInstitution[0]?.name
      : buyerInstitution?.name;
    const buyerTextInstitution =
      typeof profile?.institution === "string" ? profile.institution : "";

    const allowAuthorFallback = isAdmin || isOwner;

    const candidateName =
      cleanParam("candidateName", ["Candidate"]) ||
      sanitizeField(profile?.full_name) ||
      (allowAuthorFallback
        ? sanitizeField(specs?.candidateName) || sanitizeField(wsStudent?.full_name)
        : "") ||
      "Candidate";
    const admissionNumber =
      cleanParam("admissionNumber", ["ADM/2026/001"]) ||
      sanitizeField(profile?.admission_number) ||
      (allowAuthorFallback
        ? sanitizeField(specs?.admissionNumber) || sanitizeField(wsStudent?.admission_number)
        : "") ||
      "ADM/2026/001";
    const institutionName =
      cleanParam("institutionName", ["Kenya Education Cloud TVET Institute"]) ||
      sanitizeField(buyerTextInstitution) ||
      sanitizeField(buyerInstitutionName) ||
      (allowAuthorFallback
        ? sanitizeField(specs?.institutionName) || sanitizeField(wsInstitution?.name)
        : "") ||
      "TVET Training Institute";
    const supervisorName =
      cleanParam("supervisorName", ["Institutional Supervisor"]) ||
      (allowAuthorFallback
        ? sanitizeField(specs?.supervisorName) || sanitizeField(wsSupervisor?.full_name)
        : "") ||
      "Project Supervisor";
    const townOrMarket =
      cleanParam("townOrMarket", ["Regional Center"]) ||
      (allowAuthorFallback ? sanitizeField(specs?.townOrMarket) : "") ||
      "Nairobi";
    const county =
      cleanParam("county", ["Regional County"]) ||
      (allowAuthorFallback ? sanitizeField(specs?.county) : "") ||
      "Nairobi County";

    const streetOrBuilding =
      cleanParam("streetOrBuilding") ||
      (allowAuthorFallback ? sanitizeField(specs?.streetOrBuilding) : "") ||
      townOrMarket;
    const postalAddress =
      cleanParam("postalAddress") ||
      (allowAuthorFallback ? sanitizeField(specs?.postalAddress) : "") ||
      `P.O. Box 100, ${townOrMarket}`;
    const phone =
      cleanParam("phone") ||
      sanitizeField(profile?.phone) ||
      (allowAuthorFallback ? sanitizeField(specs?.phone) : "") ||
      "+254 700 000 000";
    const email =
      cleanParam("email") ||
      sanitizeField(user.email) ||
      (allowAuthorFallback ? sanitizeField(specs?.email) : "") ||
      "info@enterprise.co.ke";

    const course =
      cleanParam("course") ||
      sanitizeField(snapshot.course) ||
      sanitizeField(profile?.course) ||
      sanitizeField(specs?.course) ||
      "Human Nutrition and Dietetics";
    const levelInput = cleanParam("level").toLowerCase();
    const resolvedLevel =
      levelInput === "craft" || levelInput === "certificate"
        ? "craft"
        : levelInput === "diploma"
        ? "diploma"
        : snapshot.level === "craft"
        ? "craft"
        : "diploma";

    const submissionDate = cleanParam("submissionDate");
    const dedicationText =
      cleanParam("dedicationText") ||
      (allowAuthorFallback ? sanitizeField(specs?.dedicationText) : "");
    const acknowledgementsText =
      cleanParam("acknowledgementsText") ||
      (allowAuthorFallback ? sanitizeField(specs?.acknowledgementsText) : "");

    const rawOriginalEnterprise = (
      sanitizeField(specs?.businessName) ||
      sourceWorkspace?.title ||
      snapshot.title ||
      project.title ||
      "Business Plan"
    )
      .replace(/\s*-\s*Complete (?:KNEC|TVET) (?:Business Plan|Research Project|Trade Project).*$/i, "")
      .replace(/\s*\((?:Craft Certificate|Diploma|Certificate)\)\s*$/i, "")
      .replace(/^Business Plan for\s+/i, "")
      .replace(/\s+in\s+Regional(?:,\s*County)?$/i, "")
      .replace(/\s+in\s+\{\{TARGET_TOWN\}\}(?:,\s*\{\{TARGET_COUNTY\}\})?/gi, "")
      .replace(
        specs?.townOrMarket && !specs.townOrMarket.includes("{{")
          ? new RegExp(
              `\\s+in\\s+${specs.townOrMarket.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:,\\s*${(specs.county || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})?$`,
              "i"
            )
          : /$^/,
        ""
      )
      .trim();

    const isResearch =
      project.material_type === "research_project" ||
      sourceWorkspace?.workspace_type === "research_secondary" ||
      /research/i.test(snapshot.title || project.title || "");
    const isTrade =
      project.material_type === "technical_project" ||
      sourceWorkspace?.workspace_type === "trade_fabrication";
    const documentKind: "business_plan" | "research" | "trade" = isResearch
      ? "research"
      : isTrade
      ? "trade"
      : "business_plan";

    const customBusinessName = cleanParam("businessName");
    const cleanBusinessTitle =
      customBusinessName ||
      rawOriginalEnterprise ||
      (isResearch ? "Research Project" : isTrade ? "Trade Project" : "Enterprise Business Plan");

    const coverTitle =
      documentKind === "business_plan"
        ? `Business Plan for ${cleanBusinessTitle} in ${townOrMarket}, ${county}`
        : cleanBusinessTitle
            .replace(/\s*-\s*Complete (?:KNEC|TVET) (?:Research|Trade) Project.*$/i, "")
            .replaceAll("{{TARGET_TOWN}}", townOrMarket)
            .replaceAll("{{TARGET_COUNTY}}", county)
            .trim();

    const sections = stampMarketplaceBusinessPlan(rawSections, {
      seed: `${project.id}|${sourceWorkspaceId || ""}`,
      businessName: cleanBusinessTitle,
      originalBusinessName:
        customBusinessName && rawOriginalEnterprise !== customBusinessName
          ? rawOriginalEnterprise
          : undefined,
      documentKind,
      course,
      level: resolvedLevel,
      industrySector: specs?.industrySector,
      primaryProduct: specs?.primaryProduct,
      candidateName,
      admissionNumber,
      institutionName,
      supervisorName,
      townOrMarket,
      county,
      streetOrBuilding,
      postalAddress,
      phone,
      email,
      submissionDate: submissionDate || undefined,
      dedicationText: dedicationText || undefined,
      acknowledgementsText: acknowledgementsText || undefined,
    });

    const document = {
      title: coverTitle,
      businessName: cleanBusinessTitle,
      tagline: documentKind === "business_plan" ? specs?.tagline : undefined,
      industrySector: documentKind === "business_plan" ? specs?.industrySector : undefined,
      primaryProduct: documentKind === "business_plan" ? specs?.primaryProduct : undefined,
      documentKind,
      candidate: candidateName,
      admissionNumber,
      institution: institutionName,
      supervisor: supervisorName,
      course,
      level: resolvedLevel === "craft" ? "Certificate" : "Diploma",
      sections,
    };

    const stem =
      (cleanBusinessTitle || project.title || "project")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase() || "project";
    const docx = await createBusinessPlanDocxAsync(document);
    await adminClient.rpc("increment_project_download", { p_project_id: project.id });
    const filename = `${stem}.docx`;
    return new Response(docx as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const { data: signedData } = await adminClient.storage
    .from("project-files")
    .createSignedUrl(project.file_path, 3600, { download: true });

  if (signedData?.signedUrl) {
    await adminClient.rpc("increment_project_download", { p_project_id: project.id });
    return NextResponse.redirect(signedData.signedUrl);
  }

  // Fallback: If external URL or placeholder, return download manifest
  return NextResponse.json({
    message: "Authorized project download ready.",
    projectId: project.id,
    title: project.title,
    filePath: project.file_path,
    downloadUrl: signedData?.signedUrl || null,
  });
}

export async function GET(request: NextRequest) {
  return handleDownload(request);
}

export async function POST(request: NextRequest) {
  return handleDownload(request);
}
