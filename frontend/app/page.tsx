"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAuth, getRoleHomeRoute } from "@/components/common/AuthProvider";
import { CampusDriveIllustration } from "@/components/common/CampusDriveIllustration";
import { Logo } from "@/components/common/Logo";
import { opportunityService } from "@/services/api";
import type { Opportunity } from "@/types";

const DEPARTMENTS = [
  "All",
  "Development & IT",
  "Design & Creative",
  "Data & Analytics",
  "Robotics & Hardware",
];

function getDaysLeft(deadline: string): number {
  const diff = new Date(deadline).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function HomePage() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeOpp, setActiveOpp] = useState<Opportunity | null>(null);

  useEffect(() => {
    let active = true;
    opportunityService
      .list({ activeOnly: true, sortBy: "deadline" })
      .then((list) => {
        if (active) setOpportunities(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = opportunities.filter((opp) => {
    const matchesDept =
      selectedDept === "All" || opp.category === selectedDept;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      opp.title.toLowerCase().includes(q) ||
      (opp.company?.name.toLowerCase().includes(q) ?? false) ||
      opp.required_skills.some((s) => s.toLowerCase().includes(q));
    return matchesDept && matchesQuery;
  });

  const openDrivesCount = opportunities.filter(
    (o) => getDaysLeft(o.application_deadline) > 0
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0a1931]">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#e2e8f0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/">
            <Logo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#163172]">
            <a href="#about" className="hover:text-[#0a1931] transition-colors">
              About
            </a>
            <a
              href="#positions"
              className="hover:text-[#0a1931] transition-colors"
            >
              Open Positions
            </a>
            <a
              href="#contact"
              className="hover:text-[#0a1931] transition-colors"
            >
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href={getRoleHomeRoute(user.role)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a1931] px-4 py-2 text-sm font-semibold text-white hover:bg-[#050d1a] transition-colors"
              >
                Go to Portal
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 py-2 text-sm font-semibold text-[#0a1931] hover:text-[#0a1931] transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a1931] px-4 py-2 text-sm font-semibold text-white hover:bg-[#050d1a] transition-colors"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero Section (matching CredXhire layout) */}
      <section className="bg-hero-glow border-b border-[#e2e8f0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0a1931]">
              Campus Placement Platform • 2027 Season
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0a1931] leading-[1.12]">
              We&apos;re building a better way to place campus talent.
            </h1>
            <p className="text-base sm:text-lg text-[#163172] max-w-xl leading-relaxed">
              PlacementHub connects verified students with genuine campus
              opportunities — enforcing eligibility automatically and tracking
              every round from application to offer.
            </p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4 pt-2">
              <a
                href="#positions"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0a1931] px-6 py-3 text-sm font-semibold text-white hover:bg-[#050d1a] transition-colors shadow-xs"
              >
                Explore Open Positions
              </a>
              <a
                href="#about"
                className="text-sm font-semibold text-[#0a1931] hover:text-[#0a1931] transition-colors inline-flex items-center gap-1"
              >
                Learn About PlacementHub →
              </a>
            </div>
          </div>

          {/* Right Editorial Illustration ("Campus Drive Pulse") */}
          <div className="lg:col-span-5">
            <CampusDriveIllustration openDrivesCount={openDrivesCount} />
          </div>
        </div>
      </section>

      {/* #about — 3 Verification-First Pillars */}
      <section
        id="about"
        className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-20 border-b border-[#e2e8f0]"
      >
        <div className="max-w-2xl mb-10 space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0a1931]">
            About PlacementHub
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a1931]">
            Verification-first campus recruitment.
          </h2>
          <p className="text-sm sm:text-base text-[#163172] leading-relaxed">
            PlacementHub replaces scattered notices and spreadsheets with a
            single reliable platform for students, placement officers, and
            administrators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "Verified student eligibility",
              text: "CGPA and department criteria are checked automatically before applications reach recruiters.",
              icon: ShieldCheck,
            },
            {
              title: "Genuine campus opportunities",
              text: "Every drive is published and governed by authorized college Placement Officers.",
              icon: Building2,
            },
            {
              title: "More transparent hiring stages",
              text: "Auditable status history and scheduled interview rounds keep every candidate informed.",
              icon: Users,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl bg-white p-6 border border-[#e2e8f0] space-y-4"
              >
                <div className="h-10 w-10 rounded-lg bg-[#eff6ff] text-[#0a1931] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#0a1931]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#163172] leading-relaxed">
                  {item.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* #positions — Open Positions Section */}
      <section
        id="positions"
        className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-20"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0a1931]">
              Open Positions
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a1931]">
              Explore active campus drives
            </h2>
            <p className="text-sm text-[#163172]">
              Filter by domain or search by role, company, or required skill.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#1e3a8a] absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search roles or skills..."
              className="w-full rounded-lg border border-[#e2e8f0] bg-[#ffffff] pl-10 pr-4 py-2 text-sm text-[#0a1931] placeholder:text-[#1e3a8a] focus:border-[#0a1931] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Department Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {DEPARTMENTS.map((dept) => {
            const active = selectedDept === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDept(dept)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0a1931] text-white"
                    : "bg-[#ffffff] text-[#163172] border border-[#e2e8f0] hover:border-[#cbd5e1]"
                }`}
              >
                {dept}
              </button>
            );
          })}
        </div>

        {/* Position Rows (CredXhire clean bordered list style) */}
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-[#ffffff] border border-[#e2e8f0]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-[#ffffff] p-10 text-center">
            <p className="text-sm font-semibold text-[#0a1931]">
              No open positions match your filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedDept("All");
                setSearchQuery("");
              }}
              className="mt-3 text-xs font-semibold text-[#0a1931] hover:underline cursor-pointer"
            >
              Show all positions
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((opp) => {
              const daysLeft = getDaysLeft(opp.application_deadline);
              const isOpen = daysLeft > 0;
              return (
                <div
                  key={opp.id}
                  className="rounded-2xl bg-white p-5 sm:p-6 border border-[#e2e8f0] hover:border-[#0a1931]/50 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isOpen
                            ? "bg-[#eff6ff] text-[#0a1931]"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {isOpen ? "Open" : "Closed"}
                      </span>
                      <span className="text-xs font-semibold text-[#163172]">
                        {opp.company?.name} • {opp.category}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-[#0a1931]">
                      {opp.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#163172]">
                      {opp.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#1e3a8a]" />
                          {opp.location} ({opp.work_mode})
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#1e3a8a]" />
                        {opp.job_type.replace("_", " ")}
                      </span>
                      {opp.package_label && (
                        <span className="font-semibold text-[#0a1931]">
                          {opp.package_label}
                        </span>
                      )}
                      {opp.minimum_cgpa && (
                        <span className="inline-flex items-center gap-1 text-[#0a1931] font-semibold">
                          <Sparkles className="w-3.5 h-3.5" />
                          Min {opp.minimum_cgpa.toFixed(1)} CGPA
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-[#1e3a8a] hidden sm:inline">
                      {isOpen ? `${daysLeft}d left` : "Deadline passed"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveOpp(opp)}
                      className="rounded-lg border border-[#e2e8f0] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#0a1931] hover:border-[#0a1931] hover:text-[#0a1931] transition-colors cursor-pointer"
                    >
                      View Details
                    </button>
                    <Link
                      href={
                        user?.role === "STUDENT"
                          ? `/student/opportunities/${opp.id}`
                          : "/login"
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a1931] px-4 py-2 text-xs font-semibold text-white hover:bg-[#050d1a] transition-colors"
                    >
                      Apply
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* #contact — Clean 3-Column White Footer */}
      <footer
        id="contact"
        className="mt-auto bg-white text-[#0a1931] border-t border-[#e2e8f0] py-14 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-[#e2e8f0]">
            <div className="space-y-3">
              <Logo size="sm" />
              <p className="text-xs text-[#163172] leading-relaxed max-w-xs">
                Trust. Verify. Connect. One platform for every campus placement
                opportunity and complete career tracking.
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1e3a8a] mb-3">
                Platform
              </p>
              <a
                href="#positions"
                className="block py-1.5 text-sm text-[#163172] hover:text-[#0a1931]"
              >
                Open Positions
              </a>
              <a
                href="#about"
                className="block py-1.5 text-sm text-[#163172] hover:text-[#0a1931]"
              >
                About
              </a>
              <Link
                href="/login"
                className="block py-1.5 text-sm text-[#163172] hover:text-[#0a1931]"
              >
                Portal Login
              </Link>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1e3a8a] mb-3">
                Placement Cell
              </p>
              <a
                href="mailto:placement-cell@placementhub.edu"
                className="block py-1.5 text-sm text-[#163172] hover:text-[#0a1931]"
              >
                placement-cell@placementhub.edu
              </a>
              <p className="text-xs text-[#1e3a8a] mt-2">
                Training &amp; Placement Office
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#1e3a8a]">
            <span>© 2026 PlacementHub</span>
            <span>Smart Campus Placement Management Platform</span>
          </div>
        </div>
      </footer>

      {/* Inline Position Details Modal */}
      {activeOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#e2e8f0] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0a1931]">
                  {activeOpp.company?.name} • {activeOpp.category}
                </p>
                <h3 className="text-xl font-bold text-[#0a1931] mt-1">
                  {activeOpp.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveOpp(null)}
                className="text-[#1e3a8a] hover:text-[#0a1931]"
                aria-label="Close position details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-[#eff6ff] text-[#0a1931] px-3 py-1 font-semibold">
                {activeOpp.work_mode}
              </span>
              <span className="rounded-full bg-[#ffffff] border border-[#e2e8f0] text-[#0a1931] px-3 py-1 font-semibold">
                {activeOpp.job_type.replace("_", " ")}
              </span>
              {activeOpp.package_label && (
                <span className="rounded-full bg-[#ffffff] border border-[#e2e8f0] text-[#0a1931] px-3 py-1 font-semibold">
                  {activeOpp.package_label}
                </span>
              )}
            </div>

            <p className="text-sm text-[#163172] leading-relaxed">
              {activeOpp.description}
            </p>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1e3a8a] mb-2">
                Required Skills
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeOpp.required_skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-md bg-[#ffffff] border border-[#e2e8f0] px-2.5 py-1 text-xs font-medium text-[#0a1931]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#ffffff] border border-[#e2e8f0] p-4 space-y-2 text-xs">
              <p className="font-semibold text-[#0a1931] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0a1931]" />
                Eligibility: {activeOpp.eligibility_criteria}
              </p>
              <p className="text-[#163172] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#0a1931]" />
                Deadline:{" "}
                {new Date(activeOpp.application_deadline).toLocaleDateString()}
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveOpp(null)}
                className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-xs font-semibold text-[#163172]"
              >
                Close
              </button>
              <Link
                href={
                  user?.role === "STUDENT"
                    ? `/student/opportunities/${activeOpp.id}`
                    : "/login"
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a1931] px-5 py-2 text-xs font-semibold text-white hover:bg-[#050d1a]"
              >
                Proceed to Apply
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
