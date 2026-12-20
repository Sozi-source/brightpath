"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  BookOpen,
  Camera,
  ExternalLink,
  CheckCircle2,
  Clock,
  Layers,
} from "lucide-react";
import type { Project } from "@/types/database";
import { formatBriefTitle, getMaterialTypeLabel } from "@/lib/marketplace";
import { AdminProductEditModal } from "./AdminProductEditModal";
import { updateProjectStatus } from "@/app/admin/actions";
import { AmazonPrice } from "@/components/ui/AmazonPrice";

function getProjectTypeMeta(project: Project): { label: string; className: string } {
  const isResearch =
    project.material_type === "research_project" ||
    (!project.material_type && /research/i.test(project.category || project.title || ""));
  if (isResearch) {
    return {
      label: "Research Project",
      className: "bg-[#1d4ed8] text-white border-[#1d4ed8]",
    };
  }

  const isBusinessPlan =
    project.material_type === "business_plan" ||
    (project.category || "").toLowerCase().includes("business") ||
    project.file_path.startsWith("workspace-export:");
  if (isBusinessPlan) {
    return {
      label: "Business Plan",
      className: "bg-[#092B68] text-white border-[#092B68]",
    };
  }

  const singularLabels: Record<string, string> = {
    lecture_notes: "Lecture Notes",
    past_paper: "Past Paper",
    study_guide: "Study Guide",
    reference_book: "Reference Book",
    technical_project: "Technical Project",
    other: "Other Material",
  };

  return {
    label: singularLabels[project.material_type || ""] || getMaterialTypeLabel(project.material_type),
    className: "bg-slate-700 text-white border-slate-700",
  };
}

interface AdminProjectsManagerProps {
  projects: Project[];
  commissionPercent?: number;
}

