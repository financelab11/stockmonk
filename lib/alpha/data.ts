import "server-only";

import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { cache } from "react";
import type {
  AlphaIndex,
  AlphaRecommendation,
  AlphaReport,
  AlphaWeightValidation,
} from "./types";

const ROOT = process.cwd();
const ALPHA = path.join(ROOT, "data", "alpha");
const INDEX = path.join(ALPHA, "index.json");
const RECOMMENDATIONS = path.join(ALPHA, "recommendations");
const REPORTS = path.join(ALPHA, "reports");

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

let indexCache: AlphaIndex | null = null;
let indexMtime = 0;

function loadAlphaIndex(): AlphaIndex | null {
  try {
    const stat = fs.statSync(INDEX);
    if (!indexCache || stat.mtimeMs !== indexMtime) {
      indexCache = JSON.parse(fs.readFileSync(INDEX, "utf8")) as AlphaIndex;
      indexMtime = stat.mtimeMs;
    }
    return indexCache;
  } catch {
    return null;
  }
}

export const getAlphaIndex = cache(loadAlphaIndex);

export const getAlphaValidation = cache(
  (): AlphaWeightValidation | null =>
    readJson<AlphaWeightValidation>(
      path.join(ALPHA, "validation", "weights.json"),
    ),
);

export const getAlphaRecommendation = cache(
  (id: string): AlphaRecommendation | null => {
    if (!/^alpha-(?:pit-)?\d{8}-[a-z0-9.-]+$/.test(id)) return null;
    return readJson<AlphaRecommendation>(
      path.join(RECOMMENDATIONS, `${id}.json`),
    );
  },
);

export const getAlphaReport = cache(
  (ticker: string, id: string): AlphaReport | null => {
    if (!/^alpha-(?:pit-)?\d{8}-[a-z0-9.-]+$/.test(id)) return null;
    const file = path.join(REPORTS, `${id}.json.gz`);
    try {
      const report = JSON.parse(
        gunzipSync(fs.readFileSync(file)).toString("utf8"),
      ) as AlphaReport;
      return report.ticker.toUpperCase() === ticker.toUpperCase()
        ? report
        : null;
    } catch {
      return null;
    }
  },
);

export type CurrentQuote = {
  ticker: string;
  price: number | null;
  asOf: string | null;
};

type StockQuoteFile = Array<{
  ticker?: string;
  price?: number | null;
  asOf?: string | null;
}>;

let quoteCache: Map<string, CurrentQuote> | null = null;

function quoteIndex(): Map<string, CurrentQuote> {
  if (quoteCache) return quoteCache;
  quoteCache = new Map();
  const stocks = readJson<StockQuoteFile>(
    path.join(ROOT, "public", "data", "stocks.json"),
  );
  for (const row of stocks ?? []) {
    if (!row.ticker) continue;
    quoteCache.set(row.ticker.toUpperCase(), {
      ticker: row.ticker.toUpperCase(),
      price:
        typeof row.price === "number" && Number.isFinite(row.price)
          ? row.price
          : null,
      asOf: typeof row.asOf === "string" ? row.asOf : null,
    });
  }
  return quoteCache;
}

export function getCurrentQuote(ticker: string): CurrentQuote {
  const symbol = ticker.toUpperCase();
  const cached = quoteIndex().get(symbol);
  if (cached) return cached;
  const data = readJson<{
    latestPrice?: { close?: number | null; asOf?: string | null };
  }>(path.join(ROOT, "data", "processed", symbol, "data.json"));
  const close = data?.latestPrice?.close;
  return {
    ticker: symbol,
    price:
      typeof close === "number" && Number.isFinite(close) ? close : null,
    asOf: data?.latestPrice?.asOf ?? null,
  };
}
