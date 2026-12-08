/**
 * Fetch daily bars for every Alpha v2 baseline and improved pick.
 *
 * Sources:
 *   Yahoo Finance chart API (adjusted close plus raw OHLCV)
 *   SimFin API v3 (fallback, starts 2019-12-09 on the current entitlement)
 *
 * Output: data/alpha-v2/inputs/daily.json.gz
 *
 * Run: pnpm alpha:v2:daily
 */
import fs from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import type { BaselineLedger, StudyLedger } from "../lib/alpha-v2/types";

const ROOT = process.cwd();
const INPUTS = path.join(ROOT, "data", "alpha-v2", "inputs");
const OUT = path.join(INPUTS, "daily.json.gz");
const PERIOD1 = Math.floor(Date.UTC(2015, 10, 1) / 1000);
const PERIOD2 = Math.floor(Date.UTC(2026, 11, 31) / 1000);

type Bar = {
  dates: string[];
  open: Array<number | null>;
  high: Array<number | null>;
  low: Array<number | null>;
  close: Array<number | null>;
  adjClose: Array<number | null>;
  volume: Array<number | null>;
};

type Coverage = {
  source: string;
  first: string | null;
  last: string | null;
  bars: number;
  status: "full" | "partial" | "missing";
};

function readGzip<T>(file: string): T {
  return JSON.parse(gunzipSync(fs.readFileSync(file)).toString("utf8")) as T;
}

function loadSimfinKey(): string | null {
  try {
    const env = fs.readFileSync(path.join(ROOT, ".env.local"), "utf8");
    return env.match(/^SIMFIN_API_KEY=(.*)$/m)?.[1]?.trim() ?? null;
  } catch {
    return null;
  }
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchYahoo(ticker: string): Promise<Bar | null> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const host = attempt % 2 === 0 ? "query1" : "query2";
    const url = `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      ticker,
    )}?period1=${PERIOD1}&period2=${PERIOD2}&interval=1d&includeAdjustedClose=true&events=div%2Csplits`;
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(45_000),
      });
      if (response.status === 429 || response.status >= 500) {
        await sleep(1_500 * 2 ** attempt);
        continue;
      }
      if (!response.ok) return null;
      const json = (await response.json()) as {
        chart?: {
          result?: Array<{
            timestamp?: number[];
            indicators?: {
              quote?: Array<{
                open?: Array<number | null>;
                high?: Array<number | null>;
                low?: Array<number | null>;
                close?: Array<number | null>;
                volume?: Array<number | null>;
              }>;
              adjclose?: Array<{ adjclose?: Array<number | null> }>;
            };
          }>;
        };
      };
      const result = json.chart?.result?.[0];
      const timestamps = result?.timestamp ?? [];
      if (!timestamps.length) return null;
      const quote = result?.indicators?.quote?.[0];
      const adjClose = result?.indicators?.adjclose?.[0]?.adjclose;
      const bar: Bar = {
        dates: [],
        open: [],
        high: [],
        low: [],
        close: [],
        adjClose: [],
        volume: [],
      };
      for (let index = 0; index < timestamps.length; index += 1) {
        const close = quote?.close?.[index] ?? null;
        if (close == null || !Number.isFinite(close)) continue;
        bar.dates.push(new Date(timestamps[index] * 1000).toISOString().slice(0, 10));
        bar.open.push(quote?.open?.[index] ?? null);
        bar.high.push(quote?.high?.[index] ?? null);
        bar.low.push(quote?.low?.[index] ?? null);
        bar.close.push(close);
        bar.adjClose.push(adjClose?.[index] ?? close);
        bar.volume.push(quote?.volume?.[index] ?? null);
      }
      return bar.dates.length ? bar : null;
    } catch {
      await sleep(1_000 * 2 ** attempt);
    }
  }
  return null;
}

type SimfinResponse = {
  columns?: string[];
  data?: Array<Array<string | number | null>>;
};

async function fetchSimfin(
  ticker: string,
  apiKey: string,
): Promise<Bar | null> {
  const url = `https://backend.simfin.com/api/v3/companies/prices/compact?ticker=${encodeURIComponent(
    ticker,
  )}&market=us&start=2019-12-01&end=2026-12-31`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Authorization: `api-key ${apiKey}`,
          Accept: "application/json",
          "User-Agent": "Stockmonk/1.0 (research; contact@stockmonk.app)",
        },
        signal: AbortSignal.timeout(60_000),
      });
      if (response.status === 429 || response.status >= 500) {
        await sleep(2_000 * 2 ** attempt);
        continue;
      }
      if (!response.ok) return null;
      const json = (await response.json()) as SimfinResponse[];
      const block = json?.[0];
      if (!block?.columns || !block.data?.length) return null;
      const index = (name: string) => block.columns!.indexOf(name);
      const dateIndex = index("Date");
      const closeIndex = index("Last Closing Price");
      const adjustedIndex = index("Adjusted Closing Price");
      const highIndex = index("Highest Price");
      const lowIndex = index("Lowest Price");
      const openIndex = index("Opening Price");
      const volumeIndex = index("Trading Volume");
      const bar: Bar = {
        dates: [],
        open: [],
        high: [],
        low: [],
        close: [],
        adjClose: [],
        volume: [],
      };
      for (const row of block.data) {
        const date = String(row[dateIndex] ?? "");
        const close = row[closeIndex];
        if (!date || typeof close !== "number") continue;
        bar.dates.push(date);
        bar.open.push((row[openIndex] as number | null) ?? null);
        bar.high.push((row[highIndex] as number | null) ?? null);
        bar.low.push((row[lowIndex] as number | null) ?? null);
        bar.close.push(close);
        bar.adjClose.push((row[adjustedIndex] as number | null) ?? close);
        bar.volume.push((row[volumeIndex] as number | null) ?? null);
      }
      return bar.dates.length ? bar : null;
    } catch {
      await sleep(2_000 * 2 ** attempt);
    }
  }
  return null;
}

