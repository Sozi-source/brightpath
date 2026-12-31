import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getServerDbClient } from "@/lib/supabase/admin";
import { AppShell, type SidebarWorkspaceItem } from "@/components/layout/AppShell";
import { PageHeaderCard } from "@/components/layout/PageHeaderCard";
import { hasStudioAccess } from "@/lib/studio/quotas/access";
import { isBusinessPlanProviderConfigured } from "@/lib/studio/business-plan/businessPlanGeneration";
import type { ProjectWorkspace } from "@/types/database";
import { StudioAccessGate } from "../StudioAccessGate";
import { DraftUploadClient } from "./DraftUploadClient";
import { formatBriefTitle } from "@/lib/marketplace";

export default async function UploadDraftPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/studio/upload");
  }

  const db = getServerDbClient(supabase);

  const [{ data: profile }, { data: workspacesData }] = await Promise.all([
    db
      .from("profiles")
      .select("full_name, role, admission_number, course, level, institution_id, institutions(name)")
      .eq("id", user.id)
      .single(),
    db
      .from("project_workspaces")
      .select(`
        id,
        workspace_type,
        title,
        status,
        workspace_sections(id, current_text)
      `)
      .eq("student_id", user.id)
      .order("updated_at", { ascending: false }),
  ]);

  const rawInst = profile?.institutions as unknown;
  const institutionName =
    (Array.isArray(rawInst)
      ? (rawInst[0] as { name?: string })?.name
      : (rawInst as { name?: string })?.name) || "Independent Candidate";

  const workspaces = (workspacesData as unknown as ProjectWorkspace[]) || [];
  const sidebarWorkspaces: SidebarWorkspaceItem[] = workspaces.map((ws) => {
    const typeLabel =
      ws.workspace_type === "trade_fabrication"
        ? "Trade Fabrication"
        : ws.workspace_type === "research_secondary"
        ? "Secondary Research"
        : "Business Plan";
    const sections = ws.workspace_sections || [];
    const totalSections = sections.length;
    const completedSections = sections.filter(
      (s) => s.current_text && s.current_text.trim().length > 30
    ).length;
    const progressPct =
      totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;
    const status: SidebarWorkspaceItem["status"] =
      ws.status === "approved" || ws.status === "submitted"
        ? "approved"
        : ws.status === "proposal_pending"
        ? "pending"
        : "draft";

    return {
      id: ws.id,
      title: ws.title ? formatBriefTitle(ws.title) : "Untitled project",
      typeLabel,
      status,
      completedSections,
      totalSections,
      progressPct,
    };
  });

  const canUseStudio = hasStudioAccess(profile);
  const hasGroq = isBusinessPlanProviderConfigured("groq");
  const hasGemini = isBusinessPlanProviderConfigured("gemini");

  return (
    <AppShell
      user={user}
      profile={profile}
      institutionName={institutionName}
      activeContextTitle={profile?.course || "Upload & Refine Draft"}
      studioWorkspaces={canUseStudio ? sidebarWorkspaces : undefined}
    >
      <PageHeaderCard
        compact
        title="Draft Refiner"
        subtitle="Upload your draft to build a KNEC-aligned project."
        breadcrumbs={[
          { label: "Home", href: "/learn" },
          { label: "Studio", href: "/studio" },
          { label: "Upload Draft", active: true },
        ]}
      />

      {canUseStudio ? (
        <DraftUploadClient
          isAdmin={profile?.role === "admin"}
          defaultAdmissionNumber={profile?.admission_number || ""}
          defaultCourse={profile?.course || "Diploma in Human Nutrition and Dietetics"}
          defaultLevel={profile?.level === "craft" ? "craft" : "diploma"}
          hasGroq={hasGroq}
          hasGemini={hasGemini}
        />
      ) : (
        <StudioAccessGate />
      )}
    </AppShell>
  );
}
