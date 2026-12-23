"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, Globe, Mail, Plus, Search, Send, X } from "lucide-react";
import { PortalShell } from "@/components/layout/PortalShell";
import { useAuth } from "@/components/common/AuthProvider";
import { useToast } from "@/components/common/ToastProvider";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/common/StateViews";
import { ApiError, opportunityService, outreachService } from "@/services/api";
import type { Company, CompanyOutreach, OutreachChannel } from "@/types";

export default function OfficerOutreachPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [outreaches, setOutreaches] = useState<CompanyOutreach[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [outreachCompany, setOutreachCompany] = useState<Company | null>(null);
  const [contactEmail, setContactEmail] = useState("");
  const [channel, setChannel] = useState<OutreachChannel>("EMAIL");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const [addCompanyOpen, setAddCompanyOpen] = useState(false);
  const [newCompName, setNewCompName] = useState("");
  const [newCompIndustry, setNewCompIndustry] = useState("");
  const [newCompWebsite, setNewCompWebsite] = useState("");
  const [newCompDesc, setNewCompDesc] = useState("");
  const [addingCompany, setAddingCompany] = useState(false);

  const load = useCallback(async () => {
    try {
      const [comps, logs] = await Promise.all([
        opportunityService.listCompanies(),
        outreachService.list(),
      ]);
      setCompanies(comps);
      setOutreaches(logs);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load outreach data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([opportunityService.listCompanies(), outreachService.list()])
      .then(([comps, logs]) => {
        if (!active) return;
        setCompanies(comps);
        setOutreaches(logs);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load outreach data."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openOutreachModal = (company: Company) => {
    const slug = company.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    setOutreachCompany(company);
    setContactEmail(`campus-hiring@${slug}.example.com`);
    setChannel("EMAIL");
    setSubject(`Campus Placement Drive Invitation – ${company.name}`);
    setMessage(
      `Dear ${company.name} Talent Team,\n\nWe would like to invite you to participate in our 2027 campus placement season. Our verified students across CSE, IT, and ECE are ready for technical assessments and interviews.\n\nBest regards,\nTraining & Placement Cell`
    );
  };

  const handleSendOutreach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !outreachCompany) return;
    setSending(true);
    try {
      await outreachService.send({
        company_id: outreachCompany.id,
        contact_email: contactEmail,
        channel,
        subject,
        message,
        actor: user,
      });
      showToast(`Outreach sent to ${outreachCompany.name}!`, "success");
      setOutreachCompany(null);
      await load();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Failed to send outreach.",
        "error"
      );
    } finally {
      setSending(false);
    }
  };

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName.trim()) return;
    setAddingCompany(true);
    try {
      const created = await opportunityService.createCompany({
        name: newCompName,
        industry: newCompIndustry,
        website: newCompWebsite,
        description: newCompDesc,
      });
      showToast(`Added ${created.name} to partner companies!`, "success");
      setAddCompanyOpen(false);
      setNewCompName("");
      setNewCompIndustry("");
      setNewCompWebsite("");
      setNewCompDesc("");
      await load();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Failed to add company.",
        "error"
      );
    } finally {
      setAddingCompany(false);
    }
  };

  const filteredCompanies = companies.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      (c.industry?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <PortalShell
      allowedRoles={["PLACEMENT_OFFICER", "ADMIN"]}
      title="Partner Companies & Outreach"
      subtitle="Invite campus recruiters, coordinate upcoming drives, and track outreach communication."
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {/* Search & Add New Company Bar */}
          <div className="rounded-2xl bg-white p-4 border border-gray-200/80 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex flex-1 items-center gap-2 rounded-full bg-[#f8fafc] border border-[#e2e8f0] px-4 py-2">
              <Search className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search partner companies by name or industry..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setAddCompanyOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0a1931] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#050d1a] transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add New Company
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Partner Companies */}
            <div className="lg:col-span-7 rounded-2xl bg-white p-6 border border-gray-200/80 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#0a1931]">
                  Partner Companies
                </h2>
                <p className="text-xs text-[#163172] mt-0.5">
                  Reach out directly to invite companies or follow up on open drives.
                </p>
              </div>

              {filteredCompanies.length === 0 ? (
                <EmptyState
                  title="No matching companies"
                  description="Try clearing your search query."
                />
              ) : (
                <div className="space-y-3">
                  {filteredCompanies.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-xl bg-[#eff6ff] text-[#0a1931] flex items-center justify-center shrink-0">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#0a1931]">
                            {c.name}
                          </p>
                          <p className="text-xs text-[#163172]">
                            {c.industry}
                            {c.website && (
                              <span className="inline-flex items-center gap-1 ml-2 text-[#1e3a8a]">
                                <Globe className="w-3 h-3" />
                                {c.website.replace("https://", "")}
                              </span>
                            )}
                          </p>
                          {c.description && (
                            <p className="text-xs text-gray-500 mt-1">
                              {c.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openOutreachModal(c)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0a1931] px-4 py-2 text-xs font-semibold text-white hover:bg-[#050d1a] transition-colors shrink-0 cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Reach Out
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Outreach Log */}
            <div className="lg:col-span-5 rounded-2xl bg-white p-6 border border-gray-200/80 space-y-4">
              <h2 className="text-base font-bold text-[#0a1931]">
                Recent Outreach Log
              </h2>
              {outreaches.length === 0 ? (
                <EmptyState
                  title="No outreach sent yet"
                  description="Click Reach Out next to any partner company to start a conversation."
                />
              ) : (
                <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  {outreaches.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-xl border border-[#e2e8f0] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0a1931]">
                          {o.company_name}
                        </span>
                        <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[10px] font-bold text-[#0a1931]">
                          {o.channel}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#163172]">
                        {o.subject}
                      </p>
                      <p className="text-[11px] text-[#1e3a8a] line-clamp-3">
                        {o.message}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        To: {o.contact_email} •{" "}
                        {new Date(o.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reach Out Modal */}
      {outreachCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-[#e2e8f0] p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1e3a8a]">
                  Company Outreach
                </p>
                <h2 className="text-lg font-bold text-[#0a1931]">
                  Reach Out to {outreachCompany.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOutreachCompany(null)}
                className="text-gray-400 hover:text-gray-700"
                aria-label="Close outreach modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendOutreach} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0a1931] mb-1">
                    Recruiter Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm text-[#0a1931]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0a1931] mb-1">
                    Channel
                  </label>
                  <select
                    value={channel}
                    onChange={(e) =>
                      setChannel(e.target.value as OutreachChannel)
                    }
                    className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm text-[#0a1931]"
                  >
                    <option value="EMAIL">Email</option>
                    <option value="LINKEDIN">LinkedIn</option>
                    <option value="PHONE">Phone Follow-up</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0a1931] mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm text-[#0a1931]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0a1931] mb-1">
                  Message
                </label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm text-[#0a1931]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOutreachCompany(null)}
                  className="rounded-full border border-[#e2e8f0] px-4 py-2 text-xs font-semibold text-[#163172]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0a1931] px-5 py-2 text-xs font-semibold text-white hover:bg-[#050d1a] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sending ? "Sending..." : "Send Outreach"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Add New Company Modal */}
      {addCompanyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e2e8f0] p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1e3a8a]">
                  Partner Directory
                </p>
                <h2 className="text-lg font-bold text-[#0a1931]">
                  Add New Company
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddCompanyOpen(false)}
                className="text-gray-400 hover:text-gray-700"
                aria-label="Close add company modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCompany} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#0a1931] mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AetherGrid Labs"
                  value={newCompName}
                  onChange={(e) => setNewCompName(e.target.value)}
                  className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm text-[#0a1931]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0a1931] mb-1">
                    Industry
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. AI & SaaS"
                    value={newCompIndustry}
                    onChange={(e) => setNewCompIndustry(e.target.value)}
                    className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm text-[#0a1931]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0a1931] mb-1">
                    Website
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com"
                    value={newCompWebsite}
                    onChange={(e) => setNewCompWebsite(e.target.value)}
                    className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm text-[#0a1931]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0a1931] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Brief overview of the company and hiring focus..."
                  value={newCompDesc}
                  onChange={(e) => setNewCompDesc(e.target.value)}
                  className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm text-[#0a1931]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddCompanyOpen(false)}
                  className="rounded-full border border-[#e2e8f0] px-4 py-2 text-xs font-semibold text-[#163172]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingCompany}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0a1931] px-5 py-2 text-xs font-semibold text-white hover:bg-[#050d1a] disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {addingCompany ? "Adding..." : "Save Company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
