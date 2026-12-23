"use client";

import React, { useState } from "react";
import { Sparkles, X, CheckCircle2, AlertCircle } from "lucide-react";
import { aiService, ApiError } from "@/services/api";
import type { JDAnalysisResult } from "@/types";

export function JDAnalyzerModal({
  open,
  onClose,
  initialText = "",
}: {
  open: boolean;
  onClose: () => void;
  initialText?: string;
}) {
  const [text, setText] = useState(initialText);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JDAnalysisResult | null>(null);

  if (!open) return null;

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await aiService.analyzeJD(text);
      setResult(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to analyze job description right now."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[#ffffff] text-[#0a1931] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                AI Job Description Analyzer
              </h2>
              <p className="text-xs text-gray-500">
                Extract structured skills, qualifications, and responsibilities
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-3">
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste raw job description text here (min 20 characters)..."
            className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-[#0a1931] focus:outline-none"
          />
          {error && (
            <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-[#0a1931] px-5 py-2 text-sm font-semibold text-white hover:bg-[#050d1a] disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? "Analyzing..." : "Analyze JD"}
            </button>
          </div>
        </form>

        {result && (
          <div className="rounded-2xl bg-[#ffffff] border border-[#e2e8f0] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-gray-900">
                Role: {result.role}
              </span>
              <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                AI-generated — verify before relying
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Required Skills
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.required_skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-[#eff6ff] text-[#0a1931] px-3 py-1 text-xs font-semibold"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold uppercase tracking-wider text-gray-500 mb-1">
                  Experience Level
                </p>
                <p className="text-gray-800 font-medium">{result.experience_level}</p>
              </div>
              <div>
                <p className="font-semibold uppercase tracking-wider text-gray-500 mb-1">
                  Qualifications
                </p>
                <ul className="space-y-1 text-gray-700">
                  {result.qualifications.map((q) => (
                    <li key={q} className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0a1931]" />
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
                Key Responsibilities
              </p>
              <ul className="list-disc pl-5 text-xs text-gray-700 space-y-1">
                {result.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
