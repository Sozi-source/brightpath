"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  UploadCloud,
  FileText,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ArrowLeft,
  Layers,
  BookOpen,
  Wrench,
  Briefcase,
} from "lucide-react";
import type { DraftAnalysisResult, MappedSectionItem } from "@/lib/studio/drafts/draftParser";
import type { BusinessPlanModel } from "@/lib/studio/business-plan/businessPlanTypes";
import type { WorkspaceLevel, WorkspaceType } from "@/types/database";
import {
  analyzeUploadedDraftAction,
  buildRefinedWorkspaceFromDraftAction,
} from "./actions";

interface DraftUploadClientProps {
  isAdmin?: boolean;
  defaultAdmissionNumber: string;
  defaultCourse: string;
  defaultLevel: WorkspaceLevel;
  hasGroq: boolean;
  hasGemini: boolean;
}

const TEMPLATE_OPTIONS: Array<{
  value: WorkspaceType;
  label: string;
  badge: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: "business_plan",
    label: "Business Plan",
    badge: "Chapters 1–5 + Financials",
    Icon: Briefcase,
  },
  {
    value: "research_secondary",
    label: "Research Project",
    badge: "Chapters 1–5 Secondary Data",
    Icon: BookOpen,
  },
  {
    value: "trade_fabrication",
    label: "Trade Fabrication",
    badge: "Formulation & Lab Report",
    Icon: Wrench,
  },
];

const BUSINESS_MODEL_OPTIONS: Array<{ value: BusinessPlanModel | "auto"; label: string }> = [
  { value: "auto", label: "Auto-detect from draft" },
  { value: "milling", label: "Food Milling & Processing" },
  { value: "beverages", label: "Beverages & Juices" },
  { value: "food_service", label: "Food Service & Catering" },
  { value: "consultancy", label: "Nutrition Clinic / Consultancy" },
  { value: "retail", label: "Specialty Health Retail" },
  { value: "agribusiness", label: "Agribusiness & Farming" },
  { value: "education", label: "Nutrition Education & Training" },
  { value: "manufacturing", label: "General Manufacturing" },
  { value: "custom", label: "Custom Enterprise" },
];

