"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { PortalShell } from "@/components/layout/PortalShell";
import { useAuth } from "@/components/common/AuthProvider";
import { useToast } from "@/components/common/ToastProvider";
import { ErrorState, LoadingSkeleton } from "@/components/common/StateViews";
import { JDAnalyzerModal } from "@/components/opportunities/JDAnalyzerModal";
import { ApiError, applicationService, opportunityService } from "@/services/api";
import type { Opportunity } from "@/types";

function OpportunityDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [opp, setOpp] = useState<Opportunity | null>(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);

  const load = useCallback(async () => {
    if (!user || !params.id) return;
    try {
      const [detail, apps] = await Promise.all([
        opportunityService.getById(params.id),
        applicationService.listMine(user.id),
      ]);
      setOpp(detail);
      setAlreadyApplied(apps.some((a) => a.opportunity_id === detail.id));
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load opportunity."
      );
    } finally {
      setLoading(false);
    }
  }, [user, params.id]);

  useEffect(() => {
    if (!user || !params.id) return;
    let active = true;
    Promise.all([
      opportunityService.getById(params.id),
      applicationService.listMine(user.id),
    ])
      .then(([detail, apps]) => {
        if (!active) return;
        setNowMs(Date.now());
        setOpp(detail);
        setAlreadyApplied(apps.some((a) => a.opportunity_id === detail.id));
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load opportunity."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, params.id]);

  const handleApply = async () => {
    if (!user || !opp) return;
    setApplying(true);
    try {
      await applicationService.apply(opp.id, user);
      showToast("Application submitted successfully!", "success");
      router.push("/student/applications");
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Unable to apply.",
        "error"
      );
    } finally {
      setApplying(false);
    }
  };

  const deadlinePassed =
    opp && nowMs > 0
      ? new Date(opp.application_deadline).getTime() <= nowMs
      : false;
  const meetsCgpa =
    !opp?.minimum_cgpa || (user?.cgpa ?? 0) >= opp.minimum_cgpa;
  const canApply =
    Boolean(opp?.is_active) && !alreadyApplied && !deadlinePassed && meetsCgpa;

  return (
    <PortalShell
      allowedRoles={["STUDENT"]}
      title="Opportunity Details"
      subtitle="Review role responsibilities, required skills, and eligibility before applying."
    >
      <div className="mb-5">
        <Link
          href="/student/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a1931] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Opportunities
        </Link>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : error || !opp ? (
        <ErrorState
          message={error ?? "Opportunity not found."}
          onRetry={load}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 rounded-2xl bg-white p-6 sm:p-8 border border-gray-200/80 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="h-14 w-14 rounded-full bg-[#ffffff] border border-[#e2e8f0] flex items-center justify-center font-bold text-lg text-[#0a1931]">
                  {opp.company?.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    {opp.title}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#0a1931]" />
                    {opp.company?.name} • {opp.company?.industry}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#eff6ff] text-[#0a1931] px-4 py-2 text-xs font-semibold hover:bg-[#e2e8f0] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Analyze JD with AI
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-violet-50 text-violet-700 px-3 py-1 text-xs font-semibold">
                {opp.work_mode}
              </span>
              <span className="rounded-full bg-[#ffffff] text-[#0a1931] px-3 py-1 text-xs font-semibold">
                {opp.job_type.replace("_", " ")}
              </span>
              {opp.location && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 text-gray-700 px-3 py-1 text-xs font-medium">
                  <MapPin className="w-3.5 h-3.5" />
                  {opp.location}
                </span>
              )}
              {opp.package_label && (
                <span className="rounded-full bg-[#eff6ff] text-[#050d1a] px-3 py-1 text-xs font-bold">
                  {opp.package_label}
                </span>
              )}
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">
                Role Description
              </h3>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {opp.description}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">
                Required Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {opp.required_skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-[#ffffff] border border-[#e2e8f0] px-3.5 py-1 text-xs font-semibold text-[#0a1931]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Eligibility & Apply Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-white p-6 border border-gray-200/80 space-y-5">
              <h3 className="text-base font-bold text-gray-900">
                Eligibility &amp; Deadline
              </h3>

              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#0a1931] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-800">
                      Application Deadline
                    </p>
                    <p
                      className={`text-xs ${
                        deadlinePassed ? "text-rose-600 font-semibold" : "text-gray-600"
                      }`}
                    >
                      {new Date(opp.application_deadline).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  {meetsCgpa ? (
                    <CheckCircle2 className="w-4 h-4 text-[#0a1931] shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold text-gray-800">Criteria</p>
                    <p className="text-xs text-gray-600 mt-0.5">
                      {opp.eligibility_criteria}
                    </p>
                    {opp.minimum_cgpa && (
                      <p
                        className={`text-xs font-semibold mt-1 ${
                          meetsCgpa ? "text-[#0a1931]" : "text-rose-600"
                        }`}
                      >
                        Min CGPA: {opp.minimum_cgpa.toFixed(1)} (Yours:{" "}
                        {(user?.cgpa ?? 0).toFixed(2)})
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!canApply || applying}
                onClick={handleApply}
                className={`w-full rounded-full py-3 text-sm font-semibold transition-colors ${
                  canApply
                    ? "bg-[#0a1931] text-white hover:bg-[#050d1a] cursor-pointer"
                    : "bg-gray-100 text-gray-400 cursor-not-allowed"
                }`}
              >
                {alreadyApplied
                  ? "Already Applied"
                  : !opp.is_active
                  ? "Opportunity Inactive"
                  : deadlinePassed
                  ? "Deadline Passed"
                  : !meetsCgpa
                  ? "Eligibility Not Met"
                  : applying
                  ? "Submitting..."
                  : "Submit Application"}
              </button>
            </div>
          </div>
        </div>
      )}

      <JDAnalyzerModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        initialText={opp?.description ?? ""}
      />
    </PortalShell>
  );
}

export default function OpportunityDetailPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={3} />}>
      <OpportunityDetailContent />
    </Suspense>
  );
}
