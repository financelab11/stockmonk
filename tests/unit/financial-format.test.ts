import { describe, expect, it } from "vitest";
import {
  formatCompactFinancial,
  formatEps,
  formatMarketCap,
  formatMetricValue,
  formatMultiple,
  formatPercent,
  formatPercentagePoints,
  formatPoints,
  formatPrice,
  formatRevenue,
  formatScore,
  initialsFromCompany,
} from "@/lib/format-financial";

describe("financial formatting", () => {
  it("formats USD prices and negative values consistently", () => {
    expect(formatPrice(125.4)).toBe("$125.40");
    expect(formatPrice(-1.2)).toBe("-$1.20");
    expect(formatPrice(2.06, "USD", { sign: true })).toBe("+$2.06");
    expect(formatPrice(null)).toBe("N/A");
    expect(formatPrice(Number.NaN)).toBe("N/A");
    expect(formatPrice(Number.POSITIVE_INFINITY)).toBe("N/A");
    expect(formatEps(2.45)).toBe("$2.45");
  });

  it("uses compact K/M/B/T values with two decimals", () => {
    expect(formatCompactFinancial(12_450_000_000)).toBe("$12.45B");
    expect(formatCompactFinancial(4_250_000_000)).toBe("$4.25B");
    expect(formatCompactFinancial(-1_250_000_000)).toBe("-$1.25B");
    expect(formatCompactFinancial(3_990_000_000_000)).toBe("$3.99T");
    expect(formatMarketCap(856_976_848)).toBe("$856.98M");
    expect(formatRevenue(12_000)).toBe("$12.00K");
    expect(formatCompactFinancial(null)).toBe("N/A");
  });

  it("formats percentages, margins, multiples and scores", () => {
    expect(formatPercent(0.185)).toBe("18.5%");
    expect(formatPercent(-0.0124)).toBe("-1.2%");
    expect(formatPercent(0.0124, { signed: true })).toBe("+1.2%");
    expect(formatMultiple(24.6)).toBe("24.6x");
    expect(formatMultiple(null)).toBe("N/A");
    expect(formatScore(82)).toBe("82/100");
    expect(formatPoints(5.34, 6)).toBe("5.3 / 6");
    expect(formatPoints(5, 5)).toBe("5 / 5");
    expect(formatPercentagePoints(-1.24)).toBe("-1.2 pp");
    expect(formatPercentagePoints(2.4)).toBe("+2.4 pp");
  });

  it("formats metric evidence units without leaking raw values", () => {
    expect(formatMetricValue(83.4, "%")).toBe("83.4%");
    expect(formatMetricValue(32_872_087_103, "USD")).toBe("$32.87B");
    expect(formatMetricValue(24.6, "x")).toBe("24.6x");
    expect(formatMetricValue(82, "score")).toBe("82/100");
    expect(formatMetricValue(100, "cheapness percentile")).toBe(
      "100th percentile",
    );
    expect(formatMetricValue("Yes", "")).toBe("Yes");
    expect(formatMetricValue(null, "%")).toBe("N/A");
  });

  it("builds stable company initials for logo fallbacks", () => {
    expect(initialsFromCompany("Berkshire Hathaway Inc.")).toBe("BH");
    expect(initialsFromCompany("Apple Inc.")).toBe("AP");
    expect(initialsFromCompany("")).toBe("NA");
  });
});