function coverageFor(bar: Bar | null, source: string): Coverage {
  if (!bar?.dates.length) {
    return { source, first: null, last: null, bars: 0, status: "missing" };
  }
  return {
    source,
    first: bar.dates[0],
    last: bar.dates[bar.dates.length - 1],
    bars: bar.dates.length,
    status: bar.dates.length >= 2_000 ? "full" : "partial",
  };
}

function neededRange(
  ticker: string,
  baseline: BaselineLedger,
  study: StudyLedger,
): { first: string; last: string } | null {
  const dates: string[] = [];
  for (const pick of baseline.picks) {
    if (pick.ticker !== ticker) continue;
    dates.push(pick.signalDate, pick.exitDate);
  }
  for (const pick of study.picks) {
    if (pick.ticker !== ticker) continue;
    dates.push(pick.signalDate, pick.entryDate);
    if (pick.exitDate) dates.push(pick.exitDate);
  }
  if (!dates.length) return null;
  dates.sort();
  return { first: dates[0], last: dates[dates.length - 1] };
}

function covers(bar: Bar | null, first: string, last: string): boolean {
  if (!bar?.dates.length) return false;
  return bar.dates[0] <= first && bar.dates[bar.dates.length - 1] >= last;
}

function coverageScore(bar: Bar | null, first: string, last: string): number {
  if (!bar?.dates.length) return -1;
  let inRange = 0;
  for (const date of bar.dates) {
    if (date >= first && date <= last) inRange += 1;
  }
  const startBonus = bar.dates[0] <= first ? 10_000 : 0;
  const endBonus = bar.dates[bar.dates.length - 1] >= last ? 10_000 : 0;
  return inRange + startBonus + endBonus;
}

async function main() {
  const baseline = readGzip<BaselineLedger>(path.join(INPUTS, "baseline.json.gz"));
  const study = readGzip<StudyLedger>(path.join(INPUTS, "study.json.gz"));
  const tickers = [
    ...new Set([
      ...baseline.picks.map((pick) => pick.ticker),
      ...study.picks.map((pick) => pick.ticker),
      // Generated picks can differ from the published ledger at near-ties.
      // IGIC is the only extra name produced by the exact score in 2024-01.
      "IGIC",
    ]),
  ].sort();
  const simfinKey = loadSimfinKey();

  const series: Record<string, Bar> = {};
  const coverage: Record<string, Coverage> = {};
  let yahooCount = 0;
  let simfinCount = 0;

  for (const ticker of tickers) {
    const yahoo = await fetchYahoo(ticker);
    const range = neededRange(ticker, baseline, study);
    let bar = yahoo;
    let source = "Yahoo Finance";
    if (bar) yahooCount += 1;
    if (range && !covers(bar, range.first, range.last) && simfinKey) {
      const simfin = await fetchSimfin(ticker, simfinKey);
      if (simfin) {
        simfinCount += 1;
        // Choose the source that covers more of the required window. A
        // partial SimFin series is still better than a one-bar Yahoo series
        // for a renamed/delisted ticker.
        if (
          coverageScore(simfin, range.first, range.last) >
          coverageScore(bar, range.first, range.last)
        ) {
          bar = simfin;
          source = "SimFin";
        }
      }
      await sleep(700);
    }
    if (bar) series[ticker] = bar;
    coverage[ticker] = coverageFor(bar, source);
    if (coverage[ticker].status !== "full") {
      console.log(
        `[daily] ${ticker}: ${coverage[ticker].status} ${coverage[ticker].first} -> ${coverage[ticker].last} (${coverage[ticker].bars})`,
      );
    }
    await sleep(250);
  }

  const benchmarks: Record<string, Bar> = {};
  for (const symbol of ["QQQ", "^NDX"]) {
    const bar = await fetchYahoo(symbol);
    if (bar) benchmarks[symbol] = bar;
    await sleep(300);
  }

  const artifact = {
    version: "alpha-v2-daily-2026.12.08",
    generatedAt: new Date().toISOString(),
    sources: ["Yahoo Finance chart API", "SimFin API v3"],
    note:
      "Yahoo adjusted close is used for daily returns; raw OHLC is retained for next-open execution. SimFin is used only where Yahoo does not cover a pick window. AABA and early IRBT are not available from either source.",
    tickers: tickers.length,
    coverage,
    biases: {
      survivorship:
        "The daily store follows the study's selected names. It does not recreate the full point-in-time daily universe; selection is done on the monthly panel.",
      delisting:
        "AABA (2017), COOP (2025), early IRBT (2016-2017) and one SPNS window are not available from Yahoo or SimFin. They are reported as gaps, not filled or synthesised.",
      prices:
        "Yahoo adjClose and SimFin Adjusted Closing Price are used for daily returns. Raw OHLC is retained for next-open execution.",
    },
    benchmarks,
    series,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, gzipSync(Buffer.from(JSON.stringify(artifact), "utf8")));
  const full = Object.values(coverage).filter((item) => item.status === "full").length;
  const partial = Object.values(coverage).filter((item) => item.status === "partial").length;
  const missing = Object.values(coverage).filter((item) => item.status === "missing").length;
  console.log(
    `[daily] ${tickers.length} tickers: ${full} full, ${partial} partial, ${missing} missing; Yahoo ${yahooCount}, SimFin ${simfinCount}; ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB gzip -> ${path.relative(ROOT, OUT)}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
