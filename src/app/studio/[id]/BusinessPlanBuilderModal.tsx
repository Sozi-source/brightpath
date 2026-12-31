"use client";

import { useState, useTransition, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Calculator,
  Building2,
  DollarSign,
  Package,
  Wrench,
  CheckCircle2,
  Loader2,
  X,
  ChevronRight,
  FileText,
  Plus,
  Search,
  Filter,
  Check,
} from "lucide-react";
import { BUSINESS_PLAN_PRESETS, resolveBusinessPlanModel } from "@/lib/studio/business-plan/businessPlanTypes";
import type { BusinessPlanSpecs } from "@/lib/studio/business-plan/businessPlanTypes";
import { NUTRITION_VENTURES, type NutritionVentureDefinition } from "@/lib/studio/catalog/nutritionVentures";
import {
  getBusinessPlanModelGuidance,
  getConsultancyLocationRationaleCorrection,
} from "@/lib/studio/business-plan/businessPlanProfiles";
import { computeBusinessPlanFinancials } from "@/lib/studio/business-plan/businessPlanMath";
import { BusinessPlanCorrectionChat } from "@/components/business-plan/BusinessPlanCorrectionChat";
import { NoticeModal } from "@/components/ui/NoticeModal";
import {
  buildCompleteBusinessPlanAction,
  correctBusinessPlanLocationClaimsAction,
  reviewBusinessPlanDocumentAction,
} from "@/app/studio/actions";
import { formatBriefTitle } from "@/lib/marketplace";

interface BusinessPlanBuilderModalProps {
  workspaceId: string;
  isAdmin?: boolean;
  defaultCandidateName?: string;
  defaultAdmissionNumber?: string;
  defaultInstitutionName?: string;
  defaultSupervisorName?: string;
  defaultCourse?: string;
  defaultLevel?: "craft" | "diploma";
  initialSpecs?: Partial<BusinessPlanSpecs>;
  onPlanGenerated?: () => void;
  triggerButton?: React.ReactNode;
}

type RequiredField =
  | "businessName"
  | "industrySector"
  | "candidateName"
  | "admissionNumber"
  | "institutionName"
  | "course"
  | "county"
  | "townOrMarket"
  | "primaryProduct";

type WholeDocumentReview = {
  findings: Array<{
    sectionKey: string;
    severity: "high" | "medium" | "low";
    category: string;
    issue: string;
    recommendation: string;
    sourceRefs: number[];
  }>;
  chaptersReviewed: number;
  warnings: string[];
  researchSources: Array<{ title: string; url: string }>;
};

const REQUIRED_FIELDS: Array<{
  key: RequiredField;
  label: string;
  tab: "identity" | "products";
}> = [
  { key: "businessName", label: "Business name", tab: "identity" },
  { key: "industrySector", label: "Industry sector", tab: "identity" },
  { key: "candidateName", label: "Candidate name", tab: "identity" },
  { key: "admissionNumber", label: "Admission number", tab: "identity" },
  { key: "institutionName", label: "Training institution", tab: "identity" },
  { key: "course", label: "Course", tab: "identity" },
  { key: "county", label: "County", tab: "identity" },
  { key: "townOrMarket", label: "Town or market", tab: "identity" },
  { key: "primaryProduct", label: "Primary product or service", tab: "products" },
];

