import "server-only";

import fs from "node:fs";
import path from "node:path";

export type TapeQuote = {
  ticker: string;
  label: string;
  price: number | null;
  change: number | null;
};

export type MarketTapeData = {
  asOf: string | null;
  quotes: TapeQuote[];
};

// A small build-generated file keeps the root layout from tracing the entire
// screener / price dataset into every serverless function.
const FILE = path.join(process.cwd(), "public", "data", "market-tape.json");

let cache: MarketTapeData | undefined;

export function getTapeData(): MarketTapeData {
  if (cache) return cache;
  try {
    const raw = JSON.parse(fs.readFileSync(FILE, "utf8")) as MarketTapeData;
    cache = {
      asOf: raw.asOf ?? null,
      quotes: Array.isArray(raw.quotes) ? raw.quotes : [],
    };
  } catch {
    cache = { asOf: null, quotes: [] };
  }
  return cache;
}

export function getTapeQuotes(): TapeQuote[] {
  return getTapeData().quotes;
}
