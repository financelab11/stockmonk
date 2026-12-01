/**
 * Refreshes US price history from Yahoo Finance for every scored name.
 *
 * The default pass rebuilds a long history and refreshes quote metadata. The
 * `--daily` pass is the fast incremental path used by the scheduled refresh:
 * it fetches only the last few sessions, merges them into the stored history
 * and skips files whose latest close has not changed.
 *
 * It never touches the SEC fundamentals.
 *
 * Run: pnpm refresh:prices
 *      pnpm refresh:prices --daily
 */
import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();
import fs from "node:fs/promises";
import path from "node:path";
import {
  isResearchTicker,
  SCORE_TICKERS,
  TICKER_ALIASES,
} from "../config/universe";
import {
  buildMultipleHistoryFromStatements,
  buildRangeFiles,
  computeMetrics,
} from "../lib/metrics";
import type { PricePoint, TickerData } from "../lib/schemas";
import { yahooChart, yahooQuoteSummary } from "../lib/yahoo";
import { tickerDir } from "./lib/data-paths";

const PUBLIC_DATA = path.join(process.cwd(), "public", "data");
const DAILY =
  process.argv.includes("--daily") || process.env.DAILY_PRICES === "1";
const DELAY_MS = Number(process.env.PRICE_DELAY_MS ?? (DAILY ? 50 : 150));
const CONCURRENCY = DAILY
  ? Math.max(1, Number(process.env.PRICE_CONCURRENCY ?? 6))
  : 1;
const ONLY = new Set(
  (process.env.PRICE_TICKERS ?? "")
    .split(",")
    .map((ticker) => ticker.trim().toUpperCase())
    .filter(Boolean),
);
const tickers = ONLY.size
  ? SCORE_TICKERS.filter((ticker) => ONLY.has(ticker))
  : SCORE_TICKERS;

/**
 * Daily bars are only final after the US close. Ignore today's partial bar
 * when the refresh runs during the session so an intraday quote is never
 * stored as a close. After 16:00 America/New_York today's bar is complete.
 */
const etParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
}).formatToParts(new Date());
const etValue = (type: string) =>
  Number(etParts.find((part) => part.type === type)?.value ?? 0);
const marketClosed = etValue("hour") >= 16;
const completedThrough = new Date(
  Date.UTC(
    etValue("year"),
    etValue("month") - 1,
    etValue("day") + (marketClosed ? 1 : 0),
  ),
)
  .toISOString()
  .slice(0, 10);
