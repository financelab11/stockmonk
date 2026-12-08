/**
 * Builds the Alpha v2 executable daily artifact.
 *
 * Run: pnpm alpha:v2:daily:backtest
 *
 * The daily engine buys the first open after the signal, sells the first open
 * after the three-month holding window, marks at adjusted close and charges
 * 0.25% one-way on traded notional. It is deliberately separate from the
 * month-end study-mode engine.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { loadDaily, loadPanel } from "../lib/alpha-v2/data";
import { dailyMetrics, runDailyStrategy } from "../lib/alpha-v2/daily";
import type { StrategyConfig } from "../lib/alpha-v2/types";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "data", "alpha-v2", "daily-backtest.json");
const START = "2016-11-30";
const END = "2026-11-30";

const CONFIGS: StrategyConfig[] = [
  {
    id: "baseline",
    picks: 2,
    minMarketCap: 500_000_000,
    regime: "none",
    costBps: 25,
    entryMode: "executable",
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
    entryMode: "executable",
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
    entryMode: "executable",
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
    entryMode: "executable",
    startDate: START,
    endDate: END,
    pickSource: "generated",
  },
];

const HURDLES = { sharpe: 1.0, maxDrawdown: -0.35 };
const PERIODS = [
  { id: "train", start: "2017-01-01", end: "2022-11-30" },
  { id: "validation", start: "2022-12-01", end: "2024-11-30" },
  { id: "oos", start: "2024-12-01", end: "2026-11-30" },
];

function gitSha(): string {
  try {
    return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

function main() {
  const panel = loadPanel();
  const daily = loadDaily();
  const results = CONFIGS.map((config) => runDailyStrategy(panel, daily, config));
  const artifact = {
    version: "alpha-v2-daily-backtest-2026.12.08",
    generatedAt: new Date().toISOString(),
    gitSha: gitSha(),
    sources: {
      panel: panel.source,
      daily: "data/alpha-v2/inputs/daily.json.gz",
      dailySources: daily.sources,
    },
    methodology: {
      selection:
        "Exact Alpha v2 score and filters, identical to the monthly study. Signals are month-end closes only.",
      execution:
        "Buy the first trading day's open strictly after the signal; sell the first open after the three-month holding window (month-end + 3 months). 0.25% one-way cost on traded notional at every rebalance. Equal weight across active positions at each entry/exit event.",
      marks:
        "Daily adjusted close. Open prices are used for entry and exit; adjusted close is used for daily equity, drawdown and exposure.",
      regime:
        "The 12-month proxy regime is a new-entry filter: when OFF, no new cohort is opened; existing cohorts are held to their scheduled exit. This is a conservative executable rule, not the study's full cash overlay.",
      coverage:
        "The daily store covers the selected names, not the full point-in-time universe. Picks without daily bars are excluded and listed; they are never filled from monthly marks or synthetic prices.",
      benchmark:
        "QQQ total-return proxy from Yahoo adjusted close. The study's benchmark is its own cap-weighted Nasdaq membership proxy, so QQQ is a liquid external reference, not an exact replication.",
    },
    dataQuality: {
      biases: daily.biases,
      tickerCoverage: daily.coverage,
    },
    hurdles: {
      sharpe: HURDLES.sharpe,
      maxDrawdown: HURDLES.maxDrawdown,
      note:
        "Initial research hurdles, not guarantees. Applied to daily full-period metrics and repeated by train/validation/OOS.",
    },
    results: results.map((result) => {
      const periods = Object.fromEntries(
        PERIODS.map((period) => {
          const raw = result.daily.filter(
            (point) => point.date >= period.start && point.date <= period.end,
          );
          const base = raw[0]?.equity ?? 1;
          const points = raw.map((point, index) => ({
            ...point,
            equity: point.equity / base,
            strategy:
              index === 0 ? 0 : point.equity / raw[index - 1].equity - 1,
          }));
          return [
            period.id,
            dailyMetrics(
              points,
              0,
              0,
              result.metrics.coveredPicks,
              result.metrics.totalPicks,
            ),
          ];
        }),
      );
      return {
        id: result.id,
        metrics: result.metrics,
        periods,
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
        benchmark: result.benchmark,
        excluded: result.excluded,
        daily: result.daily,
      };
    }),
    promotion: {
      alphaV2Published: false,
      note:
        "Research only. The existing /alpha production strategy is unchanged. Daily coverage gaps are reported; the executable result is a covered-subset overlay.",
    },
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");

  for (const result of results) {
    const metrics = result.metrics;
    console.log(
      `[alpha:v2:daily] ${result.id}: ${metrics.days} days, CAGR ${(
        (metrics.cagr ?? 0) * 100
      ).toFixed(2)}%, Sharpe ${(metrics.sharpe ?? 0).toFixed(2)}, Sortino ${(
        metrics.sortino ?? 0
      ).toFixed(2)}, maxDD ${((metrics.maxDrawdown ?? 0) * 100).toFixed(1)}%, exposure ${(
        (metrics.averageExposure ?? 0) * 100
      ).toFixed(1)}%, turnover ${(metrics.turnover ?? 0).toFixed(2)}x, cost ${(
        (metrics.costDrag ?? 0) * 100
      ).toFixed(2)}%/yr, covered ${metrics.coveredPicks}/${metrics.totalPicks}`,
    );
    if (result.benchmark) {
      console.log(
        `[alpha:v2:daily]   ${result.benchmark.id}: CAGR ${(
          (result.benchmark.metrics.cagr ?? 0) * 100
        ).toFixed(2)}%, Sharpe ${(result.benchmark.metrics.sharpe ?? 0).toFixed(2)}, maxDD ${(
          (result.benchmark.metrics.maxDrawdown ?? 0) * 100
        ).toFixed(1)}%`,
      );
    }
  }
  const excluded = results.flatMap((result) => result.excluded);
  if (excluded.length) {
    console.log(`[alpha:v2:daily] excluded ${excluded.length} pick(s):`);
    for (const item of excluded.slice(0, 20)) {
      console.log(
        `  ${item.signalDate} ${item.ticker} ${item.entryDate}->${item.exitDate}: ${item.reason}`,
      );
    }
  }
  console.log(`[alpha:v2:daily] wrote ${path.relative(ROOT, OUT)}`);
}

main();
