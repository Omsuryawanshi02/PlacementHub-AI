"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import { PortalShell } from "@/components/layout/PortalShell";
import { useAuth } from "@/components/common/AuthProvider";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/common/StateViews";
import { dashboardService } from "@/services/api";
import type { StudentDashboardStats } from "@/types";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<StudentDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await dashboardService.student(user.id);
      setStats(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    dashboardService
      .student(user.id)
      .then((data) => {
        if (!active) return;
        setStats(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <PortalShell
      allowedRoles={["STUDENT"]}
      title="Student Dashboard"
      subtitle="Track your placement applications, upcoming interviews, and recommended campus drives."
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !stats ? (
        <EmptyState
          title="No dashboard data"
          description="Start by exploring active placement opportunities."
        />
      ) : (
        <div className="space-y-8">
          {/* 6 KPI Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              {
                label: "Total Applications",
                value: stats.total_applications,
                icon: Briefcase,
                tint: "bg-[#ffffff] text-[#0a1931]",
              },
              {
                label: "Active",
                value: stats.active_applications,
                icon: Clock,
                tint: "bg-blue-50 text-blue-700",
              },
              {
                label: "Assessments",
                value: stats.upcoming_assessments,
                icon: CalendarClock,
                tint: "bg-amber-50 text-amber-700",
              },
              {
                label: "Interviews",
                value: stats.upcoming_interviews,
                icon: CheckCircle2,
                tint: "bg-violet-50 text-violet-700",
              },
              {
                label: "Selected",
                value: stats.selected_applications,
                icon: Award,
                tint: "bg-emerald-100 text-emerald-800",
              },
              {
                label: "Rejected",
                value: stats.rejected_applications,
                icon: XCircle,
                tint: "bg-rose-50 text-rose-700",
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl bg-white p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between gap-3"
                >
                  <div
                    className={`h-9 w-9 rounded-full flex items-center justify-center ${kpi.tint}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-gray-900">
                      {kpi.value}
                    </p>
                    <p className="text-xs font-medium text-gray-500 mt-0.5">
                      {kpi.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Recent Application Activity */}
            <div className="lg:col-span-5 rounded-2xl bg-white border border-gray-200/80 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-gray-900">
                  Recent Application Activity
                </h2>
                <Link
                  href="/student/applications"
                  className="text-xs font-semibold text-[#0a1931] hover:underline"
                >
                  View tracker
                </Link>
              </div>
              {stats.recent_activity.length === 0 ? (
                <EmptyState
                  title="No activity yet"
                  description="Apply to an opportunity to track your recruitment timeline."
                />
              ) : (
                <div className="space-y-4">
                  {stats.recent_activity.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 last:border-0 last:pb-0"
                    >
                      <div className="space-y-1">
                        <StatusBadge status={item.new_status} />
                        {item.remarks && (
                          <p className="text-xs text-gray-600">{item.remarks}</p>
                        )}
                      </div>
                      <span className="text-[11px] text-gray-400 shrink-0">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recommended Opportunities */}
            <div className="lg:col-span-7 rounded-2xl bg-white border border-gray-200/80 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-gray-900">
                  Recommended Opportunities
                </h2>
                <Link
                  href="/student/opportunities"
                  className="text-xs font-semibold text-[#0a1931] hover:underline inline-flex items-center gap-1"
                >
                  Explore all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {stats.recommended_opportunities.length === 0 ? (
                <EmptyState
                  title="All caught up!"
                  description="You have applied to all currently open drives."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {stats.recommended_opportunities.map((opp) => (
                    <Link
                      key={opp.id}
                      href={`/student/opportunities/${opp.id}`}
                      className="rounded-2xl bg-[#ffffff] p-4 border border-gray-100 hover:border-[#0a1931]/40 transition-all flex flex-col justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#0a1931]">
                          {opp.company?.name}
                        </p>
                        <h3 className="text-sm font-bold text-gray-900 mt-0.5 line-clamp-1">
                          {opp.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-gray-700 border border-gray-200">
                          {opp.work_mode}
                        </span>
                        {opp.package_label && (
                          <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0a1931]">
                            {opp.package_label}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
