import React from "react";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const iconDim =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const textSize =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-2xl"
      : "text-lg";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        className={`${iconDim} shrink-0`}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="10" fill="#0a1931" />
        <path d="M20 9L9 14.5L20 20L31 14.5L20 9Z" fill="#ffffff" />
        <path
          d="M13 17.5V23.5C13 25.5 16.1 27.5 20 27.5C23.9 27.5 27 25.5 27 23.5V17.5L20 21L13 17.5Z"
          fill="#93c5fd"
        />
        <path
          d="M29 15.5V23"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="29" cy="24.5" r="1.5" fill="#60a5fa" />
      </svg>
      <span className={`${textSize} font-extrabold tracking-tight text-[#0a1931]`}>
        Placement<span className="text-[#1e3a8a]">Hub</span>
      </span>
    </span>
  );
}
