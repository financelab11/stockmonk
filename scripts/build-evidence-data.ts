/**
 * Builds the compact, production-visible evidence bundle for score-only names.
 *
 * Research names already have full records in data/processed. The other names
 * only have CI-only inputs in data/score-inputs, which Vercel does not receive.
 * This script copies the page-ready subset (statements, metrics, multiple
 * history, sources, consensus and daily closes) into one gzipped file per
 * ticker so every covered name can render a detailed evidence page.
 *
 * Run: pnpm build:evidence
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { isResearchTicker, SCORE_TICKERS } from "../config/universe";
import { evidenceFileName } from "../lib/scoring-v2/filename";
import type {
  Consensus,
  FinancialRow,
  PricePoint,
  TickerData,
} from "../lib/schemas";
import { tickerDir } from "./lib/data-paths";

const OUT = path.join(process.cwd(), "public", "data", "evidence");
const MAX_ANNUAL = 8;
const MAX_QUARTERLY = 8;
const MAX_MULTIPLES = 25;
const MAX_PRICES = 650;

type SecFile = {
  ticker?: string;
  cik?: string | null;
  entityName?: string;
  sharesOutstanding?: number | null;
  annual?: FinancialRow[];
  quarterly?: FinancialRow[];
  filings?: {
    latest10K?: { url?: string; filed?: string; form?: string };
    latest10Q?: { url?: string; filed?: string; form?: string };
  };
  sources?: Array<{ name: string; url: string; date?: string }>;
};

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function sortRows(rows: FinancialRow[]): FinancialRow[] {
  return [...rows].sort((left, right) =>
    left.reportDate.localeCompare(right.reportDate),
  );
}

function secSources(sec: SecFile | null, data: TickerData) {
  if (!sec) return [];
  const sources = [...(sec.sources ?? [])];
  const latest10K = sec.filings?.latest10K;
  const latest10Q = sec.filings?.latest10Q;
  if (latest10K?.url) {
    sources.push({
      name: `SEC EDGAR ${latest10K.form ?? "10-K"}`,
      url: latest10K.url,
      ...(latest10K.filed ? { date: latest10K.filed } : {}),
    });
  }
  if (latest10Q?.url) {
    sources.push({
      name: `SEC EDGAR ${latest10Q.form ?? "10-Q"}`,
      url: latest10Q.url,
      ...(latest10Q.filed ? { date: latest10Q.filed } : {}),
    });
  }
  if (
    !latest10K?.url &&
    !latest10Q?.url &&
    sec.cik &&
    (data.annual.length > 0 || data.quarterly.length > 0)
  ) {
    const cik = String(sec.cik).replace(/\D/g, "").padStart(10, "0");
    sources.push({
      name: "SEC EDGAR XBRL company facts",
      url: `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`,
      ...(data.annual.at(-1)?.publishDate
        ? { date: data.annual.at(-1)!.publishDate! }
        : {}),
    });
  }
  return sources;
}

function mergeSources(
  data: TickerData,
  sec: SecFile | null,
): Array<{ name: string; url: string; date?: string }> {
  const merged = [...secSources(sec, data), ...(data.sources ?? [])];
  return merged
    .filter((source, index, all) => {
      const key = source.url.trim();
      return (
        all.findIndex((candidate) => candidate.url.trim() === key) === index
      );
    })
    .map((source) => ({
      name: source.name,
      url: source.url,
      ...(source.date ? { date: source.date } : {}),
    }));
}

function compactPrices(prices: PricePoint[] | null) {
  return (prices ?? []).slice(-MAX_PRICES).flatMap((point) => {
    const time = Math.floor(Date.parse(`${point.d}T00:00:00Z`) / 1000);
    if (!Number.isFinite(time) || !Number.isFinite(point.c) || point.c <= 0) {
      return [];
    }
    return [[time, point.c, Number.isFinite(point.v) ? point.v : 0]];
  });
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  let written = 0;
  let skipped = 0;
  let rawBytes = 0;
  let gzipBytes = 0;
  let withAnnual = 0;
  let withQuarterly = 0;
  let withPrices = 0;

  for (const ticker of SCORE_TICKERS) {
    if (isResearchTicker(ticker)) continue;
    const data = readJson<TickerData>(tickerDir(ticker, "data.json"));
    if (!data) {
      skipped += 1;
      continue;
    }

    const sec = readJson<SecFile>(tickerDir(ticker, "sec.json"));
    const prices = readJson<PricePoint[]>(tickerDir(ticker, "prices.json"));
    const consensus = readJson<Consensus>(tickerDir(ticker, "consensus.json"));
    const annual = sortRows(data.annual.filter((row) => !row.ttm)).slice(
      -MAX_ANNUAL,
    );
    const quarterly =
      annual.length >= 4
        ? []
        : sortRows(data.quarterly.filter((row) => !row.ttm)).slice(
            -MAX_QUARTERLY,
          );
    const compact = compactPrices(prices);

    const payload = {
      v: 1,
      ticker: data.ticker,
      name: data.name,
      sector: data.sector,
      industry: data.industry,
      currency: data.currency,
      isResearch: false,
      latestPrice: data.latestPrice,
      annual,
      quarterly,
      metrics: data.metrics,
      multipleHistory: data.multipleHistory.slice(-MAX_MULTIPLES),
      sources: mergeSources(data, sec),
      updatedAt: data.updatedAt,
      cik: data.cik ?? sec?.cik ?? null,
      consensus,
      prices: compact,
    };

    const raw = JSON.stringify(payload);
    const gzip = zlib.gzipSync(raw, { level: 9 });
    fs.writeFileSync(
      path.join(OUT, `company-${evidenceFileName(ticker)}.json.gz`),
      gzip,
    );
    written += 1;
    rawBytes += raw.length;
    gzipBytes += gzip.length;
    if (annual.length) withAnnual += 1;
    if (quarterly.length) withQuarterly += 1;
    if (compact.length) withPrices += 1;
  }

  console.log(
    `[evidence] wrote ${written} files (${(gzipBytes / 1_048_576).toFixed(1)} MB gzipped, ${(rawBytes / 1_048_576).toFixed(1)} MB raw)`,
  );
  console.log(
    `[evidence] annual statements ${withAnnual} · quarterly-only ${withQuarterly} · price history ${withPrices} · skipped ${skipped}`,
  );
}

main();

