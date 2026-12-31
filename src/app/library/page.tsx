import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeaderCard } from "@/components/layout/PageHeaderCard";
import { BookOpen, Download, Layers, ShieldCheck, Clock } from "lucide-react";
import type { Order, Project, UserProfile } from "@/types/database";
import { ProductReviewForm } from "@/components/reviews/ProductReviewForm";
import { claimGuestOrdersForUser, verifyTransactionWithPaystack } from "@/lib/billing/paystack";
import { PersonalizeDocumentModal } from "./PersonalizeDocumentModal";
import { formatBriefTitle, getMaterialTypeLabel, isPassIncludedMaterial, isReadableMaterialFile } from "@/lib/marketplace";
import { hasActiveStudentPass, PASS_INCLUDED_MATERIAL_TYPES } from "@/lib/billing/studentPass";
import { getActiveReadingPass } from "@/lib/billing/readingPasses";
import { GoogleCustomerReviewsOptIn } from "@/components/analytics/GoogleCustomerReviewsOptIn";

interface PurchasedProjectOrder extends Order {
  projects?: Project | null;
}

function getCompactCardSubtitle(materialType: string, description: string | null | undefined): string {
  const typeLabel = getMaterialTypeLabel(materialType);
  const levelMatch = description?.match(/^Level:\s*(.+)$/im)?.[1]?.trim();
  return levelMatch ? `${typeLabel} · ${levelMatch}` : typeLabel;
}

