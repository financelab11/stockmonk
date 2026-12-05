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
const OUT = path.join(ROOT, "public", "data", "market-tape.json");

const TAPE: Array<{ ticker: string; label: string }> = [
  { ticker: "SPY", label: "S&P 500 ETF" },
  { ticker: "QQQ", label: "Nasdaq 100 ETF" },
  { ticker: "DIA", label: "Dow Jones ETF" },
  { ticker: "IWM", label: "Russell 2000 ETF" },
  { ticker: "NVDA", label: "NVIDIA" },
  { ticker: "MSFT", label: "Microsoft" },
  { ticker: "AAPL", label: "Apple" },
  { ticker: "AMZN", label: "Amazon" },
  { ticker: "GOOGL", label: "Alphabet" },
  { ticker: "META", label: "Meta Platforms" },
  { ticker: "AVGO", label: "Broadcom" },
  { ticker: "TSLA", label: "Tesla" },
  { ticker: "JPM", label: "JPMorgan Chase" },
  { ticker: "LLY", label: "Eli Lilly" },
  { ticker: "XOM", label: "Exxon Mobil" },
  { ticker: "WMT", label: "Walmart" },
  { ticker: "V", label: "Visa" },
  { ticker: "UNH", label: "UnitedHealth" },
  { ticker: "COST", label: "Costco" },
  { ticker: "NFLX", label: "Netflix" },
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

const quotes = TAPE.flatMap((item) => {
  const row = byTicker.get(item.ticker);
  if (row) {
    return [
      {
        ticker: row.ticker,
        label: item.label,
        price: row.price,
        change: row.return1d,
      },
    ];
  }
  const points =
    readJson<PricePoint[]>(
      path.join(ROOT, "public", "data", "prices", item.ticker, "1M.json"),
    ) ?? [];
  const last = points.at(-1)?.c ?? null;
  const previous = points.at(-2)?.c ?? null;
  if (!finite(last)) return [];
  return [
    {
      ticker: item.ticker,
      label: item.label,
      price: last,
      change: finite(previous) && previous > 0 ? last / previous - 1 : null,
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
console.log(
  `[market-tape] wrote ${quotes.length} quotes as of ${asOf ?? "unknown"}`,
);
