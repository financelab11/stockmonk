import fs from "node:fs";
import path from "node:path";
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

const logoFiles = new Map<string, string | null>();

/** US logos live directly in public/logos. */
function resolveLogoFile(ticker: string): string | null {
  const safe = logoFileName(ticker);
  if (logoFiles.has(safe)) return logoFiles.get(safe) ?? null;
  const pngPath = path.join(process.cwd(), "public", "logos", `${safe}.png`);
  const svgPath = path.join(process.cwd(), "public", "logos", `${safe}.svg`);
  const file = fs.existsSync(pngPath)
    ? `${safe}.png`
    : fs.existsSync(svgPath)
      ? `${safe}.svg`
      : null;
  logoFiles.set(safe, file);
  return file;
}

function hash(value: string): number {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0;
  }
  return result;
}

/** Server-rendered logo for server components. Client components use StockLogo. */
export function StockLogoStatic({
  ticker,
  size = 40,
  className = "",
  priority = false,
  initials,
}: {
  ticker: string;
  size?: number;
  className?: string;
  priority?: boolean;
  initials?: string;
}) {
  const logoFile = resolveLogoFile(ticker);
  const src = logoFile ? `/logos/${logoFile}` : null;
  const color = PALETTE[hash(ticker) % PALETTE.length];
  const fallback =
    initials?.trim().slice(0, 2).toUpperCase() ||
    ticker.replace(/[^A-Z0-9]/g, "").slice(0, 2);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="size-full object-contain p-[10%]"
        />
      ) : (
        <span
          className={`flex size-full items-center justify-center font-semibold ${color}`}
          style={{ fontSize: Math.max(10, size * 0.32) }}
        >
          {fallback}
        </span>
      )}
    </span>
  );
}

