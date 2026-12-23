"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  ExternalLink,
  Kanban,
  Search,
  Table2,
  X,
} from "lucide-react";
import { PortalShell } from "@/components/layout/PortalShell";
import { useAuth } from "@/components/common/AuthProvider";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/common/StateViews";
import { applicationService } from "@/services/api";
import type { Application, ApplicationStatus } from "@/types";

const STAGES: ApplicationStatus[] = [
  "APPLIED",
  "SHORTLISTED",
  "ASSESSMENT",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
];

export default function StudentApplicationsPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const list = await applicationService.listMine(user.id);
      setApplications(list);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load applications."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    applicationService
      .listMine(user.id)
      .then((list) => {
        if (!active) return;
        setApplications(list);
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
  }, [user]);

  const filtered = applications.filter((a) => {
    const matchesSearch =
      !search ||
      (a.opportunity?.title.toLowerCase().includes(search.toLowerCase()) ??
        false) ||
      (a.opportunity?.company?.name
        .toLowerCase()
        .includes(search.toLowerCase()) ??
        false);
    const matchesStatus = statusFilter === "ALL" || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <PortalShell
      allowedRoles={["STUDENT"]}
      title="Application Tracker"
      subtitle="Monitor every application stage, status history, and scheduled interview rounds."
    >
      <div className="space-y-6">
        {/* Controls */}
        <div className="rounded-2xl bg-white p-4 border border-gray-200/80 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-1 items-center gap-2 rounded-full bg-[#ffffff] border border-gray-200 px-4 py-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role or company..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 focus:outline-none"
              aria-label="Filter by stage"
            >
              <option value="ALL">All Stages</option>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-full bg-[#ffffff] p-1 border border-gray-200">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                  viewMode === "table"
                    ? "bg-[#0a1931] text-white"
                    : "text-gray-600"
                }`}
              >
                <Table2 className="w-3.5 h-3.5" /> Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                  viewMode === "kanban"
                    ? "bg-[#0a1931] text-white"
                    : "text-gray-600"
                }`}
              >
                <Kanban className="w-3.5 h-3.5" /> Board
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No applications found"
            description="Explore active placement opportunities and submit your first application."
            action={
              <Link
                href="/student/opportunities"
                className="rounded-full bg-[#0a1931] px-5 py-2 text-xs font-semibold text-white"
              >
                Browse Opportunities
              </Link>
            }
          />
        ) : viewMode === "table" ? (
          <div className="rounded-2xl bg-white border border-gray-200/80 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-[#ffffff] text-xs font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-5">Opportunity</th>
                  <th className="py-3.5 px-5">Company</th>
                  <th className="py-3.5 px-5">Stage</th>
                  <th className="py-3.5 px-5">Next Schedule</th>
                  <th className="py-3.5 px-5">Applied</th>
                  <th className="py-3.5 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filtered.map((app) => {
                  const nextInterview = app.interviews[0];
                  return (
                    <tr key={app.id} className="hover:bg-[#ffffff]/60">
                      <td className="py-4 px-5 font-semibold text-gray-900">
                        {app.opportunity?.title}
                      </td>
                      <td className="py-4 px-5 text-gray-600">
                        {app.opportunity?.company?.name}
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="py-4 px-5 text-xs text-gray-600">
                        {nextInterview ? (
                          <span className="inline-flex items-center gap-1 text-[#0a1931] font-semibold">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(
                              nextInterview.scheduled_at
                            ).toLocaleDateString()}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-4 px-5 text-xs text-gray-500">
                        {new Date(app.applied_at).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className="rounded-full border border-gray-200 px-3.5 py-1 text-xs font-semibold text-[#0a1931] hover:bg-[#ffffff] cursor-pointer"
                        >
                          Timeline
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
            {STAGES.map((stage) => {
              const items = filtered.filter((a) => a.status === stage);
              return (
                <div
                  key={stage}
                  className="rounded-2xl bg-[#ffffff] border border-[#e2e8f0] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <StatusBadge status={stage} />
                    <span className="text-xs font-bold text-gray-500">
                      {items.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {items.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="w-full text-left rounded-xl bg-white p-3.5 border border-gray-200/80 hover:border-[#0a1931] transition-colors shadow-2xs cursor-pointer"
                      >
                        <p className="text-xs font-bold text-[#0a1931]">
                          {app.opportunity?.company?.name}
                        </p>
                        <p className="text-xs font-semibold text-gray-900 mt-0.5 line-clamp-2">
                          {app.opportunity?.title}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-2">
                          Updated {new Date(app.updated_at).toLocaleDateString()}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Application Detail & Timeline Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#0a1931] uppercase tracking-wider">
                  {selectedApp.opportunity?.company?.name}
                </p>
                <h2 className="text-lg font-bold text-gray-900 mt-0.5">
                  {selectedApp.opportunity?.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="text-gray-400 hover:text-gray-700"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#ffffff] px-4 py-3 border border-gray-100">
              <span className="text-xs font-semibold text-gray-600">
                Current Official Status
              </span>
              <StatusBadge status={selectedApp.status} />
            </div>

            {/* Interview Schedules */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
                Interview &amp; Assessment Schedules
              </h3>
              {selectedApp.interviews.length === 0 ? (
                <p className="text-xs text-gray-500 bg-gray-50 rounded-xl p-3">
                  No interviews scheduled yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedApp.interviews.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-[#e2e8f0] bg-[#ffffff] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-gray-900">
                          {ev.round_name}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0a1931]">
                          {ev.mode}
                        </span>
                      </div>
                      <p className="text-xs text-gray-700 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#0a1931]" />
                        {new Date(ev.scheduled_at).toLocaleString()}
                      </p>
                      {ev.meeting_details && (
                        <p className="text-xs text-[#0a1931] flex items-center gap-1 break-all">
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          {ev.meeting_details}
                        </p>
                      )}
                      {ev.remarks && (
                        <p className="text-xs text-gray-600">{ev.remarks}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Status History Timeline */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
                Status History
              </h3>
              <div className="space-y-3 border-l-2 border-[#e2e8f0] pl-4 ml-1">
                {selectedApp.status_history.map((h) => (
                  <div key={h.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={h.new_status} />
                      <span className="text-[11px] text-gray-400">
                        {new Date(h.created_at).toLocaleString()}
                      </span>
                    </div>
                    {h.remarks && (
                      <p className="text-xs text-gray-600">{h.remarks}</p>
                    )}
                    {h.changed_by_name && (
                      <p className="text-[11px] text-gray-400">
                        Updated by {h.changed_by_name}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
