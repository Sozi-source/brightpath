import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/AppShell";
import { hasStudioAccess } from "@/lib/studio/quotas/access";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Library,
  PlayCircle,
  Search,
  ChevronRight,
} from "lucide-react";
import type { UserProfile } from "@/types/database";
import { formatBriefTitle } from "@/lib/marketplace";
import { getReferralDashboardSummary } from "@/lib/billing/referrals";
import { ReferralInviteCard } from "@/components/referrals/ReferralInviteCard";
import { GlobalReadPassCard } from "@/components/payments/GlobalReadPassCard";
import { getActiveReadingPass, getReadingPassPricing } from "@/lib/billing/readingPasses";
import { getActiveStudentPass } from "@/lib/billing/studentPass";

const resourceCards = [
  { title: "Business plans", description: "Ready examples and templates", href: "/projects?type=business_plan", icon: BriefcaseBusiness, tone: "bg-blue-50 text-[#092B68]", tag: "Plan" },
  { title: "Trade projects", description: "Practical project ideas", href: "/projects?type=technical_project", icon: ClipboardCheck, tone: "bg-blue-50 text-[#092B68]", tag: "Practice" },
  { title: "Study notes", description: "Organised study notes", href: "/projects?type=lecture_notes", icon: BookOpen, tone: "bg-blue-50 text-[#092B68]", tag: "Learn" },
  { title: "Revision papers", description: "Past exam papers", href: "/projects?type=past_paper", icon: FileText, tone: "bg-blue-50 text-[#092B68]", tag: "Revise" },
  { title: "Ebooks & guides", description: "References and study guides", href: "/projects?type=study_resources", icon: Library, tone: "bg-blue-50 text-[#092B68]", tag: "Read" },
  { title: "Short courses", description: "Focused practical lessons", href: "/projects?type=study_resources", icon: PlayCircle, tone: "bg-blue-50 text-[#092B68]", tag: "Grow" },
];

export default async function LearningHubPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/learn");

  const [{ data: profileData }, { data: workspaces }, referralSummary, readingPricing, prodPass, readPass] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("project_workspaces").select("id, title, status, updated_at").eq("student_id", user.id).order("updated_at", { ascending: false }).limit(3),
    getReferralDashboardSummary(user.id, user.user_metadata?.full_name as string | undefined),
    getReadingPassPricing(),
    getActiveStudentPass(user.id),
    getActiveReadingPass(user.id),
  ]);
  const hasActiveNotesPass = prodPass.active || readPass.active;
  const activeNotesPassLabel = prodPass.active ? "Production pass active" : readPass.active ? "24h Notes pass active" : null;
  const activeNotesPassExpires = prodPass.active ? prodPass.expiresAt : readPass.expiresAt;
  const profile = profileData as UserProfile | null;
  const canAccessStudio = hasStudioAccess(profile);
  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    user.email?.split("@")[0] ||
    "";

  return (
    <AppShell user={user} profile={profile} activeContextTitle="Learning Hub">
      <div className="space-y-5 sm:space-y-6">
      <section className="bp-card overflow-hidden">
        <div className="flex h-1.5 w-full" aria-hidden="true">
          <div className="w-[60%] bg-blue-600" />
          <div className="w-[40%] bg-amber-400" />
        </div>
        <div className="p-4 sm:p-5">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex w-fit items-center gap-1 rounded-lg border border-slate-200 bg-[#e8f1f8] p-1 text-[11px] font-semibold text-slate-700"
          >
            <Link href="/" className="rounded-md bg-white px-2.5 py-1 text-indigo-700 shadow-xs hover:text-indigo-800">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="rounded-md px-2.5 py-1 text-slate-900">Learning Hub</span>
          </nav>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Welcome back{firstName ? `, ${firstName}` : ""}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Keep learning
              </h1>
            </div>
            <Link
              href="/projects"
              className="inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Search className="h-4 w-4 shrink-0" /> Explore
            </Link>
          </div>
        </div>
      </section>

      <GlobalReadPassCard
        singleNoteKes={readingPricing.singleNoteKes}
        fullNotesKes={readingPricing.fullNotesKes}
        durationHours={readingPricing.durationHours}
        hasAccount={Boolean(user.email)}
        hasActivePass={hasActiveNotesPass}
        activePassLabel={activeNotesPassLabel}
        expiresAt={activeNotesPassExpires}
      />

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3"><h2 className="text-xl font-semibold tracking-tight text-slate-900">Browse</h2></div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
          {resourceCards.map(({ title, description, href, icon: Icon, tone, tag }) => <Link key={title} href={href} className="group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white p-3.5 sm:p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-[#005ca8]/40"><div><div className="flex items-start justify-between gap-2"><span className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></span><span className="hidden sm:inline-block rounded-md bg-slate-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">{tag}</span></div><h3 className="mt-3 sm:mt-4 text-sm sm:text-base font-semibold tracking-tight text-slate-900">{title}</h3><p className="mt-1 line-clamp-2 text-xs sm:text-sm leading-snug text-slate-600">{description}</p></div><span className="mt-3 sm:mt-4 inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#092B68]">Open <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 transition group-hover:translate-x-1" /></span></Link>)}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_.6fr]">
        {canAccessStudio ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold tracking-tight text-slate-900">Active work</h2><Link href="/studio" className="text-xs font-semibold text-indigo-700 hover:text-indigo-900">Open Studio</Link></div>{workspaces?.length ? <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">{workspaces.map((workspace) => <Link key={workspace.id} href={`/studio/${workspace.id}`} className="flex items-center justify-between gap-3 px-3 py-3 transition hover:bg-slate-50"><div className="min-w-0"><p className="bp-project-title truncate text-sm" title={workspace.title || undefined}>{workspace.title ? formatBriefTitle(workspace.title) : "Untitled project"}</p><p className="mt-0.5 text-xs capitalize text-slate-500">{workspace.status?.replaceAll("_", " ") || "Draft"}</p></div><ArrowRight className="h-4 w-4 shrink-0 text-slate-400" /></Link>)}</div> : <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]"><GraduationCap className="h-5 w-5" /></span><p className="mt-3 text-sm font-semibold text-slate-900">Start a project</p><Link href="/studio" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">Open Project Studio <ArrowRight className="h-3.5 w-3.5" /></Link></div>}</div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">Ready-made projects</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
              <Link href="/projects" className="inline-flex items-center gap-1.5 rounded-lg bg-[#092B68] hover:bg-[#07204f] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors">
                <span>Marketplace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/library" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition-colors">
                <Library className="h-3.5 w-3.5" />
                <span>My Library</span>
              </Link>
              <Link href="/studio" className="ml-auto text-xs font-semibold text-[#092B68] hover:underline">
                Class code?
              </Link>
            </div>
          </div>
        )}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"><span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]"><GraduationCap className="h-5 w-5" /></span><h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">Need direction?</h2><Link href="/projects" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#092B68]">View all <ArrowRight className="h-3.5 w-3.5" /></Link></div>
      </section>

      <section>
        <ReferralInviteCard summary={referralSummary} />
      </section>
      </div>
    </AppShell>
  );
}
