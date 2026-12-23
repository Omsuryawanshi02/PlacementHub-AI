"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Edit2,
  Plus,
  Search,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Users,
  X,
} from "lucide-react";
import { PortalShell } from "@/components/layout/PortalShell";
import { useAuth } from "@/components/common/AuthProvider";
import { useToast } from "@/components/common/ToastProvider";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/common/StateViews";
import { JDAnalyzerModal } from "@/components/opportunities/JDAnalyzerModal";
import { opportunitySchema, type OpportunityFormValues } from "@/validation/schemas";
import { opportunityService } from "@/services/api";
import type { Company, Opportunity } from "@/types";

export default function OfficerOpportunitiesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [aiOpen, setAiOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OpportunityFormValues>({
    resolver: zodResolver(opportunitySchema) as never,
  });

  const load = useCallback(async () => {
    try {
      const [opps, comps] = await Promise.all([
        opportunityService.list({ search }),
        opportunityService.listCompanies(),
      ]);
      setOpportunities(opps);
      setCompanies(comps);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load opportunities."
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let active = true;
    Promise.all([
      opportunityService.list({ search }),
      opportunityService.listCompanies(),
    ])
      .then(([opps, comps]) => {
        if (!active) return;
        setOpportunities(opps);
        setCompanies(comps);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load opportunities."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search]);

  const openCreate = () => {
    setEditingOpp(null);
    reset({
      company_id: companies[0]?.id ?? "c-1",
      title: "",
      category: "Development & IT",
      job_type: "FULL_TIME",
      package_label: "",
      description: "",
      location: "Bengaluru",
      work_mode: "HYBRID",
      required_skills: "Python, FastAPI, PostgreSQL",
      eligibility_criteria: "B.Tech CSE/IT; no active backlogs.",
      minimum_cgpa: 7.5,
      application_deadline: new Date(Date.now() + 14 * 86400000)
        .toISOString()
        .slice(0, 16),
      is_active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (opp: Opportunity) => {
    setEditingOpp(opp);
    reset({
      company_id: opp.company_id,
      title: opp.title,
      category: opp.category,
      job_type: opp.job_type,
      package_label: opp.package_label ?? "",
      description: opp.description,
      location: opp.location ?? "",
      work_mode: opp.work_mode,
      required_skills: opp.required_skills.join(", "),
      eligibility_criteria: opp.eligibility_criteria,
      minimum_cgpa: opp.minimum_cgpa ?? undefined,
      application_deadline: opp.application_deadline.slice(0, 16),
      is_active: opp.is_active,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: OpportunityFormValues) => {
    if (!user) return;
    try {
      if (editingOpp) {
        await opportunityService.update(editingOpp.id, values);
        showToast("Opportunity updated.", "success");
      } else {
        await opportunityService.create(values, user.id);
        showToast("Opportunity published!", "success");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save opportunity.",
        "error"
      );
    }
  };

  const toggleActive = async (opp: Opportunity) => {
    try {
      await opportunityService.update(opp.id, { is_active: !opp.is_active });
      showToast(
        opp.is_active ? "Opportunity deactivated." : "Opportunity published.",
        "info"
      );
      await load();
    } catch {
      showToast("Failed to update status.", "error");
    }
  };

  return (
    <PortalShell
      allowedRoles={["PLACEMENT_OFFICER", "ADMIN"]}
      title="Opportunity Management"
      subtitle="Create, edit, publish, and configure eligibility rules for campus drives."
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-white p-4 border border-gray-200/80 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-1 items-center gap-2 rounded-full bg-[#ffffff] border border-gray-200 px-4 py-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search drives by role or company..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#eff6ff] text-[#0a1931] px-4 py-2 text-xs font-semibold hover:bg-[#e2e8f0] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI JD Analyzer
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0a1931] text-white px-5 py-2 text-xs font-semibold hover:bg-[#050d1a] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Opportunity
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : opportunities.length === 0 ? (
          <EmptyState
            title="No opportunities yet"
            description="Create your first placement opportunity for students."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="rounded-full bg-[#0a1931] px-5 py-2 text-xs font-semibold text-white"
              >
                Create Opportunity
              </button>
            }
          />
        ) : (
          <div className="rounded-2xl bg-white border border-gray-200/80 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-[#ffffff] text-xs font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-5">Role &amp; Company</th>
                  <th className="py-3.5 px-5">Eligibility</th>
                  <th className="py-3.5 px-5">Deadline</th>
                  <th className="py-3.5 px-5">Applicants</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {opportunities.map((opp) => (
                  <tr key={opp.id} className="hover:bg-[#ffffff]/60">
                    <td className="py-4 px-5">
                      <p className="font-semibold text-gray-900">{opp.title}</p>
                      <p className="text-xs text-gray-500">
                        {opp.company?.name} • {opp.work_mode}
                      </p>
                    </td>
                    <td className="py-4 px-5 text-xs text-gray-600">
                      {opp.minimum_cgpa
                        ? `Min ${opp.minimum_cgpa.toFixed(1)} CGPA`
                        : "Open"}
                    </td>
                    <td className="py-4 px-5 text-xs text-gray-600">
                      {new Date(opp.application_deadline).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-5">
                      <Link
                        href={`/officer/applications?opportunityId=${opp.id}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#0a1931] hover:bg-[#e2e8f0]"
                      >
                        <Users className="w-3.5 h-3.5" />
                        {opp.applicant_count ?? 0}
                      </Link>
                    </td>
                    <td className="py-4 px-5">
                      <button
                        type="button"
                        onClick={() => toggleActive(opp)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                          opp.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {opp.is_active ? (
                          <ToggleRight className="w-4 h-4" />
                        ) : (
                          <ToggleLeft className="w-4 h-4" />
                        )}
                        {opp.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(opp)}
                        className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        <Edit2 className="w-3 h-3" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-900">
                {editingOpp ? "Edit Opportunity" : "Create Opportunity"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Company
                  </label>
                  <select
                    {...register("company_id")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Job Title
                  </label>
                  <input
                    type="text"
                    {...register("title")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                  {errors.title && (
                    <p className="text-xs text-red-600 mt-1">
                      {errors.title.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    {...register("category")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Job Type
                  </label>
                  <select
                    {...register("job_type")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  >
                    <option value="FULL_TIME">Full Time</option>
                    <option value="INTERNSHIP">Internship</option>
                    <option value="PPO">PPO</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Work Mode
                  </label>
                  <select
                    {...register("work_mode")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  >
                    <option value="HYBRID">Hybrid</option>
                    <option value="REMOTE">Remote</option>
                    <option value="ONSITE">Onsite</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    {...register("location")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Package / Stipend
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 12 LPA"
                    {...register("package_label")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Minimum CGPA
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...register("minimum_cgpa")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Required Skills (comma-separated)
                </label>
                <input
                  type="text"
                  {...register("required_skills")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
                {errors.required_skills && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.required_skills.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Eligibility Criteria
                </label>
                <input
                  type="text"
                  {...register("eligibility_criteria")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  {...register("description")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
                {errors.description && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Application Deadline
                  </label>
                  <input
                    type="datetime-local"
                    {...register("application_deadline")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 pt-5">
                  <input
                    type="checkbox"
                    {...register("is_active")}
                    className="rounded border-gray-300 text-[#0a1931]"
                  />
                  Publish immediately (Active)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-gray-200 px-5 py-2 text-xs font-semibold text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-full bg-[#0a1931] px-6 py-2 text-xs font-semibold text-white hover:bg-[#050d1a] cursor-pointer"
                >
                  {isSubmitting ? "Saving..." : "Save Opportunity"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <JDAnalyzerModal open={aiOpen} onClose={() => setAiOpen(false)} />
    </PortalShell>
  );
}
