/**
 * Builds the Alpha v2 monthly backtest artifact.
 *
 * Run: pnpm alpha:v2:backtest
 *
 * The monthly panel is study mode only. The executable mode is reported as
 * unavailable until a daily price provider covers the study book; this script
 * never substitutes a monthly close for a next-session open.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { loadPanel, loadStudy } from "../lib/alpha-v2/data";
import { runMonthlyStrategy, type StrategyDraft } from "../lib/alpha-v2/backtest";
import { reproduceStudyImproved } from "../lib/alpha-v2/study";
import type { StrategyResult } from "../lib/alpha-v2/types";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "data", "alpha-v2", "backtest.json");

const CONFIGS: StrategyDraft[] = [
  {
    id: "baseline",
    picks: 2,
    minMarketCap: 0,
    regime: "none",
    skipHeld: false,
    costBps: 25,
    entryMode: "study",
    startDate: "2016-11-30",
    endDate: "2026-11-30",
  },
  {
    id: "cap-only",
    picks: 2,
    minMarketCap: 1_000_000_000,
    regime: "none",
    skipHeld: false,
    costBps: 25,
    entryMode: "study",
    startDate: "2016-11-30",
    endDate: "2026-11-30",
  },
  {
    id: "regime-only",
    picks: 2,
    minMarketCap: 0,
    regime: "tsmom12_cash",
    skipHeld: false,
    costBps: 25,
    entryMode: "study",
    startDate: "2016-11-30",
    endDate: "2026-11-30",
  },
  {
    id: "improved",
    picks: 3,
    minMarketCap: 1_000_000_000,
    regime: "tsmom12_cash",
    skipHeld: false,
    costBps: 25,
    entryMode: "study",
    startDate: "2016-11-30",
    endDate: "2026-11-30",
  },
];

function gitSha(): string {
  try {
    return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

function compact(result: StrategyResult) {
  return {
    id: result.config.id,
    config: result.config,
    metrics: result.metrics,
    monthly: result.monthly,
    latest: result.latest,
  };
}

function main() {
  const panel = loadPanel();
  const study = loadStudy();
  const results = CONFIGS.map((config) => runMonthlyStrategy(panel, config));
  const gateA = reproduceStudyImproved(panel, study);
  const artifact = {
    version: "alpha-v2-backtest-2026.12.08",
    generatedAt: new Date().toISOString(),
    gitSha: gitSha(),
    dataAsOf: panel.dates.at(-1) ?? null,
    source: {
      panel: panel.source,
      study: study.source,
      panelVersion: panel.version,
      studyVersion: study.version,
    },
    methodology: {
      score:
        "Candidate momentum + low-volatility score: 6m total-return percentile plus a 12m low-volatility percentile at 20% weight. The study text says 15%; 20% was the best match to the supplied Picks ledger. Exact formula is not published in the workbook.",
      universe:
        "Annual Jan-1 membership from the supplied panel; $1B floor when configured; missing price or market cap is ineligible; no imputation.",
      portfolio:
        "Monthly study mode: each signal gets 1/3 of the book, each pick gets 1/3 of the tranche (1/9 of the book), three overlapping tranches, 25 bps one-way cost, month-end marks only.",
      regime:
        "12m return of the constructed cap-weighted Nasdaq membership proxy > 0 at signal close; otherwise the following month is cash.",
      executable:
        "Unavailable: the monthly panel has no daily OHLCV and no next-session open. A daily provider is required.",
    },
    studyHeadline: {
      improved: { cagr: 0.275129825270957, sharpe: 1.01349792119382, maxDrawdown: -0.322771116626699 },
      baseline: { cagr: 0.227422421702635, sharpe: 0.818915099012274, maxDrawdown: -0.575823487592252 },
      nasdaqProxy: { cagr: 0.1748191701733, sharpe: 0.943145491681533, maxDrawdown: -0.339533485260141 },
    },
    gateA,
    results: results.map(compact),
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
  for (const result of results) {
    const metrics = result.metrics;
    console.log(
      `[alpha:v2] ${result.config.id}: ${metrics.months} months, CAGR ${(
        (metrics.cagr ?? 0) * 100
      ).toFixed(1)}%, Sharpe ${(metrics.sharpe ?? 0).toFixed(2)}, maxDD ${(
        (metrics.maxDrawdown ?? 0) * 100
      ).toFixed(1)}%`,
    );
  }
  console.log(
    `[alpha:v2] Gate A improved: ${gateA.withinOneMicro}/${gateA.comparedMonths} within 1e-6, max ${gateA.maxAbsoluteError?.toExponential(2)}`,
  );
  console.log(`[alpha:v2] wrote ${path.relative(ROOT, OUT)}`);
}

main();
