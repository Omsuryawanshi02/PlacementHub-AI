"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/common/StateViews";
import { dashboardService } from "@/services/api";
import type { OfficerDashboardStats } from "@/types";

export default function OfficerDashboardPage() {
  const [stats, setStats] = useState<OfficerDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await dashboardService.officer();
      setStats(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load officer dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardService
      .officer()
      .then((data) => {
        if (!active) return;
        setStats(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load officer dashboard."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PortalShell
      allowedRoles={["PLACEMENT_OFFICER", "ADMIN"]}
      title="Placement Officer Dashboard"
      subtitle="Monitor campus recruitment drives, applicant funnel stages, and student selections."
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !stats ? (
        <EmptyState
          title="No recruitment data"
          description="Publish an opportunity to begin tracking campus placements."
        />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                label: "Total Opportunities",
                value: stats.total_opportunities,
                icon: Briefcase,
                tint: "bg-[#eff6ff] text-[#0a1931]",
              },
              {
                label: "Total Applications",
                value: stats.total_applications,
                icon: ClipboardList,
                tint: "bg-blue-50 text-blue-700",
              },
              {
                label: "Active Drives",
                value: stats.active_drives,
                icon: TrendingUp,
                tint: "bg-amber-50 text-amber-700",
              },
              {
                label: "Shortlisted / In Process",
                value: stats.shortlisted_students,
                icon: CheckCircle2,
                tint: "bg-violet-50 text-violet-700",
              },
              {
                label: "Students Selected",
                value: stats.selected_students,
                icon: Award,
                tint: "bg-emerald-100 text-emerald-800",
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl bg-white p-5 border border-gray-200/80 shadow-xs space-y-3"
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white p-6 border border-gray-200/80">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-gray-900">
                  Applications by Recruitment Stage
                </h2>
                <Link
                  href="/officer/applications"
                  className="text-xs font-semibold text-[#0a1931] hover:underline"
                >
                  Manage pipeline
                </Link>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.stage_breakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0a1931" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 border border-gray-200/80">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-gray-900">
                  Applicants per Opportunity
                </h2>
                <Link
                  href="/officer/opportunities"
                  className="text-xs font-semibold text-[#0a1931] hover:underline"
                >
                  Manage drives
                </Link>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.opportunity_pipeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="applicants"
                      name="Applicants"
                      fill="#0a1931"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="selected"
                      name="Selected"
                      fill="#f59e0b"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
