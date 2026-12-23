import type { ApplicationStatus } from "@/types";

const STATUS_STYLES: Record<
  ApplicationStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  APPLIED: {
    label: "Applied",
    bg: "bg-slate-100",
    text: "text-slate-700",
    dot: "bg-slate-500",
  },
  SHORTLISTED: {
    label: "Shortlisted",
    bg: "bg-[#eff6ff]",
    text: "text-[#0a1931]",
    dot: "bg-[#0a1931]",
  },
  ASSESSMENT: {
    label: "Assessment",
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
  },
  INTERVIEW: {
    label: "Interview",
    bg: "bg-violet-50",
    text: "text-violet-700",
    dot: "bg-violet-500",
  },
  SELECTED: {
    label: "Selected",
    bg: "bg-emerald-100",
    text: "text-emerald-800",
    dot: "bg-emerald-600",
  },
  REJECTED: {
    label: "Rejected",
    bg: "bg-rose-50",
    text: "text-rose-700",
    dot: "bg-rose-500",
  },
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.bg} ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
