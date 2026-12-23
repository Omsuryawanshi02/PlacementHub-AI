"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarPlus, History, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PortalShell } from "@/components/layout/PortalShell";
import { useAuth } from "@/components/common/AuthProvider";
import { useToast } from "@/components/common/ToastProvider";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/common/StateViews";
import { VALID_STATUS_TRANSITIONS } from "@/lib/demo-store";
import {
  ApiError,
  applicationService,
  opportunityService,
} from "@/services/api";
import {
  interviewEventSchema,
  type InterviewEventFormValues,
} from "@/validation/schemas";
import type {
  Application,
  ApplicationStatus,
  Company,
  Opportunity,
} from "@/types";

export default function OfficerApplicationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [companyFilter, setCompanyFilter] = useState("ALL");
  const [oppFilter, setOppFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [nextStatus, setNextStatus] = useState<ApplicationStatus | "">("");
  const [remarks, setRemarks] = useState("");
  const [interviewModalApp, setInterviewModalApp] =
    useState<Application | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InterviewEventFormValues>({
    resolver: zodResolver(interviewEventSchema),
    defaultValues: {
      round_name: "",
      scheduled_at: "",
      mode: "ONLINE",
      meeting_details: "",
      remarks: "",
    },
  });

  const load = useCallback(async () => {
    try {
      const [apps, opps, comps] = await Promise.all([
        applicationService.listAll({
          companyId: companyFilter,
          opportunityId: oppFilter,
          status: statusFilter,
        }),
        opportunityService.list(),
        opportunityService.listCompanies(),
      ]);
      setApplications(apps);
      setOpportunities(opps);
      setCompanies(comps);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load applications."
      );
    } finally {
      setLoading(false);
    }
  }, [companyFilter, oppFilter, statusFilter]);

  useEffect(() => {
    let active = true;
    Promise.all([
      applicationService.listAll({
        companyId: companyFilter,
        opportunityId: oppFilter,
        status: statusFilter,
      }),
      opportunityService.list(),
      opportunityService.listCompanies(),
    ])
      .then(([apps, opps, comps]) => {
        if (!active) return;
        setApplications(apps);
        setOpportunities(opps);
        setCompanies(comps);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load applications."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companyFilter, oppFilter, statusFilter]);

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedApp || !nextStatus) return;
    try {
      await applicationService.updateStatus(
        selectedApp.id,
        nextStatus,
        user,
        remarks
      );
      showToast(`Status updated to ${nextStatus}`, "success");
      setSelectedApp(null);
      setRemarks("");
      await load();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Failed to update status.",
        "error"
      );
    }
  };

  const onScheduleInterview = async (values: InterviewEventFormValues) => {
    if (!user || !interviewModalApp) return;
    try {
      await applicationService.addInterview(interviewModalApp.id, values, user);
      showToast("Interview / Assessment scheduled!", "success");
      setInterviewModalApp(null);
      reset();
      await load();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to schedule event.",
        "error"
      );
    }
  };

  return (
    <PortalShell
      allowedRoles={["PLACEMENT_OFFICER", "ADMIN"]}
      title="Application Management"
      subtitle="Filter applicants, record auditable status transitions, and schedule interview rounds."
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="rounded-2xl bg-white p-4 border border-gray-200/80 flex flex-wrap gap-3 items-center">
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700"
            aria-label="Filter by company"
          >
            <option value="ALL">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={oppFilter}
            onChange={(e) => setOppFilter(e.target.value)}
            className="rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700"
            aria-label="Filter by opportunity"
          >
            <option value="ALL">All Opportunities</option>
            {opportunities.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700"
            aria-label="Filter by status"
          >
            <option value="ALL">All Statuses</option>
            {[
              "APPLIED",
              "SHORTLISTED",
              "ASSESSMENT",
              "INTERVIEW",
              "SELECTED",
              "REJECTED",
            ].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No matching applications"
            description="Adjust your company, opportunity, or status filters."
          />
        ) : (
          <div className="rounded-2xl bg-white border border-gray-200/80 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-[#ffffff] text-xs font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-5">Opportunity</th>
                  <th className="py-3.5 px-5">CGPA</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-[#ffffff]/60">
                    <td className="py-4 px-5">
                      <p className="font-semibold text-gray-900">
                        {app.student?.full_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {app.student?.department} • {app.student?.email}
                      </p>
                    </td>
                    <td className="py-4 px-5">
                      <p className="font-medium text-gray-800">
                        {app.opportunity?.title}
                      </p>
                      <p className="text-xs text-[#0a1931]">
                        {app.opportunity?.company?.name}
                      </p>
                    </td>
                    <td className="py-4 px-5 text-xs font-semibold text-gray-700">
                      {app.student?.cgpa?.toFixed(2) ?? "—"}
                    </td>
                    <td className="py-4 px-5">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-4 px-5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedApp(app);
                          const allowed = VALID_STATUS_TRANSITIONS[app.status];
                          setNextStatus(allowed[0] ?? "");
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        Manage
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          reset({
                            round_name: "",
                            scheduled_at: new Date(Date.now() + 2 * 86400000)
                              .toISOString()
                              .slice(0, 16),
                            mode: "ONLINE",
                            meeting_details: "",
                            remarks: "",
                          });
                          setInterviewModalApp(app);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#0a1931] hover:bg-[#e2e8f0] cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Schedule
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manage Status & History Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {selectedApp.student?.full_name}
                </h2>
                <p className="text-xs text-gray-500">
                  {selectedApp.opportunity?.title} •{" "}
                  {selectedApp.opportunity?.company?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {VALID_STATUS_TRANSITIONS[selectedApp.status].length > 0 ? (
              <form
                onSubmit={handleStatusUpdate}
                className="rounded-xl bg-[#ffffff] p-4 border border-gray-200 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-600">Current:</span>
                  <StatusBadge status={selectedApp.status} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Transition To
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) =>
                      setNextStatus(e.target.value as ApplicationStatus)
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                  >
                    {VALID_STATUS_TRANSITIONS[selectedApp.status].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Remarks
                  </label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Add feedback or round notes..."
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#0a1931] py-2 text-xs font-semibold text-white hover:bg-[#050d1a] cursor-pointer"
                >
                  Update Status
                </button>
              </form>
            ) : (
              <div className="rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
                Application is in terminal state ({selectedApp.status}). No further transitions allowed.
              </div>
            )}

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                Recorded Status History
              </h3>
              <div className="space-y-2.5 border-l-2 border-[#e2e8f0] pl-3.5">
                {selectedApp.status_history.map((h) => (
                  <div key={h.id} className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <StatusBadge status={h.new_status} />
                      <span className="text-[11px] text-gray-400">
                        {new Date(h.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {h.remarks && (
                      <p className="text-xs text-gray-600">{h.remarks}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {interviewModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">
                Schedule Interview / Assessment
              </h2>
              <button
                type="button"
                onClick={() => setInterviewModalApp(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={handleSubmit(onScheduleInterview)}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Round Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Technical Round 1"
                  {...register("round_name")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
                {errors.round_name && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.round_name.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    {...register("scheduled_at")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Mode
                  </label>
                  <select
                    {...register("mode")}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  >
                    <option value="ONLINE">Online</option>
                    <option value="IN_PERSON">In Person</option>
                    <option value="PHONE">Phone</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Meeting Link / Venue
                </label>
                <input
                  type="text"
                  placeholder="https://meet.google.com/..."
                  {...register("meeting_details")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
                {errors.meeting_details && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.meeting_details.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  {...register("remarks")}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInterviewModalApp(null)}
                  className="rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-full bg-[#0a1931] px-5 py-2 text-xs font-semibold text-white hover:bg-[#050d1a] cursor-pointer"
                >
                  {isSubmitting ? "Saving..." : "Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