export function BusinessPlanBuilderModal({
  workspaceId,
  isAdmin = false,
  defaultCandidateName = "",
  defaultAdmissionNumber = "",
  defaultInstitutionName = "",
  defaultSupervisorName = "",
  defaultCourse = "Certificate in Human Nutrition and Dietetics",
  defaultLevel = "craft",
  initialSpecs,
  onPlanGenerated,
  triggerButton,
}: BusinessPlanBuilderModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [aiProvider, setAIProvider] = useState<"gemini" | "groq">("groq");
  const [activeTab, setActiveTab] = useState<"presets" | "identity" | "products" | "operations" | "financials">(() => (initialSpecs?.businessName ? "identity" : "presets"));

  const cleanInitialText = (val?: string) => (val && !val.includes("{{") ? val : "");
  const initialIsInstitutional = initialSpecs?.isInstitutional === true;

  // Presets are optional examples; a new plan starts with candidate-owned values.
  const [specs, setSpecs] = useState<BusinessPlanSpecs>(() => ({
      businessModel: resolveBusinessPlanModel(initialSpecs),
      businessName: "",
      tagline: "",
      industrySector: "",
      formOfOwnership: "Sole Proprietorship",
      registrationType: "",
      candidateName: isAdmin && !initialIsInstitutional ? "" : (defaultCandidateName || ""),
      admissionNumber: isAdmin && !initialIsInstitutional ? "" : (defaultAdmissionNumber || ""),
      institutionName: isAdmin && !initialIsInstitutional ? "" : (defaultInstitutionName || ""),
      supervisorName: isAdmin && !initialIsInstitutional ? "" : (defaultSupervisorName || ""),
      course: defaultCourse,
      level: defaultLevel,
      ownerQualifications: "",
      dedicationText: "",
      acknowledgementsText: "",
      independentResearchNotes: "",
      independentSources: "",
      county: "",
      townOrMarket: "",
      streetOrBuilding: "",
      postalAddress: "",
      email: "",
      phone: "",
      locationRationale: "",
      primaryProduct: "",
      productDescription: "",
      productPackaging: "",
      unitSellingPrice: 0,
      unitCostOfProduction: 0,
      monthlyProductionUnitsYear1: 0,
      annualGrowthRateYear2: 0,
      annualGrowthRateYear3: 0,
      targetCustomersDescription: "",
      totalMarketPopulation: "",
      projectedMarketSharePercentage: 0,
      competitors: [],
      marketingPromotionBudgetMonthly: 0,
      machinery: [],
      rawMaterials: [],
      workshopSquareMeters: 0,
      monthlyRent: 0,
      staffing: [],
      preOperationalCosts: 0,
      workingCapitalBuffer: 0,
      ownerEquityAmount: 0,
      loanAmount: 0,
      loanInterestRateAnnual: 0,
      loanTenureMonths: 0,
      monthlyOverheads: {
        rent: 0,
        electricity: 0,
        water: 0,
        transport: 0,
        marketing: 0,
        stationeryMisc: 0,
      },
    ...initialSpecs,
    ...(initialSpecs && isAdmin && !initialIsInstitutional
      ? {
          candidateName: "",
          admissionNumber: "",
          institutionName: "",
          supervisorName: "",
          county: cleanInitialText(initialSpecs.county),
          townOrMarket: cleanInitialText(initialSpecs.townOrMarket),
          streetOrBuilding: cleanInitialText(initialSpecs.streetOrBuilding),
          postalAddress: cleanInitialText(initialSpecs.postalAddress),
          phone: cleanInitialText(initialSpecs.phone),
          email: cleanInitialText(initialSpecs.email),
        }
      : {}),
  }));

  const draftStorageKey = `bp_draft_specs:${workspaceId}`;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(draftStorageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<BusinessPlanSpecs>;
          if (parsed && typeof parsed === "object" && parsed.businessName) {
            setSpecs((prev) => ({
              ...prev,
              ...parsed,
              ...(isAdmin && !parsed.isInstitutional
                ? {
                    candidateName: "",
                    admissionNumber: "",
                    institutionName: "",
                    supervisorName: "",
                    county: cleanInitialText(parsed.county),
                    townOrMarket: cleanInitialText(parsed.townOrMarket),
                    streetOrBuilding: cleanInitialText(parsed.streetOrBuilding),
                    postalAddress: cleanInitialText(parsed.postalAddress),
                    phone: cleanInitialText(parsed.phone),
                    email: cleanInitialText(parsed.email),
                  }
                : {}),
            }));
          }
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [draftStorageKey, isAdmin]);

  useEffect(() => {
    try {
      if (specs.businessName || specs.dedicationText || specs.acknowledgementsText) {
        window.localStorage.setItem(draftStorageKey, JSON.stringify(specs));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [draftStorageKey, specs]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isReviewing, startReviewTransition] = useTransition();
  const [generationStep, setGenerationStep] = useState<string>("");
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isCorrectingLocation, setIsCorrectingLocation] = useState(false);
  const [locationCorrectionMessage, setLocationCorrectionMessage] = useState<string | null>(null);
  const [documentReviewError, setDocumentReviewError] = useState<string | null>(null);
  const [documentReview, setDocumentReview] = useState<WholeDocumentReview | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RequiredField, string>>>({});
  const [generationSuccess, setGenerationSuccess] = useState<{
    businessName: string;
    sectionsCount: number;
    preservedSectionsCount: number;
    researchSources: Array<{ title: string; url: string }>;
    factReviewWarning: boolean;
  } | null>(null);

  const modelGuidance = getBusinessPlanModelGuidance(resolveBusinessPlanModel(specs));
  const isInstitutional = specs.isInstitutional === true;
  const isConsultancy = resolveBusinessPlanModel(specs) === "consultancy";
  const isCustomModel = resolveBusinessPlanModel(specs) === "custom";
  const locationRationaleCorrection = getConsultancyLocationRationaleCorrection(specs);

  // Kept out of the report flow until the financial model is reconciled to the supplied template.
  const financials = useMemo(() => computeBusinessPlanFinancials(specs), [specs]);

  const [selectedVentureId, setSelectedVentureId] = useState<string>("fortified_flours_and_porridges");
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>("ALL");
  const [selectedCapitalFilter, setSelectedCapitalFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredVentures = useMemo(() => {
    return NUTRITION_VENTURES.filter((v) => {
      if (v.defaultSpecs.adminOnly) return false;
      if (selectedGroupFilter !== "ALL" && v.group !== selectedGroupFilter) return false;
      if (selectedCapitalFilter !== "ALL" && v.capitalTier !== selectedCapitalFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          v.title.toLowerCase().includes(q) ||
          v.summary.toLowerCase().includes(q) ||
          v.tagline.toLowerCase().includes(q) ||
          v.groupName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedGroupFilter, selectedCapitalFilter, searchQuery]);

  const loadVenturePreset = (ventureId: string) => {
    setSelectedVentureId(ventureId);
    const venture = NUTRITION_VENTURES.find((v) => v.id === ventureId);
    if (!venture) return;
    const preset = venture.defaultSpecs;

    setSpecs((prev) => ({
      ...prev,
      businessModel: preset.businessModel || venture.archetype,
      businessName: preset.businessName || prev.businessName,
      tagline: preset.tagline || prev.tagline,
      industrySector: preset.industrySector || prev.industrySector,
      formOfOwnership: (preset.formOfOwnership as "Sole Proprietorship") || prev.formOfOwnership,
      registrationType: preset.registrationType || prev.registrationType,
      ownerQualifications: preset.ownerQualifications || prev.ownerQualifications || "Diploma in Human Nutrition & Dietetics, KNDI Registered",
      county: preset.county || prev.county,
      townOrMarket: preset.townOrMarket || prev.townOrMarket,
      streetOrBuilding: preset.streetOrBuilding || prev.streetOrBuilding,
      locationRationale: preset.locationRationale || prev.locationRationale,
      research: preset.research || prev.research,
      primaryProduct: preset.primaryProduct || prev.primaryProduct,
      productDescription: preset.productDescription || prev.productDescription,
      productPackaging: preset.productPackaging || prev.productPackaging,
      unitSellingPrice: preset.unitSellingPrice || prev.unitSellingPrice,
      unitCostOfProduction: preset.unitCostOfProduction || prev.unitCostOfProduction,
      monthlyProductionUnitsYear1:
        preset.monthlyProductionUnitsYear1 || prev.monthlyProductionUnitsYear1,
      annualGrowthRateYear2: preset.annualGrowthRateYear2 ?? prev.annualGrowthRateYear2,
      annualGrowthRateYear3: preset.annualGrowthRateYear3 ?? prev.annualGrowthRateYear3,
      targetCustomersDescription:
        preset.targetCustomersDescription || prev.targetCustomersDescription,
      totalMarketPopulation: preset.totalMarketPopulation || prev.totalMarketPopulation,
      projectedMarketSharePercentage:
        preset.projectedMarketSharePercentage ?? prev.projectedMarketSharePercentage,
      competitors: preset.competitors || prev.competitors,
      marketingPromotionBudgetMonthly:
        preset.marketingPromotionBudgetMonthly || prev.marketingPromotionBudgetMonthly,
      machinery: preset.machinery || prev.machinery,
      rawMaterials: preset.rawMaterials || prev.rawMaterials,
      workshopSquareMeters: preset.workshopSquareMeters || prev.workshopSquareMeters,
      monthlyRent: preset.monthlyRent || prev.monthlyRent,
      staffing: preset.staffing || prev.staffing,
      preOperationalCosts: preset.preOperationalCosts || prev.preOperationalCosts,
      workingCapitalBuffer: preset.workingCapitalBuffer || prev.workingCapitalBuffer,
      ownerEquityAmount: preset.ownerEquityAmount || prev.ownerEquityAmount,
      loanAmount: preset.loanAmount || prev.loanAmount,
      loanInterestRateAnnual: preset.loanInterestRateAnnual ?? prev.loanInterestRateAnnual,
      loanTenureMonths: preset.loanTenureMonths || prev.loanTenureMonths,
      monthlyOverheads: preset.monthlyOverheads || prev.monthlyOverheads,
    }));
  };

  const loadPreset = (presetKey: string) => {
    if (presetKey === "milling") return loadVenturePreset("fortified_flours_and_porridges");
    if (presetKey === "consultancy") return loadVenturePreset("private_nutrition_practice");
    if (presetKey === "beverages") return loadVenturePreset("fruit_vegetable_processing");
    if (presetKey === "retail") return loadVenturePreset("specialty_health_food_store");
    loadVenturePreset(presetKey);
  };

  const addEquipment = () => setSpecs((prev) => ({
    ...prev,
    machinery: [...prev.machinery, { item: "", quantity: 1, unitCost: 0, supplier: "" }],
  }));
  const addStaff = () => setSpecs((prev) => ({
    ...prev,
    staffing: [...prev.staffing, { position: "", count: 1, monthlySalary: 0, duties: "", qualifications: "" }],
  }));
  const addRawMaterial = () => setSpecs((prev) => ({
    ...prev,
    rawMaterials: [...prev.rawMaterials, { material: "", monthlyQuantity: "", monthlyCost: 0, supplier: "" }],
  }));
  const addCompetitor = () => setSpecs((prev) => ({
    ...prev,
    competitors: [...prev.competitors, { name: "", location: "", priceLevel: "", strengths: "", weaknesses: "" }],
  }));

  const [rebuildConfirmOpen, setRebuildConfirmOpen] = useState(false);

  const handleSaveDetails = async (replaceExisting = false) => {
    setGenerationError(null);
    setGenerationSuccess(null);
    setDocumentReview(null);
    setDocumentReviewError(null);

    const missing = REQUIRED_FIELDS.filter(({ key }) => {
      if (isInstitutional && (key === "candidateName" || key === "admissionNumber")) {
        return false;
      }
      if (
        isAdmin &&
        !isInstitutional &&
        (key === "candidateName" ||
          key === "admissionNumber" ||
          key === "institutionName" ||
          key === "county" ||
          key === "townOrMarket")
      ) {
        return false;
      }
      return !String(specs[key] ?? "").trim();
    });
    if (missing.length > 0) {
      const errors = Object.fromEntries(
        missing.map(({ key, label }) => [key, `Enter ${label.toLowerCase()}.`])
      ) as Partial<Record<RequiredField, string>>;
      setFieldErrors(errors);
      setActiveTab(missing[0].tab);
      setGenerationError("Complete the highlighted required fields.");
      setGenerationStep("");
      window.requestAnimationFrame(() => document.getElementById(missing[0].key)?.focus());
      return;
    }
    setFieldErrors({});
    setGenerationStep("Researching market and building sections…");
    setIsGenerating(true);

    try {
      const formData = new FormData();
      formData.append("workspaceId", workspaceId);
      formData.append("specs", JSON.stringify(specs));
      formData.append("aiProvider", aiProvider);
      if (replaceExisting) formData.append("replaceExisting", "true");

      const res = await buildCompleteBusinessPlanAction(formData);

      if (!res.success) {
        setGenerationError(res.error);
        const missingField = REQUIRED_FIELDS.find(({ label }) =>
          res.error.toLowerCase().startsWith(label.toLowerCase())
        );
        if (missingField) {
          setFieldErrors({ [missingField.key]: `Enter ${missingField.label.toLowerCase()}.` });
          setActiveTab(missingField.tab);
          window.requestAnimationFrame(() => document.getElementById(missingField.key)?.focus());
        }
        setGenerationStep("");
        return;
      }

      setGenerationSuccess({
        businessName: res.businessName,
        sectionsCount: res.totalSections,
        preservedSectionsCount: res.preservedSections,
        researchSources: res.researchSources,
        factReviewWarning: res.factReviewWarning,
      });
      try {
        window.localStorage.removeItem(draftStorageKey);
      } catch {
        // ignore
      }
      setGenerationStep("");
      if (onPlanGenerated) {
        onPlanGenerated();
      }
      router.refresh();
    } catch (err) {
      // This branch should only fire for true network/infrastructure failures,
      // not for business-logic errors (those are returned as { success: false }).
      setGenerationError(
        err instanceof Error
          ? err.message
          : "Could not finish the business plan draft. Completed sections stay saved."
      );
      setGenerationStep("");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReviewWholeDocument = () => {
    setDocumentReview(null);
    setDocumentReviewError(null);
    startReviewTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("workspaceId", workspaceId);
        formData.append("aiProvider", aiProvider);
        const result = await reviewBusinessPlanDocumentAction(formData);
        setDocumentReview(result);
      } catch (error) {
        setDocumentReviewError(
          error instanceof Error ? error.message : "Could not review the full business plan."
        );
      }
    });
  };

  const formatKES = (n: number) => Math.round(n).toLocaleString("en-KE");

  return (
    <>
      {/* Trigger Button or Default Trigger */}
      {triggerButton ? (
        <div onClick={() => setIsOpen(true)}>{triggerButton}</div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          <span>{isInstitutional ? "Build Institutional Plan" : "Build Business Plan"}</span>
        </button>
      )}

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-4xl w-full my-auto flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Two-Tone Accent Stripe */}
            <div className="h-1 flex w-full">
              <div className="w-[60%] bg-blue-700" />
              <div className="w-[40%] bg-amber-500" />
            </div>

            {/* Modal Header */}
            <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4 shrink-0">
              <div className="flex min-w-0 items-center gap-3">
                <div className="p-2 rounded-lg bg-[#092B68] text-white">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 leading-tight">
                    {isInstitutional ? "Build Institutional Plan" : "Build Business Plan"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isInstitutional ? "Evaluate course viability for internal approval." : "Research sources and build an editable draft."}
                  </p>
                </div>
              </div>
              <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:gap-3">
                <label className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-600">
                  <span>AI provider</span>
                  <select
                    value={aiProvider}
                    onChange={(event) => setAIProvider(event.target.value as "gemini" | "groq")}
                    disabled={isGenerating}
                    className="min-w-0 max-w-[11rem] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    <option value="groq">Groq (Recommended · Fast)</option>
                    <option value="gemini">Gemini</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Close business plan builder"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Tab Navigation Ribbon */}
            <div className="grid grid-cols-2 gap-1 px-2 py-2 bg-slate-50 border-b border-slate-200 text-xs shrink-0 sm:flex sm:items-center sm:px-6">
              <button
                type="button"
                onClick={() => setActiveTab("presets")}
                className={`flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-center leading-tight font-medium transition-colors cursor-pointer sm:min-h-0 sm:w-auto sm:px-3 sm:py-1.5 ${
                  activeTab === "presets"
                    ? "bg-indigo-600 text-white font-semibold shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>1-Click Presets</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("identity")}
                className={`flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-center leading-tight font-medium transition-colors cursor-pointer sm:min-h-0 sm:w-auto sm:px-3 sm:py-1.5 ${
                  activeTab === "identity"
                    ? "bg-indigo-600 text-white font-semibold shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Enterprise & Location</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("products")}
                className={`flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-center leading-tight font-medium transition-colors cursor-pointer sm:min-h-0 sm:w-auto sm:px-3 sm:py-1.5 ${
                  activeTab === "products"
                    ? "bg-indigo-600 text-white font-semibold shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                <span>Product & Pricing</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("operations")}
                className={`flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-center leading-tight font-medium transition-colors cursor-pointer sm:min-h-0 sm:w-auto sm:px-3 sm:py-1.5 ${
                  activeTab === "operations"
                    ? "bg-indigo-600 text-white font-semibold shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>{isConsultancy ? "Practice & Staff" : isCustomModel ? "Operations & Staff" : "Equipment & Staff"}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("financials")}
                className={`flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-center leading-tight font-medium transition-colors cursor-pointer sm:min-h-0 sm:w-auto sm:px-3 sm:py-1.5 ${
                  activeTab === "financials"
                    ? "bg-indigo-600 text-white font-semibold shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <DollarSign className="h-3.5 w-3.5" />
                <span>Financing & Overheads</span>
              </button>
            </div>

            {/* Modal Body / Tab Contents */}
            <div className="min-w-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto p-3 sm:space-y-6 sm:p-6">
              {/* TAB 1: 1-CLICK PRESETS */}
              {activeTab === "presets" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-slate-200 border-l-4 border-l-[#092B68] bg-white shadow-2xs">
                    <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#092B68]">
                      Curated TVET Commercial Enterprises
                    </span>
                    <h4 className="text-sm font-semibold text-slate-900 mt-1">
                      Select an approved curriculum preset or customize your own venture
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Presets are editable planning examples. Verify local facts, prices, suppliers, and requirements before using them.
                    </p>
                  </div>

                  {/* Search & Filter Controls */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                      {/* Search Bar */}
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search 35 ventures by product, sector, or keyword..."
                          className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-600 text-slate-800 placeholder:text-slate-400"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-600"
                          >
                            ×
                          </button>
                        )}
                      </div>

                      {/* Capital Tier Filters */}
                      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80 text-[11px]">
                        {(["ALL", "Low", "Medium", "High"] as const).map((tier) => (
                          <button
                            key={tier}
                            type="button"
                            onClick={() => setSelectedCapitalFilter(tier)}
                            className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                              selectedCapitalFilter === tier
                                ? "bg-white text-indigo-600 shadow-2xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {tier === "ALL" ? "All Capital" : `${tier}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Group Filter Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 pb-1 text-[11px]">
                      {[
                        { key: "ALL", label: "All 35 Areas" },
                        { key: "A", label: "A. Clinical (1-7)" },
                        { key: "B", label: "B. Processing (8-17)" },
                        { key: "C", label: "C. Catering (18-21)" },
                        { key: "D", label: "D. Agribusiness (22-25)" },
                        { key: "E", label: "E. Retail (26-27)" },
                        { key: "F", label: "F. Community & Culinary Ed (28-31)" },
                        { key: "G", label: "G. Consultancy (32-34)" },
                        { key: "H", label: "H. Therapeutic Feeds (35)" },
                      ].map((grp) => (
                        <button
                          key={grp.key}
                          type="button"
                          onClick={() => setSelectedGroupFilter(grp.key)}
                          className={`px-2.5 py-1 rounded-lg whitespace-nowrap font-medium transition-all cursor-pointer border ${
                            selectedGroupFilter === grp.key
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs font-semibold"
                              : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          {grp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 35 Venture Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[460px] overflow-y-auto pr-1">
                    {filteredVentures.map((v) => {
                      const isSelected = selectedVentureId === v.id || specs.businessName === v.defaultSpecs.businessName;
                      return (
                        <div
                          key={v.id}
                          onClick={() => loadVenturePreset(v.id)}
                          className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? "border-indigo-600 bg-white shadow-xs ring-1 ring-indigo-600"
                              : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-white"
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="inline-flex items-center justify-center h-5 px-1.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-700">
                                #{v.number}
                              </span>
                              <div className="flex items-center gap-1">
                                <span
                                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                    v.capitalTier === "Low"
                                      ? "bg-emerald-700 text-white border border-emerald-700"
                                      : v.capitalTier === "Medium"
                                      ? "bg-[#b45309] text-white border border-[#b45309]"
                                      : "bg-[#092B68] text-white border border-[#092B68]"
                                  }`}
                                >
                                  {v.capitalTier} Capital
                                </span>
                              </div>
                            </div>

                            <h5 className="bp-project-title text-xs leading-tight" title={v.title}>
                              {formatBriefTitle(v.title)}
                            </h5>
                            <p className="text-[11px] text-slate-500 truncate">
                              {v.defaultSpecs.primaryProduct || v.tagline}
                            </p>
                          </div>

                          <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <span className="font-mono text-slate-500">
                              KES {Math.round(v.estimatedCapitalKES.min / 1000)}k–{Math.round(v.estimatedCapitalKES.max / 1000)}k
                            </span>
                            <span className={`font-semibold flex items-center gap-1 ${isSelected ? "text-indigo-600" : "text-slate-600 hover:text-indigo-600"}`}>
                              {isSelected ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  <span>Selected</span>
                                </>
                              ) : (
                                <span>Select →</span>
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Summary of Active Specifications */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-700">
                        Active Selected Enterprise:{" "}
                        <span className="bp-project-title">{specs.businessName ? formatBriefTitle(specs.businessName) : ""}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("identity")}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                      >
                        <span>Customize details</span>
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <span className="text-[10px] text-slate-500 block">Location</span>
                        <span className="font-semibold text-slate-800">
                          {specs.townOrMarket}, {specs.county}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <span className="text-[10px] text-slate-500 block">Ownership</span>
                        <span className="font-semibold text-slate-800">{specs.formOfOwnership}</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <span className="text-[10px] text-slate-500 block">Primary Offering</span>
                        <span className="font-semibold text-slate-800 truncate block">
                          {specs.primaryProduct}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                        <span className="text-[10px] text-slate-500 block">Unit RRP</span>
                        <span className="font-semibold text-indigo-600">
                          KES {formatKES(specs.unitSellingPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ENTERPRISE & LOCATION */}
              {activeTab === "identity" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Business Name *
                      </label>
                      <input
                        type="text"
                        id="businessName"
                        value={specs.businessName}
                        onChange={(e) => {
                          setSpecs({ ...specs, businessName: e.target.value });
                          setFieldErrors((previous) => ({ ...previous, businessName: undefined }));
                        }}
                        aria-invalid={!!fieldErrors.businessName}
                        aria-describedby={fieldErrors.businessName ? "businessName-error" : undefined}
                        className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 ${fieldErrors.businessName ? "border-rose-500" : "border-slate-300"}`}
                        placeholder="e.g. NutriGrain Mills"
                      />
                      {fieldErrors.businessName && <p id="businessName-error" className="mt-1 text-xs text-rose-700">{fieldErrors.businessName}</p>}
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Tagline / Brand Slogan
                      </label>
                      <input
                        type="text"
                        value={specs.tagline}
                        onChange={(e) => setSpecs({ ...specs, tagline: e.target.value })}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. Wholesome Nutrition for Families"
                      />
                    </div>
                  </div>

                  <div className={`grid grid-cols-1 ${isInstitutional || isAdmin ? "sm:grid-cols-1" : "sm:grid-cols-3"} gap-4`}>
                    {([
                      ["candidateName", "Candidate name", specs.candidateName],
                      ["admissionNumber", "Admission number", specs.admissionNumber],
                      ["course", "Course", specs.course],
                    ] as const)
                      .filter(
                        ([field]) =>
                          !(
                            (isInstitutional || isAdmin) &&
                            (field === "candidateName" || field === "admissionNumber")
                          )
                      )
                      .map(([field, label, value]) => (
                      <div key={field}>
                        <label htmlFor={field} className="text-xs font-medium text-slate-700 block mb-1">{label} *</label>
                        <input
                          type="text"
                          id={field}
                          value={value}
                          onChange={(e) => {
                            setSpecs({ ...specs, [field]: e.target.value });
                            setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
                          }}
                          aria-invalid={!!fieldErrors[field]}
                          aria-describedby={fieldErrors[field] ? `${field}-error` : undefined}
                          className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 ${fieldErrors[field] ? "border-rose-500" : "border-slate-300"}`}
                        />
                        {fieldErrors[field] && <p id={`${field}-error`} className="mt-1 text-xs text-rose-700">{fieldErrors[field]}</p>}
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <label htmlFor="locationRationale" className="text-xs font-medium text-slate-700">
                        Why this location?
                      </label>
                      {locationRationaleCorrection && (
                        <button
                          type="button"
                          onClick={() => setSpecs((previous) => ({ ...previous, locationRationale: locationRationaleCorrection }))}
                          className="text-xs font-semibold text-indigo-700 hover:text-indigo-800"
                        >
                          Apply location correction
                        </button>
                      )}
                    </div>
                    <textarea
                      id="locationRationale"
                      rows={2}
                      value={specs.locationRationale || ""}
                      onChange={(event) => setSpecs((previous) => ({ ...previous, locationRationale: event.target.value }))}
                      className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 ${locationRationaleCorrection ? "border-rose-700 bg-white ring-1 ring-rose-700" : "border-slate-300"}`}
                      placeholder="Describe local access and site features you have confirmed."
                    />
                    {locationRationaleCorrection && (
                      <p className="mt-1 text-xs text-rose-700">
                        This rationale names a distant town as nearby. Apply the correction, then verify site details locally.
                      </p>
                    )}
                  </div>

                  {(!isAdmin || isInstitutional) && (
                    <div>
                      <label htmlFor="institutionName" className="text-xs font-medium text-slate-700 block mb-1">
                        Training Institution *
                      </label>
                      <input
                        type="text"
                        id="institutionName"
                        value={specs.institutionName}
                        onChange={(e) => {
                          setSpecs({ ...specs, institutionName: e.target.value });
                          setFieldErrors((previous) => ({ ...previous, institutionName: undefined }));
                        }}
                        required
                        aria-invalid={!!fieldErrors.institutionName}
                        aria-describedby={fieldErrors.institutionName ? "institutionName-error" : undefined}
                        className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 ${fieldErrors.institutionName ? "border-rose-500" : "border-slate-300"}`}
                        placeholder="Enter your institution name"
                      />
                      {fieldErrors.institutionName && <p id="institutionName-error" className="mt-1 text-xs text-rose-700">{fieldErrors.institutionName}</p>}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Form of Ownership
                      </label>
                      <select
                        value={specs.formOfOwnership}
                        onChange={(e) =>
                          setSpecs({
                            ...specs,
                            formOfOwnership: e.target.value as "Sole Proprietorship",
                          })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                      >
                        <option value="Sole Proprietorship">Sole Proprietorship</option>
                        <option value="Partnership">Partnership</option>
                        <option value="Private Limited Company">Private Limited Company</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Industry Sector
                      </label>
                      <input
                        type="text"
                        id="industrySector"
                        value={specs.industrySector}
                        onChange={(e) => {
                          setSpecs({ ...specs, industrySector: e.target.value });
                          setFieldErrors((previous) => ({ ...previous, industrySector: undefined }));
                        }}
                        aria-invalid={!!fieldErrors.industrySector}
                        aria-describedby={fieldErrors.industrySector ? "industrySector-error" : undefined}
                        className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 ${fieldErrors.industrySector ? "border-rose-500" : "border-slate-300"}`}
                        placeholder="e.g. Agro-processing & Food Manufacturing"
                      />
                      {fieldErrors.industrySector && <p id="industrySector-error" className="mt-1 text-xs text-rose-700">{fieldErrors.industrySector}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="county" className="text-xs font-medium text-slate-700 block mb-1">
                        County {!(isAdmin && !isInstitutional) && "*"}
                      </label>
                      <input
                        type="text"
                        id="county"
                        value={specs.county}
                        onChange={(e) => {
                          setSpecs({ ...specs, county: e.target.value });
                          setFieldErrors((previous) => ({ ...previous, county: undefined }));
                        }}
                        aria-invalid={!!fieldErrors.county}
                        aria-describedby={fieldErrors.county ? "county-error" : undefined}
                        className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 ${fieldErrors.county ? "border-rose-500" : "border-slate-300"}`}
                        placeholder={isAdmin && !isInstitutional ? "Buyer sets on purchase" : "e.g. Kitui"}
                      />
                      {fieldErrors.county && <p id="county-error" className="mt-1 text-xs text-rose-700">{fieldErrors.county}</p>}
                    </div>
                    <div>
                      <label htmlFor="townOrMarket" className="text-xs font-medium text-slate-700 block mb-1">
                        Town / Market Center {!(isAdmin && !isInstitutional) && "*"}
                      </label>
                      <input
                        type="text"
                        id="townOrMarket"
                        value={specs.townOrMarket}
                        onChange={(e) => {
                          setSpecs({ ...specs, townOrMarket: e.target.value });
                          setFieldErrors((previous) => ({ ...previous, townOrMarket: undefined }));
                        }}
                        aria-invalid={!!fieldErrors.townOrMarket}
                        aria-describedby={fieldErrors.townOrMarket ? "townOrMarket-error" : undefined}
                        className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 ${fieldErrors.townOrMarket ? "border-rose-500" : "border-slate-300"}`}
                        placeholder={isAdmin && !isInstitutional ? "Buyer sets on purchase" : "e.g. Kitui Town"}
                      />
                      {fieldErrors.townOrMarket && <p id="townOrMarket-error" className="mt-1 text-xs text-rose-700">{fieldErrors.townOrMarket}</p>}
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Premises / Street Address
                      </label>
                      <input
                        type="text"
                        value={specs.streetOrBuilding}
                        onChange={(e) => setSpecs({ ...specs, streetOrBuilding: e.target.value })}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. Kaveta Road, Commercial Plot 12"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Postal Address
                      </label>
                      <input
                        type="text"
                        value={specs.postalAddress}
                        onChange={(e) => setSpecs({ ...specs, postalAddress: e.target.value })}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. P.O. Box 240-90200"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Contact Phone
                      </label>
                      <input
                        type="text"
                        value={specs.phone}
                        onChange={(e) => setSpecs({ ...specs, phone: e.target.value })}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. +254 712 345 678"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Contact Email
                      </label>
                      <input
                        type="email"
                        value={specs.email}
                        onChange={(e) => setSpecs({ ...specs, email: e.target.value })}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. info@business.co.ke"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">
                      Promoter / Owner Academic Qualifications
                    </label>
                    <textarea
                      rows={2}
                      value={specs.ownerQualifications}
                      onChange={(e) => setSpecs({ ...specs, ownerQualifications: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="e.g. Diploma in Human Nutrition and Dietetics with expertise in food processing and KEBS compliance."
                    />
                  </div>

                  {!isInstitutional && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-1">
                          Dedication
                        </label>
                        <textarea
                          rows={4}
                          value={specs.dedicationText || ""}
                          onChange={(e) => setSpecs({ ...specs, dedicationText: e.target.value })}
                          className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          placeholder="Write a short personal dedication."
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-1">
                          Acknowledgements
                        </label>
                        <textarea
                          rows={4}
                          value={specs.acknowledgementsText || ""}
                          onChange={(e) => setSpecs({ ...specs, acknowledgementsText: e.target.value })}
                          className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          placeholder="Thank the people and institutions that supported your project."
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PRODUCTS & PRICING */}
              {activeTab === "products" && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="primaryProduct" className="text-xs font-medium text-slate-700 block mb-1">
                      Primary Product / Service Name *
                    </label>
                    <input
                      type="text"
                      id="primaryProduct"
                      value={specs.primaryProduct}
                      onChange={(e) => {
                        setSpecs({ ...specs, primaryProduct: e.target.value });
                        setFieldErrors((previous) => ({ ...previous, primaryProduct: undefined }));
                      }}
                      aria-invalid={!!fieldErrors.primaryProduct}
                      aria-describedby={fieldErrors.primaryProduct ? "primaryProduct-error" : undefined}
                      className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 ${fieldErrors.primaryProduct ? "border-rose-500" : "border-slate-300"}`}
                      placeholder="e.g. Fortified Composite Porridge Flour"
                    />
                    {fieldErrors.primaryProduct && <p id="primaryProduct-error" className="mt-1 text-xs text-rose-700">{fieldErrors.primaryProduct}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">
                      Detailed Product Specifications & Formulation
                    </label>
                    <textarea
                      rows={2}
                      value={specs.productDescription}
                      onChange={(e) => setSpecs({ ...specs, productDescription: e.target.value })}
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      placeholder="Describe ingredients, nutritional value, and processing method."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        {isCustomModel ? "Delivery Format / Packaging" : "Packaging Format"}
                      </label>
                      <input
                        type="text"
                        value={specs.productPackaging}
                        onChange={(e) => setSpecs({ ...specs, productPackaging: e.target.value })}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder={isCustomModel ? "How the product or service reaches customers" : "Describe the packaging or service format"}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Target Market Population
                      </label>
                      <input
                        type="text"
                        value={specs.totalMarketPopulation}
                        onChange={(e) => setSpecs({ ...specs, totalMarketPopulation: e.target.value })}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. 60,000 residents in town center"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">Target customers</label>
                      <textarea rows={2} value={specs.targetCustomersDescription} onChange={(e) => setSpecs({ ...specs, targetCustomersDescription: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" placeholder="Describe the customer groups you have identified." />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">Year 1 market share estimate (%)</label>
                      <input type="number" min="0" max="100" value={specs.projectedMarketSharePercentage} onChange={(e) => setSpecs({ ...specs, projectedMarketSharePercentage: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        {isConsultancy ? "Fee per Consultation (KES) *" : isCustomModel ? "Price per Unit / Service (KES) *" : "Unit Selling Price (KES) *"}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={specs.unitSellingPrice}
                        onChange={(e) =>
                          setSpecs({ ...specs, unitSellingPrice: Number(e.target.value) || 0 })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        {isConsultancy ? "Variable Cost per Consultation (KES) *" : isCustomModel ? "Variable Cost per Unit / Service (KES) *" : "Unit Cost of Production (KES) *"}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={specs.unitCostOfProduction}
                        onChange={(e) =>
                          setSpecs({ ...specs, unitCostOfProduction: Number(e.target.value) || 0 })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        {isConsultancy ? "Consultations per Month *" : isCustomModel ? "Monthly Sales / Service Volume *" : "Monthly Production (Units) *"}
                      </label>
                      <input
                        type="number"
                        min="10"
                        value={specs.monthlyProductionUnitsYear1}
                        onChange={(e) =>
                          setSpecs({
                            ...specs,
                            monthlyProductionUnitsYear1: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>

                  {/* Pricing Margin Metric Box */}
                  <div className="p-3 bg-slate-50 border border-slate-200 border-l-4 border-l-[#092B68] rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-600">{isConsultancy ? "Contribution per Consultation: " : isCustomModel ? "Contribution per Unit / Service: " : "Gross Margin per Unit: "}</span>
                      <span className="font-semibold text-slate-900 font-mono">
                        KES {formatKES(specs.unitSellingPrice - specs.unitCostOfProduction)} (
                        {specs.unitSellingPrice > 0
                          ? Math.round(
                              ((specs.unitSellingPrice - specs.unitCostOfProduction) /
                                specs.unitSellingPrice) *
                                100
                            )
                          : 0}
                        %)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-600">{isConsultancy ? "Revenue at stated monthly capacity: " : isCustomModel ? "Revenue at planned monthly volume: " : "Sales at stated monthly output: "}</span>
                      <span className="font-semibold text-indigo-700 font-mono">
                        KES {formatKES(specs.unitSellingPrice * specs.monthlyProductionUnitsYear1 * 12)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-3 space-y-2">
                      <div>
                        <h4 className="text-xs font-semibold text-indigo-950">Independent research</h4>
                        <p className="text-[11px] text-indigo-900/80">Record your local observations before polishing.</p>
                      </div>
                      <textarea
                        rows={5}
                        value={specs.independentResearchNotes || ""}
                        onChange={(e) => setSpecs((prev) => ({ ...prev, independentResearchNotes: e.target.value }))}
                        placeholder="Summarise what you personally observed about customers, demand, competitors, pricing, suppliers, location constraints, and operating risks. Minimum 240 characters."
                        className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400"
                      />
                      <input
                        value={specs.independentSources || ""}
                        onChange={(e) => setSpecs((prev) => ({ ...prev, independentSources: e.target.value }))}
                        placeholder="Source URL or reference (add one per line)"
                        className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-800">Competitor observations</label>
                      <button type="button" onClick={addCompetitor} className="inline-flex items-center gap-1 rounded-lg border border-[#092B68] bg-[#092B68] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0c3780] cursor-pointer">
                        <Plus className="h-3 w-3" /> Add competitor
                      </button>
                    </div>
                    {specs.competitors.map((competitor, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-3">
                        <input aria-label="Competitor name" placeholder="Competitor name" value={competitor.name} onChange={(e) => setSpecs((prev) => ({ ...prev, competitors: prev.competitors.map((row, i) => i === idx ? { ...row, name: e.target.value } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                        <input aria-label="Competitor location" placeholder="Location" value={competitor.location} onChange={(e) => setSpecs((prev) => ({ ...prev, competitors: prev.competitors.map((row, i) => i === idx ? { ...row, location: e.target.value } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                        <input aria-label="Competitor observed price" placeholder="Observed price" value={competitor.priceLevel} onChange={(e) => setSpecs((prev) => ({ ...prev, competitors: prev.competitors.map((row, i) => i === idx ? { ...row, priceLevel: e.target.value } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                        <input aria-label="Competitor strengths" placeholder="Observed strengths" value={competitor.strengths} onChange={(e) => setSpecs((prev) => ({ ...prev, competitors: prev.competitors.map((row, i) => i === idx ? { ...row, strengths: e.target.value } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                        <input aria-label="Competitor weaknesses" placeholder="Observed weaknesses" value={competitor.weaknesses} onChange={(e) => setSpecs((prev) => ({ ...prev, competitors: prev.competitors.map((row, i) => i === idx ? { ...row, weaknesses: e.target.value } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs sm:col-span-2" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: MACHINERY & STAFF */}
              {activeTab === "operations" && (
                <div className="space-y-5">
                  {/* Equipment Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-800">
                        {modelGuidance.equipment} (Chapter 4.3)
                      </label>
                      <button type="button" onClick={addEquipment} className="inline-flex items-center gap-1 rounded-lg border border-[#092B68] bg-[#092B68] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0c3780] cursor-pointer">
                        <Plus className="h-3 w-3" /> Add item
                      </button>
                    </div>

                    <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                      <table className="w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2 text-left font-medium">Item Description</th>
                            <th className="px-3 py-2 text-center font-medium w-16">Qty</th>
                            <th className="px-3 py-2 text-right font-medium w-28">Unit Cost (KES)</th>
                            <th className="px-3 py-2 text-left font-medium">Supplier</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {specs.machinery.map((m, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/60">
                              <td className="px-2 py-1.5"><input aria-label="Equipment item" value={m.item} onChange={(e) => setSpecs((prev) => ({ ...prev, machinery: prev.machinery.map((row, i) => i === idx ? { ...row, item: e.target.value } : row) }))} className="w-full min-w-32 rounded border border-slate-200 px-2 py-1" /></td>
                              <td className="px-2 py-1.5"><input aria-label="Equipment quantity" type="number" min="1" value={m.quantity} onChange={(e) => setSpecs((prev) => ({ ...prev, machinery: prev.machinery.map((row, i) => i === idx ? { ...row, quantity: Number(e.target.value) || 0 } : row) }))} className="w-16 rounded border border-slate-200 px-2 py-1 text-center font-mono" /></td>
                              <td className="px-2 py-1.5"><input aria-label="Equipment unit cost in KES" type="number" min="0" value={m.unitCost} onChange={(e) => setSpecs((prev) => ({ ...prev, machinery: prev.machinery.map((row, i) => i === idx ? { ...row, unitCost: Number(e.target.value) || 0 } : row) }))} className="w-24 rounded border border-slate-200 px-2 py-1 text-right font-mono" /></td>
                              <td className="px-2 py-1.5"><input aria-label="Supplier and quote reference" value={m.supplier} onChange={(e) => setSpecs((prev) => ({ ...prev, machinery: prev.machinery.map((row, i) => i === idx ? { ...row, supplier: e.target.value } : row) }))} className="w-full min-w-32 rounded border border-slate-200 px-2 py-1" /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-800">{isConsultancy ? "Consumables and suppliers" : "Materials and suppliers"}</label>
                      <button type="button" onClick={addRawMaterial} className="inline-flex items-center gap-1 rounded-lg border border-[#092B68] bg-[#092B68] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0c3780] cursor-pointer">
                        <Plus className="h-3 w-3" /> Add material
                      </button>
                    </div>
                    {specs.rawMaterials.map((material, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-3">
                        <input aria-label="Material or operating input" placeholder={isCustomModel ? "Material or operating input" : "Material or packaging"} value={material.material} onChange={(e) => setSpecs((prev) => ({ ...prev, rawMaterials: prev.rawMaterials.map((row, i) => i === idx ? { ...row, material: e.target.value } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                        <input aria-label="Quantity per month" placeholder="Quantity per month" value={material.monthlyQuantity} onChange={(e) => setSpecs((prev) => ({ ...prev, rawMaterials: prev.rawMaterials.map((row, i) => i === idx ? { ...row, monthlyQuantity: e.target.value } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                        <input aria-label="Monthly material cost in KES" type="number" min="0" placeholder="Monthly cost (KES)" value={material.monthlyCost} onChange={(e) => setSpecs((prev) => ({ ...prev, rawMaterials: prev.rawMaterials.map((row, i) => i === idx ? { ...row, monthlyCost: Number(e.target.value) || 0 } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono" />
                        <input aria-label="Material supplier" placeholder="Supplier and quote reference" value={material.supplier} onChange={(e) => setSpecs((prev) => ({ ...prev, rawMaterials: prev.rawMaterials.map((row, i) => i === idx ? { ...row, supplier: e.target.value } : row) }))} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                      </div>
                    ))}
                  </div>

                  {/* Staffing Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-800">
                        Personnel & Payroll (Chapter 3.3 - 3.4)
                      </label>
                      <button type="button" onClick={addStaff} className="inline-flex items-center gap-1 rounded-lg border border-[#092B68] bg-[#092B68] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0c3780] cursor-pointer">
                        <Plus className="h-3 w-3" /> Add role
                      </button>
                    </div>

                    <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                      <table className="w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2 text-left font-medium">Position</th>
                            <th className="px-3 py-2 text-center font-medium w-16">Count</th>
                            <th className="px-3 py-2 text-right font-medium w-28">Monthly Pay (KES)</th>
                            <th className="px-3 py-2 text-left font-medium">Key Qualifications</th>
                            <th className="px-3 py-2 text-left font-medium">Duties</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {specs.staffing.map((s, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/60">
                              <td className="px-2 py-1.5"><input aria-label="Staff position" value={s.position} onChange={(e) => setSpecs((prev) => ({ ...prev, staffing: prev.staffing.map((row, i) => i === idx ? { ...row, position: e.target.value } : row) }))} className="w-full min-w-28 rounded border border-slate-200 px-2 py-1" /></td>
                              <td className="px-2 py-1.5"><input aria-label="Staff count" type="number" min="1" value={s.count} onChange={(e) => setSpecs((prev) => ({ ...prev, staffing: prev.staffing.map((row, i) => i === idx ? { ...row, count: Number(e.target.value) || 0 } : row) }))} className="w-14 rounded border border-slate-200 px-2 py-1 text-center font-mono" /></td>
                              <td className="px-2 py-1.5"><input aria-label="Monthly salary in KES" type="number" min="0" value={s.monthlySalary} onChange={(e) => setSpecs((prev) => ({ ...prev, staffing: prev.staffing.map((row, i) => i === idx ? { ...row, monthlySalary: Number(e.target.value) || 0 } : row) }))} className="w-24 rounded border border-slate-200 px-2 py-1 text-right font-mono" /></td>
                              <td className="px-2 py-1.5"><input aria-label="Staff qualifications" value={s.qualifications} onChange={(e) => setSpecs((prev) => ({ ...prev, staffing: prev.staffing.map((row, i) => i === idx ? { ...row, qualifications: e.target.value } : row) }))} className="w-full min-w-32 rounded border border-slate-200 px-2 py-1" /></td>
                              <td className="px-2 py-1.5"><input aria-label="Staff duties" value={s.duties} onChange={(e) => setSpecs((prev) => ({ ...prev, staffing: prev.staffing.map((row, i) => i === idx ? { ...row, duties: e.target.value } : row) }))} className="w-full min-w-32 rounded border border-slate-200 px-2 py-1" /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: FINANCING & OVERHEADS */}
              {activeTab === "financials" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Monthly Premises Rent (KES)
                      </label>
                      <input
                        type="number"
                        value={specs.monthlyRent}
                        onChange={(e) =>
                          setSpecs({
                            ...specs,
                            monthlyRent: Number(e.target.value) || 0,
                            monthlyOverheads: {
                              ...specs.monthlyOverheads,
                              rent: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Pre-Operational Costs (Licenses, Setup KES)
                      </label>
                      <input
                        type="number"
                        value={specs.preOperationalCosts}
                        onChange={(e) =>
                          setSpecs({ ...specs, preOperationalCosts: Number(e.target.value) || 0 })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">Owner Equity (KES)</label>
                      <input type="number" min="0" value={specs.ownerEquityAmount} onChange={(e) => setSpecs({ ...specs, ownerEquityAmount: Number(e.target.value) || 0 })} className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">Requested Loan (KES)</label>
                      <input type="number" min="0" value={specs.loanAmount} onChange={(e) => setSpecs({ ...specs, loanAmount: Number(e.target.value) || 0 })} className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">Working Capital (KES)</label>
                      <input type="number" min="0" value={specs.workingCapitalBuffer} onChange={(e) => setSpecs({ ...specs, workingCapitalBuffer: Number(e.target.value) || 0 })} className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Monthly Electricity (KES)
                      </label>
                      <input
                        type="number"
                        value={specs.monthlyOverheads.electricity}
                        onChange={(e) =>
                          setSpecs({
                            ...specs,
                            monthlyOverheads: {
                              ...specs.monthlyOverheads,
                              electricity: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Monthly Water (KES)
                      </label>
                      <input
                        type="number"
                        value={specs.monthlyOverheads.water}
                        onChange={(e) =>
                          setSpecs({
                            ...specs,
                            monthlyOverheads: {
                              ...specs.monthlyOverheads,
                              water: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Monthly Transport / Fuel (KES)
                      </label>
                      <input
                        type="number"
                        value={specs.monthlyOverheads.transport}
                        onChange={(e) =>
                          setSpecs({
                            ...specs,
                            monthlyOverheads: {
                              ...specs.monthlyOverheads,
                              transport: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">Year 2 sales growth assumption (%)</label>
                      <input type="number" min="-100" step="0.1" value={specs.annualGrowthRateYear2 * 100} onChange={(e) => setSpecs({ ...specs, annualGrowthRateYear2: (Number(e.target.value) || 0) / 100 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">Year 3 sales growth assumption (%)</label>
                      <input type="number" min="-100" step="0.1" value={specs.annualGrowthRateYear3 * 100} onChange={(e) => setSpecs({ ...specs, annualGrowthRateYear3: (Number(e.target.value) || 0) / 100 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Commercial Loan Annual Interest Rate (%)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={specs.loanInterestRateAnnual}
                        onChange={(e) =>
                          setSpecs({
                            ...specs,
                            loanInterestRateAnnual: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">
                        Loan Tenure (Months)
                      </label>
                      <input
                        type="number"
                        value={specs.loanTenureMonths}
                        onChange={(e) =>
                          setSpecs({ ...specs, loanTenureMonths: Number(e.target.value) || 0 })
                        }
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* LIVE RECONCILED FINANCIAL PREVIEW CARD */}
              {false && (
                <div className="p-4 rounded-xl border border-slate-200 border-l-4 border-l-emerald-700 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Chapter 5 Mathematically Balanced Preview</span>
                    </span>
                    <span className="text-[10px] font-mono text-white bg-emerald-700 px-2 py-0.5 rounded">
                      Assets ≡ Liabilities + Equity
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
                      <span className="text-[10px] text-slate-500 block">Start-up Capital</span>
                      <span className="font-semibold text-slate-900 font-mono text-sm">
                        KES {formatKES(financials.totalStartupCapital)}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
                      <span className="text-[10px] text-slate-500 block">Year 1 Sales Turnover</span>
                      <span className="font-semibold text-indigo-700 font-mono text-sm">
                        KES {formatKES(financials.annualSalesYear1)}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
                      <span className="text-[10px] text-slate-500 block">Gross Margin</span>
                      <span className="font-semibold text-emerald-700 font-mono text-sm">
                        {financials.grossProfitMarginPercent}%
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
                      <span className="text-[10px] text-slate-500 block">Net Profit Year 1</span>
                      <span className="font-semibold text-slate-900 font-mono text-sm">
                        KES {formatKES(financials.netProfitYear1)}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
                      <span className="text-[10px] text-slate-500 block">Break-Even Units</span>
                      <span className="font-semibold text-amber-700 font-mono text-sm">
                        {formatKES(financials.breakEvenUnitsMonthly)}/mo
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {generationError && (
                <div className="p-3 bg-white border border-slate-200 border-l-4 border-l-rose-700 rounded-lg text-xs text-rose-800 shadow-2xs">
                  {generationError}
                  {locationRationaleCorrection && /location rationale|proximity claim/i.test(generationError) && (
                    <button
                      type="button"
                      disabled={isCorrectingLocation}
                      onClick={async () => {
                        setIsCorrectingLocation(true);
                        try {
                          const result = await correctBusinessPlanLocationClaimsAction(workspaceId);
                          setSpecs((previous) => ({ ...previous, locationRationale: locationRationaleCorrection }));
                          setLocationCorrectionMessage(
                            result.correctedSections.length
                              ? `Corrected the location claim in ${result.correctedSections.length} saved section(s) and updated the location rationale.`
                              : "Updated the location rationale. No saved section contained the unsupported proximity claim."
                          );
                          setActiveTab("identity");
                          setGenerationError(null);
                          router.refresh();
                        } catch (error) {
                          setGenerationError(error instanceof Error ? error.message : "Could not correct the saved location claim.");
                        } finally {
                          setIsCorrectingLocation(false);
                        }
                      }}
                      className="mt-2 block font-semibold text-indigo-700 hover:text-indigo-800 disabled:opacity-60"
                    >
                      {isCorrectingLocation ? "Correcting saved plan…" : "Fix the saved location claim"}
                    </button>
                  )}
                </div>
              )}

              {locationCorrectionMessage && (
                <div className="p-3 bg-white border border-slate-200 border-l-4 border-l-emerald-700 rounded-lg text-xs text-emerald-800 shadow-2xs">
                  {locationCorrectionMessage}
                </div>
              )}

              {/* Success Notification */}
              {generationSuccess && (
                <div className="p-4 bg-white border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-2 shadow-2xs">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <span>Business plan draft built</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Added {generationSuccess.sectionsCount} sections. Preserved {generationSuccess.preservedSectionsCount} existing sections.
                  </p>
                  {generationSuccess.factReviewWarning && (
                    <p className="text-[11px] text-amber-800">Some research, review, or section saves need attention. Verify the draft before submission.</p>
                  )}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-900">
                      Web sources ({generationSuccess.researchSources.length})
                    </p>
                    {generationSuccess.researchSources.length === 0 ? (
                      <p className="text-[11px] text-amber-800">No verified web sources. Confirm market details locally.</p>
                    ) : <ul className="space-y-1">
                      {generationSuccess.researchSources.slice(0, 5).map((source) => (
                        <li key={source.url}>
                          <a href={source.url} target="_blank" rel="noreferrer" className="text-[11px] text-indigo-700 underline underline-offset-2">
                            {source.title}
                          </a>
                        </li>
                      ))}
                    </ul>}
                  </div>
                  <button
                    type="button"
                    onClick={handleReviewWholeDocument}
                    disabled={isReviewing || isGenerating}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#092B68] bg-[#092B68] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0c3780] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                  >
                    {isReviewing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
                    {isReviewing ? "Reviewing whole document..." : "Review Whole Document"}
                  </button>
                  {documentReviewError && (
                    <p className="rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white p-2 text-xs text-rose-800">
                      {documentReviewError}
                    </p>
                  )}
                  {documentReview && (
                    <div className="max-h-80 space-y-3 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-semibold text-slate-900">Whole-document review</p>
                        <span className="text-[11px] text-slate-600">
                          {documentReview.chaptersReviewed} groups · {documentReview.findings.length} findings
                        </span>
                      </div>
                      {documentReview.warnings.map((warning) => (
                        <p key={warning} className="text-[11px] text-amber-800">{warning}</p>
                      ))}
                      {documentReview.findings.length === 0 ? (
                        <p className="text-xs text-slate-600">
                          {documentReview.chaptersReviewed === 0
                            ? "The whole-document review did not complete. See the provider error above."
                            : "No substantive issues found. Review cited facts and local evidence before submission."}
                        </p>
                      ) : documentReview.findings.map((finding, index) => (
                        <article key={`${finding.sectionKey}-${index}`} className="rounded-lg border border-slate-200 bg-white p-3">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900">{finding.sectionKey.replaceAll(".", " ")}</span>
                            <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              finding.severity === "high"
                                ? "bg-rose-700 text-white"
                                : finding.severity === "medium"
                                ? "bg-[#b45309] text-white"
                                : "bg-slate-700 text-white"
                            }`}>
                              {finding.severity} · {finding.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-800">{finding.issue}</p>
                          <p className="mt-1 text-xs text-slate-600">Action: {finding.recommendation}</p>
                          <BusinessPlanCorrectionChat
                            workspaceId={workspaceId}
                            sectionKey={finding.sectionKey}
                            sectionTitle={finding.sectionKey.replaceAll(".", " ")}
                            issue={finding.issue}
                            recommendation={finding.recommendation}
                            provider={aiProvider}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              router.push(`/studio/${workspaceId}/write/${finding.sectionKey}`);
                            }}
                            className="mt-2 text-[11px] font-semibold text-indigo-700 underline underline-offset-2"
                          >
                            Open section review
                          </button>
                          {finding.sourceRefs.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-2">
                              {finding.sourceRefs.map((sourceRef) => {
                                const source = documentReview.researchSources[sourceRef - 1];
                                return source ? (
                                  <a key={sourceRef} href={source.url} target="_blank" rel="noreferrer" className="text-[11px] text-indigo-700 underline underline-offset-2">
                                    [{sourceRef}] {source.title}
                                  </a>
                                ) : null;
                              })}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        router.push(`/studio/${workspaceId}/write/ch1.name`);
                      }}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      Review Draft
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col items-stretch gap-3 border-t border-slate-200 bg-slate-50/70 px-3 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <FileText className="h-3.5 w-3.5 text-slate-400" />
                <span>Review assumptions and verify local evidence.</span>
              </div>

              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={isGenerating}
                  className="col-span-2 min-h-11 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70 cursor-pointer disabled:opacity-50 sm:col-span-1 sm:min-h-0 sm:px-3.5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setRebuildConfirmOpen(true)}
                  disabled={isGenerating}
                  title="Replaces saved section text, including manual edits"
                  className="min-h-11 rounded-lg border border-slate-300 bg-white px-2 py-2 text-center text-xs font-semibold leading-tight text-amber-800 transition-colors hover:border-[#b45309] hover:bg-[#b45309] hover:text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed sm:min-h-0 sm:px-3.5"
                >
                  Rebuild Existing Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveDetails()}
                  disabled={isGenerating}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-2 py-2 text-center text-xs font-semibold leading-tight text-white shadow-xs transition-colors hover:bg-indigo-700 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed sm:min-h-0 sm:px-5"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{generationStep || "Generating 25–30 Pages..."}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{isInstitutional ? "Build Institutional Plan" : "Build Business Plan"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <NoticeModal
        open={rebuildConfirmOpen}
        onClose={() => setRebuildConfirmOpen(false)}
        mode="confirm"
        tone="warning"
        title="Rebuild every section?"
        message="This replaces saved section text, including manual edits, with the refreshed business-plan draft."
        confirmLabel="Rebuild Draft"
        cancelLabel="Cancel"
        busy={isGenerating}
        onConfirm={() => {
          setRebuildConfirmOpen(false);
          void handleSaveDetails(true);
        }}
      />
    </>
  );
}
