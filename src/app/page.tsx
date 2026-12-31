import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/(auth)/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from "@/lib/seo";
import { formatBriefTitle, getMaterialTypeLabel } from "@/lib/marketplace";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { AppShell } from "@/components/layout/AppShell";
import { ContentCard } from "@/components/layout/ContentCard";
import { ContactSupportButton } from "@/components/support/ContactSupportDialog";
import { GlobalReadPassCard } from "@/components/payments/GlobalReadPassCard";
import { getActiveReadingPass, getReadingPassPricing, type ReadingPassPricing } from "@/lib/billing/readingPasses";
import { getActiveStudentPass } from "@/lib/billing/studentPass";
import {
  ArrowRight,
  BookMarked,
  BookOpen,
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
  ArrowDownToLine,
  FolderKanban,
  Headphones,
  LibraryBig,
} from "lucide-react";

const pathways = [
  {
    icon: GraduationCap,
    eyebrow: "For students",
    title: "Learn with confidence",
    description: "Access resources, follow lessons, and track your learning progress.",
    href: "/projects",
    action: "Explore learning hub",
    accent: "border-t-indigo-500 bg-indigo-50 text-indigo-700",
  },
  {
    icon: BookOpen,
    eyebrow: "For trainers",
    title: "Teach and publish",
    description: "Create lessons, share resources, and support learner progress.",
    href: "/studio",
    action: "Open Project Studio",
    accent: "border-t-blue-500 bg-blue-50 text-blue-700",
  },
  {
    icon: ClipboardCheck,
    eyebrow: "For supervisors",
    title: "Guide with clarity",
    description: "Review learner work, give feedback, and keep progress moving.",
    href: "/supervisor",
    action: "Open Supervisor Portal",
    accent: "border-t-emerald-500 bg-emerald-50 text-emerald-700",
  },
  {
    icon: Building2,
    eyebrow: "For institutions",
    title: "Govern quality",
    description: "Connect learners, trainers, supervisors, and shared standards.",
    href: "/signup",
    action: "Explore the platform",
    accent: "border-t-amber-500 bg-amber-50 text-amber-700",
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

void featuredResources;

const heroServices = [
  { icon: BookMarked, title: "Notes", detail: "Study guides", href: "/projects?type=lecture_notes" },
  { icon: FileCheck2, title: "Past papers", detail: "Revision sets", href: "/projects?type=past_paper" },
  { icon: GraduationCap, title: "Research projects", detail: "Guided chapters", href: "/projects?type=research_project" },
  { icon: Building2, title: "Business plans", detail: "Ready templates", href: "/projects?type=business_plan" },
  { icon: FolderKanban, title: "Technical projects", detail: "Craft and diploma", href: "/projects?type=technical_project" },
  { icon: FileText, title: "Project Studio", detail: "Write and export", href: "/studio" },
  { icon: ClipboardCheck, title: "Supervisor review", detail: "Feedback in one place", href: "/supervisor" },
  { icon: LibraryBig, title: "Digital library", detail: "Your downloads", href: "/library" },
];

const trustSignals = [
  { icon: ShieldCheck, label: "Verified resources" },
  { icon: LayoutDashboard, label: "Structured workflows" },
  { icon: FileText, label: "Word and PDF exports" },
  { icon: LibraryBig, label: "Secure digital library" },
];

function HeroSection({ resourceCount }: { resourceCount: number }) {
  return (
    <section className="border-b border-slate-200 bg-white px-3 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1200px] overflow-hidden border-x border-slate-200 bg-white shadow-xs">
        <div className="flex h-1.5 w-full" aria-hidden="true">
          <div className="w-[60%] bg-blue-600" />
          <div className="w-[40%] bg-amber-400" />
        </div>
        <div className="px-4 py-10 text-center sm:px-8 sm:py-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-700">BrightPath learning portal</p>
          <h1 className="bp-title mx-auto mt-2 max-w-4xl text-[1.65rem] font-semibold leading-[1.18] tracking-[-0.04em] text-slate-900 sm:text-[2rem] lg:text-[2.35rem]">
            Digital resources for <span className="text-[#092B68]">TVET.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-slate-600">
            Notes, past papers, projects, lessons, and business plans in one place.
          </p>

          <form action="/projects" className="mx-auto mt-7 flex w-full max-w-2xl flex-col gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs sm:flex-row">
            <label htmlFor="home-search" className="sr-only">Search learning resources</label>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input id="home-search" name="q" placeholder="Search resources, subjects, or authors..." className="h-11 w-full rounded-lg border-0 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:bg-white" />
            </div>
            <button type="submit" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#092B68] px-6 text-sm font-semibold text-white transition hover:bg-[#07204f] cursor-pointer">
              Search <ArrowRight className="h-4 w-4" />
            </button>
          </form>
          <p className="mt-3 text-xs font-medium text-slate-500">
            {resourceCount > 0 ? `${resourceCount.toLocaleString("en-KE")} verified resources available` : "Verified resources for your next step"}
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 text-left sm:grid-cols-4">
            {heroServices.map(({ icon: Icon, title, detail, href }) => (
              <Link key={title} href={href} className="group flex min-h-[74px] items-center gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-3 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/30 hover:shadow-xs">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#092B68]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold tracking-tight text-slate-900">{title}</span>
                  <span className="block truncate text-xs text-slate-600">{detail}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function AuthenticatedHome({
  user,
  profile,
  fullName,
  canAccessStudio,
  resourceCount,
  readingPricing,
  hasActiveReadPass,
  activeReadLabel,
  activeReadExpiresAt,
}: {
  user: { id: string; email?: string };
  profile: { role?: string | null; full_name?: string | null; institution_id?: string | null };
  fullName: string | null;
  canAccessStudio: boolean;
  resourceCount: number;
  readingPricing: ReadingPassPricing;
  hasActiveReadPass: boolean;
  activeReadLabel: string | null;
  activeReadExpiresAt: string | null;
}) {
  const firstName = fullName?.trim().split(/\s+/)[0] || "there";
  const roleLabel = profile.role === "admin" ? "Admin workspace" : profile.role === "supervisor" ? "Supervisor workspace" : "Student workspace";
  const quickActions = [
    { label: "Browse Resource Store", href: "/projects", icon: ShoppingBag, detail: "Notes, projects and past papers" },
    { label: "Access Digital Library", href: "/library", icon: LibraryBig, detail: "Your purchased materials" },
    ...(canAccessStudio ? [{ label: "Open Project Studio", href: "/studio", icon: FolderKanban, detail: "Build structured project work" }] : []),
    { label: "Get Help & Support", href: "/terms", icon: Headphones, detail: "Guidance and platform help" },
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

        <section className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
          {quickActions.map(({ label, href, icon: Icon, detail }) => (
            <Link key={label} href={href} className="group flex min-w-0 items-center gap-2.5 sm:gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#005ca8]/40 hover:shadow-md">
              <span className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#092B68]"><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs sm:text-sm font-semibold tracking-tight text-slate-900">{label}</span>
                <span className="mt-0.5 block truncate text-[10.5px] sm:text-[11px] text-slate-500">{detail}</span>
              </span>
              <ArrowRight className="hidden sm:block h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
            </Link>
          ))}
        </section>

        <GlobalReadPassCard
          singleNoteKes={readingPricing.singleNoteKes}
          fullNotesKes={readingPricing.fullNotesKes}
          durationHours={readingPricing.durationHours}
          hasAccount={Boolean(user.email)}
          hasActivePass={hasActiveReadPass}
          activePassLabel={activeReadLabel}
          expiresAt={activeReadExpiresAt}
        />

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
              {["Research Project Guide", "Business Plan Template", "Revision Papers"].map((title) => (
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
          <ContactSupportButton label="Contact Support" variant="primary" />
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
  let featuredResourcesList: Array<{
    id: string;
    title: string;
    material_type: string;
    category: string | null;
    price_kes: number;
  }> = [];
  try {
    const admin = createAdminClient();
    const [{ count }, { data: latest }] = await Promise.all([
      admin
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      admin
        .from("projects")
        .select("id, title, material_type, category, price_kes")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);
    resourceCount = count || 0;
    featuredResourcesList = latest || [];
  } catch {}
  const readingPricing = await getReadingPassPricing();

  let userRole: string | null = null;
  let fullName: string | null = null;
  let canAccessStudio = false;
  let hasActiveReadPass = false;
  let activeReadLabel: string | null = null;
  let activeReadExpiresAt: string | null = null;
  if (user) {
    const [{ data: profile }, prodPass, readPass] = await Promise.all([
      supabase
        .from("profiles")
        .select("role, full_name, institution_id")
        .eq("id", user.id)
        .single(),
      getActiveStudentPass(user.id),
      getActiveReadingPass(user.id),
    ]);
    userRole = profile?.role || "student";
    fullName = profile?.full_name || user.email || null;
    canAccessStudio =
      userRole === "admin" ||
      userRole === "supervisor" ||
      Boolean(profile?.institution_id);
    if (prodPass.active) {
      hasActiveReadPass = true;
      activeReadLabel = "Production pass active";
      activeReadExpiresAt = prodPass.expiresAt;
    } else if (readPass.active) {
      hasActiveReadPass = true;
      activeReadLabel = "24h Notes pass active";
      activeReadExpiresAt = readPass.expiresAt;
    }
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
        readingPricing={readingPricing}
        hasActiveReadPass={hasActiveReadPass}
        activeReadLabel={activeReadLabel}
        activeReadExpiresAt={activeReadExpiresAt}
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
      ...(featuredResourcesList.length > 0
        ? [
            {
              "@type": "ItemList",
              name: "Latest TVET Hub Learning Resources",
              itemListElement: featuredResourcesList.map((item, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: formatBriefTitle(item.title),
                url: `${SITE_URL}/projects/${item.id}`,
              })),
            },
          ]
        : []),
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

        <section className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8">
          <GlobalReadPassCard
            singleNoteKes={readingPricing.singleNoteKes}
            fullNotesKes={readingPricing.fullNotesKes}
            durationHours={readingPricing.durationHours}
            hasAccount={false}
          />
        </section>

        {/* Section 3: Symmetrical platform workflow */}
        <section className="landing-workflow-section mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
          <div className="grid gap-2 md:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <BookMarked className="h-4.5 w-4.5" />
              </div>
              <p className="mt-0 text-[10px] font-semibold uppercase tracking-wider text-indigo-700">
                01 · Discover
              </p>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900">Find what you need</h3>
              <p className="hidden text-sm leading-snug text-slate-600">
                Browse notes, past papers, lessons, projects, and digital downloads.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                <LayoutDashboard className="h-4.5 w-4.5" />
              </div>
              <p className="mt-0 text-[10px] font-semibold uppercase tracking-wider text-indigo-700">
                02 · Learn
              </p>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900">Study your way</h3>
              <p className="hidden text-sm leading-snug text-slate-600">
                Follow curriculum content, save resources, and track learning progress.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <FileCheck2 className="h-4.5 w-4.5" />
              </div>
              <p className="mt-0 text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                03 · Create
              </p>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900">Build and review</h3>
              <p className="hidden text-sm leading-snug text-slate-600">
                Use guided tools, share work for feedback, and export polished documents.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Symmetrical role pathways */}
        <section className="landing-pathways-section border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
              {pathways.map(({ icon: Icon, ...pathway }) => (
                <Link
                  key={pathway.title}
                  href={pathway.href}
                  className={`group flex min-w-0 flex-col justify-between rounded-xl border border-t-2 border-slate-200 bg-white p-3.5 sm:p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md ${pathway.accent.split(" ")[0]}`}
                >
                  <div>
                    <div className={`flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl ${pathway.accent.split(" ").slice(1).join(" ")}`}>
                      <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                    </div>
                    <p className="mt-3 sm:mt-4 text-[9.5px] sm:text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                      {pathway.eyebrow}
                    </p>
                    <h3 className="mt-1 sm:mt-1.5 text-sm sm:text-lg font-semibold tracking-tight text-slate-900">
                      {pathway.title}
                    </h3>
                    <p className="mt-1 sm:mt-1.5 line-clamp-2 text-[11.5px] sm:text-sm leading-snug text-slate-600">
                      {pathway.description}
                    </p>
                  </div>
                  <span className={`mt-3.5 sm:mt-5 inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold ${pathway.accent.split(" ").slice(-1)[0]}`}>
                    {pathway.action}
                    <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Latest verified resources — direct crawlable catalog links */}
        {featuredResourcesList.length > 0 && (
          <section className="border-b border-slate-200 bg-[#f4f7fb]">
            <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900">
                  Latest resources
                </h2>
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#092B68] hover:underline"
                >
                  Browse all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
                {featuredResourcesList.map((item) => (
                  <Link
                    key={item.id}
                    href={`/projects/${item.id}`}
                    className="group flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-sm"
                  >
                    <div>
                      <span className="inline-block rounded bg-blue-50 px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wider text-[#092B68]">
                        {getMaterialTypeLabel(item.material_type)}
                      </span>
                      <h3 className="mt-1.5 sm:mt-2 line-clamp-2 text-xs sm:text-sm font-semibold tracking-tight text-slate-900 group-hover:text-[#092B68]">
                        {formatBriefTitle(item.title)}
                      </h3>
                    </div>
                    <div className="mt-2.5 sm:mt-3 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2 text-[11px] sm:text-xs">
                      <span className="truncate text-slate-500">
                        {item.category || "TVET"}
                      </span>
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-[#092B68]">
                        KES {Number(item.price_kes || 0).toLocaleString()}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Trust signals */}
        <section className="landing-trust-section border-b border-slate-200 bg-[#f4f7fb]">
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-2.5 sm:gap-3 px-4 py-6 sm:px-6 lg:grid-cols-4 lg:px-8">
            {trustSignals.map(({ icon: Icon, label }) => (
              <div key={label} className="flex min-w-0 items-center gap-2 sm:gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 sm:px-4 sm:py-3">
                <span className="shrink-0 rounded-lg bg-indigo-50 p-1.5 sm:p-2 text-indigo-700">
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <span className="text-[11px] sm:text-xs font-semibold leading-tight text-slate-700">{label}</span>
              </div>
            ))}
          </div>
        </section>

      </main>

      <footer className="border-t border-slate-200 bg-white py-7 text-xs text-slate-500">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#092B68]" />
            <span>BrightPath · Clarix Innovators</span>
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
            <Link href="/returns" className="hover:text-[#092B68]">
              Refund Policy
            </Link>
            <ContactSupportButton label="Support" variant="footer" />
            <Link href="/login" className="hover:text-[#092B68]">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
