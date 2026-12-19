"use client";

import { useState, useTransition, useMemo } from "react";
import {
  Search,
  Plus,
  ArrowRight,
  ArrowLeft,
  Building2,
  DollarSign,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  X,
  Loader2,
  Briefcase,
  Package,
  Wrench,
  Users,
  Eye,
  HeartPulse,
  Factory,
  Utensils,
  Sprout,
  Store,
  GraduationCap,
  ClipboardCheck,
  PawPrint,
  MoreVertical,
  Folder,
  FileText,
  Calculator,
  Star,
  Award,
  BookOpen,
  HelpCircle,
  FileCheck,
  AlertCircle,
} from "lucide-react";
import { NUTRITION_VENTURES, type NutritionVentureDefinition } from "@/lib/studio/catalog/nutritionVentures";
import { createWorkspace } from "@/app/studio/actions";
import { getCanvasPalette } from "@/lib/canvasTheme";
import { formatBriefTitle } from "@/lib/marketplace";
import type { WorkspaceMode } from "@/types/database";

interface ProjectAreaCatalogProps {
  isAdmin?: boolean;
  candidateName?: string;
  admissionNumber?: string;
  course?: string;
  level?: "craft" | "diploma";
  currentWorkspacesCount?: number;
  initialTrack?: "business_plan" | "trade_fabrication" | "research_secondary";
}

type GroupFilter = "ALL" | "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";

const GROUP_LABELS: Record<GroupFilter, string> = {
  ALL: "All Areas (35)",
  A: "A: Clinical (7)",
  B: "B: Food Processing (10)",
  C: "C: Food Service (4)",
  D: "D: Agribusiness (4)",
  E: "E: Specialty Retail (2)",
  F: "F: Nutrition Ed (4)",
  G: "G: Advisory & Audits (3)",
  H: "H: Therapeutic Feeds (1)",
};

const GROUP_VISUALS = {
  A: { Icon: HeartPulse, tile: "bg-[#be123c] text-white", accent: "border-rose-700" },
  B: { Icon: Factory, tile: "bg-[#b45309] text-white", accent: "border-amber-700" },
  C: { Icon: Utensils, tile: "bg-[#c2410c] text-white", accent: "border-orange-700" },
  D: { Icon: Sprout, tile: "bg-emerald-700 text-white", accent: "border-emerald-700" },
  E: { Icon: Store, tile: "bg-purple-700 text-white", accent: "border-purple-700" },
  F: { Icon: GraduationCap, tile: "bg-[#0369a1] text-white", accent: "border-sky-700" },
  G: { Icon: ClipboardCheck, tile: "bg-[#092B68] text-white", accent: "border-[#092B68]" },
  H: { Icon: PawPrint, tile: "bg-[#0f766e] text-white", accent: "border-teal-700" },
} as const;

