import "server-only";

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { cache } from "react";
import {
  consensusSchema,
  tickerDataSchema,
  type Consensus,
  type PricePoint,
  type RangePricePoint,
  type TickerData,
} from "./schemas";
import { evidenceFileName, scoreEvidenceFileName } from "./scoring-v2/filename";

const ROOT = process.cwd();
const PROCESSED = path.join(ROOT, "data", "processed");
const SCORE_INPUTS = path.join(ROOT, "data", "score-inputs");
const EVIDENCE = path.join(ROOT, "public", "data", "evidence");
const PUBLIC_PRICES = path.join(ROOT, "public", "data", "prices");
const CONSENSUS = path.join(ROOT, "data", "consensus");

type SourceKind = "processed" | "score-inputs" | "evidence";

export type CompanyDataSource = {
  data: TickerData;
  source: SourceKind;
};

type EvidencePayload = {
  v: number;
  ticker: string;
  name: string;
  sector: string;
  industry: string;
  currency: string;
  isResearch: boolean;
  latestPrice: TickerData["latestPrice"];
  annual: TickerData["annual"];
  quarterly: TickerData["quarterly"];
  metrics: TickerData["metrics"];
  multipleHistory: TickerData["multipleHistory"];
  sources: TickerData["sources"];
  updatedAt: string;
  cik?: string | null;
  consensus: Consensus | null;
  prices?: Array<[number, number, number]>;
};

type EvidenceBundle = {
  data: TickerData;
  prices: PricePoint[];
  consensus: Consensus | null;
};

const METRIC_DEFAULTS: TickerData["metrics"] = {
  revenueTtm: null,
  revenueGrowthTtm: null,
  revenueGrowthLatestQ: null,
  epsTtm: null,
  epsGrowthTtm: null,
  grossMargin: null,
  operatingMargin: null,
  netMargin: null,
  fcfMargin: null,
  roic: null,
  roe: null,
  netDebt: null,
  netDebtToEbitda: null,
  interestCover: null,
  freeCashFlowTtm: null,
  ebitdaTtm: null,
  pe: null,
  evEbitda: null,
  evSales: null,
  pfcf: null,
  fcfYield: null,
  return1y: null,
  returnYtd: null,
  return5y: null,
};

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function readGzipJson<T>(file: string): T | null {
  try {
    const raw = zlib.gunzipSync(fs.readFileSync(file)).toString("utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function parseTickerData(raw: unknown): TickerData | null {
  const parsed = tickerDataSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

function readTickerDataAt(root: string, ticker: string): TickerData | null {
  const safe = scoreEvidenceFileName(ticker);
  return parseTickerData(readJson<unknown>(path.join(root, safe, "data.json")));
}

function pricePointFromGzip(
  point: [number, number, number],
): PricePoint | null {
  const [time, close, volume] = point;
  if (
    !Number.isFinite(time) ||
    !Number.isFinite(close) ||
    close <= 0 ||
    time <= 0
  ) {
    return null;
  }
  const date = new Date(time * 1000).toISOString().slice(0, 10);
  return {
    d: date,
    o: close,
    h: close,
    l: close,
    c: close,
    a: close,
    v: Number.isFinite(volume) && volume >= 0 ? volume : 0,
  };
}

function pricePointFromRange(point: RangePricePoint): PricePoint | null {
  if (!Number.isFinite(point.t) || !Number.isFinite(point.c) || point.c <= 0) {
    return null;
  }
  const date = new Date(point.t * 1000).toISOString().slice(0, 10);
  return {
    d: date,
    o: point.o,
    h: point.h,
    l: point.l,
    c: point.c,
    a: point.c,
    v: Number.isFinite(point.v) && point.v >= 0 ? point.v : 0,
  };
}

const getEvidenceBundle = cache((rawTicker: string): EvidenceBundle | null => {
  const ticker = rawTicker.trim().toUpperCase();
  const safe = evidenceFileName(ticker);
  const payload = readGzipJson<EvidencePayload>(
    path.join(EVIDENCE, `company-${safe}.json.gz`),
  );
  if (!payload || payload.v !== 1 || !payload.latestPrice?.close) {
    return null;
  }

  const data = parseTickerData({
    ticker: payload.ticker,
    name: payload.name,
    description: "",
    sector: payload.sector,
    industry: payload.industry,
    employees: null,
    isin: null,
    cik: payload.cik ?? null,
    latest10KUrl: null,
    market: "US",
    hq: null,
    founded: null,
    website: null,
    currency: payload.currency ?? "USD",
    isResearch: false,
    latestPrice: payload.latestPrice,
    ttm: null,
    quarterly: payload.quarterly ?? [],
    annual: payload.annual ?? [],
    metrics: { ...METRIC_DEFAULTS, ...(payload.metrics ?? {}) },
    factorChips: [],
    multipleHistory: payload.multipleHistory ?? [],
    sources: payload.sources ?? [],
    updatedAt: payload.updatedAt,
  });
  if (!data) return null;

  const prices = (payload.prices ?? [])
    .map((point) => pricePointFromGzip(point))
    .filter((point): point is PricePoint => point != null);

  const consensus = payload.consensus
    ? consensusSchema.safeParse(payload.consensus)
    : null;

  return {
    data,
    prices,
    consensus: consensus?.success ? consensus.data : null,
  };
});

export const getCompanyDataSource = cache(
  (rawTicker: string): CompanyDataSource | null => {
    const ticker = rawTicker.trim().toUpperCase();
    const processed = readTickerDataAt(PROCESSED, ticker);
    if (processed) return { data: processed, source: "processed" };
    const evidence = getEvidenceBundle(ticker);
    if (evidence) return { data: evidence.data, source: "evidence" };
    const scoreInputs = readTickerDataAt(SCORE_INPUTS, ticker);
    if (scoreInputs) return { data: scoreInputs, source: "score-inputs" };
    return null;
  },
);

export const getCompanyPrices = cache((rawTicker: string): PricePoint[] => {
  const ticker = rawTicker.trim().toUpperCase();
  const safe = scoreEvidenceFileName(ticker);

  const processed = readJson<PricePoint[]>(
    path.join(PROCESSED, safe, "prices.json"),
  );
  if (processed?.length) return processed;

  const evidence = getEvidenceBundle(ticker);
  if (evidence?.prices.length) return evidence.prices;

  const scoreInputs = readJson<PricePoint[]>(
    path.join(SCORE_INPUTS, safe, "prices.json"),
  );
  if (scoreInputs?.length) return scoreInputs;

  const publicMax = readJson<RangePricePoint[]>(
    path.join(PUBLIC_PRICES, safe, "MAX.json"),
  );
  return (publicMax ?? [])
    .map((point) => pricePointFromRange(point))
    .filter((point): point is PricePoint => point != null);
});

export const getCompanyConsensus = cache(
  (rawTicker: string): Consensus | null => {
    const ticker = rawTicker.trim().toUpperCase();
    const safe = scoreEvidenceFileName(ticker);
    const candidates = [
      path.join(CONSENSUS, `${ticker}.json`),
      path.join(PROCESSED, safe, "consensus.json"),
      path.join(SCORE_INPUTS, safe, "consensus.json"),
    ];
    for (const file of candidates) {
      const parsed = consensusSchema.safeParse(readJson<unknown>(file));
      if (parsed.success) return parsed.data;
    }
    return getEvidenceBundle(ticker)?.consensus ?? null;
  },
);