export function AdminProjectsManager({
  projects,
  commissionPercent = 20,
}: AdminProjectsManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filter projects
  const filteredProjects = projects.filter((project) => {
    const briefTitle = formatBriefTitle(project.title);
    const typeLabel = getProjectTypeMeta(project).label;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      project.title.toLowerCase().includes(q) ||
      briefTitle.toLowerCase().includes(q) ||
      typeLabel.toLowerCase().includes(q) ||
      (project.category || "").toLowerCase().includes(q) ||
      (project.profiles?.full_name || "").toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (statusFilter === "all") return true;
    if (statusFilter === "published") return project.status === "published";
    if (statusFilter === "pending_review") return project.status === "pending_review";
    if (statusFilter === "draft") return project.status === "draft" || project.status === "rejected";
    return true;
  });

  const publishedCount = projects.filter((p) => p.status === "published").length;
  const pendingCount = projects.filter((p) => p.status === "pending_review").length;
  const draftCount = projects.filter((p) => p.status === "draft" || p.status === "rejected").length;

  const handleOpenSetup = (project: Project) => {
    setSelectedProject(project);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProject(null);
  };

  return (
    <div className="space-y-3.5">
      {/* Search and Status Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-2.5">
        {/* Status Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border transition-all cursor-pointer ${
              statusFilter === "all"
                ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            All Plans ({projects.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("published")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border transition-all cursor-pointer ${
              statusFilter === "published"
                ? "bg-emerald-700 border-emerald-700 text-white shadow-xs"
                : "bg-white text-emerald-800 border-slate-300 hover:border-emerald-700 hover:bg-slate-50"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusFilter === "published" ? "bg-white" : "bg-emerald-700"}`} />
            Published ({publishedCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("pending_review")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border transition-all cursor-pointer ${
              statusFilter === "pending_review"
                ? "bg-[#b45309] border-[#b45309] text-white shadow-xs"
                : "bg-white text-amber-800 border-slate-300 hover:border-[#b45309] hover:bg-slate-50"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusFilter === "pending_review" ? "bg-[#F5A000]" : "bg-[#b45309]"}`} />
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("draft")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border transition-all cursor-pointer ${
              statusFilter === "draft"
                ? "bg-slate-700 border-slate-700 text-white shadow-xs"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            Draft/Inactive ({draftCount})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72 lg:w-80">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by title or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1 text-xs text-slate-900 border border-slate-300 rounded-lg focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 outline-none bg-white placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Catalog Table */}
      {filteredProjects.length === 0 ? (
        <div className="text-center py-10 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
          <Layers className="h-7 w-7 mx-auto text-slate-400 mb-2" />
          <p className="text-xs font-semibold text-slate-700">No marketplace products match your criteria</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Try adjusting your search terms or status filters.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Catalog listings"
          className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-xs"
        >
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/80">
              <tr>
                <th scope="col" className="py-2 px-3 w-12 text-center">Cover</th>
                <th scope="col" className="py-2 px-3">Title</th>
                <th scope="col" className="py-2 px-3">Type</th>
                <th scope="col" className="py-2 px-3">Price</th>
                <th scope="col" className="py-2 px-3">Status</th>
                <th scope="col" className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProjects.map((p) => {
                const isWorkspaceExport = p.file_path.startsWith("workspace-export:");
                const typeMeta = getProjectTypeMeta(p);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Cover Thumbnail with Camera Overlay */}
                    <td className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => handleOpenSetup(p)}
                        className="group/thumb relative h-10 w-8 rounded border border-slate-200 overflow-hidden bg-slate-900 shadow-2xs block focus:outline-none focus:ring-2 focus:ring-indigo-500 mx-auto"
                        title="Click to change cover photo or setup product"
                      >
                        {p.cover_path ? (
                          <Image
                            src={`/api/projects/${p.id}/cover?t=${p.created_at}`}
                            alt={p.title}
                            fill
                            unoptimized
                            sizes="32px"
                            className="object-contain bg-[#092B68]"
                          />
                        ) : (
                          <div className="relative h-full w-full bg-gradient-to-br from-[#092B68] to-[#133b82] flex items-center justify-center text-white">
                            <div className="absolute inset-0.5 rounded-[2px] border border-[#F5A000]/35 pointer-events-none" />
                            <BookOpen className="h-3.5 w-3.5 text-white/95 drop-shadow-2xs" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity text-white">
                          <Camera className="h-3 w-3" />
                        </div>
                      </button>
                    </td>

                    {/* Title */}
                    <td className="py-2.5 px-3 max-w-md xl:max-w-xl 2xl:max-w-2xl">
                      <span
                        className="bp-project-title hover:text-indigo-700 transition-colors cursor-pointer text-[13px] sm:text-[13.5px] leading-snug"
                        onClick={() => handleOpenSetup(p)}
                        title={p.title}
                      >
                        {formatBriefTitle(p.title)}
                      </span>
                    </td>

                    {/* Type Badge */}
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-medium border ${typeMeta.className}`}
                      >
                        {typeMeta.label}
                      </span>
                    </td>

                    {/* Price - Amazon E-Commerce Price */}
                    <td className="py-2 px-3 whitespace-nowrap">
                      <AmazonPrice
                        amount={p.price_kes || 0}
                        originalAmount={p.original_price_kes}
                        size="sm"
                      />
                    </td>

                    {/* Status Badge */}
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          p.status === "published"
                            ? "bg-emerald-700 text-white border-emerald-700"
                            : p.status === "pending_review"
                            ? "bg-[#b45309] text-white border-[#b45309]"
                            : p.status === "draft"
                            ? "bg-slate-600 text-white border-slate-600"
                            : "bg-rose-700 text-white border-rose-700"
                        }`}
                      >
                        {p.status === "published" && <CheckCircle2 className="h-3 w-3 text-white" />}
                        {p.status === "pending_review" && <Clock className="h-3 w-3 text-[#F5A000]" />}
                        {p.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Quick One-Click Status Approval or Rejection for Pending Items */}
                        {p.status === "pending_review" && (
                          <>
                            <form action={updateProjectStatus} className="inline-block">
                              <input type="hidden" name="projectId" value={p.id} />
                              <input type="hidden" name="status" value="published" />
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer shadow-xs"
                                title="Approve and publish to marketplace"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Publish</span>
                              </button>
                            </form>
                            <form action={updateProjectStatus} className="inline-block">
                              <input type="hidden" name="projectId" value={p.id} />
                              <input type="hidden" name="status" value="rejected" />
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-white hover:bg-rose-700 text-rose-700 hover:text-white border border-slate-300 hover:border-rose-700 transition-colors cursor-pointer"
                                title="Reject marketplace publication"
                              >
                                <span>Reject</span>
                              </button>
                            </form>
                          </>
                        )}

                        {isWorkspaceExport && (
                          <Link
                            href={`/supervisor/${p.file_path.replace("workspace-export:", "")}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-white text-[#092B68] border border-slate-300 hover:bg-slate-50 transition-colors"
                            title="Inspect full workspace in Supervisor Review"
                          >
                            <span>Review</span>
                          </Link>
                        )}

                        {/* Primary Setup & Edit Workspace Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenSetup(p)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 hover:border-slate-400 transition-all shadow-2xs cursor-pointer"
                          title="Open product setup to change cover, adjust price, download files, and edit metadata"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                          <span>Manage</span>
                        </button>

                        {/* Quick View Public Listing */}
                        <Link
                          href={`/projects/${p.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded-md border border-slate-200 text-slate-500 hover:text-[#087f8c] hover:bg-slate-50 transition-colors"
                          title="View marketplace details page"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Edit / Setup Modal */}
      {selectedProject && (
        <AdminProductEditModal
          key={selectedProject.id}
          project={selectedProject}
          commissionPercent={commissionPercent}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}
