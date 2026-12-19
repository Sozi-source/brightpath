import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/(auth)/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from "@/lib/seo";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { AppShell } from "@/components/layout/AppShell";
import { ContentCard } from "@/components/layout/ContentCard";
import {
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  ArrowDownToLine,
  FolderKanban,
  Headphones,
  LibraryBig,
} from "lucide-react";

const pathways = [
  {
    icon: GraduationCap,
    eyebrow: "For students",
    title: "Build with confidence",
    description: "Chapter plans, progress tracking, clean exports.",
    href: "/studio",
    action: "Open Project Studio",
  },
  {
    icon: ClipboardCheck,
    eyebrow: "For supervisors",
    title: "Moderate with clarity",
    description: "Section-by-section review and faster approval.",
    href: "/supervisor",
    action: "Open Supervisor Portal",
  },
  {
    icon: Building2,
    eyebrow: "For institutions",
    title: "Govern quality",
    description: "One shared standard across departments.",
    href: "/signup",
    action: "Explore the platform",
  },
];

const featuredResources = [
  {
    type: "Business plan",
    title: "Food processing venture plan",
    meta: "Diploma · 25–30 pages",
    tint: "bg-[#F5A000] text-[#092B68] border border-[#F5A000]",
  },
  {
    type: "Technical project",
    title: "Solar-powered irrigation system",
    meta: "Craft · Guided chapters",
    tint: "bg-slate-100 text-[#092B68] border border-slate-200",
  },
  {
    type: "Past paper",
    title: "Electrical installation revision set",
    meta: "Assessment · Downloadable",
    tint: "bg-slate-100 text-slate-700 border border-slate-200",
  },
];

const heroServices = [
  { icon: BookMarked, title: "Notes", detail: "Study guides", href: "/projects?q=notes" },
  { icon: FileCheck2, title: "Past papers", detail: "Revision sets", href: "/projects?type=past_paper" },
  { icon: GraduationCap, title: "Research projects", detail: "Guided chapters", href: "/projects?type=research_project" },
  { icon: Building2, title: "Business plans", detail: "Ready templates", href: "/projects?type=business_plan" },
  { icon: FolderKanban, title: "Technical projects", detail: "Craft and diploma", href: "/projects?type=technical_project" },
  { icon: FileText, title: "Project Studio", detail: "Write and export", href: "/studio" },
  { icon: ClipboardCheck, title: "Supervisor review", detail: "Feedback in one place", href: "/supervisor" },
  { icon: LibraryBig, title: "Digital library", detail: "Your downloads", href: "/library" },
];

