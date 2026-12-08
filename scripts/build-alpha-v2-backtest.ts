/**
 * Builds the Alpha v2 research artifact.
 *
 * Run: pnpm alpha:v2:backtest
 *
 * Phase 1 output: exact baseline score/ledger reproduction, the four declared
 * configurations under identical accounting, and an explicit daily-engine
 * status. No production recommendation is written here.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { loadBaseline, loadPanel, loadStudy } from "../lib/alpha-v2/data";
import {
  metricsFor,
  replayBaseline,
  replayImproved,
  runStrategy,
  type StrategyDraft,
} from "../lib/alpha-v2/backtest";
import {
  reproduceBaselineScore,
  validateBaselineTrades,
} from "../lib/alpha-v2/validation";
import { EXACT_SCORE_CONFIG } from "../lib/alpha-v2/score";
import type { StrategyResult } from "../lib/alpha-v2/types";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "data", "alpha-v2", "backtest.json");

const START = "2016-11-30";
const END = "2026-11-30";

const CONFIGS: StrategyDraft[] = [
  {
    id: "baseline",
    picks: 2,
    minMarketCap: 500_000_000,
    regime: "none",
    costBps: 25,
    entryMode: "study",
    startDate: START,
    endDate: END,
    pickSource: "generated",
  },
  {
    id: "cap-only",
    picks: 2,
    minMarketCap: 1_000_000_000,
    regime: "none",
    costBps: 25,
    entryMode: "study",
    startDate: START,
    endDate: END,
    pickSource: "generated",
  },
  {
    id: "regime-only",
    picks: 2,
    minMarketCap: 500_000_000,
    regime: "tsmom12_cash",
    costBps: 25,
    entryMode: "study",
    startDate: START,
    endDate: END,
    pickSource: "generated",
  },
  {
    id: "improved",
    picks: 3,
    minMarketCap: 1_000_000_000,
    regime: "tsmom12_cash",
    costBps: 25,
    entryMode: "study",
    startDate: START,
    endDate: END,
    pickSource: "generated",
  },
];

function gitSha(): string {
  try {
    return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

const HURDLES = { sharpe: 1.0, maxDrawdown: -0.35 };
const PERIODS = [
  { id: "train", start: "2017-01-31", end: "2022-11-30" },
  { id: "validation", start: "2022-12-31", end: "2024-11-30" },
  { id: "oos", start: "2024-12-31", end: "2026-11-30" },
];

function compact(result: StrategyResult) {
  const inPeriod = (start: string, end: string) =>
    result.monthly.filter((point) => point.date >= start && point.date <= end);
  return {
    id: result.config.id,
    config: result.config,
    metrics: result.metrics,
    periods: Object.fromEntries(
      PERIODS.map((period) => [
        period.id,
        metricsFor(inPeriod(period.start, period.end)),
      ]),
    ),
    hurdles: {
      sharpe: (result.metrics.sharpe ?? 0) > HURDLES.sharpe,
      maxDrawdown:
        result.metrics.maxDrawdown != null &&
        result.metrics.maxDrawdown > HURDLES.maxDrawdown,
      both:
        (result.metrics.sharpe ?? 0) > HURDLES.sharpe &&
        result.metrics.maxDrawdown != null &&
        result.metrics.maxDrawdown > HURDLES.maxDrawdown,
    },
    monthly: result.monthly,
    latest: result.latest,
    picks: result.picks.slice(-12),
  };
}

function main() {
  const panel = loadPanel();
  const baseline = loadBaseline();
  const study = loadStudy();

  const results = CONFIGS.map((config) => runStrategy(panel, config));
  const studyComparison = (
    [
      ["baseline", "baseline"],
      ["cap-only", "capOnly"],
      ["regime-only", "regimeOnly"],
      ["improved", "improved"],
    ] as const
  ).map(([id, key]) => {
    const points = study.monthly
      .filter((month) => month[key] != null)
      .map((month) => ({
        date: month.date,
        strategy: month[key] as number,
        benchmark: month.nasdaqProxy,
        exposure: month.regimeOn ? 1 : 0,
        regimeOn: month.regimeOn,
        positions: month.regimeOn ? 1 : 0,
        turnover: 0,
        costDrag: 0,
      }));
    const periods = Object.fromEntries(
      PERIODS.map((period) => [
        period.id,
        metricsFor(
          points.filter(
            (point) => point.date >= period.start && point.date <= period.end,
          ),
        ),
      ]),
    );
    return { id, metrics: metricsFor(points), periods };
  });

  const scoreReproduction = reproduceBaselineScore(panel, baseline);
  const tradeValidation = validateBaselineTrades(baseline);

  const baselineExact = replayBaseline(panel, baseline, 1e-6);
  const baselinePrecision = replayBaseline(panel, baseline, 0.001);
  const improvedExact = replayImproved(panel, study, 1e-6);
  const improvedPrecision = replayImproved(panel, study, 0.001);

  const artifact = {
    version: "alpha-v2-backtest-2026.12.08",
    generatedAt: new Date().toISOString(),
    gitSha: gitSha(),
    dataAsOf: panel.dates.at(-1) ?? null,
    source: {
      panel: panel.source,
      baseline: baseline.source,
      study: study.source,
      panelVersion: panel.version,
      baselineVersion: baseline.version,
      studyVersion: study.version,
    },
    methodology: {
      score:
        "Percentile-rank weights over the eligible universe: trend 15% (price/SMA10), momentum 25% (6m), MACD 10% (8,17,9 histogram as % of price), RSI 5% (14, capped at 80), relative strength 20% (6m vs cap-weighted Nasdaq proxy), breakout 10% (distance from 6m high), low volatility 15% (12m annualised). Ties use average ranks; percentile = 100*(N-rank)/N.",
      universe:
        "Annual Jan-1 Nasdaq membership snapshot; market cap > $500m (baseline) or > $1B (cap variants) at signal; >=30 contiguous month-end prices; no flagged price-basis break in the prior 30 months; no flagged market-cap jump at the signal or prior month. Missing data is ineligible; nothing is imputed.",
      filters:
        "Price > 10-month SMA and RSI(14) > 45 are part of the original hard-filter description. The workbook's eligible-universe counts and published scores match the 30-month/cap/flag universe; the SMA and RSI thresholds are reported as published but are not re-applied as a separate survivorship filter in the reproduced rank set.",
      portfolio:
        "Signal at month-end t, buy at close t+1, hold three months, sell at close t+4. Equal weight across all active positions (max 6 for 2 picks/month, max 9 for 3 picks/month). The first active month carries both entry and exit costs: (1+gross)*(1-cost)^2-1. Later months are gross. This exactly matches the workbook's first monthly return and the Trade Log net-return convention.",
      execution:
        "Study mode uses month-end closes, the same as the workbook. Executable next-open mode is not enabled in this artifact; it requires the daily bar store and is reported separately.",
      regime:
        "12-month return of the cap-weighted Jan-1 membership proxy at signal close. If <= 0, the portfolio is in cash for the following month.",
      precision:
        "The monthly panel closes are rounded to cents. Trade Log net returns use the workbook's published entry/exit prices and reproduce exactly. Monthly portfolio returns use cent-rounded interior marks, so the residual to the workbook is bounded by price precision; the artifact reports both the exact 1e-6 count and a 0.1 percentage-point precision count.",
      noLookAhead:
        "Signals use only prices, market caps, membership and flags at or before the signal month-end. Entry is the next month-end close. The workbook's truncation audit reports identical picks at three cut dates.",
    },
    headlineStudy: baseline.headline,
    scoreReproduction,
    tradeValidation,
    gateA: {
      baseline: {
        exact: {
          comparedMonths: baselineExact.comparedMonths,
          withinTolerance: baselineExact.withinTolerance,
          maxAbsoluteError: baselineExact.maxAbsoluteError,
          meanAbsoluteError: baselineExact.meanAbsoluteError,
          tolerance: baselineExact.tolerance,
        },
        precision: {
          comparedMonths: baselinePrecision.comparedMonths,
          withinTolerance: baselinePrecision.withinTolerance,
          maxAbsoluteError: baselinePrecision.maxAbsoluteError,
          meanAbsoluteError: baselinePrecision.meanAbsoluteError,
          tolerance: baselinePrecision.tolerance,
        },
        mismatches: baselinePrecision.mismatches,
      },
      improved: {
        exact: {
          comparedMonths: improvedExact.comparedMonths,
          withinTolerance: improvedExact.withinTolerance,
          maxAbsoluteError: improvedExact.maxAbsoluteError,
          meanAbsoluteError: improvedExact.meanAbsoluteError,
          tolerance: improvedExact.tolerance,
        },
        precision: {
          comparedMonths: improvedPrecision.comparedMonths,
          withinTolerance: improvedPrecision.withinTolerance,
          maxAbsoluteError: improvedPrecision.maxAbsoluteError,
          meanAbsoluteError: improvedPrecision.meanAbsoluteError,
          tolerance: improvedPrecision.tolerance,
        },
        mismatches: improvedPrecision.mismatches,
      },
    },
    hurdles: {
      sharpe: HURDLES.sharpe,
      maxDrawdown: HURDLES.maxDrawdown,
      note:
        "Initial research hurdles, not guarantees. They are applied to the full-period metrics and repeated by train/validation/OOS.",
    },
    config: EXACT_SCORE_CONFIG,
    studyComparison,
    results: results.map(compact),
    dailyEngine: {
      status: "covered-subset",
      artifact: "data/alpha-v2/daily-backtest.json",
      coverage: "235/242 baseline picks, 304/315 improved generated picks",
      reason:
        "Daily next-open accounting, daily drawdown, turnover, costs and exposure are in the daily artifact. AABA, COOP, early IRBT, MODV and one SPNS window remain unavailable; those picks are excluded and reported, never filled from monthly marks.",
    },
    promotion: {
      alphaV2Published: false,
      note:
        "Research only. The existing /alpha production strategy is unchanged until the monthly ledger and the daily executable engine both pass.",
    },
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");

  for (const result of results) {
    const metrics = result.metrics;
    console.log(
      `[alpha:v2] ${result.config.id}: ${metrics.months} months, CAGR ${(
        (metrics.cagr ?? 0) * 100
      ).toFixed(2)}%, Sharpe ${(metrics.sharpe ?? 0).toFixed(2)}, Sortino ${(
        metrics.sortino ?? 0
      ).toFixed(2)}, maxDD ${((metrics.maxDrawdown ?? 0) * 100).toFixed(1)}%, avgPos ${(
        metrics.averagePositions ?? 0
      ).toFixed(2)}`,
    );
  }
  console.log(
    `[alpha:v2] score picks: ${scoreReproduction.exactMonths}/${scoreReproduction.months} months exact, ${scoreReproduction.onePickMonths} one-pick, ${scoreReproduction.nearTieMonths} near-ties, component max error ${scoreReproduction.componentMaxError.toExponential(2)}`,
  );
  console.log(
    `[alpha:v2] trade log: ${tradeValidation.withinOneNano}/${tradeValidation.compared} within 1e-9, max ${tradeValidation.maxAbsoluteError.toExponential(2)}`,
  );
  console.log(
    `[alpha:v2] Gate A baseline: exact ${baselineExact.withinTolerance}/${baselineExact.comparedMonths}, precision ${baselinePrecision.withinTolerance}/${baselinePrecision.comparedMonths}, max ${baselinePrecision.maxAbsoluteError?.toExponential(2)}`,
  );
  console.log(
    `[alpha:v2] Gate A improved: exact ${improvedExact.withinTolerance}/${improvedExact.comparedMonths}, precision ${improvedPrecision.withinTolerance}/${improvedPrecision.comparedMonths}, max ${improvedPrecision.maxAbsoluteError?.toExponential(2)}`,
  );
  console.log(`[alpha:v2] wrote ${path.relative(ROOT, OUT)}`);
}

main();
