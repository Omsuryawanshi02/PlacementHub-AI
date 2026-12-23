import React from "react";
import { Check, Sparkles } from "lucide-react";

export function CampusDriveIllustration({
  openDrivesCount,
}: {
  openDrivesCount: number;
}) {
  return (
    <div className="relative w-full max-w-md mx-auto py-8 px-4 select-none">
      {/* Soft Layered Blue Backdrop Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-[44px] bg-gradient-to-br from-[#eff6ff] via-[#dbeafe]/70 to-[#eff6ff] blur-xl opacity-90"
      />

      <div className="relative">
        {/* Main Calendar Card */}
        <div className="relative mx-auto w-[88%] -rotate-2 rounded-2xl bg-white border-2 border-[#0a1931] shadow-[8px_8px_0px_#dbeafe] px-6 pt-8 pb-12 transition-transform duration-300 hover:-rotate-1">
          {/* Calendar Ring Clips */}
          <div className="absolute -top-3.5 left-14 h-7 w-3 rounded-full bg-white border-2 border-[#0a1931]" />
          <div className="absolute -top-3.5 right-14 h-7 w-3 rounded-full bg-white border-2 border-[#0a1931]" />

          {/* Subtle Top Accent Bar */}
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0a1931]">
              <Sparkles className="w-3 h-3 text-[#1e3a8a]" />
              2027 Campus Season
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1e3a8a]">
              <span className="h-2 w-2 rounded-full bg-[#2563eb] animate-pulse" />
              Live
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0a1931] text-center">
            Drive Pulse
          </h2>
          <p className="text-xs font-medium text-[#163172] text-center mt-1">
            Verified campus opportunities &amp; stage tracking
          </p>
        </div>

        {/* Overlapping Foreground Banner Card */}
        <div className="relative -mt-7 ml-auto w-[86%] rounded-2xl bg-[#0a1931] text-white border-2 border-[#0a1931] shadow-[6px_6px_0px_#bfdbfe] px-6 py-4 flex items-center justify-between gap-4 transition-transform duration-300 hover:-translate-y-0.5">
          <div>
            <p className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {openDrivesCount} Open Drives
            </p>
            <p className="text-xs text-[#bfdbfe] mt-0.5">
              Eligibility &amp; deadlines verified
            </p>
          </div>

          {/* Verified Checkmark Badge */}
          <div className="relative shrink-0">
            <div className="h-11 w-11 rounded-full bg-white text-[#0a1931] flex items-center justify-center shadow-md ring-4 ring-[#1e3a8a]/50">
              <Check className="w-5 h-5 stroke-[3]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