function HeroSection({ resourceCount }: { resourceCount: number }) {
  return (
    <>
      <section className="border-b border-slate-200 bg-white px-3 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-[1200px]">
          <div className="px-2 py-10 text-center sm:py-14">
            <h1 className="mx-auto max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Digital content for <span className="text-[#092B68]">TVET learners.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-slate-600">
              Notes, past papers, projects and business plans, all in one place.
            </p>

            <form
              action="/projects"
              className="mx-auto mt-8 flex w-full max-w-2xl flex-col gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs sm:flex-row"
            >
              <label htmlFor="home-search" className="sr-only">
                Search learning resources
              </label>
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="home-search"
                  name="q"
                  placeholder="Search resources..."
                  className="h-11 w-full rounded-lg border-0 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#07204f] cursor-pointer"
              >
                <span>Search</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <ul className="mt-10 grid grid-cols-2 gap-3 text-left sm:grid-cols-3 lg:grid-cols-4">
              {heroServices.map(({ icon: Icon, title, detail, href }) => (
                <li key={title}>
                  <Link
                    href={href}
                    className="group flex h-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-[#005ca8]/40 hover:shadow-md"
                  >
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-blue-50 text-[#092B68]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold tracking-tight text-slate-900">{title}</span>
                      <span className="block truncate text-xs text-slate-500">{detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

    </>
  );
}

function AuthenticatedHome({
  user,
  profile,
  fullName,
  canAccessStudio,
  resourceCount,
}: {
  user: { id: string; email?: string };
  profile: { role?: string | null; full_name?: string | null; institution_id?: string | null };
  fullName: string | null;
  canAccessStudio: boolean;
  resourceCount: number;
}) {
  const firstName = fullName?.trim().split(/\s+/)[0] || "there";
  const roleLabel = profile.role === "admin" ? "Admin workspace" : profile.role === "supervisor" ? "Supervisor workspace" : "Student workspace";
  const quickActions = [
    { label: "Browse Resource Store", href: "/projects", icon: ShoppingBag, tone: "bg-[#092B68] text-white", detail: "Notes, projects and past papers" },
    { label: "Access Digital Library", href: "/library", icon: LibraryBig, tone: "bg-[#0f766e] text-white", detail: "Your purchased materials" },
    ...(canAccessStudio ? [{ label: "Open Project Studio", href: "/studio", icon: FolderKanban, tone: "bg-[#1d4ed8] text-white", detail: "Build structured project work" }] : []),
    { label: "Get Help & Support", href: "/terms", icon: Headphones, tone: "bg-[#b45309] text-white", detail: "Guidance and platform help" },
  ];

  return (
    <AppShell user={user} profile={profile} activeContextTitle={roleLabel}>
      <div className="space-y-5">
        <section className="bp-card overflow-hidden">
          <div className="flex h-1.5 w-full" aria-hidden="true">
            <div className="w-[60%] bg-blue-600" />
            <div className="w-[40%] bg-amber-400" />
          </div>
          <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:p-8">
            <div>
              <p className="bp-eyebrow text-indigo-700">{roleLabel}</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Welcome back, <span className="text-indigo-600">{firstName}!</span>
              </h1>
              <p className="mt-2 max-w-xl text-sm text-slate-600">
                Find the next resource, project, or learning task.
              </p>
              <form action="/projects" className="mt-5 flex max-w-xl flex-col gap-2 sm:flex-row">
                <label htmlFor="dashboard-search" className="sr-only">Search resources</label>
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-600" />
                  <input
                    id="dashboard-search"
                    name="q"
                    placeholder="Search resources..."
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <button type="submit" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-5 text-xs font-semibold text-white transition hover:bg-indigo-700">
                  Search <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
            <div className="hidden rounded-xl border border-slate-200 border-t-4 border-t-[#092B68] bg-white p-5 shadow-xs lg:block">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Published resources</p>
                  <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#092B68]">{resourceCount.toLocaleString("en-KE")}</p>
                  <p className="mt-1 text-xs text-slate-600">Ready to explore</p>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 text-[#092B68]"><BookMarked className="h-6 w-6" /></div>
              </div>
              <Link href="/projects" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#092B68] hover:underline">
                Explore catalogue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ label, href, icon: Icon, tone, detail }) => (
            <Link key={label} href={href} className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#005ca8]/40 hover:shadow-md">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]`}><Icon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold tracking-tight text-slate-900">{label}</span>
                <span className="mt-0.5 block truncate text-[11px] text-slate-500">{detail}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
            </Link>
          ))}
        </section>

        <section className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
          <ContentCard title="Your Activity" icon={FolderKanban} headerRight={<Link href={canAccessStudio ? "/studio" : "/library"} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}>
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#092B68]"><ArrowDownToLine className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{canAccessStudio ? "Continue your project" : "Explore your library"}</p>
                <p className="mt-0.5 text-xs text-slate-500">Latest activity appears here.</p>
              </div>
              <Link href={canAccessStudio ? "/studio" : "/library"} className="rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-semibold text-white hover:bg-indigo-700">Open</Link>
            </div>
          </ContentCard>

          <ContentCard title="Recommended Resources" icon={BookMarked} headerRight={<Link href="/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}>
            <div className="grid gap-2 sm:grid-cols-3">
              {["Research Project Guide", "Business Plan Template", "Revision Papers"].map((title, index) => (
                <Link key={title} href="/projects" className="rounded-lg border border-slate-200 bg-white p-3 transition hover:border-[#092B68] hover:bg-slate-50">
                  <span className="inline-flex rounded-lg bg-blue-50 p-2 text-[#092B68]"><FileText className="h-4 w-4" /></span>
                  <p className="mt-2 text-xs font-semibold text-slate-900">{title}</p>
                  <p className="mt-1 text-[11px] text-slate-500">Open resource</p>
                </Link>
              ))}
            </div>
          </ContentCard>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 overflow-hidden rounded-xl border border-slate-200 border-l-4 border-l-[#092B68] bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-blue-50 p-2.5 text-[#092B68]"><Headphones className="h-5 w-5" /></span>
            <div><h2 className="text-base font-semibold tracking-tight text-slate-900">Need assistance?</h2><p className="mt-0.5 text-xs text-slate-600">Support is here.</p></div>
          </div>
          <Link href="/terms" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700">Contact Support <ArrowRight className="h-3.5 w-3.5" /></Link>
        </section>
      </div>
    </AppShell>
  );
}

export default async function HomePage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let resourceCount = 0;
  try {
    const { count } = await createAdminClient()
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("status", "published");
    resourceCount = count || 0;
  } catch {}
  let userRole: string | null = null;
  let fullName: string | null = null;
  let canAccessStudio = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, full_name, institution_id")
      .eq("id", user.id)
      .single();
    userRole = profile?.role || "student";
    fullName = profile?.full_name || user.email || null;
    canAccessStudio =
      userRole === "admin" ||
      userRole === "supervisor" ||
      Boolean(profile?.institution_id);
  }
  const dashboardHref =
    userRole === "admin"
      ? "/admin"
      : userRole === "supervisor"
      ? "/supervisor"
      : canAccessStudio
      ? "/studio"
      : "/projects";

  if (user) {
    return (
      <AuthenticatedHome
        user={user}
        profile={{ role: userRole, full_name: fullName, institution_id: canAccessStudio ? "available" : null }}
        fullName={fullName}
        canAccessStudio={canAccessStudio}
        resourceCount={resourceCount}
      />
    );
  }

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
      },
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/projects?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <div className="landing-page min-h-screen overflow-x-hidden bg-[#f4f7fb] text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 shadow-xs backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={user ? dashboardHref : "/projects"}
              aria-label="Application Switcher"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-[#092B68] transition-colors hover:bg-slate-50"
            >
              <LayoutGrid className="h-4 w-4" />
            </Link>
            <Link href="/" className="flex min-w-0 items-center">
              <BrandLogo size="sm" />
            </Link>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 lg:flex">
            <Link href="/projects" className="transition-colors hover:text-[#092B68]">
              Find Resources
            </Link>
            <Link href="/library" className="transition-colors hover:text-[#092B68]">
              My Library
            </Link>
            {(!user || canAccessStudio) && (
              <Link href="/studio" className="transition-colors hover:text-[#092B68]">
                Project Studio
              </Link>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2.5">
                <span className="hidden text-xs font-semibold text-slate-700 lg:inline-block">
                  {fullName}
                </span>
                <Link
                  href={dashboardHref}
                  className="bp-btn-primary whitespace-nowrap px-3.5 py-2 text-xs shadow-xs"
                >
                  Dashboard
                </Link>
                <form action={logout}>
                  <button
                    type="submit"
                    className="hidden rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:block cursor-pointer"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="bp-btn-primary whitespace-nowrap px-3.5 py-2 text-xs shadow-xs"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <HeroSection resourceCount={resourceCount} />

        {/* Section 3: Symmetrical 3-step workflow */}
        <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#092B68]">
                <BookMarked className="h-4.5 w-4.5" />
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-[#092B68]">
                01 · Discover
              </p>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900">Choose a direction</h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-slate-600">
                Search research projects, business plans, notes, and past papers by the work you need.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#092B68]">
                <LayoutDashboard className="h-4.5 w-4.5" />
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-[#092B68]">
                02 · Build
              </p>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900">Follow the structure</h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-slate-600">
                Draft chapter by chapter with clear prompts, word targets, and visible progress.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5A000] text-[#092B68]">
                <FileCheck2 className="h-4.5 w-4.5" />
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                03 · Submit
              </p>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900">Export with confidence</h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-slate-600">
                Prepare a clean Word document, share it for moderation, and keep feedback in one place.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Symmetrical 3-role pathways */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            <div className="grid gap-4 md:grid-cols-3">
              {pathways.map(({ icon: Icon, ...pathway }) => (
                <Link
                  key={pathway.title}
                  href={pathway.href}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#005ca8]/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                      {pathway.eyebrow}
                    </p>
                    <h3 className="mt-1.5 text-base sm:text-lg font-semibold tracking-tight text-slate-900">
                      {pathway.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-slate-600">
                      {pathway.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#092B68]">
                    {pathway.action}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Section 5: Symmetrical curated resources */}
        <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            {featuredResources.map((resource) => (
              <Link
                key={resource.title}
                href="/projects"
                className="group rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#005ca8]/40 hover:shadow-md"
              >
                <div className={`flex h-20 items-end rounded-lg p-3 ${resource.tint}`}>
                  <FileText className="h-5 w-5 opacity-80" />
                </div>
                <p className="mt-3.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {resource.type}
                </p>
                <h3 className="mt-1 text-base font-semibold tracking-tight text-slate-900">
                  {resource.title}
                </h3>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">{resource.meta}</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 transition-colors group-hover:text-[#092B68]" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-7 text-xs text-slate-500">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#092B68]" />
            <span>TVET Hub · Clarix Innovators</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 font-medium text-slate-600">
            <Link href="/studio" className="hover:text-[#092B68]">
              Project Studio
            </Link>
            <Link href="/projects" className="hover:text-[#092B68]">
              Projects
            </Link>
            <Link href="/supervisor" className="hover:text-[#092B68]">
              Supervisor
            </Link>
            <Link href="/privacy" className="hover:text-[#092B68]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#092B68]">
              Terms of Service
            </Link>
            <Link href="/login" className="hover:text-[#092B68]">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
