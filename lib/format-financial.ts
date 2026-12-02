/**
 * Central financial formatting for the score evidence surface.
 *
 * The rest of the app has its own legacy helpers; this module is the single
 * source of truth for the evidence pages so prices, compact values, ratios and
 * score contributions never drift apart.
 */

const decimal = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

const compactNumber = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function currencyPrefix(currency: string): string {
  try {
    const part = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((item) => item.type === "currency");
    return part?.value ?? `${currency} `;
  } catch {
    return `${currency} `;
  }
}

function fixed(value: number, digits: number): string {
  return value.toFixed(digits);
}

/** $125.40, -$1.20, +$2.06. */
export function formatPrice(
  value: number | null | undefined,
  currency = "USD",
  options: { digits?: number; sign?: boolean } = {},
): string {
  if (!isFiniteNumber(value)) return "N/A";
  const digits = options.digits ?? 2;
  const sign = options.sign && value > 0 ? "+" : "";
  return `${sign}${new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    currencySign: "standard",
  }).format(value)}`;
}

/** $12.45B, $4.25M, $500.00K, -$1.25B. */
export function formatCompactFinancial(
  value: number | null | undefined,
  currency = "USD",
): string {
  if (!isFiniteNumber(value)) return "N/A";
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  const prefix = currencyPrefix(currency);
  if (abs >= 1_000_000_000_000) {
    return `${sign}${prefix}${fixed(abs / 1_000_000_000_000, 2)}T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}${prefix}${fixed(abs / 1_000_000_000, 2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${prefix}${fixed(abs / 1_000_000, 2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${prefix}${fixed(abs / 1_000, 2)}K`;
  }
  return `${sign}${prefix}${fixed(abs, 2)}`;
}

export function formatMarketCap(
  value: number | null | undefined,
  currency = "USD",
): string {
  return formatCompactFinancial(value, currency);
}

export function formatRevenue(
  value: number | null | undefined,
  currency = "USD",
): string {
  return formatCompactFinancial(value, currency);
}

export function formatCashFlow(
  value: number | null | undefined,
  currency = "USD",
): string {
  return formatCompactFinancial(value, currency);
}

/** $2.45. */
export function formatEps(
  value: number | null | undefined,
  currency = "USD",
): string {
  return formatPrice(value, currency, { digits: 2 });
}

/** 18.5% from 0.185, or 18.5% from 18.5 with alreadyPercent. */
export function formatPercent(
  value: number | null | undefined,
  options: {
    digits?: number;
    alreadyPercent?: boolean;
    signed?: boolean;
  } = {},
): string {
  if (!isFiniteNumber(value)) return "N/A";
  const digits = options.digits ?? 1;
  const percent = options.alreadyPercent ? value : value * 100;
  const rounded = Number(percent.toFixed(digits));
  const sign = options.signed && rounded > 0 ? "+" : "";
  return `${sign}${fixed(rounded, digits)}%`;
}

export function formatSignedPercent(
  value: number | null | undefined,
  digits = 1,
): string {
  return formatPercent(value, { digits, signed: true });
}

export function formatMargin(
  value: number | null | undefined,
  options: { digits?: number; alreadyPercent?: boolean } = {},
): string {
  return formatPercent(value, options);
}

/** 24.6x. */
export function formatMultiple(
  value: number | null | undefined,
  digits = 1,
): string {
  if (!isFiniteNumber(value)) return "N/A";
  return `${fixed(value, digits)}x`;
}

/** 1.24, used for ratios that are not multiples. */
export function formatRatio(
  value: number | null | undefined,
  digits = 2,
): string {
  if (!isFiniteNumber(value)) return "N/A";
  return fixed(value, digits);
}

/** 82/100. */
export function formatScore(value: number | null | undefined): string {
  if (!isFiniteNumber(value)) return "N/A";
  return `${Math.round(value)}/100`;
}

