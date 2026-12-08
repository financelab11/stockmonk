import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import type { MonthlyPanel, StudyLedger } from "./types";

const ROOT = process.cwd();
const INPUTS = path.join(ROOT, "data", "alpha-v2", "inputs");

let panelCache: MonthlyPanel | null = null;
let studyCache: StudyLedger | null = null;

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

export function panelDateIndex(panel: MonthlyPanel): Map<string, number> {
  return new Map(panel.dates.map((date, index) => [date, index]));
}

export function panelCompaniesByTicker(
  panel: MonthlyPanel,
): Map<string, MonthlyPanel["companies"]> {
  const map = new Map<string, MonthlyPanel["companies"]>();
  for (const company of panel.companies) {
    const list = map.get(company.ticker) ?? [];
    list.push(company);
    map.set(company.ticker, list);
  }
  return map;
}

export function seriesValue(
  companies: MonthlyPanel["companies"],
  index: number,
  field: "price" | "mcap",
): number | null {
  for (const company of companies) {
    const value = company[field][index];
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return null;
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
