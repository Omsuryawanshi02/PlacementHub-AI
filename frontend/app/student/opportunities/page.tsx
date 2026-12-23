"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  Search,
  Sparkles,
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
import { ApiError, applicationService, opportunityService } from "@/services/api";
import type { Application, Opportunity } from "@/types";

export default function StudentOpportunitiesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [myApps, setMyApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [workMode, setWorkMode] = useState("ALL");
  const [jobType, setJobType] = useState("ALL");
  const [sortBy, setSortBy] = useState<"deadline" | "newest" | "cgpa">("deadline");
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [opps, apps] = await Promise.all([
        opportunityService.list({
          activeOnly: true,
          search,
          work_mode: workMode,
          job_type: jobType,
          sortBy,
        }),
        applicationService.listMine(user.id),
      ]);
      setOpportunities(opps);
      setMyApps(apps);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load opportunities."
      );
    } finally {
      setLoading(false);
    }
  }, [user, search, workMode, jobType, sortBy]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      opportunityService.list({
        activeOnly: true,
        search,
        work_mode: workMode,
        job_type: jobType,
        sortBy,
      }),
      applicationService.listMine(user.id),
    ])
      .then(([opps, apps]) => {
        if (!active) return;
        setNowMs(Date.now());
        setOpportunities(opps);
        setMyApps(apps);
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
  }, [user, search, workMode, jobType, sortBy]);

  const appliedIds = new Set(myApps.map((a) => a.opportunity_id));

  const handleApply = async (opp: Opportunity) => {
    if (!user) return;
    setApplyingId(opp.id);
    try {
      await applicationService.apply(opp.id, user);
      showToast(`Applied to ${opp.title} at ${opp.company?.name}!`, "success");
      await load();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to apply.";
      showToast(msg, "error");
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <PortalShell
      allowedRoles={["STUDENT"]}
      title="Placement Opportunities"
      subtitle="Browse active campus drives, verify your CGPA eligibility, and apply before deadlines."
    >
      <div className="space-y-6">
        {/* Search, Filter & AI Analyzer Bar */}
        <div className="rounded-2xl bg-white p-4 border border-gray-200/80 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex-1 flex items-center gap-2 rounded-full bg-[#ffffff] border border-gray-200 px-4 py-2">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role, company, skill, or city..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 focus:outline-none"
              aria-label="Filter by work mode"
            >
              <option value="ALL">All Modes</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">Onsite</option>
            </select>

            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 focus:outline-none"
              aria-label="Filter by job type"
            >
              <option value="ALL">All Types</option>
              <option value="FULL_TIME">Full Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="PPO">PPO</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "deadline" | "newest" | "cgpa")
              }
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 focus:outline-none"
              aria-label="Sort opportunities"
            >
              <option value="deadline">Sort: Deadline</option>
              <option value="newest">Sort: Newest</option>
              <option value="cgpa">Sort: Min CGPA</option>
            </select>

            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#eff6ff] text-[#0a1931] px-4 py-2 text-xs font-semibold hover:bg-[#e2e8f0] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI JD Analyzer
            </button>
          </div>
        </div>

        {/* Listings */}
        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : opportunities.length === 0 ? (
          <EmptyState
            title="No matching opportunities"
            description="Try clearing your search or filters to see all active campus drives."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setWorkMode("ALL");
                  setJobType("ALL");
                }}
                className="rounded-full bg-[#0a1931] px-5 py-2 text-xs font-semibold text-white"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {opportunities.map((opp) => {
              const alreadyApplied = appliedIds.has(opp.id);
              const deadlinePassed =
                nowMs > 0 && new Date(opp.application_deadline).getTime() <= nowMs;
              const meetsCgpa =
                !opp.minimum_cgpa || (user?.cgpa ?? 0) >= opp.minimum_cgpa;
              const canApply = !alreadyApplied && !deadlinePassed && meetsCgpa;

              return (
                <div
                  key={opp.id}
                  className="rounded-2xl bg-white p-6 border border-[#e2e8f0] hover:border-[#0a1931]/40 transition-all flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <div className="h-12 w-12 rounded-full bg-[#ffffff] border border-[#e2e8f0] flex items-center justify-center font-bold text-[#0a1931] shrink-0">
                          {opp.company?.name.slice(0, 2).toUpperCase() ?? "PH"}
                        </div>
                        <div>
                          <Link
                            href={`/student/opportunities/${opp.id}`}
                            className="text-base font-bold text-gray-900 hover:text-[#0a1931]"
                          >
                            {opp.title}
                          </Link>
                          <p className="text-xs text-gray-500 mt-0.5">
                            by{" "}
                            <span className="font-semibold text-gray-800">
                              {opp.company?.name}
                            </span>{" "}
                            • {opp.category}
                          </p>
                        </div>
                      </div>
                      {alreadyApplied && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] text-[#0a1931] px-2.5 py-1 text-[11px] font-semibold shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          Applied
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-violet-50 text-violet-700 px-2.5 py-0.5 text-xs font-medium">
                        {opp.work_mode}
                      </span>
                      <span className="rounded-full bg-[#ffffff] text-[#0a1931] px-2.5 py-0.5 text-xs font-medium">
                        {opp.job_type.replace("_", " ")}
                      </span>
                      {opp.location && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 text-gray-700 px-2.5 py-0.5 text-xs font-medium">
                          <MapPin className="w-3 h-3" />
                          {opp.location}
                        </span>
                      )}
                      {opp.package_label && (
                        <span className="rounded-full bg-[#eff6ff] text-[#050d1a] px-2.5 py-0.5 text-xs font-semibold">
                          {opp.package_label}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {opp.required_skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-[#ffffff] border border-gray-200 px-2 py-0.5 text-[11px] font-medium text-gray-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs text-gray-600 line-clamp-2">
                      {opp.eligibility_criteria}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      <span
                        className={
                          deadlinePassed
                            ? "text-rose-600 font-semibold"
                            : "text-gray-600"
                        }
                      >
                        {deadlinePassed
                          ? "Deadline passed"
                          : `Due ${new Date(
                              opp.application_deadline
                            ).toLocaleDateString()}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/student/opportunities/${opp.id}`}
                        className="rounded-full border border-gray-200 px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1"
                      >
                        Details <ArrowRight className="w-3 h-3" />
                      </Link>
                      <button
                        type="button"
                        disabled={!canApply || applyingId === opp.id}
                        onClick={() => handleApply(opp)}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                          canApply
                            ? "bg-[#0a1931] text-white hover:bg-[#050d1a] cursor-pointer"
                            : "bg-gray-100 text-gray-400 cursor-not-allowed"
                        }`}
                      >
                        {alreadyApplied
                          ? "Applied"
                          : deadlinePassed
                          ? "Closed"
                          : !meetsCgpa
                          ? `Min ${opp.minimum_cgpa?.toFixed(1)} CGPA`
                          : applyingId === opp.id
                          ? "Applying..."
                          : "Apply Now"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <JDAnalyzerModal open={aiOpen} onClose={() => setAiOpen(false)} />
    </PortalShell>
  );
}
