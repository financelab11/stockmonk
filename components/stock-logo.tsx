"use client";

import { logoFileName } from "@/lib/logo-filename";

const PALETTE = [
  "bg-[#0b0b0b] text-white",
  "bg-[#333333] text-white",
  "bg-[#555555] text-white",
  "bg-[#f09819] text-[#0b0b0b]",
  "bg-[#1d652f] text-white",
  "bg-[#0891b2] text-white",
  "bg-[#8a8a8a] text-white",
  "bg-[#0b0b0b] text-white",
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

