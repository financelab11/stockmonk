import fs from "node:fs";
import path from "node:path";

type ScreenerRow = {
  ticker: string;
  price: number;
  asOf: string;
  return1d: number | null;
};

type PricePoint = { t: number; c: number };

const ROOT = process.cwd();
const SCREENER = path.join(ROOT, "public", "data", "screener.json");
const SPY = path.join(ROOT, "public", "data", "prices", "SPY", "1M.json");
const OUT = path.join(ROOT, "public", "data", "market-tape.json");

const TAPE: Array<{ ticker: string; label: string }> = [
  { ticker: "SPY", label: "S&P 500 ETF" },
  { ticker: "NVDA", label: "NVIDIA" },
  { ticker: "MSFT", label: "Microsoft" },
  { ticker: "AAPL", label: "Apple" },
  { ticker: "AMZN", label: "Amazon" },
  { ticker: "GOOGL", label: "Alphabet" },
  { ticker: "META", label: "Meta Platforms" },
];

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function finite(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value);
}

const rows = readJson<ScreenerRow[]>(SCREENER) ?? [];
const byTicker = new Map(rows.map((row) => [row.ticker, row]));
const spy = readJson<PricePoint[]>(SPY) ?? [];
const spyLast = spy.at(-1)?.c ?? null;
const spyPrev = spy.at(-2)?.c ?? null;

const quotes = TAPE.flatMap((item) => {
  if (item.ticker === "SPY") {
    if (!finite(spyLast)) return [];
    return [
      {
        ticker: "SPY",
        label: item.label,
        price: spyLast,
        change: finite(spyPrev) && spyPrev > 0 ? spyLast / spyPrev - 1 : null,
      },
    ];
  }
  const row = byTicker.get(item.ticker);
  if (!row) return [];
  return [
    {
      ticker: row.ticker,
      label: item.label,
      price: row.price,
      change: row.return1d,
    },
  ];
});

const asOf =
  rows
    .map((row) => row.asOf)
    .filter(Boolean)
    .sort()
    .at(-1) ?? null;

fs.writeFileSync(OUT, `${JSON.stringify({ asOf, quotes }, null, 2)}\n`);
console.log(`[market-tape] wrote ${quotes.length} quotes as of ${asOf ?? "unknown"}`);