const isCompletedSession = (point: PricePoint) => point.d < completedThrough;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const raw = (
  value: { raw?: number } | number | null | undefined,
): number | null => {
  if (value == null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  return typeof value.raw === "number" && Number.isFinite(value.raw)
    ? value.raw
    : null;
};

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

type RefreshResult = {
  status: "updated" | "unchanged" | "skipped" | "failed";
  asOf?: string;
};

async function refreshTicker(ticker: string): Promise<RefreshResult> {
  const dataFile = tickerDir(ticker, "data.json");
  const data = await readJson<TickerData>(dataFile);
  if (!data) return { status: "skipped" };

  const research = isResearchTicker(ticker);
  const symbol = TICKER_ALIASES[ticker]?.yahoo ?? ticker;
  try {
    const chart = await yahooChart(
      symbol,
      DAILY ? "5d" : research ? "10y" : "2y",
    );
    if (!chart?.points.length) {
      console.warn(`[prices] ${ticker}: no Yahoo history`);
      return { status: "failed" };
    }

    const summary = DAILY
      ? null
      : await yahooQuoteSummary(
          symbol,
          "price,summaryDetail,defaultKeyStatistics",
        ).catch(() => null);
    const quote = summary?.price;
    const detail = summary?.summaryDetail;

    const existing =
      (await readJson<PricePoint[]>(tickerDir(ticker, "prices.json"))) ?? [];
    const merged = new Map<string, PricePoint>();
    for (const point of existing) {
      if (isCompletedSession(point)) merged.set(point.d, point);
    }
    for (const point of chart.points) {
      if (isCompletedSession(point)) merged.set(point.d, point);
    }
    const mergedPrices = [...merged.values()].sort((a, b) =>
      a.d.localeCompare(b.d),
    );
    const prices = research ? mergedPrices : mergedPrices.slice(-650);

    const last = prices[prices.length - 1];
    if (!last) {
      console.warn(`[prices] ${ticker}: no completed sessions`);
      return { status: "failed" };
    }
    const previous = existing.filter(isCompletedSession).at(-1);
    const sharesOutstanding =
      raw(quote?.sharesOutstanding) ??
      raw(summary?.defaultKeyStatistics?.sharesOutstanding) ??
      data.latestPrice.sharesOutstanding;
    const marketCap =
      raw(quote?.marketCap) ??
      raw(detail?.marketCap) ??
      (DAILY && last.c != null && sharesOutstanding != null
        ? last.c * sharesOutstanding
        : null) ??
      data.latestPrice.marketCap;
    const dividendYield =
      raw(detail?.dividendYield) ?? data.latestPrice.dividendYield;

    const unchanged =
      DAILY &&
      previous != null &&
      previous.d === last.d &&
      previous.c === last.c &&
      previous.mc === marketCap;
    if (unchanged) {
      return { status: "unchanged", asOf: last.d };
    }

    if (marketCap != null) last.mc = marketCap;
    if (dividendYield != null) last.dy = dividendYield;

    const computed = computeMetrics(data.quarterly, data.annual, prices);
    // `ingest:fundamentals` fills a missing SEC revenue line from Yahoo's
    // trailing data for IFRS/20-F filers. The price-only pass must not erase
    // that fallback when it recomputes metrics.
    if (
      computed.metrics.revenueTtm == null &&
      data.metrics.revenueTtm != null
    ) {
      computed.metrics.revenueTtm = data.metrics.revenueTtm;
      computed.metrics.revenueGrowthTtm =
        data.metrics.revenueGrowthTtm ?? computed.metrics.revenueGrowthTtm;
    }
    data.latestPrice = {
      ...computed.snapshot,
      sharesOutstanding,
      dividendYield,
    };
    data.metrics = computed.metrics;
    data.multipleHistory = buildMultipleHistoryFromStatements(
      prices,
      data.quarterly,
      data.latestPrice.marketCap,
    );
    data.sources = data.sources.map((source) =>
      source.name.startsWith("Yahoo Finance")
        ? { ...source, date: data.latestPrice.asOf }
        : source,
    );
    data.updatedAt = new Date().toISOString();

    await fs.writeFile(
      tickerDir(ticker, "prices.json"),
      JSON.stringify(prices),
      "utf8",
    );
    await fs.writeFile(dataFile, JSON.stringify(data, null, 2), "utf8");

    if (research) {
      const dir = path.join(PUBLIC_DATA, "prices", ticker);
      await fs.mkdir(dir, { recursive: true });
      for (const [range, points] of Object.entries(
        buildRangeFiles(prices, ticker),
      )) {
        await fs.writeFile(
          path.join(dir, `${range}.json`),
          JSON.stringify(points),
          "utf8",
        );
      }
    }

    return { status: "updated", asOf: data.latestPrice.asOf };
  } catch (error) {
    console.warn(
      `[prices] ${ticker}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return { status: "failed" };
  }
}

async function main() {
  let updated = 0;
  let unchanged = 0;
  let failed = 0;
  let skipped = 0;
  let newest = "";
  let cursor = 0;
  let processed = 0;

  async function worker() {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= tickers.length) return;
      const ticker = tickers[index];
      const result = await refreshTicker(ticker);
      if (result.status === "updated") updated += 1;
      else if (result.status === "unchanged") unchanged += 1;
      else if (result.status === "failed") failed += 1;
      else skipped += 1;
      if (result.asOf && result.asOf > newest) newest = result.asOf;
      processed += 1;
      if (processed % 250 === 0) {
        console.log(
          `[prices] ${processed}/${tickers.length} updated ${updated} unchanged ${unchanged} failed ${failed} newest ${newest}`,
        );
      }
      await sleep(DELAY_MS);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  console.log(
    `[prices] updated ${updated}, unchanged ${unchanged}, skipped ${skipped}, failed ${failed}, newest close ${newest}`,
  );

  const succeeded = updated + unchanged;
  if (DAILY && succeeded === 0) {
    console.error(
      "[prices] no successful Yahoo responses; failing the refresh",
    );
    process.exitCode = 1;
  } else if (DAILY && failed > Math.max(10, Math.round(succeeded * 0.05))) {
    console.error(
      `[prices] ${failed} failures exceed the 5% tolerance; failing the refresh`,
    );
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
