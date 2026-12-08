import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import type {
  BaselineLedger,
  DailyStore,
  MonthlyPanel,
  PanelCompany,
  StudyLedger,
} from "./types";

const ROOT = process.cwd();
const INPUTS = path.join(ROOT, "data", "alpha-v2", "inputs");

let panelCache: MonthlyPanel | null = null;
let studyCache: StudyLedger | null = null;
let baselineCache: BaselineLedger | null = null;
let dailyCache: DailyStore | null = null;
let seriesCache: Map<string, { price: Array<number | null>; mcap: Array<number | null> }> | null = null;
let proxyCache: number[] | null = null;
let proxyVersion: string | null = null;
let dateIndexCache: { version: string; map: Map<string, number> } | null = null;
let flagCache: {
  version: string;
  breaks: Map<string, Set<number>>;
  jumps: Map<string, Set<number>>;
} | null = null;

function readGzip<T>(file: string): T {
  return JSON.parse(gunzipSync(fs.readFileSync(file)).toString("utf8")) as T;
}

export function loadPanel(): MonthlyPanel {
  if (!panelCache) {
    panelCache = readGzip<MonthlyPanel>(path.join(INPUTS, "panel.json.gz"));
  }
  return panelCache;
}

export function loadStudy(): StudyLedger {
  if (!studyCache) {
    studyCache = readGzip<StudyLedger>(path.join(INPUTS, "study.json.gz"));
  }
  return studyCache;
}

export function loadBaseline(): BaselineLedger {
  if (!baselineCache) {
    baselineCache = readGzip<BaselineLedger>(path.join(INPUTS, "baseline.json.gz"));
  }
  return baselineCache;
}

export function loadDaily(): DailyStore {
  if (!dailyCache) {
    dailyCache = readGzip<DailyStore>(path.join(INPUTS, "daily.json.gz"));
  }
  return dailyCache;
}

export function panelDateIndex(panel: MonthlyPanel): Map<string, number> {
  if (dateIndexCache?.version === panel.version) return dateIndexCache.map;
  const map = new Map(panel.dates.map((date, index) => [date, index]));
  dateIndexCache = { version: panel.version, map };
  return map;
}

function flagIndex(panel: MonthlyPanel): {
  breaks: Map<string, Set<number>>;
  jumps: Map<string, Set<number>>;
} {
  if (flagCache?.version === panel.version) return flagCache;
  const dateIndex = panelDateIndex(panel);
  const breaks = new Map<string, Set<number>>();
  const jumps = new Map<string, Set<number>>();
  for (const [ticker, starts] of Object.entries(panel.flags.breaks)) {
    const set = new Set<number>();
    for (const start of starts) {
      const index = dateIndex.get(start);
      if (index == null) continue;
      for (let offset = 0; offset < 30; offset += 1) set.add(index + offset);
    }
    breaks.set(ticker, set);
  }
  for (const [ticker, starts] of Object.entries(panel.flags.mcapJumps)) {
    const set = new Set<number>();
    for (const start of starts) {
      const index = dateIndex.get(start);
      if (index == null) continue;
      set.add(index);
      set.add(index + 1);
    }
    jumps.set(ticker, set);
  }
  flagCache = { version: panel.version, breaks, jumps };
  return flagCache;
}

export function panelCompaniesByTicker(
  panel: MonthlyPanel,
): Map<string, PanelCompany[]> {
  const map = new Map<string, PanelCompany[]>();
  for (const company of panel.companies) {
    const list = map.get(company.ticker) ?? [];
    list.push(company);
    map.set(company.ticker, list);
  }
  return map;
}

export function seriesValue(
  companies: PanelCompany[],
  index: number,
  field: "price" | "mcap",
): number | null {
  for (const company of companies) {
    const value = company[field][index];
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return null;
}

/** Merge alternate RICs for the same ticker into one series. */
export function panelSeries(
  panel: MonthlyPanel,
): Map<string, { price: Array<number | null>; mcap: Array<number | null> }> {
  if (seriesCache && proxyVersion === panel.version) return seriesCache;
  const map = new Map<string, { price: Array<number | null>; mcap: Array<number | null> }>();
  for (const company of panel.companies) {
    let entry = map.get(company.ticker);
    if (!entry) {
      entry = {
        price: new Array<number | null>(panel.dates.length).fill(null),
        mcap: new Array<number | null>(panel.dates.length).fill(null),
      };
      map.set(company.ticker, entry);
    }
    for (let i = 0; i < panel.dates.length; i += 1) {
      if (entry.price[i] == null && typeof company.price[i] === "number") {
        entry.price[i] = company.price[i];
      }
      if (entry.mcap[i] == null && typeof company.mcap[i] === "number") {
        entry.mcap[i] = company.mcap[i];
      }
    }
  }
  seriesCache = map;
  proxyVersion = panel.version;
  return map;
}

export function membershipForYear(
  panel: MonthlyPanel,
  year: number,
): Set<string> {
  return new Set(panel.memberships[String(year)] ?? []);
}

export function previousYearForDate(date: string): number {
  return Number(date.slice(0, 4));
}

export function hasPriceBreak(panel: MonthlyPanel, ticker: string, index: number): boolean {
  return flagIndex(panel).breaks.get(ticker)?.has(index) ?? false;
}

export function hasMarketCapJump(panel: MonthlyPanel, ticker: string, index: number): boolean {
  return flagIndex(panel).jumps.get(ticker)?.has(index) ?? false;
}

/**
 * Cap-weighted price index of the Jan-1 membership snapshots.
 *
 * This is the study's Nasdaq proxy. Market-cap observations flagged as jumps
 * are excluded from the weight, and missing monthly prices are skipped rather
 * than carried forward.
 */
export function buildNasdaqProxy(panel: MonthlyPanel): number[] {
  if (proxyCache && proxyVersion === panel.version) return proxyCache;
  const series = panelSeries(panel);
  const levels: number[] = [100];
  for (let index = 1; index < panel.dates.length; index += 1) {
    const year = Number(panel.dates[index].slice(0, 4));
    const members = membershipForYear(panel, year);
    let weighted = 0;
    let total = 0;
    for (const ticker of members) {
      const values = series.get(ticker);
      if (!values) continue;
      const previousPrice = values.price[index - 1];
      const currentPrice = values.price[index];
      const previousCap = values.mcap[index - 1];
      if (
        previousPrice == null ||
        currentPrice == null ||
        previousPrice <= 0 ||
        previousCap == null ||
        previousCap <= 0
      ) {
        continue;
      }
      if (
        hasMarketCapJump(panel, ticker, index - 1) ||
        hasMarketCapJump(panel, ticker, index)
      ) {
        continue;
      }
      weighted += previousCap * (currentPrice / previousPrice - 1);
      total += previousCap;
    }
    const monthly = total > 0 ? weighted / total : 0;
    levels.push(levels[index - 1] * (1 + monthly));
  }
  proxyCache = levels;
  proxyVersion = panel.version;
  return levels;
}
