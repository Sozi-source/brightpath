"use client";

import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  FileText,
  Check,
  Download,
  X,
  MapPin,
  Building,
  User,
  Hash,
  UserCheck,
  Phone,
  Mail,
  BookOpen,
  Calendar,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import { updateStudentPersonalizationAction } from "./actions";
import { formatBriefTitle } from "@/lib/marketplace";
import type { MarketplaceMaterialType } from "@/types/database";

interface PersonalizeDocumentModalProps {
  projectId: string;
  projectTitle: string;
  materialType?: MarketplaceMaterialType;
  defaultFullName?: string;
  defaultAdmissionNumber?: string;
  defaultInstitution?: string;
  defaultCourse?: string;
  defaultLevel?: "craft" | "diploma";
  defaultPhone?: string;
  defaultEmail?: string;
  defaultBusinessName?: string;
  autoOpen?: boolean;
}

function cleanStoredValue(value: unknown, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed || /\{\{[A-Z0-9_]+\}\}/.test(trimmed)) return fallback;
  return trimmed;
}

export function PersonalizeDocumentModal({
  projectId,
  projectTitle,
  materialType = "business_plan",
  defaultFullName = "",
  defaultAdmissionNumber = "",
  defaultInstitution = "",
  defaultCourse = "Diploma in Human Nutrition and Dietetics",
  defaultLevel = "diploma",
  defaultPhone = "",
  defaultEmail = "",
  defaultBusinessName = "",
  autoOpen = false,
}: PersonalizeDocumentModalProps) {
  const isBusinessPlan =
    materialType === "business_plan" ||
    (!["research_project", "technical_project"].includes(materialType) &&
      /business/i.test(projectTitle));

  const [isOpen, setIsOpen] = useState(autoOpen);
  const [candidateName, setCandidateName] = useState(defaultFullName);
  const [admissionNumber, setAdmissionNumber] = useState(defaultAdmissionNumber);
  const [institutionName, setInstitutionName] = useState(defaultInstitution);
  const [supervisorName, setSupervisorName] = useState("");
  const [course, setCourse] = useState(defaultCourse);
  const [level, setLevel] = useState<"craft" | "diploma">(defaultLevel);
  const [townOrMarket, setTownOrMarket] = useState("");
  const [county, setCounty] = useState("");
  const [businessName, setBusinessName] = useState(defaultBusinessName);
  const [streetOrBuilding, setStreetOrBuilding] = useState("");
  const [postalAddress, setPostalAddress] = useState("");
  const [phone, setPhone] = useState(defaultPhone);
  const [email, setEmail] = useState(defaultEmail);
  const [submissionDate, setSubmissionDate] = useState("");
  const [dedicationText, setDedicationText] = useState("");
  const [acknowledgementsText, setAcknowledgementsText] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const postFormRef = useRef<HTMLFormElement>(null);
  const storageKey = `bp_personalization_${projectId}`;

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const p = JSON.parse(saved) as Record<string, unknown>;
          if (cleanStoredValue(p.candidateName)) setCandidateName(cleanStoredValue(p.candidateName));
          if (cleanStoredValue(p.admissionNumber)) setAdmissionNumber(cleanStoredValue(p.admissionNumber));
          if (cleanStoredValue(p.institutionName)) setInstitutionName(cleanStoredValue(p.institutionName));
          if (
            cleanStoredValue(p.supervisorName) &&
            p.supervisorName !== "Institutional Supervisor"
          ) {
            setSupervisorName(cleanStoredValue(p.supervisorName));
          }
          if (cleanStoredValue(p.course)) setCourse(cleanStoredValue(p.course));
          if (p.level === "craft" || p.level === "diploma") setLevel(p.level);
          if (
            cleanStoredValue(p.townOrMarket) &&
            p.townOrMarket !== "Regional Center"
          ) {
            setTownOrMarket(cleanStoredValue(p.townOrMarket));
          }
          if (
            cleanStoredValue(p.county) &&
            p.county !== "Regional County"
          ) {
            setCounty(cleanStoredValue(p.county));
          }
          if (cleanStoredValue(p.businessName)) setBusinessName(cleanStoredValue(p.businessName));
          if (cleanStoredValue(p.streetOrBuilding)) setStreetOrBuilding(cleanStoredValue(p.streetOrBuilding));
          if (cleanStoredValue(p.postalAddress)) setPostalAddress(cleanStoredValue(p.postalAddress));
          if (cleanStoredValue(p.phone)) setPhone(cleanStoredValue(p.phone));
          if (cleanStoredValue(p.email)) setEmail(cleanStoredValue(p.email));
          if (cleanStoredValue(p.submissionDate)) setSubmissionDate(cleanStoredValue(p.submissionDate));
          if (cleanStoredValue(p.dedicationText)) setDedicationText(cleanStoredValue(p.dedicationText));
          if (cleanStoredValue(p.acknowledgementsText)) {
            setAcknowledgementsText(cleanStoredValue(p.acknowledgementsText));
          }
          setIsSaved(true);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [storageKey]);

  const missingRequiredFields = () => {
    const missing: string[] = [];
    if (!candidateName.trim()) missing.push("Candidate Name");
    if (!admissionNumber.trim()) missing.push("Admission No");
    if (!institutionName.trim()) missing.push("Institution");
    if (!supervisorName.trim()) missing.push("Supervisor Name");
    if (!course.trim()) missing.push("Course");
    if (!townOrMarket.trim()) missing.push("Target Town");
    if (!county.trim()) missing.push("County");
    if (isBusinessPlan) {
      if (!businessName.trim()) missing.push("Enterprise Name");
      if (!streetOrBuilding.trim()) missing.push("Street / Premises");
      if (!postalAddress.trim()) missing.push("Postal Address");
      if (!phone.trim()) missing.push("Phone");
      if (!email.trim()) missing.push("Email");
    }
    return missing;
  };

  const isPersonalizedComplete = missingRequiredFields().length === 0;

  function persistPersonalization() {
    setIsSaving(true);
    try {
      const payload = {
        candidateName: candidateName.trim(),
        admissionNumber: admissionNumber.trim(),
        institutionName: institutionName.trim(),
        supervisorName: supervisorName.trim(),
        course: course.trim(),
        level,
        townOrMarket: townOrMarket.trim(),
        county: county.trim(),
        businessName: businessName.trim(),
        streetOrBuilding: streetOrBuilding.trim(),
        postalAddress: postalAddress.trim(),
        phone: phone.trim(),
        email: email.trim(),
        submissionDate: submissionDate.trim(),
        dedicationText: dedicationText.trim(),
        acknowledgementsText: acknowledgementsText.trim(),
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));
      setIsSaved(true);

      const formData = new FormData();
      if (payload.candidateName) formData.append("fullName", payload.candidateName);
      if (payload.admissionNumber) formData.append("admissionNumber", payload.admissionNumber);
      if (payload.institutionName) formData.append("institution", payload.institutionName);
      if (payload.phone) formData.append("phone", payload.phone);
      if (payload.course) formData.append("course", payload.course);
      formData.append("level", payload.level);
      updateStudentPersonalizationAction(formData).catch(() => {});
    } catch {
      // Ignore storage errors
    } finally {
      setIsSaving(false);
    }
  }

  function handleSaveOnly() {
    const missing = missingRequiredFields();
    if (missing.length > 0) {
      setValidationError(`Required: ${missing.join(", ")}`);
      return;
    }
    setValidationError(null);
    persistPersonalization();
    setIsOpen(false);
  }

  function handleSaveAndDownload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const missing = missingRequiredFields();
    if (missing.length > 0) {
      setValidationError(`Required: ${missing.join(", ")}`);
      return;
    }
    setValidationError(null);
    persistPersonalization();
    window.requestAnimationFrame(() => {
      postFormRef.current?.submit();
    });
  }

  function handleQuickCardDownload() {
    if (!isPersonalizedComplete) {
      setValidationError("Complete all required details before downloading.");
      setIsOpen(true);
      return;
    }
    persistPersonalization();
    postFormRef.current?.submit();
  }

  return (
    <>
      {/* Hidden POST Form for Full Personalization Download */}
      <form
        ref={postFormRef}
        method="POST"
        action="/api/download"
        className="hidden"
      >
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="format" value="docx" />
        <input type="hidden" name="candidateName" value={candidateName.trim()} />
        <input type="hidden" name="admissionNumber" value={admissionNumber.trim()} />
        <input type="hidden" name="institutionName" value={institutionName.trim()} />
        <input type="hidden" name="supervisorName" value={supervisorName.trim()} />
        <input type="hidden" name="course" value={course.trim()} />
        <input type="hidden" name="level" value={level} />
        <input type="hidden" name="townOrMarket" value={townOrMarket.trim()} />
        <input type="hidden" name="county" value={county.trim()} />
        <input type="hidden" name="businessName" value={businessName.trim()} />
        <input type="hidden" name="streetOrBuilding" value={streetOrBuilding.trim()} />
        <input type="hidden" name="postalAddress" value={postalAddress.trim()} />
        <input type="hidden" name="phone" value={phone.trim()} />
        <input type="hidden" name="email" value={email.trim()} />
        <input type="hidden" name="submissionDate" value={submissionDate.trim()} />
        <input type="hidden" name="dedicationText" value={dedicationText.trim()} />
        <input type="hidden" name="acknowledgementsText" value={acknowledgementsText.trim()} />
      </form>

      {/* Library Card Trigger Strip */}
      <div className="mt-3.5 pt-3 flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="h-3.5 w-3.5 text-teal-700 shrink-0" />
          <span className="text-[11px] font-medium text-teal-900 truncate">
            {isSaved && isPersonalizedComplete
              ? `Ready: ${candidateName}${townOrMarket ? ` · ${townOrMarket}` : ""}`
              : "Personalize required before download"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setValidationError(null);
            setIsOpen(true);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-teal-600 hover:bg-teal-700 text-white shadow-2xs transition-colors shrink-0 cursor-pointer"
        >
          {isSaved && isPersonalizedComplete ? "Edit Details" : "Personalize"}
        </button>
      </div>

      {/* Direct Quick Download Action Bar on Card */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500 font-medium">Document:</span>
        <button
          type="button"
          onClick={handleQuickCardDownload}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-teal-700 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isPersonalizedComplete ? "Download Word (.docx)" : "Personalize & Download"}</span>
        </button>
      </div>

      {/* Personalization Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
        >
          <div className="relative w-full max-w-2xl rounded-xl bg-white shadow-xl border border-slate-200 overflow-hidden my-6 max-h-[92vh] flex flex-col">
            <div className="h-1 bg-gradient-to-r from-[#092B68] via-[#092B68] to-[#F5A000] shrink-0" />

            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
                    Personalize Document
                  </h3>
                  <p className="font-title font-normal text-xs text-slate-600 truncate" title={projectTitle}>
                    {formatBriefTitle(projectTitle)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveAndDownload} className="p-5 space-y-4 overflow-y-auto">
              {validationError && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-teal-600" />
                    Candidate Name *
                  </span>
                  <input
                    type="text"
                    required
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="e.g. John Kamau Maina"
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-teal-600" />
                    Admission No *
                  </span>
                  <input
                    type="text"
                    required
                    value={admissionNumber}
                    onChange={(e) => setAdmissionNumber(e.target.value)}
                    placeholder="e.g. DND/2026/042"
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <Building className="h-3.5 w-3.5 text-teal-600" />
                    Institution *
                  </span>
                  <input
                    type="text"
                    required
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                    placeholder="e.g. Nairobi National Polytechnic"
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-teal-600" />
                    Supervisor Name *
                  </span>
                  <input
                    type="text"
                    required
                    value={supervisorName}
                    onChange={(e) => setSupervisorName(e.target.value)}
                    placeholder="e.g. Dr. Jane Wanjiku"
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-teal-600" />
                    Course *
                  </span>
                  <input
                    type="text"
                    required
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span>Qualification Level *</span>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as "craft" | "diploma")}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  >
                    <option value="diploma">Diploma</option>
                    <option value="craft">Certificate (Craft)</option>
                  </select>
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" />
                    Target Town / Market *
                  </span>
                  <input
                    type="text"
                    required
                    value={townOrMarket}
                    onChange={(e) => setTownOrMarket(e.target.value)}
                    placeholder="e.g. Thika, Nakuru, Eldoret"
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" />
                    Target County *
                  </span>
                  <input
                    type="text"
                    required
                    value={county}
                    onChange={(e) => setCounty(e.target.value)}
                    placeholder="e.g. Kiambu County"
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  />
                </label>
              </div>

              {isBusinessPlan && (
                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-teal-600" />
                      Enterprise Name *
                    </span>
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Afya Nutri-Foods Enterprise"
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                    />
                  </label>

                  <label className="grid gap-1 text-xs font-semibold text-slate-700">
                    <span>Premises / Street *</span>
                    <input
                      type="text"
                      required
                      value={streetOrBuilding}
                      onChange={(e) => setStreetOrBuilding(e.target.value)}
                      placeholder="e.g. Kenyatta Avenue, Plot 14"
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                    />
                  </label>

                  <label className="grid gap-1 text-xs font-semibold text-slate-700">
                    <span>Postal Address *</span>
                    <input
                      type="text"
                      required
                      value={postalAddress}
                      onChange={(e) => setPostalAddress(e.target.value)}
                      placeholder="e.g. P.O. Box 450-01000"
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                    />
                  </label>

                  <label className="grid gap-1 text-xs font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-teal-600" />
                      Phone *
                    </span>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +254 712 345 678"
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                    />
                  </label>

                  <label className="grid gap-1 text-xs font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-teal-600" />
                      Email *
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. info@enterprise.co.ke"
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                    />
                  </label>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:max-w-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-teal-600" />
                    Submission Month / Date
                  </span>
                  <input
                    type="text"
                    value={submissionDate}
                    onChange={(e) => setSubmissionDate(e.target.value)}
                    placeholder="e.g. July 2026"
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="grid gap-1 text-xs font-semibold text-slate-700">
                    Dedication
                    <textarea
                      rows={2}
                      value={dedicationText}
                      onChange={(e) => setDedicationText(e.target.value)}
                      placeholder="Optional custom dedication"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                    />
                  </label>

                  <label className="grid gap-1 text-xs font-semibold text-slate-700">
                    Acknowledgements
                    <textarea
                      rows={2}
                      value={acknowledgementsText}
                      onChange={(e) => setAcknowledgementsText(e.target.value)}
                      placeholder="Optional custom acknowledgements"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 outline-none"
                    />
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveOnly}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Check className="h-4 w-4 text-teal-700" />
                  <span>Save Details</span>
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#092B68] hover:bg-[#07204f] text-white px-4 py-2 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save & Download (.docx)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
