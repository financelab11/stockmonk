import "server-only";

import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { isArchivedTicker, isResearchTicker } from "@/config/universe";
import { getCompanyDataSource, getCompanyPrices } from "./company-evidence";
import { initialsFromCompany } from "./format-financial";
import { getV2Score } from "./scores-v2-data";

const ROOT = process.cwd();
const PUBLIC_DATA = path.join(ROOT, "public", "data");

type SearchRow = {
  ticker: string;
  name: string;
  sector: string;
  industry: string;
  research: boolean;
};

type ScreenerRow = {
  ticker: string;
  name: string;
  sector: string;
  marketCap: number | null;
  price: number | null;
  asOf: string | null;
  return1d: number | null;
  return1m: number | null;
  return3m: number | null;
  return6m: number | null;
  return1y: number | null;
  pe: number | null;
  evEbitda: number | null;
  peg: number | null;
  dividendYield: number | null;
  roe: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  fcfMargin: number | null;
  revenueGrowth: number | null;
  netDebtEbitda: number | null;
  archived: boolean;
  research: boolean;
};

type ScreenerFile = { rows?: ScreenerRow[] } | ScreenerRow[];

export type CompanyIdentity = {
  ticker: string;
  name: string;
  exchange: string;
  sector: string;
  industry: string;
  currency: string;
  price: number | null;
  prevClose: number | null;
  change: number | null;
  changePct: number | null;
  marketCap: number | null;
  asOf: string | null;
  isResearch: boolean;
  archived: boolean;
  initials: string;
};

export type ChartPoint = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

let searchCache: Map<string, SearchRow> | null = null;
let screenerCache: Map<string, ScreenerRow> | null = null;

function searchRows(): Map<string, SearchRow> {
  if (searchCache) return searchCache;
  const raw = readJson<SearchRow[]>(
    path.join(PUBLIC_DATA, "search-index.json"),
  );
  searchCache = new Map(
    (raw ?? []).map((row) => [row.ticker.toUpperCase(), row]),
  );
  return searchCache;
}

function screenerRows(): Map<string, ScreenerRow> {
  if (screenerCache) return screenerCache;
  const raw = readJson<ScreenerFile>(path.join(PUBLIC_DATA, "screener.json"));
  const rows = Array.isArray(raw) ? raw : (raw?.rows ?? []);
  screenerCache = new Map(rows.map((row) => [row.ticker.toUpperCase(), row]));
  return screenerCache;
}

export type ScreenerSnapshot = ScreenerRow;

export const getScreenerSnapshot = cache(
  (rawTicker: string): ScreenerSnapshot | null =>
    screenerRows().get(rawTicker.trim().toUpperCase()) ?? null,
);

export const getCompanyIdentity = cache(
  (rawTicker: string): CompanyIdentity | null => {
    const ticker = rawTicker.trim().toUpperCase();
    const score = getV2Score(ticker);
    if (!score) return null;
    const search = searchRows().get(ticker);
    const screen = screenerRows().get(ticker);
    const data = getCompanyDataSource(ticker)?.data ?? null;
    const latest = data?.latestPrice;

    const price =
      finite(latest?.close) && latest.close > 0
        ? latest.close
        : finite(screen?.price)
          ? screen.price
          : finite(score.price)
            ? score.price
            : null;
    const changePct = finite(latest?.changePct)
      ? latest.changePct
      : finite(screen?.return1d)
        ? screen.return1d
        : null;
    const prevClose =
      finite(latest?.prevClose) && latest.prevClose > 0
        ? latest.prevClose
        : price != null && changePct != null && changePct > -1
          ? price / (1 + changePct)
          : null;
    const change =
      price != null && prevClose != null ? price - prevClose : null;
    const marketCap =
      finite(latest?.marketCap) && latest.marketCap > 0
        ? latest.marketCap
        : finite(screen?.marketCap)
          ? screen.marketCap
          : finite(score.marketCap)
            ? score.marketCap
            : null;
    const name = data?.name ?? search?.name ?? screen?.name ?? score.name;
    const sector =
      data?.sector ?? search?.sector ?? screen?.sector ?? score.sector;
    const industry =
      data?.industry && data.industry !== "N/A"
        ? data.industry
        : (search?.industry ?? "N/A");

    return {
      ticker,
      name,
      exchange: score.exchange ?? data?.market ?? "US",
      sector,
      industry,
      currency: data?.currency ?? "USD",
      price,
      prevClose,
      change,
      changePct,
      marketCap,
      asOf: data?.latestPrice.asOf ?? screen?.asOf ?? score.asOf ?? null,
      isResearch:
        data?.isResearch ??
        search?.research ??
        screen?.research ??
        isResearchTicker(ticker),
      archived: isArchivedTicker(ticker),
      initials: initialsFromCompany(name),
    };
  },
);

export const getCompanyPriceHistory = cache(
  (rawTicker: string): ChartPoint[] => {
    const merged = new Map<number, ChartPoint>();
    for (const point of getCompanyPrices(rawTicker)) {
      const time = Date.parse(`${point.d}T00:00:00Z`) / 1000;
      if (!finite(time) || time <= 0 || !finite(point.c) || point.c <= 0) {
        continue;
      }
      merged.set(Math.floor(time), {
        time: Math.floor(time),
        open: point.o,
        high: point.h,
        low: point.l,
        close: point.c,
        volume: finite(point.v) && point.v >= 0 ? point.v : 0,
      });
    }
    return [...merged.values()].sort((left, right) => left.time - right.time);
  },
);
