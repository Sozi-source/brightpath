import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeaderCard } from "@/components/layout/PageHeaderCard";
import { ContentCard } from "@/components/layout/ContentCard";
import { StatCard } from "@/components/ui/StatCard";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Clock,
  Coins,
  KeyRound,
  ReceiptText,
  Shield,
  ShoppingBag,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { Order, UserProfile } from "@/types/database";
import { AdminUserPasswordPanel } from "@/components/admin/AdminUserPasswordPanel";
import { AdminStudentCreditForm } from "@/components/admin/AdminCreditForms";
import { formatBriefTitle, getMaterialTypeLabel } from "@/lib/marketplace";
import {
  deleteStudentAction,
  toggleArchiveStudentAction,
  toggleStudentStudioAccess,
  updateUserRole,
} from "@/app/admin/actions";

interface ReadingPassRow {
  id: string;
  scope: "single" | "all_notes";
  project_id: string | null;
  amount_kes: number;
  duration_hours: number;
  expires_at: string | null;
  created_at: string;
}

function formatShortDate(value: string | null | undefined): string {
  if (!value) return "—";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return "—";
  return new Intl.DateTimeFormat("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt);
}

function formatDurationBadge(hours: number): string {
  if (hours >= 24 && hours % 24 === 0) {
    const days = hours / 24;
    return `${days}d`;
  }
  return `${hours}h`;
}

async function loadAdminUserDetail(id: string) {
  const adminClient = createAdminClient();
  const [
    { data: targetProfileData },
    { data: authUserResult },
    { data: workspacesData },
    { data: ordersData },
    { data: passesData },
  ] = await Promise.all([
    adminClient.from("profiles").select("*").eq("id", id).maybeSingle(),
    adminClient.auth.admin.getUserById(id),
    adminClient
      .from("project_workspaces")
      .select("id, title, status, final_project_status, updated_at")
      .eq("student_id", id)
      .order("updated_at", { ascending: false }),
    adminClient
      .from("orders")
      .select("id, project_id, amount_kes, created_at")
      .eq("student_id", id)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(12),
    adminClient
      .from("reading_passes")
      .select("id, scope, project_id, amount_kes, duration_hours, expires_at, created_at")
      .eq("student_id", id)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  if (!targetProfileData) {
    return null;
  }

  const target = targetProfileData as UserProfile;
  const email = authUserResult?.user?.email || "—";
  const workspaces = (workspacesData || []) as Array<{
    id: string;
    title: string;
    status: string;
    final_project_status: string | null;
    updated_at: string;
  }>;
  const paidOrders = (ordersData || []) as Array<
    Pick<Order, "id" | "project_id" | "amount_kes" | "created_at">
  >;
  const readPasses = (passesData || []) as ReadingPassRow[];

  const referencedProjectIds = Array.from(
    new Set(
      [
        ...paidOrders.map((o) => o.project_id),
        ...readPasses.map((p) => p.project_id),
      ].filter((pid): pid is string => Boolean(pid))
    )
  );

  const projectMap = new Map<string, { title: string; materialType: string }>();
  if (referencedProjectIds.length > 0) {
    const { data: projectRows } = await adminClient
      .from("projects")
      .select("id, title, material_type")
      .in("id", referencedProjectIds);

    for (const row of (projectRows || []) as Array<{
      id: string;
      title: string;
      material_type: string;
    }>) {
      projectMap.set(row.id, {
        title: formatBriefTitle(row.title),
        materialType: row.material_type,
      });
    }
  }

  const nowMs = Date.now();
  const activePasses = readPasses.filter(
    (p) => p.expires_at && new Date(p.expires_at).getTime() > nowMs
  );
  const totalOrderSpend = paidOrders.reduce(
    (sum, o) => sum + Number(o.amount_kes || 0),
    0
  );
  const totalPassSpend = readPasses.reduce(
    (sum, p) => sum + Number(p.amount_kes || 0),
    0
  );

  const combinedActivity = [
    ...paidOrders.map((o) => {
      const meta = projectMap.get(o.project_id);
      return {
        key: `order-${o.id}`,
        kind: "purchase" as const,
        title: meta?.title || "Study Resource",
        href: `/projects/${o.project_id}`,
        badge: meta ? getMaterialTypeLabel(meta.materialType) : "Download",
        amountKes: Number(o.amount_kes || 0),
        dateLabel: formatShortDate(o.created_at),
        timestamp: new Date(o.created_at).getTime(),
        isActive: true,
      };
    }),
    ...readPasses.map((p) => {
      const meta = p.project_id ? projectMap.get(p.project_id) : null;
      const isLive = Boolean(
        p.expires_at && new Date(p.expires_at).getTime() > nowMs
      );
      return {
        key: `pass-${p.id}`,
        kind: "pass" as const,
        title:
          p.scope === "all_notes"
            ? `All Units (${formatDurationBadge(p.duration_hours)})`
            : `${meta?.title || "Single Unit"} (${formatDurationBadge(p.duration_hours)})`,
        href: p.project_id ? `/projects/${p.project_id}` : "/projects",
        badge: isLive ? "Active pass" : "Expired",
        amountKes: Number(p.amount_kes || 0),
        dateLabel: p.expires_at
          ? `Ends ${formatShortDate(p.expires_at)}`
          : formatShortDate(p.created_at),
        timestamp: new Date(p.created_at).getTime(),
        isActive: isLive,
      };
    }),
  ].sort((a, b) => b.timestamp - a.timestamp);

  return {
    target,
    email,
    workspaces,
    paidOrders,
    readPasses,
    activePasses,
    totalSpendKes: totalOrderSpend + totalPassSpend,
    combinedActivity,
  };
}

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?portal=faculty&redirect=/admin/users/${id}`);
  }

  const { data: adminProfileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const adminProfile = adminProfileData as UserProfile | null;
  if (adminProfile?.role !== "admin") {
    redirect("/studio");
  }

  const detail = await loadAdminUserDetail(id);
  if (!detail) {
    notFound();
  }

  const {
    target,
    email,
    workspaces,
    paidOrders,
    readPasses,
    activePasses,
    totalSpendKes,
    combinedActivity,
  } = detail;

  const walletKes = Number(target.wallet_credits_kes || 0);
  const bonusPolishes = Number(target.bonus_polish_credits || 0);

  const studioAllowed =
    target.role === "admin" ||
    target.role === "supervisor" ||
    Boolean(target.institution_id);
  const isSelf = target.id === user.id;
  const isAdmin = target.role === "admin";
  const displayName = target.full_name || "Unnamed User";
  const roleLabel = target.role.charAt(0).toUpperCase() + target.role.slice(1);

  return (
    <AppShell
      user={user}
      profile={adminProfile}
      activeContextTitle="User Profile"
    >
      <PageHeaderCard
        compact
        title={displayName}
        subtitle={email}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Admin", href: "/admin" },
          { label: "Users", href: "/admin#users" },
          { label: displayName, active: true },
        ]}
        metadata={[
          { label: "Role", value: roleLabel },
          { label: "Studio", value: studioAllowed ? "Enabled" : "Store Only" },
          { label: "Joined", value: formatShortDate(target.created_at) },
          { label: "Status", value: target.archived_at ? "Archived" : "Active" },
        ]}
        actions={
          <Link
            href="/admin#users"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Users</span>
          </Link>
        }
      />

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          label="Workspaces"
          value={workspaces.length}
          icon={BookOpen}
          color="indigo"
        />
        <StatCard
          label="Purchases"
          value={paidOrders.length}
          subtext={`KES ${totalSpendKes.toLocaleString()} spent`}
          icon={ShoppingBag}
          color="emerald"
        />
        <StatCard
          label="Read Passes"
          value={activePasses.length}
          subtext={`${readPasses.length} issued`}
          icon={Clock}
          color="amber"
        />
        <StatCard
          label="Wallet"
          value={`KES ${walletKes.toLocaleString()}`}
          subtext={`${bonusPolishes} polishes`}
          icon={Coins}
          color="blue"
        />
      </div>

      {/* Balanced Bento Workspace */}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
        {/* Left Primary Column */}
        <div className="space-y-4 xl:col-span-7">
          <ContentCard
            title="Account Details"
            icon={UserCheck}
            compact
            headerRight={
              target.archived_at ? (
                <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  Archived {formatShortDate(target.archived_at)}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Active
                </span>
              )
            }
          >
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Institution
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {target.institution || "—"}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Programme
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {target.course || "—"}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Level
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {target.level || "—"}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Admission No
                </dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900">
                  {target.admission_number || "—"}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Phone
                </dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900">
                  {target.phone || "—"}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Referral Code
                </dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900">
                  {target.referral_code || "—"}
                </dd>
              </div>
            </dl>
          </ContentCard>

          <ContentCard
            title="Workspaces"
            icon={BookOpen}
            compact
            headerRight={
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                {workspaces.length}
              </span>
            }
          >
            {workspaces.length === 0 ? (
              <p className="py-2 text-xs text-slate-500">No workspaces created.</p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                {workspaces.map((ws) => {
                  const statusText = (
                    ws.final_project_status ||
                    ws.status ||
                    "draft"
                  ).replaceAll("_", " ");
                  return (
                    <div
                      key={ws.id}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate font-semibold text-slate-900"
                          title={ws.title || undefined}
                        >
                          {ws.title ? formatBriefTitle(ws.title) : "Untitled Workspace"}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="capitalize">{statusText}</span>
                          <span>·</span>
                          <span className="font-mono">{formatShortDate(ws.updated_at)}</span>
                        </div>
                      </div>
                      <Link
                        href={`/studio/${ws.id}`}
                        className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        Open
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </ContentCard>

          <ContentCard
            title="Purchases & Passes"
            icon={ReceiptText}
            compact
            headerRight={
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                {combinedActivity.length}
              </span>
            }
          >
            {combinedActivity.length === 0 ? (
              <p className="py-2 text-xs text-slate-500">
                No purchases or passes recorded.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-3 py-2">Resource</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                      <th className="px-3 py-2 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {combinedActivity.map((item) => (
                      <tr key={item.key} className="hover:bg-slate-50/70">
                        <td className="max-w-[210px] truncate px-3 py-2 font-medium text-slate-900">
                          <Link href={item.href} className="hover:text-indigo-700 hover:underline">
                            {item.title}
                          </Link>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${
                              item.kind === "purchase"
                                ? "bg-emerald-50 text-emerald-700"
                                : item.isActive
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {item.badge}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-slate-800 whitespace-nowrap">
                          KES {item.amountKes.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {item.dateLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ContentCard>
        </div>

        {/* Right Controls Column */}
        <div className="space-y-4 xl:col-span-5">
          <ContentCard title="Access & Role" icon={Shield} compact>
            <div className="space-y-2.5">
              {target.role === "student" && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">Studio</p>
                    <p className="text-[11px] text-slate-500">
                      {studioAllowed ? "Studio Class" : "Store Only"}
                    </p>
                  </div>
                  <form action={toggleStudentStudioAccess}>
                    <input type="hidden" name="userId" value={target.id} />
                    <input
                      type="hidden"
                      name="grant"
                      value={studioAllowed ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        studioAllowed
                          ? "border border-slate-300 bg-white text-rose-700 hover:border-rose-700 hover:bg-rose-700 hover:text-white"
                          : "bg-[#092B68] text-white hover:bg-[#07204f] shadow-2xs"
                      }`}
                    >
                      {studioAllowed ? "Revoke" : "Grant Studio"}
                    </button>
                  </form>
                </div>
              )}

              {!isSelf && (
                <form
                  action={updateUserRole}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5"
                >
                  <input type="hidden" name="userId" value={target.id} />
                  <label
                    htmlFor="role-select"
                    className="text-xs font-semibold text-slate-900"
                  >
                    Role
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      id="role-select"
                      name="role"
                      defaultValue={target.role}
                      className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                    >
                      <option value="student">Student</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="submit"
                      className="h-8 rounded-lg bg-[#092B68] px-3 text-xs font-semibold text-white hover:bg-[#07204f] cursor-pointer whitespace-nowrap"
                    >
                      Save
                    </button>
                  </div>
                </form>
              )}
            </div>
          </ContentCard>

          <ContentCard title="Credits" icon={Coins} compact>
            <AdminStudentCreditForm
              userId={target.id}
              currentWalletKes={walletKes}
              currentBonusPolishes={bonusPolishes}
            />
          </ContentCard>

          <ContentCard title="Password" icon={KeyRound} compact>
            <AdminUserPasswordPanel userId={target.id} userEmail={email} />
          </ContentCard>

          {!isSelf && !isAdmin && (
            <ContentCard title="Lifecycle" icon={Archive} compact>
              <div className="grid grid-cols-2 gap-2.5">
                <form action={toggleArchiveStudentAction}>
                  <input type="hidden" name="userId" value={target.id} />
                  <input
                    type="hidden"
                    name="archive"
                    value={target.archived_at ? "false" : "true"}
                  />
                  <button
                    type="submit"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50/70 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>{target.archived_at ? "Restore" : "Archive"}</span>
                  </button>
                </form>

                <form action={deleteStudentAction}>
                  <input type="hidden" name="userId" value={target.id} />
                  <input
                    type="hidden"
                    name="redirectTo"
                    value="/admin#users"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer shadow-2xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </form>
              </div>
            </ContentCard>
          )}
        </div>
      </div>
    </AppShell>
  );
}
