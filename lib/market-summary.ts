import "server-only";

import { getPrices } from "./data";
import { getScreenerRows } from "./screener-data";

export type TapeQuote = {
  ticker: string;
  label: string;
  price: number | null;
  change: number | null;
};

export type SectorMove = {
  sector: string;
  count: number;
  median: number | null;
  marketCap: number;
};

export type HeatmapPeriod = "1d" | "1w" | "1m" | "3m" | "6m" | "1y";

export type HeatmapCompany = {
  ticker: string;
  name: string;
  marketCap: number;
  research: boolean;
  returns: Record<HeatmapPeriod, number | null>;
};

export type HeatmapSector = {
  sector: string;
  marketCap: number;
  companies: HeatmapCompany[];
};

const TAPE: Array<{ ticker: string; label: string }> = [
  { ticker: "SPY", label: "S&P 500 ETF" },
  { ticker: "NVDA", label: "NVIDIA" },
  { ticker: "MSFT", label: "Microsoft" },
  { ticker: "AAPL", label: "Apple" },
  { ticker: "AMZN", label: "Amazon" },
  { ticker: "GOOGL", label: "Alphabet" },
  { ticker: "META", label: "Meta Platforms" },
];

function finite(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value);
}

function median(values: Array<number | null>): number | null {
  const present = values.filter(finite).sort((a, b) => a - b);
  if (!present.length) return null;
  const middle = Math.floor(present.length / 2);
  return present.length % 2
    ? present[middle]
    : (present[middle - 1] + present[middle]) / 2;
}

/**
 * The tape deliberately uses only quotes Stockmonk actually ingests. SPY is
 * read from the benchmark price series; the rest come from the screener
 * snapshot. Missing tickers are skipped rather than filled in.
 */
export function getTapeQuotes(): TapeQuote[] {
  const rows = getScreenerRows();
  const byTicker = new Map(rows.map((row) => [row.ticker, row]));
  const quotes: TapeQuote[] = [];

  for (const item of TAPE) {
    if (item.ticker === "SPY") {
      const points = getPrices("SPY", "1M");
      const last = points.at(-1)?.c ?? null;
      const previous = points.at(-2)?.c ?? null;
      if (last == null) continue;
      quotes.push({
        ticker: "SPY",
        label: "S&P 500 ETF",
        price: last,
        change: previous ? last / previous - 1 : null,
      });
      continue;
    }
    const row = byTicker.get(item.ticker);
    if (!row) continue;
    quotes.push({
      ticker: row.ticker,
      label: item.label,
      price: row.price,
      change: row.return1d,
    });
  }

  return quotes;
}

export function getSectorMoves(): SectorMove[] {
  const rows = getScreenerRows().filter((row) => !row.archived);
  const sectors = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = sectors.get(row.sector) ?? [];
    list.push(row);
    sectors.set(row.sector, list);
  }

  return [...sectors.entries()]
    .map(([sector, entries]) => ({
      sector,
      count: entries.length,
      median: median(entries.map((entry) => entry.return1d)),
      marketCap: entries.reduce(
        (sum, entry) => sum + (entry.marketCap ?? 0),
        0,
      ),
    }))
    .filter((sector) => sector.count > 0)
    .sort((a, b) => b.marketCap - a.marketCap);
}

export function getHeatmapSectors(perSector = 4): HeatmapSector[] {
  const rows = getScreenerRows().filter(
    (row) =>
      !row.archived &&
      finite(row.marketCap) &&
      row.marketCap > 0 &&
      finite(row.return1d),
  );

  const sectors = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = sectors.get(row.sector) ?? [];
    list.push(row);
    sectors.set(row.sector, list);
  }

  return [...sectors.entries()]
    .sort((a, b) => {
      const capA = a[1].reduce((sum, entry) => sum + (entry.marketCap ?? 0), 0);
      const capB = b[1].reduce((sum, entry) => sum + (entry.marketCap ?? 0), 0);
      return capB - capA;
    })
    .map(([sector, entries], index) => {
      const sorted = [...entries].sort(
        (a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0),
      );
      // Small sectors get fewer tiles so every tile remains a usable target.
      const limit = index < 4 ? perSector : 2;
      const selected = sorted.slice(0, limit);
      return {
        sector,
        marketCap: entries.reduce(
          (sum, entry) => sum + (entry.marketCap ?? 0),
          0,
        ),
        companies: selected.map((entry) => ({
          ticker: entry.ticker,
          name: entry.name,
          marketCap: entry.marketCap ?? 0,
          research: entry.research,
          returns: {
            "1d": entry.return1d,
            "1w": entry.return1w,
            "1m": entry.return1m,
            "3m": entry.return3m,
            "6m": entry.return6m,
            "1y": entry.return1y,
          } satisfies Record<HeatmapPeriod, number | null>,
        })),
      } satisfies HeatmapSector;
    })
    .filter((sector) => sector.companies.length > 0)
    // Keep the eleven GICS sectors. A handful of rows carry a coverage-theme
    // label in their sector field; those must not become 4px heatmap slivers.
    .slice(0, 11);
}

export function getMoverRows(direction: "up" | "down", count = 6) {
  const rows = getScreenerRows().filter(
    (row) => !row.archived && finite(row.return1d) && finite(row.marketCap),
  );
  return [...rows]
    .sort((a, b) =>
      direction === "up"
        ? (b.return1d as number) - (a.return1d as number)
        : (a.return1d as number) - (b.return1d as number),
    )
    .slice(0, count);
}
