import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Coins,
  FileText,
  KeyRound,
  Layers,
  Settings,
  ShieldCheck,
  UploadCloud,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/AppShell";
import { ContentCard } from "@/components/layout/ContentCard";
import { WORKSPACE_EXPORT_FEE_KES, getPlatformPricingSettings } from "@/lib/billing/paystack";
import { getProductionPassPlans } from "@/lib/billing/productionPassPlans";
import { getReadingPassPricing } from "@/lib/billing/readingPasses";
import { updateClassStudioCode, updatePlatformAccessSettings } from "../actions";
import { AdminBulkCreditForm } from "@/components/admin/AdminCreditForms";

export default async function AdminControlPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?portal=faculty&redirect=/admin/control");

  const [{ data: profile }, { data: settings }, pricingSettings, readingPricing, { data: institutionsList }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("platform_settings").select("commission_percent, production_export_kes").eq("id", 1).maybeSingle(),
    getPlatformPricingSettings(),
    getReadingPassPricing(),
    supabase.from("institutions").select("id, name, code").order("created_at", { ascending: true }),
  ]);

  if (profile?.role !== "admin") redirect("/studio");

  const institution = institutionsList?.[0] || null;

  const passPlans = getProductionPassPlans(pricingSettings);
  const pass7d = passPlans.find((p) => p.days === 7)?.amountKes ?? 299;
  const pass30d = passPlans.find((p) => p.days === 30)?.amountKes ?? 499;
  const pass90d = passPlans.find((p) => p.days === 90)?.amountKes ?? 899;

  return (
    <AppShell user={user} profile={profile} activeContextTitle="Admin Control">
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex h-1.5 w-full" aria-hidden="true"><div className="w-[60%] bg-blue-600" /><div className="w-[40%] bg-amber-400" /></div>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">System setup</p>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">Admin Control</h1>
              <p className="mt-1 text-xs text-slate-500">Manage access, permissions, pricing, and governance.</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin only
            </span>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <ContentCard title="Access & payments" icon={Coins} compact>
            <form action={updatePlatformAccessSettings} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-700">Marketplace commission (%)
                  <input name="commissionPercent" type="number" min="0" max="100" step="0.01" defaultValue={settings?.commission_percent ?? 20} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Single-project unlock (KES)
                  <input name="productionExportFee" type="number" min="1" step="1" defaultValue={settings?.production_export_kes ?? WORKSPACE_EXPORT_FEE_KES} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-mono font-normal text-slate-900" />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-slate-700">7-day pass (KES)
                  <input name="productionPass7dFee" type="number" min="1" step="1" defaultValue={pass7d} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-mono font-normal text-slate-900" />
                </label>
                <label className="text-xs font-semibold text-slate-700">30-day pass (KES)
                  <input name="productionPass30dFee" type="number" min="1" step="1" defaultValue={pass30d} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-mono font-normal text-slate-900" />
                </label>
                <label className="text-xs font-semibold text-slate-700">90-day pass (KES)
                  <input name="productionPass90dFee" type="number" min="1" step="1" defaultValue={pass90d} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-mono font-normal text-slate-900" />
                </label>
              </div>
              <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
                <label className="text-xs font-semibold text-slate-700">Single-note read (KES)
                  <input name="singleNoteReadFee" type="number" min="1" step="1" defaultValue={readingPricing.singleNoteKes} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-mono font-normal text-slate-900" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Full notes read (KES)
                  <input name="fullNotesReadFee" type="number" min="1" step="1" defaultValue={readingPricing.fullNotesKes} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-mono font-normal text-slate-900" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Read duration (hours)
                  <input name="readPassHours" type="number" min="1" max="720" step="1" defaultValue={readingPricing.durationHours} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-mono font-normal text-slate-900" />
                </label>
              </div>
              <button type="submit" className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">Save access settings</button>
            </form>
          </ContentCard>

          <ContentCard title="Student access" icon={KeyRound} compact>
            <form action={updateClassStudioCode} className="space-y-3">
              <label className="text-xs font-semibold text-slate-700">Studio class access code
                <input name="classCode" required defaultValue={institution?.code || "ICMHS-2026"} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 text-xs font-mono text-slate-900" />
              </label>
              <p className="text-[11px] text-slate-500">Controls entry to the guided Project Studio. It does not control Production payment.</p>
              <button type="submit" className="rounded-lg bg-[#092B68] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#07204f]">Save access code</button>
            </form>
          </ContentCard>
        </div>

        <ContentCard title="Student credit grants" icon={Coins} compact>
          <AdminBulkCreditForm institutions={institutionsList || []} />
        </ContentCard>

        <ContentCard title="Permissions & operations" icon={Settings} compact>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: "/admin/upload", label: "Upload Material", detail: "Publish notes & past papers", Icon: UploadCloud },
              { href: "/admin/sources", label: "Source Library", detail: "Verify PDF references", Icon: FileText },
              { href: "/admin/users", label: "User Directory", detail: "Roles and account actions", Icon: Users },
              { href: "/admin/trainers", label: "Trainer Approvals", detail: "Review trainer access", Icon: ShieldCheck },
              { href: "/admin#catalog", label: "Catalog", detail: "Edit notes, projects & plans", Icon: Layers },
              { href: "/admin#orders", label: "Transactions", detail: "Payment and Till records", Icon: Coins },
            ].map(({ href, label, detail, Icon }) => (
              <Link key={href} href={href} className="rounded-lg border border-slate-200 bg-white p-3 hover:border-indigo-300 hover:bg-indigo-50/40">
                <Icon className="h-4 w-4 text-indigo-700" />
                <div className="mt-2 text-xs font-semibold text-slate-900">{label}</div>
                <div className="mt-0.5 text-[11px] text-slate-500">{detail}</div>
              </Link>
            ))}
          </div>
        </ContentCard>
      </div>
    </AppShell>
  );
}
