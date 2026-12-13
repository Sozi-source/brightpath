import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  purgePendingOrdersAction,
  deletePendingOrderAction,
  approveTillOrderAction,
  rejectTillOrderAction,
  approveWorkspaceTillUnlockAction,
  rejectWorkspaceTillUnlockAction,
} from "./actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ContentCard } from "@/components/layout/ContentCard";
import {
  GraduationCap,
  Layers,
  AlertCircle,
  Coins,
} from "lucide-react";
import type {
  Project,
  Order,
  ContentReport,
} from "@/types/database";
import { AdminProjectsManager } from "@/components/admin/AdminProjectsManager";
import { formatBriefTitle } from "@/lib/marketplace";

export default async function AdminPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?portal=faculty&redirect=/admin");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/studio");
  }

  // Fetch admin dashboard data in parallel
  const adminClient = createAdminClient();
  const [
    { count: studentCountRaw },
    { data: allProjects },
    { data: allOrders },
    { data: allReports },
    { data: tillWorkspacesRaw },
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("projects").select("*, profiles:trainer_id(full_name)").order("created_at", { ascending: false }),
    supabase.from("orders").select("*").order("created_at", { ascending: false }),
    supabase.from("reports").select("*").order("created_at", { ascending: false }),
    adminClient
      .from("project_workspaces")
      .select("id, title, business_plan_specs, student:student_id(full_name)")
      .filter("business_plan_specs->till_unlock_request->>status", "eq", "pending"),
  ]);

  const studentCount = studentCountRaw || 0;
  const projectsList: Project[] = (allProjects as unknown as Project[]) || [];
  const ordersList: Order[] = (allOrders as unknown as Order[]) || [];
  const reportsList: ContentReport[] = (allReports as unknown as ContentReport[]) || [];
  const pendingTillWorkspaces = (tillWorkspacesRaw || []) as Array<{
    id: string;
    title: string | null;
    business_plan_specs: {
      till_unlock_request?: {
        code?: string;
        phone?: string;
        amount_kes?: number;
        submitted_at?: string;
      };
    } | null;
    student?: { full_name?: string | null } | { full_name?: string | null }[] | null;
  }>;

  const pendingProjects = projectsList.filter((p) => p.status === "pending_review");

  const paidOrders = ordersList.filter((o) => o.status === "paid");
  const pendingOrdersCount = ordersList.filter(
    (o) =>
      o.status === "pending" &&
      !o.paystack_reference.startsWith("TILL-") &&
      !o.paystack_reference.startsWith("MPESA_STK_")
  ).length;
  const totalVolumeKES = paidOrders.reduce((acc, o) => acc + Number(o.amount_kes || 0), 0);

  return (
    <AppShell
      user={user}
      profile={profile}
      activeContextTitle="System Administration"
    >
      {/* Fixed Administrative Command HUD */}
      <div aria-hidden="true" className="h-[58px]" />
      <div className="fixed inset-x-0 top-16 z-30 border-b border-slate-200/80 bg-white/95 px-4 py-2.5 shadow-2xs backdrop-blur-md md:left-60 sm:px-6 lg:px-8 xl:px-10">
        <div className="w-full flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900">
              Administration
            </h1>
            <span className="text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold border border-slate-200/60">
              Console
            </span>
          </div>

          {/* 4 Compact Sticky Live KPI Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-teal-50/60 border border-teal-100/80">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-100/70 text-teal-800">
                <GraduationCap className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-teal-900/70">Students</div>
                <div className="text-xs sm:text-[13px] font-semibold text-slate-900 tabular-nums leading-tight">{studentCount}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-indigo-50/60 border border-indigo-100/80">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-100/70 text-indigo-800">
                <Layers className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-indigo-900/70">Business Plans</div>
                <div className="text-xs sm:text-[13px] font-semibold text-slate-900 tabular-nums leading-tight">{projectsList.length}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-amber-50/60 border border-amber-100/80">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-100/70 text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-amber-900/70">Pending Review</div>
                <div className="text-xs sm:text-[13px] font-semibold text-slate-900 tabular-nums leading-tight">{pendingProjects.length}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50/60 border border-emerald-100/80">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-100/70 text-emerald-800">
                <Coins className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-emerald-900/70">Total Sales</div>
                <div className="text-xs sm:text-[13px] font-semibold text-slate-900 tabular-nums leading-tight">
                  KES {totalVolumeKES.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Business Plans Section */}
      <div id="business-plans" className="scroll-mt-28">
        <ContentCard
          title="Business Plans"
          icon={Layers}
          compact
          headerRight={
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {projectsList.length} Total Plans
            </span>
          }
        >
          <AdminProjectsManager
            projects={projectsList}
          />
        </ContentCard>
      </div>

      {/* Orders Section */}
      <div id="orders" className="scroll-mt-20">
        <ContentCard
          title="Transactions"
          subtitle="Paystack & Lipa na Till ledger"
          icon={Coins}
          compact
          headerRight={
            <div className="flex items-center gap-2">
              {pendingOrdersCount > 0 && (
                <form action={purgePendingOrdersAction}>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                  >
                    <span>Purge {pendingOrdersCount} Abandoned</span>
                  </button>
                </form>
              )}
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {ordersList.length + pendingTillWorkspaces.length} Records
              </span>
            </div>
          }
        >
        {pendingTillWorkspaces.length > 0 && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              Pending Studio Export Till Unlocks ({pendingTillWorkspaces.length})
            </div>
            <div className="divide-y divide-emerald-100 rounded-lg border border-emerald-200 bg-white">
              {pendingTillWorkspaces.map((ws) => {
                const req = ws.business_plan_specs?.till_unlock_request;
                const studentName = Array.isArray(ws.student)
                  ? ws.student[0]?.full_name
                  : ws.student?.full_name;
                return (
                  <div
                    key={ws.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="bp-project-title text-[13px] truncate" title={ws.title || undefined}>
                        {ws.title ? formatBriefTitle(ws.title) : "Studio Workspace"}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        Code: {req?.code || "—"} · {req?.phone || "—"} · KES {req?.amount_kes ?? 350}
                        {studentName ? ` · ${studentName}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <form action={approveWorkspaceTillUnlockAction}>
                        <input type="hidden" name="workspaceId" value={ws.id} />
                        <input type="hidden" name="code" value={req?.code || ""} />
                        <button
                          type="submit"
                          className="rounded-md bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          Approve &amp; Unlock
                        </button>
                      </form>
                      <form action={rejectWorkspaceTillUnlockAction}>
                        <input type="hidden" name="workspaceId" value={ws.id} />
                        <button
                          type="submit"
                          className="rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </form>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {ordersList.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-slate-200 rounded-lg">
            <Coins className="h-8 w-8 mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-700">No transactions recorded yet</p>
            <p className="text-xs text-slate-500 mt-1">Purchases made via Paystack or Lipa na Till will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500 bg-slate-50">
                <tr>
                  <th className="py-2 px-3">Channel</th>
                  <th className="py-2 px-3">Reference</th>
                  <th className="py-2 px-3">Amount</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ordersList.map((o) => {
                  const isTill = o.paystack_reference.startsWith("TILL-") || o.paystack_reference.startsWith("MPESA_STK_");
                  return (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                          isTill
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-indigo-50 text-indigo-800 border border-indigo-200"
                        }`}
                      >
                        {isTill ? "Lipa na Till" : "Paystack"}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-700">{o.paystack_reference}</td>
                    <td className="py-2 px-3 font-semibold text-slate-900">KES {Number(o.amount_kes).toLocaleString()}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                          o.status === "paid"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">
                      {o.created_at ? new Date(o.created_at).toLocaleDateString() : "-"}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {o.status !== "paid" ? (
                        <div className="inline-flex items-center gap-1.5">
                          {isTill && o.status === "pending" && (
                            <>
                              <form action={approveTillOrderAction} className="inline">
                                <input type="hidden" name="orderId" value={o.id} />
                                <input type="hidden" name="reference" value={o.paystack_reference} />
                                <button
                                  type="submit"
                                  className="rounded-md bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Approve
                                </button>
                              </form>
                              <form action={rejectTillOrderAction} className="inline">
                                <input type="hidden" name="orderId" value={o.id} />
                                <input type="hidden" name="reference" value={o.paystack_reference} />
                                <button
                                  type="submit"
                                  className="rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Reject
                                </button>
                              </form>
                            </>
                          )}
                          <form action={deletePendingOrderAction} className="inline">
                            <input type="hidden" name="orderId" value={o.id} />
                            <button
                              type="submit"
                              className="rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Delete
                            </button>
                          </form>
                        </div>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400">Posted</span>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </ContentCard>
      </div>

      {/* Content Reports */}
      <div id="reports" className="scroll-mt-20">
        <ContentCard
          title={`Flagged Content (${reportsList.length})`}
          subtitle="User-reported items and policy disputes"
          icon={AlertCircle}
          compact
        >
          {reportsList.length === 0 ? (
            <p className="text-xs text-slate-500 py-1">
              No content reports or disputes filed. Platform materials are compliant.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50">
              {reportsList.map((r) => (
                <div key={r.id} className="p-2.5">
                  <p className="text-xs font-semibold text-slate-900">{r.reason}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
                    Filed on {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </ContentCard>
      </div>
    </AppShell>
  );
}