function getVentureProblemAndGap(venture: NutritionVentureDefinition) {
  const group = venture.group;

  let problemSolved = "";
  let justificationGap = "";

  switch (group) {
    case "A": // Clinical
      problemSolved = `Surging prevalence of non-communicable lifestyle conditions—notably hypertension, type-2 diabetes, gout, and maternal/child micro-nutrient deficiencies—compounded by an acute shortage of certified clinical dietary counseling in regional health centers.`;
      justificationGap = `Conventional referral hospitals charge prohibitive consultation tariffs (KES 2,000+) with long outpatient delays, while informal fitness trainers lack statutory KNDI clinical credentials and medical safety. This clinic bridges the gap by providing affordable, evidence-based nutrition assessment and culturally adapted meal plans.`;
      break;

    case "B": // Food Processing
      problemSolved = `High post-harvest perishability of farm produce (up to 35–40% seasonal wastage) alongside severe micronutrient malnutrition (Vitamin A, iron, and zinc deficits) among under-five children, school-age youth, and vulnerable households.`;
      justificationGap = `Mass-market retail foods in Kenya are heavily dominated by refined carbohydrates and artificial additives with minimal bioavailable nutrition. This enterprise bridges the gap by sourcing raw biofortified produce directly from smallholders and utilizing hygienic processing to supply shelf-stable, nutrient-dense foods at prices competitive with basic staples.`;
      break;

    case "C": // Food Service & Catering
      problemSolved = `Lack of wholesome, therapeutic meal options for recovering hospital patients, dietary-restricted workers, and urban commuters who are forced to rely on commercial fast foods characterized by saturated trans-fats, excess sodium, and high glycemic indices.`;
      justificationGap = `Standard institutional cafeterias and caterers treat meal preparation as generic volume food service without professional portion control, nutrient preservation, or clinical meal prescription. This enterprise fills this unmet demand by offering calibrated, dietary-compliant menus prepared under strict HACCP hygiene protocols.`;
      break;

    case "D": // Agribusiness & Urban Farming
      problemSolved = `Land scarcity, escalating fertilizer and animal feed costs, and seasonal climate shocks that create erratic shortages and price spikes of fresh microgreens, biofortified crops, and quality protein in peri-urban markets.`;
      justificationGap = `Conventional rural agriculture suffers from prolonged logistical transit times, high transport shrinkage, and chemical pesticide over-reliance. This intensive urban production model utilizes vertical space, rapid harvesting cycles, and organic management to guarantee premium fresh supply directly to local retail and institutional clients.`;
      break;

    case "E": // Specialty Retail
      problemSolved = `Concentrated availability of certified health foods, gluten-free/diabetic staples, cold-pressed oils, and PPB-listed nutraceuticals in upscale Nairobi mall chains (such as Healthy U, Zucchini, and Goodlife Pharmacy), leaving surrounding residential corridors and regional towns underserved.`;
      justificationGap = `Mainstream supermarkets stock generic groceries with limited therapeutic diet curation, while conventional chemists focus on acute pharmaceuticals rather than holistic whole-food nutrition. This specialty health food and nutraceutical store bridges the gap by combining KEBS-certified health foods, PPB-cleared supplements, and in-store KNDI-registered nutritionist guidance.`;
      break;

    case "F": // Nutrition Education & School Feeding
      problemSolved = `Widespread dietary misinformation, low adherence to infant and young child feeding (IYCF) guidelines, and uncalibrated school meal programs that trigger stunting and reduced cognitive performance in developing children.`;
      justificationGap = `Public school administrations and community daycare facilities lack in-house nutritionists to formulate balanced nutrient-dense menus within limited per-pupil capitation budgets. This enterprise provides structured menu audits, teacher/cook training, and institutional catering designs aligned with MOH and TVET guidelines.`;
      break;

    case "G": // Advisory & Auditing
      problemSolved = `Pervasive failure of food processing SMEs and commercial catering facilities to pass mandatory KEBS product standardisation, County public health hygiene audits, and NEMA environmental waste disposal criteria.`;
      justificationGap = `Multinational food consultancy firms charge prohibitive corporate fees inaccessible to local medium-sized enterprises. This consultancy delivers affordable, hands-on compliance auditing, HACCP certification pathways, and proximate food testing facilitation.`;
      break;

    case "H": // Therapeutic Feeds
      problemSolved = `High mortality rates and severe recovery delays among livestock, poultry, and specialty farm animals suffering from digestive disorders and malnutrition due to poor commercial feed formulations.`;
      justificationGap = `Standard commercial millers produce bulk livestock feed with uniform, low-protein grains without therapeutic formulations. This venture bridges the gap with specialized, clinical formulations optimized for recovery and growth.`;
      break;

    default:
      problemSolved = `Unmet community and commercial demand for specialized nutritional solutions, value-added food processing, and accessible health consultation in the local sub-county catchment area.`;
      justificationGap = `Existing regional market options are either overpriced or lack accredited TVET standards. This enterprise provides a viable, scalable, and compliant business model with audited financial viability.`;
      break;
  }

  return { problemSolved, justificationGap };
}

