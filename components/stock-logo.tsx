"use client";

import { logoFileName } from "@/lib/logo-filename";

const PALETTE = [
  "bg-[#17263c] text-white",
  "bg-[#355c7d] text-white",
  "bg-[#60758c] text-white",
  "bg-[#b99b65] text-[#17263c]",
  "bg-[#7b6daa] text-white",
  "bg-[#d47b54] text-white",
  "bg-[#16856b] text-white",
  "bg-[#0f1b2d] text-white",
];

function hash(value: string): number {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0;
  }
  return result;
}

/**
 * Shared logo component. It has no client-only code, so server components
 * render it on the server and client components bundle the same small markup.
 */
export function StockLogo({
  ticker,
  size = 40,
  className = "",
  priority = false,
  hideLogo = false,
}: {
  ticker: string;
  size?: number;
  className?: string;
  priority?: boolean;
  hideLogo?: boolean;
}) {
  const color = PALETTE[hash(ticker) % PALETTE.length];
  const initials = ticker.replace(/[^A-Z0-9]/g, "").slice(0, 2);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        className={`absolute inset-0 flex items-center justify-center font-semibold ${color}`}
        style={{ fontSize: Math.max(10, size * 0.32) }}
      >
        {initials}
      </span>
      {!hideLogo && (
        <img
          src={`/logos/${logoFileName(ticker)}.png`}
          alt=""
          width={size}
          height={size}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="relative size-full bg-white object-contain p-[16%]"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      )}
    </span>
  );
}

