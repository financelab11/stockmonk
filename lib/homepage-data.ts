import "server-only";

import { getResearchBundle } from "./data";
import { getV2Score, getV2Scores } from "./scores-v2-data";
import { getPortfolioIndex } from "./portfolios/data";
import {
  HOME_PORTFOLIO_FILTERS,
  matchesHomePortfolioFilter,
} from "./home-portfolio-filters";
import { getScreenerRows, getScreenerSummary } from "./screener-data";
import type { PortfolioSummary } from "./portfolios/types";
import type { ScreenerRow } from "./screener-model";
import { getStockStory } from "@/content/stocks";
import type {
  HomeCompany,
  HomeFeaturedResearch,
  HomeResearchItem,
  HomeStats,
} from "./homepage-types";

const DEFAULT_WEIGHTS = {
  growth: 0.25,
  quality: 0.35,
  valuation: 0.25,
  technical: 0.15,
};

function finite(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value);
}

function hrefFor(row: ScreenerRow): string {
  return row.research
    ? `/stocks/${row.ticker}`
    : `/stocks/${row.ticker}/scores`;
}

function toCompany(row: ScreenerRow): HomeCompany {
  return {
    ticker: row.ticker,
    name: row.name,
    sector: row.sector,
    group: row.group,
    research: row.research,
    href: hrefFor(row),
    price: row.price,
    marketCap: row.marketCap,
    asOf: row.asOf,
    return1d: row.return1d,
    return1y: row.return1y,
    revenueGrowth: row.revenueGrowth,
    operatingMargin: row.operatingMargin,
    fcfMargin: row.fcfMargin,
    pe: row.pe,
    evEbitda: row.evEbitda,
    composite: row.v2Composite,
    growth: row.v2Growth,
    quality: row.v2Quality,
    valuation: row.v2Valuation,
    technical: row.v2Technical,
    coverage: row.v2Coverage,
  };
}

function sortBy(
  rows: ScreenerRow[],
  key: "v2Composite" | "v2Technical" | "v2Quality" | "v2Valuation" | "v2Growth",
): ScreenerRow[] {
  return [...rows].sort(
    (a, b) =>
      (finite(b[key]) ? (b[key] as number) : -Infinity) -
      (finite(a[key]) ? (a[key] as number) : -Infinity),
  );
}

export function getHomepageStatistics(): HomeStats {
  const rows = getScreenerRows();
  const summary = getScreenerSummary();
  const index = getPortfolioIndex();
  const scores = getV2Scores();
  return {
    companies: rows.length,
    reports: rows.filter((row) => row.research).length,
    portfolios: index.portfolios.length,
    asOf: summary.asOf,
    scoreAsOf: scores?.generatedAt.slice(0, 10) ?? null,
    weights: scores?.weights ?? DEFAULT_WEIGHTS,
  };
}

export function getFeaturedPortfolios(): PortfolioSummary[] {
  const all = getPortfolioIndex().portfolios;
  const selected = new Map<string, PortfolioSummary>();
  for (const filter of HOME_PORTFOLIO_FILTERS) {
    all
      .filter((portfolio) => matchesHomePortfolioFilter(portfolio, filter))
      .sort((a, b) => a.popularity - b.popularity)
      .slice(0, 6)
      .forEach((portfolio) => selected.set(portfolio.slug, portfolio));
  }
  return [...selected.values()].sort((a, b) => a.popularity - b.popularity);
}

export function getFeaturedResearch(
  day: Date = new Date(),
): HomeFeaturedResearch | null {
  const rows = getScreenerRows().filter(
    (row) => row.research && !row.archived && finite(row.v2Composite),
  );
  // A stable ticker order plus a date-derived offset makes the featured company
  // deterministic for the whole UTC day without changing on every refresh.
  const candidates = rows
    .filter((row) => getStockStory(row.ticker) != null)
    .sort((a, b) => a.ticker.localeCompare(b.ticker));
  if (!candidates.length) return null;

  const dayKey = day.toISOString().slice(0, 10);
  let hash = 0;
  for (const character of dayKey) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  const start = hash % candidates.length;

  for (let offset = 0; offset < candidates.length; offset += 1) {
    const row = candidates[(start + offset) % candidates.length];
    const bundle = getResearchBundle(row.ticker);
    const story = getStockStory(row.ticker);
    if (!bundle || !story) continue;
    const score = getV2Score(row.ticker);
    const data = bundle.data;
    return {
      company: toCompany(row),
      title: story.title,
      dek:
        story.dek ??
        data.description ??
        `A structured review of ${data.name}'s financial statements and market position.`,
      scoreRecord: {
        growth: row.v2Growth,
        quality: row.v2Quality,
        valuation: row.v2Valuation,
        technical: row.v2Technical,
        composite: row.v2Composite,
        coverage: row.v2Coverage,
        classification: score?.composite.classification ?? "Quantitative score",
      },
      metrics: [
        {
          label: "Revenue growth",
          value: data.metrics.revenueGrowthTtm,
          kind: "percent",
        },
        {
          label: "EPS growth",
          value: data.metrics.epsGrowthTtm,
          kind: "percent",
        },
        {
          label: "Operating margin",
          value: data.metrics.operatingMargin,
          kind: "percent",
        },
        {
          label: "FCF margin",
          value: data.metrics.fcfMargin,
          kind: "percent",
        },
        { label: "P/E", value: data.metrics.pe, kind: "multiple" },
        { label: "EV/EBITDA", value: data.metrics.evEbitda, kind: "multiple" },
      ],
    };
  }
  return null;
}

export function getResearchBoardCompanies(): HomeCompany[] {
  const rows = getScreenerRows().filter(
    (row) => row.research && !row.archived && finite(row.v2Composite),
  );
  const buckets = [
    sortBy(rows, "v2Composite").slice(0, 12),
    [...rows]
      .filter((row) => finite(row.return1d))
      .sort((a, b) => (b.return1d as number) - (a.return1d as number))
      .slice(0, 12),
    [...rows]
      .filter((row) => finite(row.return1d))
      .sort((a, b) => (a.return1d as number) - (b.return1d as number))
      .slice(0, 12),
    [...rows]
      .filter((row) => finite(row.return1y))
      .sort((a, b) => (b.return1y as number) - (a.return1y as number))
      .slice(0, 12),
  ];
  const seen = new Set<string>();
  return buckets
    .flat()
    .filter((row) => {
      if (seen.has(row.ticker)) return false;
      seen.add(row.ticker);
      return true;
    })
    .map(toCompany);
}

export function getResearchHighlights(count = 6): HomeResearchItem[] {
  const rows = getScreenerRows().filter(
    (row) => row.research && !row.archived && finite(row.v2Composite),
  );

  const items = rows
    .map((row): HomeResearchItem | null => {
      const story = getStockStory(row.ticker);
      if (!story) return null;
      return {
        ticker: row.ticker,
        name: row.name,
        sector: row.sector,
        href: `/stocks/${row.ticker}`,
        title: story.title,
        dek: story.dek,
        updated: story.narrativeUpdatedAt ?? row.asOf,
        score: row.v2Composite,
      };
    })
    .filter((item): item is HomeResearchItem => item != null);

  items.sort(
    (a, b) =>
      (b.updated ?? "").localeCompare(a.updated ?? "") ||
      (b.score ?? 0) - (a.score ?? 0),
  );

  return items.slice(0, count);
}