export default async function LibraryPage({
  searchParams,
}: {
  searchParams?: Promise<{ reference?: string; trxref?: string; personalize?: string }>;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await claimGuestOrdersForUser(user.id, user.email);

  // Fallback verification if returning from Paystack redirect
  const resolvedParams = searchParams ? await searchParams : {};
  const redirectRef = (resolvedParams.reference || resolvedParams.trxref)?.trim();
  if (redirectRef) {
    const { data: pendingOrder } = await supabase
      .from("orders")
      .select("id, status")
      .eq("student_id", user.id)
      .eq("paystack_reference", redirectRef)
      .maybeSingle();

    const isMpesaReference = redirectRef.startsWith("MPESA_STK_") || redirectRef.startsWith("TILL-");
    if (!isMpesaReference && (!pendingOrder || pendingOrder.status === "pending")) {
      await verifyTransactionWithPaystack(redirectRef);
    }
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select("*, institutions(name)")
    .eq("id", user.id)
    .single();

  const profile = profileData as UserProfile | null;
  const rawProfileInst = profile?.institutions as
    | { name?: string }
    | { name?: string }[]
    | null
    | undefined;
  const linkedInstitutionName = Array.isArray(rawProfileInst)
    ? rawProfileInst[0]?.name || ""
    : rawProfileInst?.name || "";
  const defaultInstitutionName =
    (typeof profile?.institution === "string" ? profile.institution : "") ||
    linkedInstitutionName;

  // Fetch student's paid orders and pending Till orders
  const [{ data: ordersData }, { data: pendingTillOrdersData }] = await Promise.all([
    supabase
      .from("orders")
      .select("*, projects(*, project_reviews(rating, comment))")
      .eq("student_id", user.id)
      .eq("status", "paid")
      .order("paid_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id, paystack_reference, amount_kes, projects(title)")
      .eq("student_id", user.id)
      .eq("status", "pending")
      .or("paystack_reference.ilike.TILL-%,paystack_reference.ilike.MPESA_STK_%")
      .order("created_at", { ascending: false }),
  ]);

  const purchasedOrders: PurchasedProjectOrder[] =
    (ordersData as unknown as PurchasedProjectOrder[]) || [];
  const confirmedRedirectOrder = redirectRef
    ? purchasedOrders.find(
        (order) =>
          order.paystack_reference === redirectRef ||
          order.paystack_reference.startsWith(`${redirectRef}_`)
      )
    : undefined;
  const optInEmail = confirmedRedirectOrder?.buyer_email || user.email || "";
  const requestedPersonalizeId = resolvedParams.personalize?.trim() || "";
  const firstPersonalizableProjectId =
    purchasedOrders.find((o) => o.projects?.file_path?.startsWith("workspace-export:"))
      ?.projects?.id || "";
  const autoPersonalizeId =
    requestedPersonalizeId || (redirectRef ? firstPersonalizableProjectId : "");
  const pendingTillOrders = (pendingTillOrdersData || []) as Array<{
    id: string;
    paystack_reference: string;
    amount_kes: number;
    projects?: { title?: string } | { title?: string }[] | null;
  }>;

  const [hasProductionPass, activeAllNotesReadPass] = await Promise.all([
    hasActiveStudentPass(user.id),
    getActiveReadingPass(user.id),
  ]);
  const hasPass = hasProductionPass || activeAllNotesReadPass.active;
  const { data: includedData } = hasPass
    ? await supabase
        .from("projects")
        .select("id, title, material_type")
        .eq("status", "published")
        .in("material_type", [...PASS_INCLUDED_MATERIAL_TYPES])
        .order("created_at", { ascending: false })
        .limit(60)
    : { data: [] as { id: string; title: string; material_type: string }[] };
  const includedMaterials = (includedData || []) as { id: string; title: string; material_type: string }[];

  return (
    <AppShell
      user={user}
      profile={profile}
      activeContextTitle="Candidate Digital Library"
    >
      <PageHeaderCard
        title="Library"
        subtitle="Purchased digital assets"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Digital Library", active: true },
        ]}
        metadata={[
          { label: "Learner", value: profile?.full_name || user.email || "Candidate" },
          { label: "Purchases", value: `${purchasedOrders.length} Projects` },
        ]}
        actions={
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-white text-slate-800 border border-slate-200 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <Layers className="h-4 w-4 text-[#092B68]" />
            <span>Marketplace</span>
          </Link>
        }
      />

      {includedMaterials.length > 0 && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck className="h-4 w-4 shrink-0" /></span>
            <span>
              {hasProductionPass
                ? `Read online with Production pass (${includedMaterials.length})`
                : `Read online with 24h Full Notes pass (${includedMaterials.length})`}
            </span>
          </div>
          <div className="grid gap-1 sm:grid-cols-2">
            {includedMaterials.map((item) => (
              <Link key={item.id} href={`/projects/${item.id}/read`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                <span className="truncate" title={item.title}>{formatBriefTitle(item.title)}</span>
                <span className="shrink-0 text-[11px] font-semibold text-indigo-700">Read · {getMaterialTypeLabel(item.material_type)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {pendingTillOrders.length > 0 && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]"><Clock className="h-4 w-4 shrink-0" /></span>
            <span>
              Pending M-Pesa ({pendingTillOrders.length})
            </span>
          </div>
          <div className="space-y-1">
            {pendingTillOrders.map((pending) => {
              const projTitle = Array.isArray(pending.projects)
                ? pending.projects[0]?.title
                : pending.projects?.title;
              return (
                <div
                  key={pending.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700"
                >
                  <span className="truncate font-title font-normal text-slate-700" title={projTitle || undefined}>
                    {projTitle ? formatBriefTitle(projTitle) : "Digital Resource"}
                  </span>
                  <span className="font-mono text-[11px]">
                    {pending.paystack_reference} · KES{" "}
                    {Number(pending.amount_kes).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {purchasedOrders.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-dashed border-slate-200 bg-white shadow-xs">
          <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]"><Layers className="h-5 w-5" /></span>
          <h2 className="text-base font-semibold tracking-tight text-slate-900">No purchases yet</h2>
          <Link
            href="/projects"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#092B68] hover:bg-[#07204f] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors"
          >
            Explore Projects
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {purchasedOrders.map((order) => {
            const project = order.projects;
            if (!project) return null;
            const amountKes = Number(order.amount_kes || 0);
            const canRead =
              isPassIncludedMaterial(project.material_type) &&
              isReadableMaterialFile(project.file_path);
            const canDownload = !project.file_path?.startsWith("workspace-export:");

            return (
              <div
                key={order.id}
                className="rounded-xl border border-slate-200 bg-white shadow-xs p-5 flex flex-col justify-between transition hover:-translate-y-0.5 hover:border-[#005ca8]/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {project.category || "Resource"}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-mono tabular-nums">
                      <ShieldCheck className="h-3 w-3" />
                      {amountKes > 0 ? `KES ${amountKes.toLocaleString()}` : "Free"}
                    </span>
                  </div>

                  <h3 className="bp-project-title text-base leading-snug text-slate-900" title={project.title}>
                    {formatBriefTitle(project.title)}
                  </h3>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {getCompactCardSubtitle(project.material_type, project.description)}
                  </p>
                </div>

                <ProductReviewForm
                  projectId={project.id}
                  initialRating={project.project_reviews?.[0]?.rating ?? null}
                  initialComment={project.project_reviews?.[0]?.comment ?? null}
                  compact
                />

                {(canRead || canDownload) && (
                  <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex items-center gap-2">
                    {canRead && (
                      <Link
                        href={`/projects/${project.id}/read`}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Read</span>
                      </Link>
                    )}
                    {canDownload && (
                      <a
                        href={`/api/download?projectId=${project.id}`}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#07204f]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </a>
                    )}
                  </div>
                )}

                {project.file_path?.startsWith("workspace-export:") && (
                  <PersonalizeDocumentModal
                    projectId={project.id}
                    projectTitle={formatBriefTitle(project.title)}
                    materialType={project.material_type}
                    defaultFullName={profile?.full_name || ""}
                    defaultAdmissionNumber={profile?.admission_number || ""}
                    defaultInstitution={defaultInstitutionName}
                    defaultCourse={profile?.course || "Diploma in Human Nutrition and Dietetics"}
                    defaultLevel={profile?.level === "craft" ? "craft" : "diploma"}
                    defaultPhone={profile?.phone || ""}
                    defaultEmail={user.email || ""}
                    defaultBusinessName={
                      project.material_type === "business_plan"
                        ? formatBriefTitle(project.title).replace(/^Business Plan for\s+/i, "")
                        : ""
                    }
                    autoOpen={autoPersonalizeId === project.id}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
      {confirmedRedirectOrder && redirectRef && optInEmail && (
        <GoogleCustomerReviewsOptIn
          orderId={redirectRef}
          email={optInEmail}
          deliveryCountry="KE"
          paidAt={confirmedRedirectOrder.paid_at}
        />
      )}
    </AppShell>
  );
}
