import { describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 20_000 });
import {
  loadBaseline,
  loadDaily,
  loadPanel,
  loadStudy,
} from "@/lib/alpha-v2/data";
import { scoreUniverse } from "@/lib/alpha-v2/score";
import {
  replayBaseline,
  replayImproved,
  runStrategy,
} from "@/lib/alpha-v2/backtest";
import { runDailyStrategy } from "@/lib/alpha-v2/daily";
import {
  reproduceBaselineScore,
  validateBaselineTrades,
} from "@/lib/alpha-v2/validation";
import type { MonthlyPanel } from "@/lib/alpha-v2/types";

function baselineConfig() {
  return {
    id: "baseline-test",
    picks: 2,
    minMarketCap: 500_000_000,
    regime: "none" as const,
    costBps: 25,
    entryMode: "study" as const,
    startDate: "2016-11-30",
    endDate: "2026-11-30",
    pickSource: "generated" as const,
  };
}

describe("Alpha v2 exact reproduction", () => {
  it("loads the monthly panel, baseline ledger and daily store", () => {
    const panel = loadPanel();
    const baseline = loadBaseline();
    const study = loadStudy();
    const daily = loadDaily();
    expect(panel.companies.length).toBe(3917);
    expect(panel.dates.length).toBe(200);
    expect(panel.dates[0]).toBe("2010-04-30");
    expect(panel.dates.at(-1)).toBe("2026-11-30");
    expect(panel.memberships["2016"].length).toBeGreaterThan(2500);
    expect(baseline.picks.length).toBe(242);
    expect(baseline.trades.length).toBe(237);
    expect(baseline.monthly.length).toBe(119);
    expect(study.picks.length).toBe(363);
    expect(daily.tickers).toBeGreaterThan(190);
  });

  it("reproduces the published indicator components", () => {
    const panel = loadPanel();
    const baseline = loadBaseline();
    const published = baseline.picks.find(
      (pick) => pick.ticker === "LOGI" && pick.signalDate === "2016-11-30",
    )!;
    const candidate = scoreUniverse(panel, "2016-11-30", 500_000_000).find(
      (row) => row.ticker === "LOGI",
    )!;
    expect(candidate.components.trend).toBeCloseTo(published.components.trend, 12);
    expect(candidate.components.momentum6).toBeCloseTo(
      published.components.momentum6,
      12,
    );
    expect(
      Math.abs(candidate.components.macdHistPct - published.components.macdHistPct),
    ).toBeLessThan(1e-7);
    expect(candidate.components.rsi14).toBeCloseTo(published.components.rsi14, 9);
    expect(candidate.components.volatility12).toBeCloseTo(
      published.components.volatility12,
      12,
    );
    expect(candidate.components.distanceFrom6mHigh).toBeCloseTo(
      published.components.distanceFrom6mHigh,
      12,
    );
  });

  it("reproduces 119 of 121 monthly pick pairs, with two near-ties", () => {
    const panel = loadPanel();
    const baseline = loadBaseline();
    const result = reproduceBaselineScore(panel, baseline);
    expect(result.months).toBe(121);
    expect(result.exactMonths).toBe(119);
    expect(result.onePickMonths).toBe(2);
    expect(result.zeroPickMonths).toBe(0);
    expect(result.componentMaxError).toBeLessThan(0.01);
    const misses = result.matches.filter((match) => !match.exact);
    expect(misses.map((match) => match.signalDate).sort()).toEqual([
      "2020-02-29",
      "2024-01-31",
    ]);
  });

  it("reproduces the January 2017 portfolio return exactly", () => {
    const panel = loadPanel();
    const baseline = loadBaseline();
    const exact = replayBaseline(panel, baseline, 1e-6);
    expect(exact.monthly[0].engine).toBeCloseTo(
      0.03926182742532713,
      12,
    );
    expect(exact.withinTolerance).toBe(1);
    expect(exact.comparedMonths).toBe(119);
  });

  it("stays within cent-price precision for the baseline ledger", () => {
    const panel = loadPanel();
    const baseline = loadBaseline();
    const precision = replayBaseline(panel, baseline, 0.001);
    expect(precision.withinTolerance).toBeGreaterThanOrEqual(110);
    expect(precision.maxAbsoluteError).toBeLessThan(0.0021);
    expect(precision.meanAbsoluteError).toBeLessThan(0.0005);
  });

  it("reproduces the Trade Log net-return convention", () => {
    const baseline = loadBaseline();
    const validation = validateBaselineTrades(baseline);
    expect(validation.compared).toBeGreaterThan(230);
    expect(validation.maxAbsoluteError).toBeLessThan(1e-12);
    expect(validation.meanAbsoluteError).toBeLessThan(1e-12);
  });

  it("replays the improved ledger within cent-price precision", () => {
    const panel = loadPanel();
    const study = loadStudy();
    const exact = replayImproved(panel, study, 1e-6);
    const precision = replayImproved(panel, study, 0.001);
    expect(exact.comparedMonths).toBe(119);
    expect(precision.withinTolerance).toBeGreaterThanOrEqual(105);
    expect(precision.maxAbsoluteError).toBeLessThan(0.0026);
  });

  it("generates baseline results close to the workbook headline", () => {
    const panel = loadPanel();
    const result = runStrategy(panel, baselineConfig());
    expect(result.metrics.months).toBe(119);
    expect(result.metrics.cagr!).toBeGreaterThan(0.215);
    expect(result.metrics.cagr!).toBeLessThan(0.235);
    expect(result.metrics.sharpe!).toBeGreaterThan(0.78);
    expect(result.metrics.sharpe!).toBeLessThan(0.85);
    expect(result.metrics.maxDrawdown!).toBeLessThan(-0.55);
    expect(result.metrics.maxDrawdown!).toBeGreaterThan(-0.60);
  });

  it("does not use future data in the score", () => {
    const panel = loadPanel();
    const signal = "2020-06-30";
    const index = panel.dates.indexOf(signal);
    const truncated: MonthlyPanel = {
      ...panel,
      version: `${panel.version}-truncated-2020-06-30`,
      dates: panel.dates.slice(0, index + 1),
      companies: panel.companies.map((company) => ({
        ...company,
        price: company.price.slice(0, index + 1),
        mcap: company.mcap.slice(0, index + 1),
      })),
    };
    const full = scoreUniverse(panel, signal, 1_000_000_000)
      .slice(0, 3)
      .map((row) => row.ticker);
    const cut = scoreUniverse(truncated, signal, 1_000_000_000)
      .slice(0, 3)
      .map((row) => row.ticker);
    expect(cut).toEqual(full);
  });

  it("reports daily coverage gaps instead of filling them", () => {
    const daily = loadDaily();
    const excluded = new Set(
      Object.entries(daily.coverage)
        .filter(([, coverage]) => coverage.status === "missing")
        .map(([ticker]) => ticker),
    );
    expect(excluded.has("AABA")).toBe(true);
    expect(excluded.has("COOP")).toBe(true);
    expect(daily.biases.delisting).toContain("not available");
  });

  it("runs the next-open daily overlay and reveals deeper drawdowns", () => {
    const panel = loadPanel();
    const daily = loadDaily();
    const result = runDailyStrategy(panel, daily, {
      ...baselineConfig(),
      entryMode: "executable",
    });
    expect(result.metrics.days).toBeGreaterThan(2400);
    expect(result.metrics.coveredPicks).toBeGreaterThan(230);
    expect(result.metrics.maxDrawdown!).toBeLessThan(-0.60);
    expect(result.metrics.cagr!).toBeLessThan(0.23);
    expect(result.excluded.some((item) => item.ticker === "COOP")).toBe(true);
  });
});