/** 5.0 / 6.0, preserving one decimal only when the input has one. */
export function formatPoints(
  points: number | null | undefined,
  maxPoints: number | null | undefined,
): string {
  if (!isFiniteNumber(points) || !isFiniteNumber(maxPoints)) return "N/A";
  const digits = (candidate: number) => (Number.isInteger(candidate) ? 0 : 1);
  return `${fixed(points, digits(points))} / ${fixed(
    maxPoints,
    digits(maxPoints),
  )}`;
}

/** +2.4 pp, -1.2 pp. */
export function formatPercentagePoints(
  value: number | null | undefined,
  digits = 1,
): string {
  if (!isFiniteNumber(value)) return "N/A";
  const rounded = Number(value.toFixed(digits));
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${fixed(rounded, digits)} pp`;
}

export function formatSignedCurrency(
  value: number | null | undefined,
  currency = "USD",
): string {
  return formatPrice(value, currency, { sign: true });
}

/** 32.9B, 281.4M, 1.2K. */
export function formatCompactNumber(value: number | null | undefined): string {
  if (!isFiniteNumber(value)) return "N/A";
  return compactNumber.format(value);
}

export function formatPlainNumber(
  value: number | null | undefined,
  digits = 2,
): string {
  if (!isFiniteNumber(value)) return "N/A";
  return decimal.format(Number(value.toFixed(digits)));
}

/**
 * Formats a metric-level evidence value using the scoring engine's unit.
 * This is presentation only: the points and status are never recalculated.
 */
export function formatMetricValue(
  value: number | string | null | undefined,
  unit: string | null | undefined,
  currency = "USD",
): string {
  if (typeof value === "string") return value.trim() || "N/A";
  if (!isFiniteNumber(value)) return "N/A";
  const normalized = (unit ?? "").trim();
  const lower = normalized.toLowerCase();

  if (lower === "%" || lower === "percent") {
    return formatPercent(value, { alreadyPercent: true });
  }
  if (lower === "pp" || lower.includes("percentage point")) {
    return formatPercentagePoints(value);
  }
  if (lower === "x" || lower.includes("multiple") || lower === "ratio") {
    return formatMultiple(value);
  }
  if (lower === "score") {
    return formatScore(value);
  }
  if (lower.includes("percentile")) {
    const rounded = Math.round(value);
    const mod100 = Math.abs(rounded) % 100;
    const suffix =
      mod100 >= 11 && mod100 <= 13
        ? "th"
        : Math.abs(rounded) % 10 === 1
          ? "st"
          : Math.abs(rounded) % 10 === 2
            ? "nd"
            : Math.abs(rounded) % 10 === 3
              ? "rd"
              : "th";
    return `${rounded}${suffix} percentile`;
  }
  if (lower.includes("usd") || normalized.includes("$")) {
    return formatCompactFinancial(value, currency);
  }
  if (lower === "index") {
    return formatPlainNumber(value, 1);
  }
  if (lower.includes("slope")) {
    return formatPlainNumber(value, 3);
  }
  if (lower.includes("share") || lower.includes("employee")) {
    return formatCompactNumber(value);
  }
  if (!normalized) {
    return formatPlainNumber(value, 2);
  }
  return `${formatPlainNumber(value, 2)} ${normalized}`;
}

/** Re-export the shared date label used alongside these figures. */
export { formatDate } from "./format";

/** Short, stable initials for the logo fallback. */
export function initialsFromCompany(name: string): string {
  const stopWords = new Set([
    "inc",
    "incorporated",
    "corp",
    "corporation",
    "co",
    "company",
    "ltd",
    "limited",
    "plc",
    "se",
    "sa",
    "nv",
    "n.v.",
    "holdings",
    "holding",
    "group",
    "technologies",
    "technology",
    "class",
  ]);
  const words = name
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !stopWords.has(word.toLowerCase()));
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const single = words[0] ?? name.replace(/[^A-Za-z0-9]/g, "");
  return single.slice(0, 2).toUpperCase() || "NA";
}
