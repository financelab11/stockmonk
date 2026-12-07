/**
 * Downloads split histories for the Alpha research universe.
 *
 * Alpha reconstructs point-in-time market capitalisation from reported diluted
 * shares and split-adjusted prices. The split events are cached so the
 * backtest is reproducible without repeating Yahoo requests.
 *
 * Run: pnpm alpha:splits
 */
import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();
import fs from "node:fs/promises";
import path from "node:path";
import { RESEARCH_TICKERS, TICKER_ALIASES } from "../config/universe";

const OUT = path.join(process.cwd(), "data", "alpha", "inputs", "splits.json");
const CONCURRENCY = 5;
const DELAY_MS = 120;

type YahooSplit = {
  date: number;
  numerator: number;
  denominator: number;
  splitRatio?: string;
};

type SplitEvent = {
  date: string;
  numerator: number;
  denominator: number;
  ratio: number;
  description: string;
};

type Cache = {
  retrievedAt: string;
  source: string;
  tickers: Record<string, SplitEvent[]>;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchSplits(symbol: string): Promise<SplitEvent[] | null> {
  for (const host of [
    "query1.finance.yahoo.com",
    "query2.finance.yahoo.com",
  ]) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(
        symbol,
      )}?range=10y&interval=1d&events=split`;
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
          result?: Array<{ events?: { splits?: Record<string, YahooSplit> } }>;
        };
      };
      const splits = json.chart?.result?.[0]?.events?.splits ?? {};
      return Object.values(splits)
        .map((split) => {
          const ratio =
            split.denominator > 0
              ? split.numerator / split.denominator
              : 1;
          return {
            date: new Date(split.date * 1000).toISOString().slice(0, 10),
            numerator: split.numerator,
            denominator: split.denominator,
            ratio,
            description: split.splitRatio ?? `${split.numerator}:${split.denominator}`,
          };
        })
        .filter((split) => Number.isFinite(split.ratio) && split.ratio > 0)
        .sort((a, b) => a.date.localeCompare(b.date));
    } catch {
      // try the next host
    }
  }
  return null;
}

async function main() {
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  const cache: Cache = {
    retrievedAt: new Date().toISOString(),
    source:
      "Yahoo Finance v8 chart split events (10-year range); used to split-adjust reported share counts",
    tickers: {},
  };
  let cursor = 0;
  let failures = 0;

  async function worker() {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= RESEARCH_TICKERS.length) return;
      const ticker = RESEARCH_TICKERS[index];
      const symbol = TICKER_ALIASES[ticker]?.yahoo ?? ticker;
      const splits = await fetchSplits(symbol);
      if (splits == null) {
        failures += 1;
        console.warn(`[alpha:splits] ${ticker}: no response`);
      } else {
        cache.tickers[ticker] = splits;
        if (splits.length) {
          console.log(
            `[alpha:splits] ${ticker}: ${splits
              .map((split) => `${split.date} ${split.description}`)
              .join(", ")}`,
          );
        }
      }
      await sleep(DELAY_MS);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, RESEARCH_TICKERS.length) }, () =>
      worker(),
    ),
  );
  await fs.writeFile(OUT, `${JSON.stringify(cache, null, 2)}\n`, "utf8");
  console.log(
    `[alpha:splits] wrote ${Object.keys(cache.tickers).length} tickers to ${path.relative(
      process.cwd(),
      OUT,
    )} (${failures} failed)`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