function getShortVentureCardName(title: string): string {
  const cleaned = title
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+(Center|Centre|Clinic|Practice|Consultancy|Service|Enterprise|Services|Venture)$/i, "")
    .trim();
  if (cleaned.length <= 28) return cleaned;
  const words = cleaned.split(/\s+/);
  let out = "";
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (next.length > 26 && out) break;
    out = next;
  }
  return out || cleaned;
}

export function ProjectAreaCatalog({
  isAdmin = false,
  admissionNumber = "",
  course = "Diploma in Human Nutrition and Dietetics",
  level = "diploma",
}: ProjectAreaCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<GroupFilter>("ALL");
  const [selectedCapital, setSelectedCapital] = useState<"ALL" | "Low" | "Medium" | "High">("ALL");
  const [detailVenture, setDetailVenture] = useState<NutritionVentureDefinition | null>(null);
  const [selectedVenture, setSelectedVenture] = useState<NutritionVentureDefinition | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form states for the launch modal
  const [formAdmissionNumber, setFormAdmissionNumber] = useState(admissionNumber);
  const [formLevel, setFormLevel] = useState<"craft" | "diploma">(level);
  const [formBusinessName, setFormBusinessName] = useState("");
  const [formTownOrMarket, setFormTownOrMarket] = useState(isAdmin ? "" : "Juja");
  const [formCounty, setFormCounty] = useState(isAdmin ? "" : "Kiambu");
  const [formPrivacyConsent, setFormPrivacyConsent] = useState(true);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("sandbox");
  const [showProductionInfo, setShowProductionInfo] = useState(false);

  const formatKES = (n: number) => Math.round(n).toLocaleString("en-KE");

  // Filtered ventures
  const filteredVentures = useMemo(() => {
    return NUTRITION_VENTURES.filter((venture) => {
      if (venture.defaultSpecs.adminOnly) return false;
      if (selectedGroup !== "ALL" && venture.group !== selectedGroup) return false;
      if (selectedCapital !== "ALL" && venture.capitalTier !== selectedCapital) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = venture.title.toLowerCase().includes(q);
        const matchesSummary = venture.summary.toLowerCase().includes(q);
        const matchesTagline = venture.tagline.toLowerCase().includes(q);
        const matchesNum = `#${venture.number}`.includes(q) || `${venture.number}` === q;
        const matchesGroup = venture.groupName.toLowerCase().includes(q);
        const matchesProduct = (venture.defaultSpecs.primaryProduct || "").toLowerCase().includes(q);
        if (!matchesTitle && !matchesSummary && !matchesTagline && !matchesNum && !matchesGroup && !matchesProduct) {
          return false;
        }
      }
      return true;
    });
  }, [selectedGroup, selectedCapital, searchQuery]);

  const handleOpenVentureModal = (venture: NutritionVentureDefinition) => {
    setSelectedVenture(venture);
    setFormBusinessName(
      (venture.defaultSpecs.businessName as string) || `${venture.title} Enterprise`
    );
  };

  const handleCloseModal = () => {
    setSelectedVenture(null);
  };

  const handleLaunchVenture = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedVenture) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.set("workspaceType", "business_plan");
      formData.set("workspaceMode", workspaceMode);
      formData.set("ventureId", selectedVenture.id);
      formData.set("level", formLevel);
      formData.set("course", course);
      formData.set("admissionNumber", formAdmissionNumber);
      formData.set("businessName", formBusinessName);
      formData.set("title", formBusinessName);
      formData.set("townOrMarket", formTownOrMarket);
      formData.set("county", formCounty);
      formData.set("privacyConsent", formPrivacyConsent ? "on" : "off");

      await createWorkspace(formData);
    });
  };

  const detailPalette = detailVenture ? getCanvasPalette(detailVenture.id || detailVenture.number) : null;
  const detailUnitPrice = detailVenture?.defaultSpecs.unitSellingPrice || 0;
  const detailUnitCost = detailVenture?.defaultSpecs.unitCostOfProduction || 0;
  const detailGrossMargin =
    detailUnitPrice > 0
      ? Math.round(((detailUnitPrice - detailUnitCost) / detailUnitPrice) * 100)
      : 0;
  const DetailCategoryIcon = detailVenture ? GROUP_VISUALS[detailVenture.group].Icon : null;
  const ventureNarrative = detailVenture ? getVentureProblemAndGap(detailVenture) : null;
  const detailBusinessName = formatBriefTitle(detailVenture?.defaultSpecs.businessName || detailVenture?.title || "Enterprise");

  const relatedVentures = useMemo(() => {
    if (!detailVenture) return [];
    const sameGroup = NUTRITION_VENTURES.filter(
      (v) => v.group === detailVenture.group && v.id !== detailVenture.id
    );
    if (sameGroup.length >= 3) return sameGroup.slice(0, 3);
    const otherGroups = NUTRITION_VENTURES.filter(
      (v) => v.group !== detailVenture.group && v.id !== detailVenture.id
    );
    return [...sameGroup, ...otherGroups].slice(0, 3);
  }, [detailVenture]);

  return (
    <div className="space-y-4">
      {/* Track 1: Business Enterprises (35 Curated Areas) */}
      {!detailVenture && (
        <div className="space-y-4">
          {/* Access boundary: students choose the purpose of the workspace before selecting a project area. */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-slate-900">Workspace mode</h2>
                <p className="mt-0.5 text-xs text-slate-500">Choose practice or delivery access.</p>
              </div>
              <span className="text-[11px] font-medium text-slate-500">You can change this before launch</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode("sandbox");
                  setShowProductionInfo(false);
                }}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  workspaceMode === "sandbox"
                    ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-100"
                    : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <span className="rounded-lg bg-indigo-100 p-2 text-indigo-700"><FileText className="h-4 w-4" /></span>
                    Sandbox
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">Free</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-600">Practice, draft, and receive guidance before committing.</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isAdmin) {
                    setWorkspaceMode("production");
                  } else {
                    setShowProductionInfo(true);
                  }
                }}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  workspaceMode === "production"
                    ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-100"
                    : "border-slate-200 bg-white hover:border-amber-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <span className="rounded-lg bg-amber-100 p-2 text-amber-700"><Briefcase className="h-4 w-4" /></span>
                    Production
                  </span>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700">Paid pass</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-600">Upgrade after your draft is ready for assessed delivery.</p>
              </button>
            </div>
            {showProductionInfo && !isAdmin && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900">
                <span className="font-semibold">Production comes after Sandbox.</span> Finish your draft first, then use the Production upgrade flow for a paid pass. Your trainer can guide you, but cannot require a purchase.
              </div>
            )}
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <span>{workspaceMode === "sandbox" ? "Sandbox is the required starting point. It does not require a purchase." : "Production access is intended for a verified paid pass."}</span>
            </div>
          </section>

          {/* Controls Strip: Search and Filter Bar */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by venture name, porridge, weaning, clinic, kefir, honey..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
              />
            </div>

            {/* Capital Filter Pills */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-semibold text-slate-500 mr-1 hidden sm:inline">Capital:</span>
              {(["ALL", "Low", "Medium", "High"] as const).map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => setSelectedCapital(cap)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    selectedCapital === cap
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cap === "ALL" ? "All Tiers" : cap}
                </button>
              ))}
            </div>
          </div>

          {/* Group Tabs Ribbon */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            {(Object.keys(GROUP_LABELS) as GroupFilter[]).map((groupKey) => {
              const isActive = selectedGroup === groupKey;
              return (
                <button
                  key={groupKey}
                  type="button"
                  onClick={() => setSelectedGroup(groupKey)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#087f8c] text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {GROUP_LABELS[groupKey]}
                </button>
              );
            })}
          </div>

          {/* Opportunity cards */}
          {filteredVentures.length === 0 ? (
            <div className="bp-card border-dashed p-8 text-center">
              <p className="text-xs font-semibold text-slate-700">No project areas match your search</p>
              <p className="mt-1 text-xs text-slate-500">Try clearing filters or search terms.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedGroup("ALL");
                  setSelectedCapital("ALL");
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#092B68] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0c3780] cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid w-full min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-5">
              {filteredVentures.map((venture, index) => {
                const palette = getCanvasPalette(venture.id || venture.number, index);
                const shortName = getShortVentureCardName(venture.title);

                return (
                  <article
                    key={venture.id}
                    className={`group flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white shadow-xs ${palette.hoverBorder} hover:shadow-md transition-all duration-200 overflow-hidden`}
                  >
                    {/* Semantic Top Strip */}
                    <div className="h-0.5 w-full" style={{ backgroundColor: palette.accentHex }} />

                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span
                            style={{ color: palette.accentHex }}
                            className="inline-flex items-center rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold tracking-tight truncate"
                          >
                            {venture.groupName}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-slate-600 shrink-0 tabular-nums">
                            #{venture.number}
                          </span>
                        </div>

                        {/* Short Clean Name (Full detailed name shown on Details page) */}
                        <button
                          type="button"
                          onClick={() => setDetailVenture(venture)}
                          className="w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f8c] rounded"
                          title={venture.title}
                        >
                          <h4 className="bp-project-title text-[15px] leading-snug group-hover:text-[#087f8c] transition-colors line-clamp-2 min-h-[42px]">
                            {shortName}
                          </h4>
                          <p className="mt-1.5 text-xs font-medium text-slate-600 truncate">
                            {venture.capitalTier} Capital · 5 Chapters
                          </p>
                        </button>
                      </div>

                      {/* Minimal Footer: Details + Start */}
                      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailVenture(venture)}
                          className="whitespace-nowrap shrink-0 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenVentureModal(venture)}
                          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md text-xs font-semibold text-white shadow-2xs hover:opacity-90 transition-opacity cursor-pointer"
                          style={{ backgroundColor: palette.accentHex }}
                        >
                          <span>Start</span>
                          <ArrowRight className="h-3 w-3 shrink-0" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Venture Details View */}
      {detailVenture && (
        <div className="space-y-5">
          {/* Top Breadcrumb & Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <nav className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-500">TVET Hub</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
              <button
                type="button"
                onClick={() => setDetailVenture(null)}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Project Studio
              </button>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
              <span className="font-semibold text-slate-800 truncate max-w-[240px] sm:max-w-md">
                {detailBusinessName}
              </span>
            </nav>
            <button
              type="button"
              onClick={() => setDetailVenture(null)}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800 transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All 35 project areas</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <main className="space-y-5">
              {/* Main Product/Studio Card (Mirrors Marketplace Details Page 1:1) */}
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="h-1 bg-gradient-to-r from-[#087f8c] via-teal-500 to-amber-400" />
                <div className="grid gap-6 p-5 md:grid-cols-[260px_1fr]">
                  {/* Left Column: Aspect [3/4] Dossier Cover + Standard 5-Chapter Dossier to fill hanging space */}
                  <div className="flex flex-col gap-3">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-teal-500/30 bg-gradient-to-br from-[#0c8ea0] via-[#087f8c] to-[#045963] shrink-0">
                      <div
                        className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${detailPalette?.bgGradient || "from-[#0c8ea0] via-[#087f8c] to-[#045963]"} p-4 text-white flex flex-col justify-between select-none shadow-inner`}
                      >
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-200/30 via-transparent to-transparent pointer-events-none" />
                        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:10px_10px] pointer-events-none" />
                        <div className="absolute inset-2 rounded border border-white/25 pointer-events-none" />

                        <div className="relative z-10 text-center pt-1">
                          <span className="inline-block text-[9.5px] font-bold tracking-[0.24em] uppercase !text-amber-300 drop-shadow-xs border-b border-amber-300/40 pb-0.5">
                            BUSINESS PLAN
                          </span>
                        </div>

                        <div className="relative z-10 my-auto text-center px-2 py-1">
                          <p className="font-title text-[13.5px] sm:text-[14px] font-normal tracking-tight !text-white line-clamp-3 leading-snug drop-shadow-sm">
                            {detailBusinessName}
                          </p>
                          <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[8.5px] font-semibold tracking-wider uppercase !text-white border border-white/30 shadow-2xs">
                            TVET Standard
                          </span>
                        </div>

                        <div className="relative z-10 flex items-center justify-between text-[8px] font-mono !text-teal-100 px-1 border-t border-white/20 pt-1 font-semibold">
                          <span className="tracking-wider uppercase">TVET Series</span>
                          <span className="tracking-widest uppercase">Area #{detailVenture.number}</span>
                        </div>
                      </div>
                    </div>

                    {/* Gap Filler: Standard 5-Chapter Business Plan Dossier */}
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs flex-1 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 border-b border-slate-200/80 pb-1.5 mb-2">
                        <span className="uppercase tracking-wider text-[10px] text-slate-500 font-bold">Standard 5-Chapter Dossier</span>
                        <span className="font-mono text-[10px] text-[#087f8c] font-bold">5 Chapters</span>
                      </div>

                      <div className="space-y-2 text-[11px]">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-mono font-bold text-[#087f8c] text-[10px] shrink-0">Ch. 1</span>
                            <span className="font-semibold text-slate-800 leading-tight">Business Description</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-snug pl-4 mt-0.5">
                            Form of ownership, business name justification, mission, vision, location evaluation, and primary products/services.
                          </p>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-mono font-bold text-[#087f8c] text-[10px] shrink-0">Ch. 2</span>
                            <span className="font-semibold text-slate-800 leading-tight">Marketing & Sales Strategy</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-snug pl-4 mt-0.5">
                            Customer segmentation, market share analysis, competitor strengths & weaknesses, pricing strategy, distribution, and advertising plan.
                          </p>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-mono font-bold text-[#087f8c] text-[10px] shrink-0">Ch. 3</span>
                            <span className="font-semibold text-slate-800 leading-tight">Organization & Management</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-snug pl-4 mt-0.5">
                            Organizational chart, key personnel requirements, duties, staff recruitment, statutory licenses (single business permit, KEBS/public health), and remuneration.
                          </p>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-mono font-bold text-[#087f8c] text-[10px] shrink-0">Ch. 4</span>
                            <span className="font-semibold text-slate-800 leading-tight">Operational & Production Plan</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-snug pl-4 mt-0.5">
                            Production process flow, machinery & equipment schedule, raw materials schedule, facility layout, waste management, and quality control.
                          </p>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-mono font-bold text-[#087f8c] text-[10px] shrink-0">Ch. 5</span>
                            <span className="font-semibold text-slate-800 leading-tight">Financial Schedule & 3-Yr Projections</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-snug pl-4 mt-0.5">
                            Pre-operational expenses, working capital estimation, 3-year cash flow projections, pro-forma income statement, pro-forma balance sheet, and break-even calculation.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Un-decorated Academic Metadata & Actions */}
                  <div className="flex min-w-0 flex-col font-sans">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#092B68] bg-[#092B68] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                        TVET Business Plan
                      </span>
                      <span className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-[#565959]">
                        {detailVenture.groupName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#007600] ml-auto">
                        <CheckCircle2 className="h-3 w-3" /> Area #{detailVenture.number} · Available in Studio
                      </span>
                    </div>

                    <h1 className="bp-project-title mt-3 text-xl sm:text-2xl leading-snug">
                      {detailBusinessName}
                    </h1>

                    <p className="mt-1.5 text-xs text-[#565959]">
                      Curricular Standard · <span className="text-[#007185] font-medium">{detailVenture.tagline}</span>
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#565959]">
                      <span className="inline-flex items-center gap-1 text-[#565959]">
                        <FileText className="h-3.5 w-3.5 text-slate-400" /> 5 Chapters
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#565959]">
                        <Calculator className="h-3.5 w-3.5 text-slate-400" /> 3-Year Financial Schedule
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#565959]">
                        <BookOpen className="h-3.5 w-3.5 text-slate-400" /> Word (.docx) & PDF Export
                      </span>
                    </div>

                    {/* Brief description: Plain, un-decorated academic prose */}
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-[#565959]">
                        Brief description
                      </h2>
                      <div className="mt-2 whitespace-pre-line text-sm leading-6 text-[#0f1111] space-y-2.5">
                        <p>
                          <strong className="font-semibold text-slate-900">The Problem Solved: </strong>
                          {ventureNarrative?.problemSolved}
                        </p>
                        <p>
                          <strong className="font-semibold text-slate-900">Justification & Market Gap: </strong>
                          {ventureNarrative?.justificationGap}
                        </p>
                      </div>
                    </div>

                    {/* Action Footer */}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                      <div>
                        <span className="block text-[10px] font-medium uppercase tracking-wider text-[#565959]">
                          Est. Capital Requirement
                        </span>
                        <span className="font-mono text-lg font-bold text-slate-900">
                          KES {formatKES(detailVenture.estimatedCapitalKES.min)} – {formatKES(detailVenture.estimatedCapitalKES.max)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenVentureModal(detailVenture)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs cursor-pointer"
                      >
                        <span>Select & Launch Workspace</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Aside Column (Sticky, 320px) */}
            <aside className="space-y-4 xl:sticky xl:top-20 h-fit">
              {/* Card 1: What's Included (Mirrors Marketplace Details Aside 1:1) */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-3 flex items-center gap-2">
                  <span className="rounded-lg bg-[#092B68] p-2 text-white">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-semibold text-slate-900">What’s included</h2>
                </div>
                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-600">Resource</dt>
                    <dd className="text-right font-medium text-slate-900">Business Plan Studio</dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-600">Examination</dt>
                    <dd className="text-right font-medium text-slate-900">
                      TVET Universal
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-600">TVET Field</dt>
                    <dd className="text-right font-medium text-slate-900 truncate max-w-[160px]">
                      {detailVenture.groupName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-600">Capital Tier</dt>
                    <dd className="text-right font-medium text-slate-900">{detailVenture.capitalTier}</dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-600">Primary Product</dt>
                    <dd className="text-right font-medium text-slate-900 truncate max-w-[160px]">
                      {detailVenture.defaultSpecs.primaryProduct || detailBusinessName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-600">Unit Economics</dt>
                    <dd className="text-right font-medium text-slate-900">
                      KES {formatKES(detailUnitPrice)} (~{detailGrossMargin}%)
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-600">Manuscript</dt>
                    <dd className="text-right font-medium text-slate-900">5 Chapters (Word + PDF)</dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2">
                    <dt className="text-slate-600">Financials</dt>
                    <dd className="text-right font-medium text-slate-900">3-Year Cash Flow</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={() => handleOpenVentureModal(detailVenture)}
                  className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#087f8c] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#076c77] shadow-xs cursor-pointer"
                >
                  <span>Select This Area</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDetailVenture(null)}
                  className="mt-2.5 w-full text-center text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  ← Back to all 35 areas
                </button>
              </div>

              {/* Card 2: Related Project Areas (Utilizes hanging sidebar space) */}
              {relatedVentures.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#0f766e] p-2 text-white">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900">Related Project Areas</h2>
                        <p className="text-[11px] text-slate-500">{detailVenture.groupName}</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-medium text-slate-400">TVET Series</span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {relatedVentures.map((item) => {
                      const itemTitle = formatBriefTitle(item.defaultSpecs.businessName || item.title);
                      const palette = getCanvasPalette(item.id || item.number);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setDetailVenture(item);
                            if (typeof window !== "undefined") {
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }
                          }}
                          className="w-full text-left py-2.5 group flex items-start gap-2.5 transition-colors cursor-pointer hover:bg-slate-50/70 -mx-1 px-1 rounded-md"
                        >
                          <div
                            className={`h-8 w-8 rounded shrink-0 flex items-center justify-center text-white text-[10px] font-mono font-semibold bg-gradient-to-br ${palette.bgGradient}`}
                          >
                            #{item.number}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="bp-project-title text-xs group-hover:text-[#087f8c] line-clamp-1 transition-colors">
                              {itemTitle}
                            </h3>
                            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              Est. KES {formatKES(item.estimatedCapitalKES.min)} · {item.capitalTier}
                            </p>
                          </div>
                          <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* Quick Launch Modal */}
      {selectedVenture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#092B68] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                    Area #{selectedVenture.number}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">{selectedVenture.groupName}</span>
                </div>
                <h3 className="bp-project-title mt-1 text-base">
                  {formatBriefTitle(selectedVenture.title)}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleLaunchVenture} className="mt-4 space-y-3.5">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="flex items-center gap-2">
                  {workspaceMode === "sandbox" ? <FileText className="h-4 w-4 text-indigo-600" /> : <Briefcase className="h-4 w-4 text-amber-600" />}
                  <span className="text-xs font-semibold text-slate-800">{workspaceMode === "sandbox" ? "Sandbox workspace" : "Production workspace"}</span>
                </div>
                <button type="button" onClick={handleCloseModal} className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900">Close to change</button>
              </div>
              <div className={isAdmin ? "grid grid-cols-1 gap-3" : "grid grid-cols-1 sm:grid-cols-2 gap-3"}>
                {!isAdmin && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Admission Number <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formAdmissionNumber}
                      onChange={(e) => setFormAdmissionNumber(e.target.value)}
                      placeholder="e.g. 24/09123"
                      className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qualification Level <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formLevel}
                    onChange={(e) => setFormLevel(e.target.value as "craft" | "diploma")}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="diploma">Diploma</option>
                    <option value="craft">Certificate (Craft)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Proposed Enterprise Name <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formBusinessName}
                  onChange={(e) => setFormBusinessName(e.target.value)}
                  placeholder="e.g. Afya Bora Nutri-Flour Enterprises"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              {/* Geographic Anchoring */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Town / Market {!isAdmin && <span className="text-rose-600">*</span>}
                  </label>
                  <input
                    type="text"
                    required={!isAdmin}
                    value={formTownOrMarket}
                    onChange={(e) => setFormTownOrMarket(e.target.value)}
                    placeholder={isAdmin ? "Student sets on purchase" : "e.g. Juja, Thika, Eldoret"}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target County {!isAdmin && <span className="text-rose-600">*</span>}
                  </label>
                  <input
                    type="text"
                    required={!isAdmin}
                    value={formCounty}
                    onChange={(e) => setFormCounty(e.target.value)}
                    placeholder={isAdmin ? "Student sets on purchase" : "e.g. Kiambu, Nairobi, Nakuru"}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              {/* Academic Single-Line Consent */}
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={formPrivacyConsent}
                    onChange={(e) => setFormPrivacyConsent(e.target.checked)}
                    required
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                  />
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>I confirm these parameters for college assessment compliance.</span>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isPending}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Creating Workspace...</span>
                    </>
                  ) : (
                    <>
                      <span>Launch Project Workspace</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