export function DraftUploadClient({
  isAdmin = false,
  defaultAdmissionNumber,
  defaultCourse,
  defaultLevel,
  hasGroq,
  hasGemini,
}: DraftUploadClientProps) {
  const router = useRouter();
  const [isAnalyzing, startAnalyze] = useTransition();
  const [isBuilding, startBuild] = useTransition();

  // Step 1 state
  const [inputMode, setInputMode] = useState<"file" | "paste">("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [workspaceType, setWorkspaceType] = useState<WorkspaceType>("business_plan");
  const [level, setLevel] = useState<WorkspaceLevel>(defaultLevel);
  const [businessModel, setBusinessModel] = useState<BusinessPlanModel | "auto">("auto");
  const [aiProvider, setAiProvider] = useState<"groq" | "gemini">(
    hasGroq ? "groq" : hasGemini ? "gemini" : "groq"
  );
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Step 2 state (after analysis)
  const [analysis, setAnalysis] = useState<DraftAnalysisResult | null>(null);
  const [mappedSections, setMappedSections] = useState<MappedSectionItem[]>([]);
  const [title, setTitle] = useState("");
  const [problemArea, setProblemArea] = useState("");
  const [course, setCourse] = useState(defaultCourse);
  const [admissionNumber, setAdmissionNumber] = useState(defaultAdmissionNumber);
  const [privacyConsent, setPrivacyConsent] = useState(true);
  const [buildError, setBuildError] = useState<string | null>(null);

  // Business Plan specific editable fields (pre-filled from draft hints)
  const [businessName, setBusinessName] = useState("");
  const [industrySector, setIndustrySector] = useState("");
  const [primaryProduct, setPrimaryProduct] = useState("");
  const [county, setCounty] = useState(isAdmin ? "" : "Kiambu");
  const [townOrMarket, setTownOrMarket] = useState(isAdmin ? "" : "Thika");
  const [formOfOwnership, setFormOfOwnership] = useState<
    "Sole Proprietorship" | "Partnership" | "Private Limited Company"
  >("Sole Proprietorship");
  const [unitSellingPrice, setUnitSellingPrice] = useState(0);
  const [unitCostOfProduction, setUnitCostOfProduction] = useState(0);
  const [monthlyProductionUnitsYear1, setMonthlyProductionUnitsYear1] = useState(0);
  const [monthlyRent, setMonthlyRent] = useState(0);
  const [ownerEquityAmount, setOwnerEquityAmount] = useState(0);
  const [loanAmount, setLoanAmount] = useState(0);

  const chapterGroups = useMemo(() => {
    const groups: Array<{
      chapterKey: string;
      chapterTitle: string;
      items: MappedSectionItem[];
    }> = [];
    for (const sec of mappedSections) {
      let grp = groups.find((g) => g.chapterKey === sec.chapterKey);
      if (!grp) {
        grp = { chapterKey: sec.chapterKey, chapterTitle: sec.chapterTitle, items: [] };
        groups.push(grp);
      }
      grp.items.push(sec);
    }
    return groups;
  }, [mappedSections]);

  const handleAnalyze = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAnalyzeError(null);
    setBuildError(null);

    const fd = new FormData();
    fd.set("workspaceType", workspaceType);
    fd.set("level", level);
    fd.set("businessModel", businessModel);
    fd.set("aiProvider", aiProvider);

    if (inputMode === "file") {
      if (!selectedFile) {
        setAnalyzeError("Select a .docx, .txt, .md, or .pdf draft file.");
        return;
      }
      fd.set("draftFile", selectedFile);
    } else {
      if (pastedText.trim().length < 80) {
        setAnalyzeError("Paste at least a few sentences of your draft.");
        return;
      }
      fd.set("pastedText", pastedText);
    }

    startAnalyze(async () => {
      const res = await analyzeUploadedDraftAction(fd);
      if (!res.success) {
        setAnalyzeError(res.error);
        return;
      }
      const a = res.analysis;
      setAnalysis(a);
      setMappedSections(a.mappedSections);
      setTitle(a.detectedTitle);
      setProblemArea(a.detectedProblemArea);
      setBusinessName(a.businessHints.businessName || a.detectedTitle);
      setIndustrySector(a.businessHints.industrySector || "Applied Enterprise & Services");
      setPrimaryProduct(a.businessHints.primaryProduct || a.detectedTitle);
      setCounty(a.businessHints.county || (isAdmin ? "" : "Kiambu"));
      setTownOrMarket(a.businessHints.townOrMarket || (isAdmin ? "" : "Thika"));
      setFormOfOwnership(a.businessHints.formOfOwnership || "Sole Proprietorship");
      setUnitSellingPrice(a.businessHints.unitSellingPrice || 0);
      setUnitCostOfProduction(a.businessHints.unitCostOfProduction || 0);
      setMonthlyProductionUnitsYear1(a.businessHints.monthlyProductionUnitsYear1 || 0);
      setMonthlyRent(a.businessHints.monthlyRent || 0);
      setOwnerEquityAmount(a.businessHints.ownerEquityAmount || 0);
      setLoanAmount(a.businessHints.loanAmount || 0);
    });
  };

  const handleBuild = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!analysis) return;
    setBuildError(null);

    const fd = new FormData();
    fd.set("workspaceType", analysis.workspaceType);
    fd.set("level", analysis.level);
    fd.set("course", course);
    fd.set("admissionNumber", admissionNumber);
    fd.set("title", title);
    fd.set("problemArea", problemArea);
    fd.set("privacyConsent", privacyConsent ? "on" : "off");
    fd.set("aiProvider", aiProvider);
    fd.set("sourceFileName", analysis.sourceFileName);
    fd.set("unmappedText", analysis.unmappedText);
    fd.set(
      "mappedSections",
      JSON.stringify(
        mappedSections.map((s) => ({
          key: s.key,
          title: s.title,
          guidance: s.guidance,
          minWords: s.minWords,
          matchedText: s.matchedText,
        }))
      )
    );

    if (analysis.workspaceType === "business_plan") {
      fd.set(
        "businessSpecs",
        JSON.stringify({
          businessModel: analysis.businessModel,
          businessName: businessName || title,
          industrySector,
          primaryProduct: primaryProduct || businessName || title,
          productDescription: analysis.businessHints.productDescription || problemArea,
          targetCustomersDescription: analysis.businessHints.targetCustomersDescription,
          county,
          townOrMarket,
          formOfOwnership,
          unitSellingPrice: Number(unitSellingPrice) || 0,
          unitCostOfProduction: Number(unitCostOfProduction) || 0,
          monthlyProductionUnitsYear1: Number(monthlyProductionUnitsYear1) || 0,
          monthlyRent: Number(monthlyRent) || 0,
          ownerEquityAmount: Number(ownerEquityAmount) || 0,
          loanAmount: Number(loanAmount) || 0,
          dedicationText: analysis.businessHints.dedicationText || "",
          acknowledgementsText: analysis.businessHints.acknowledgementsText || "",
        })
      );
    }

    startBuild(async () => {
      const res = await buildRefinedWorkspaceFromDraftAction(fd);
      if (!res.success) {
        setBuildError(res.error);
        return;
      }
      router.push(`/studio/${res.workspaceId}`);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Studio</span>
        </Link>

        {analysis && (
          <button
            type="button"
            onClick={() => {
              setAnalysis(null);
              setBuildError(null);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Upload Another Draft
          </button>
        )}
      </div>

      {!analysis ? (
        <form onSubmit={handleAnalyze} className="bp-card overflow-hidden">
          <div className="h-1 flex w-full">
            <div className="w-[60%] bg-blue-700" />
            <div className="w-[40%] bg-amber-500" />
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-[#092B68] text-white">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 tracking-tight">
                    Upload Draft
                  </h2>
                  <p className="text-xs text-slate-500">
                    Supports Word (.docx), Text (.txt), Markdown (.md), and PDF.
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setInputMode("file")}
                  className={`rounded-md px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                    inputMode === "file"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("paste")}
                  className={`rounded-md px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                    inputMode === "paste"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Paste Text
                </button>
              </div>
            </div>

            {inputMode === "file" ? (
              <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center hover:border-[#092B68] hover:bg-slate-100/60 transition-colors cursor-pointer">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-indigo-600 shadow-2xs">
                  <FileText className="h-5 w-5" />
                </div>
                <span className="mt-3 text-sm font-semibold text-slate-900">
                  {selectedFile ? selectedFile.name : "Choose draft file"}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  {selectedFile
                    ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`
                    : ".docx, .txt, .md, .html, or .pdf (max 8 MB)"}
                </span>
                <input
                  type="file"
                  accept=".docx,.txt,.md,.markdown,.html,.htm,.rtf,.pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            ) : (
              <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                Draft Content
                <textarea
                  rows={9}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste your business plan, research proposal, or project draft here..."
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400"
                />
              </label>
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Approved KNEC Template</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TEMPLATE_OPTIONS.map(({ value, label, badge, Icon }) => {
                  const active = workspaceType === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setWorkspaceType(value)}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? "border-indigo-600 bg-white ring-1 ring-indigo-600 shadow-2xs"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900">{label}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">{badge}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                Qualification Level
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as WorkspaceLevel)}
                  className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
                >
                  <option value="diploma">Diploma</option>
                  <option value="craft">Certificate / Craft</option>
                </select>
              </label>

              {workspaceType === "business_plan" && (
                <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                  Business Model
                  <select
                    value={businessModel}
                    onChange={(e) => setBusinessModel(e.target.value as BusinessPlanModel | "auto")}
                    className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
                  >
                    {BUSINESS_MODEL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {(hasGroq || hasGemini) && (
                <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                  Refinement Engine
                  <select
                    value={aiProvider}
                    onChange={(e) => setAiProvider(e.target.value as "groq" | "gemini")}
                    className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
                  >
                    {hasGroq && <option value="groq">Groq + Deterministic KNEC</option>}
                    {hasGemini && <option value="gemini">Gemini + Deterministic KNEC</option>}
                  </select>
                </label>
              )}
            </div>

            {analyzeError && (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white px-3 py-2.5 text-xs font-medium text-rose-800 shadow-2xs">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" />
                <span>{analyzeError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <Link
                href="/studio"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 bp-btn-primary px-5 py-2 text-xs shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing Draft...</span>
                  </>
                ) : (
                  <>
                    <Layers className="h-4 w-4" />
                    <span>Map to KNEC Template</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleBuild} className="space-y-4">
          {/* Stat Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
              <div className="h-1 bg-indigo-500" />
              <div className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Extracted Words
                  </div>
                  <div className="mt-1 text-2xl font-semibold tracking-tight text-indigo-600 font-mono">
                    {analysis.totalWords.toLocaleString()}
                  </div>
                </div>
                <span className="rounded-lg bg-[#092B68] px-2.5 py-1 text-[11px] font-semibold text-white">
                  {analysis.fileFormat}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
              <div className="h-1 bg-emerald-500" />
              <div className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Sections Matched
                  </div>
                  <div className="mt-1 text-2xl font-semibold tracking-tight text-emerald-600 font-mono">
                    {analysis.matchedCount}/{analysis.totalTemplateSections}
                  </div>
                </div>
                <span className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white">
                  {Math.round((analysis.matchedCount / Math.max(1, analysis.totalTemplateSections)) * 100)}%
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
              <div className="h-1 bg-amber-500" />
              <div className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    KNEC Template
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    {analysis.workspaceType === "business_plan"
                      ? "Business Plan"
                      : analysis.workspaceType === "research_secondary"
                      ? "Research Project"
                      : "Trade Fabrication"}
                  </div>
                </div>
                <span className="rounded-lg bg-[#F5A000] px-2.5 py-1 text-[11px] font-semibold text-[#092B68] uppercase">
                  {analysis.level}
                </span>
              </div>
            </div>
          </div>

          {analysis.warnings.length > 0 && (
            <div className="rounded-xl border border-slate-200 border-l-4 border-l-[#F5A000] bg-white px-4 py-3 text-xs text-slate-800 space-y-1 shadow-2xs">
              {analysis.warnings.map((w, idx) => (
                <div key={idx}>{w}</div>
              ))}
            </div>
          )}

          {/* Candidate & Project Details */}
          <div className="bp-card overflow-hidden">
            <div className="h-1 flex w-full">
              <div className="w-[60%] bg-blue-700" />
              <div className="w-[40%] bg-amber-500" />
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 tracking-tight">
                Project Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="grid gap-1.5 text-xs font-semibold text-slate-700 sm:col-span-2">
                  Project Title
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </label>

                {!isAdmin && (
                  <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                    Admission No
                    <input
                      type="text"
                      required
                      value={admissionNumber}
                      onChange={(e) => setAdmissionNumber(e.target.value)}
                      placeholder="e.g. DND/2024/001"
                      className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    />
                  </label>
                )}

                <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                  Course
                  <input
                    type="text"
                    required
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </label>

                <label className="grid gap-1.5 text-xs font-semibold text-slate-700 sm:col-span-2">
                  Concept / Problem Summary
                  <input
                    type="text"
                    value={problemArea}
                    onChange={(e) => setProblemArea(e.target.value)}
                    className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </label>
              </div>

              {analysis.workspaceType === "business_plan" && (
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="text-xs font-semibold text-slate-800">
                    Enterprise & Financial Assumptions
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Business Name
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Primary Product / Service
                      <input
                        type="text"
                        value={primaryProduct}
                        onChange={(e) => setPrimaryProduct(e.target.value)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Ownership
                      <select
                        value={formOfOwnership}
                        onChange={(e) =>
                          setFormOfOwnership(
                            e.target.value as
                              | "Sole Proprietorship"
                              | "Partnership"
                              | "Private Limited Company"
                          )
                        }
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                      >
                        <option value="Sole Proprietorship">Sole Proprietorship</option>
                        <option value="Partnership">Partnership</option>
                        <option value="Private Limited Company">Private Limited Company</option>
                      </select>
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Town / Market
                      <input
                        type="text"
                        value={townOrMarket}
                        onChange={(e) => setTownOrMarket(e.target.value)}
                        placeholder={isAdmin ? "Buyer sets on purchase" : ""}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      County
                      <input
                        type="text"
                        value={county}
                        onChange={(e) => setCounty(e.target.value)}
                        placeholder={isAdmin ? "Buyer sets on purchase" : ""}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Industry Sector
                      <input
                        type="text"
                        value={industrySector}
                        onChange={(e) => setIndustrySector(e.target.value)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Selling Price (KES)
                      <input
                        type="number"
                        min={0}
                        value={unitSellingPrice}
                        onChange={(e) => setUnitSellingPrice(Number(e.target.value) || 0)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Unit Cost (KES)
                      <input
                        type="number"
                        min={0}
                        value={unitCostOfProduction}
                        onChange={(e) => setUnitCostOfProduction(Number(e.target.value) || 0)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Monthly Units (Yr 1)
                      <input
                        type="number"
                        min={0}
                        value={monthlyProductionUnitsYear1}
                        onChange={(e) => setMonthlyProductionUnitsYear1(Number(e.target.value) || 0)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Monthly Rent (KES)
                      <input
                        type="number"
                        min={0}
                        value={monthlyRent}
                        onChange={(e) => setMonthlyRent(Number(e.target.value) || 0)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Owner Equity (KES)
                      <input
                        type="number"
                        min={0}
                        value={ownerEquityAmount}
                        onChange={(e) => setOwnerEquityAmount(Number(e.target.value) || 0)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-slate-700">
                      Loan Amount (KES)
                      <input
                        type="number"
                        min={0}
                        value={loanAmount}
                        onChange={(e) => setLoanAmount(Number(e.target.value) || 0)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-mono text-slate-900"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* KNEC Template Coverage Map */}
          <div className="bp-card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 tracking-tight">
                KNEC Section Map
              </h2>
              <span className="font-mono text-[11px] text-slate-500">
                {analysis.matchedCount} matched · {analysis.totalTemplateSections - analysis.matchedCount} to structure
              </span>
            </div>

            <div className="p-4 space-y-2.5">
              {chapterGroups.map((group) => {
                const matchedInChapter = group.items.filter((i) => i.wordCount > 0).length;
                return (
                  <details
                    key={group.chapterKey}
                    open={matchedInChapter > 0}
                    className="group rounded-xl border border-slate-200 bg-white overflow-hidden"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50/70 px-4 py-2.5 hover:bg-slate-50">
                      <span className="text-xs font-semibold text-slate-900">
                        {group.chapterTitle}
                      </span>
                      <span className="flex items-center gap-2 text-[11px] font-mono text-slate-600">
                        <span>
                          {matchedInChapter}/{group.items.length} matched
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
                      </span>
                    </summary>

                    <div className="divide-y divide-slate-100">
                      {group.items.map((sec) => (
                        <div key={sec.key} className="px-4 py-2.5 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {sec.wordCount > 0 ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <Layers className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              )}
                              <span className="text-xs font-semibold text-slate-900 truncate">
                                {sec.title}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                  sec.matchConfidence === "exact"
                                    ? "bg-emerald-700 text-white border border-emerald-700"
                                    : sec.matchConfidence === "keyword"
                                    ? "bg-[#1d4ed8] text-white border border-[#1d4ed8]"
                                    : "bg-slate-200 text-slate-800"
                                }`}
                              >
                                {sec.wordCount > 0 ? `${sec.wordCount}w matched` : "To draft"}
                              </span>
                            </div>
                          </div>

                          {sec.wordCount > 0 && (
                            <p className="text-[11px] text-slate-500 line-clamp-2 pl-5">
                              {sec.matchedText.replace(/^#{1,4}\s+[^\n]+\n?/, "")}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>

          {buildError && (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 border-l-4 border-l-rose-700 bg-white px-3 py-2.5 text-xs font-medium text-rose-800 shadow-2xs">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" />
              <span>{buildError}</span>
            </div>
          )}

          <div className="bp-card p-4 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span>Confirm academic data use for this workspace</span>
            </label>

            <button
              type="submit"
              disabled={isBuilding}
              className="inline-flex items-center gap-2 bp-btn-primary px-5 py-2.5 text-xs shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {isBuilding ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Refining & Building KNEC Work...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Build Refined KNEC Work</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
