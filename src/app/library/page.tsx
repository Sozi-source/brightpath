import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeaderCard } from "@/components/layout/PageHeaderCard";
import { Download, Layers, ShieldCheck, Clock } from "lucide-react";
import type { Order, Project, UserProfile } from "@/types/database";
import { submitProjectReview } from "./actions";
import { claimGuestOrdersForUser, verifyTransactionWithPaystack } from "@/lib/paystack";
import { PersonalizeDocumentModal } from "./PersonalizeDocumentModal";
import { StructuredDescription } from "@/components/ui/StructuredDescription";
import { formatBriefTitle } from "@/lib/marketplace";

interface PurchasedProjectOrder extends Order {
  projects?: Project | null;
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-indigo-900 border border-slate-300 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <Layers className="h-4 w-4 text-indigo-600" />
            <span>Marketplace</span>
          </Link>
        }
      />

      {pendingTillOrders.length > 0 && (
        <div className="mb-6 rounded-xl border border-slate-200 border-l-4 border-l-emerald-700 bg-white p-4 space-y-2 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
            <Clock className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>
              Pending M-Pesa Till Verification ({pendingTillOrders.length})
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
        <div className="text-center py-16 bp-card border-dashed">
          <Layers className="h-10 w-10 mx-auto text-slate-400 mb-3" />
          <h2 className="text-base font-semibold text-slate-900">No purchased projects yet</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Acquired projects will appear here for download.
          </p>
          <Link
            href="/projects"
            className="mt-5 inline-flex items-center gap-2 bp-btn-primary px-5 py-2 text-xs shadow-xs"
          >
            Explore Projects
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {purchasedOrders.map((order) => {
            const project = order.projects;
            if (!project) return null;

            return (
              <div
                key={order.id}
                className="bp-card bp-card-interactive p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white bg-[#092B68] border border-[#092B68] px-2.5 py-0.5 rounded">
                      {project.category || "Project Package"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-emerald-700 border border-emerald-700 px-2 py-0.5 rounded">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Paid & Verified
                    </span>
                  </div>

                  <h3 className="bp-project-title text-base leading-snug" title={project.title}>
                    {formatBriefTitle(project.title)}
                  </h3>
                  <StructuredDescription
                    text={project.description}
                    fallback="Complete project archive and technical documentation files."
                    compact
                    className="mt-2"
                  />
                </div>
                <form action={submitProjectReview} className="mt-4 grid grid-cols-[100px_1fr_auto] items-end gap-2 border-t border-slate-100 pt-3">
                  <input type="hidden" name="projectId" value={project.id} />
                  <label className="grid gap-1 text-[11px] font-medium text-slate-600">
                    Rating
                    <select name="rating" defaultValue={project.project_reviews?.[0]?.rating || ""} required className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-800">
                      <option value="" disabled>Choose</option><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-[11px] font-medium text-slate-600">
                    Review
                    <input name="comment" maxLength={1000} defaultValue={project.project_reviews?.[0]?.comment || ""} placeholder="Optional" className="h-8 min-w-0 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-800" />
                  </label>
                  <button className="h-8 rounded-md border border-[#092B68] bg-white px-3 text-xs font-semibold text-[#092B68] hover:bg-[#092B68] hover:text-white transition-colors cursor-pointer">Save</button>
                </form>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-500">
                    Paid: <strong className="text-slate-800">KES {Number(order.amount_kes).toLocaleString()}</strong>
                  </span>
                  {!project.file_path?.startsWith("workspace-export:") && (
                    <a
                      href={`/api/download?projectId=${project.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                  )}
                </div>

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
    </AppShell>
  );
}
