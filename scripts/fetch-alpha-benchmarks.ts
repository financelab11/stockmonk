/**
 * Caches full daily benchmark and sector-ETF closes for the Alpha backtest.
 *
 * Public chart files are downsampled for rendering, so the backtest needs its
 * own daily series. Prices are split-adjusted closes; dividends are excluded.
 *
 * Run: pnpm alpha:benchmarks
 */
import fs from "node:fs/promises";
import path from "node:path";
import { SECTOR_ETFS } from "../config/sector-etfs";

const OUT = path.join(
  process.cwd(),
  "data",
  "alpha",
  "inputs",
  "benchmarks.json",
);

type Point = { d: string; c: number };
type Cache = {
  retrievedAt: string;
  source: string;
  tickers: Record<string, Point[]>;
};

async function fetchDaily(symbol: string): Promise<Point[] | null> {
  for (const host of [
    "query1.finance.yahoo.com",
    "query2.finance.yahoo.com",
  ]) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(
        symbol,
      )}?range=10y&interval=1d`;
      const response = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
        },
        signal: AbortSignal.timeout(45_000),
      });
      if (!response.ok) continue;
      const json = (await response.json()) as {
        chart?: {
          result?: Array<{
            timestamp?: number[];
            indicators?: { quote?: Array<{ close?: Array<number | null> }> };
          }>;
        };
      };
      const result = json.chart?.result?.[0];
      const timestamps = result?.timestamp ?? [];
      const closes = result?.indicators?.quote?.[0]?.close ?? [];
      return timestamps.flatMap((timestamp, index) => {
        const close = closes[index];
        return close == null || !Number.isFinite(close)
          ? []
          : [
              {
                d: new Date(timestamp * 1000).toISOString().slice(0, 10),
                c: close,
              },
            ];
      });
    } catch {
      // try the next host
    }
  }
  return null;
}

async function main() {
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  const tickers = [...new Set([...Object.values(SECTOR_ETFS), "SPY"])];
  const cache: Cache = {
    retrievedAt: new Date().toISOString(),
    source:
      "Yahoo Finance v8 chart daily split-adjusted closes (10-year range); dividends excluded",
    tickers: {},
  };
  let failures = 0;
  for (const ticker of tickers) {
    const points = await fetchDaily(ticker);
    if (!points || points.length < 250) {
      failures += 1;
      console.warn(`[alpha:benchmarks] ${ticker}: no usable history`);
      continue;
    }
    cache.tickers[ticker] = points;
    console.log(
      `[alpha:benchmarks] ${ticker}: ${points.length} sessions, ${points[0].d} to ${points.at(-1)?.d}`,
    );
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  await fs.writeFile(OUT, `${JSON.stringify(cache)}\n`, "utf8");
  console.log(
    `[alpha:benchmarks] wrote ${Object.keys(cache.tickers).length} tickers to ${path.relative(
      process.cwd(),
      OUT,
    )} (${failures} failed)`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
