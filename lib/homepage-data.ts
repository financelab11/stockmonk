import "server-only";

import { annualRevenueSeries, sparklinePoints } from "./analytics";
import { getResearchBundle, getPrices } from "./data";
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
  HomeHeroCompany,
  HomeQuickScreen,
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

export function getHeroCompanies(): HomeHeroCompany[] {
  const rows = getScreenerRows();
  const eligible = rows.filter(
    (row) => !row.archived && row.research && finite(row.v2Composite),
  );
  const preferred = ["NVDA", "MSFT", "LLY"]
    .map((ticker) => eligible.find((row) => row.ticker === ticker))
    .filter((row): row is ScreenerRow => Boolean(row));
  const picks = [...preferred];
  for (const row of sortBy(eligible, "v2Composite")) {
    if (picks.length >= 3) break;
    if (!picks.some((item) => item.ticker === row.ticker)) picks.push(row);
  }

  return picks.slice(0, 3).map((row) => {
    const prices = getPrices(row.ticker, "1Y").slice(-90);
    return {
      ...toCompany(row),
      sparkPath: sparklinePoints(prices, 280, 64),
      sparkFirst: prices[0]?.c ?? null,
      sparkLast: prices[prices.length - 1]?.c ?? null,
    };
  });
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

export function getFeaturedResearch(): HomeFeaturedResearch | null {
  const rows = getScreenerRows();
  const eligible = rows.filter(
    (row) => row.research && !row.archived && finite(row.v2Composite),
  );
  const ranked = sortBy(eligible, "v2Composite");
  const preferred = ["NVDA", "MSFT", "LLY"]
    .map((ticker) => ranked.find((row) => row.ticker === ticker))
    .filter((row): row is ScreenerRow => Boolean(row));
  const candidates = [
    ...preferred,
    ...ranked.filter(
      (row) => !preferred.some((item) => item.ticker === row.ticker),
    ),
  ].slice(0, 8);

  for (const row of candidates) {
    const bundle = getResearchBundle(row.ticker);
    if (!bundle) continue;
    const story = getStockStory(row.ticker);
    const score = getV2Score(row.ticker);
    const data = bundle.data;
    return {
      company: toCompany(row),
      title: story?.title ?? `${data.name}: business and financial research`,
      dek:
        story?.dek ??
        data.description ??
        `A structured review of ${data.name}'s financial statements and market position.`,
      chartPoints: annualRevenueSeries(data, 6),
      chartTitle: "Revenue and operating margin",
      chartDescription:
        "Annual revenue and operating margin. Hover or use the accessible table for exact values.",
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

export function getScreenerPreviewRows(count = 10): ScreenerRow[] {
  const rows = getScreenerRows().filter(
    (row) => !row.archived && finite(row.v2Composite),
  );
  return sortBy(rows, "v2Composite").slice(0, count);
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

export function getQuickScreens(): HomeQuickScreen[] {
  const rows = getScreenerRows();
  const definitions: Array<{
    id: string;
    title: string;
    description: string;
    criteria: string;
    href: string;
    predicate: (row: ScreenerRow) => boolean;
    sort:
      "v2Composite" | "v2Growth" | "v2Quality" | "v2Valuation" | "v2Technical";
  }> = [
    {
      id: "growth",
      title: "High-growth companies",
      description: "Top growth scores across revenue, earnings and estimates.",
      criteria: "Growth score 70+",
      href: "/screener?v2GrowthMin=70&sort=v2Growth&dir=desc",
      predicate: (row) => (row.v2Growth ?? -Infinity) >= 70,
      sort: "v2Growth",
    },
    {
      id: "quality",
      title: "High-quality businesses",
      description: "Returns, margins and cash conversion in the top band.",
      criteria: "Quality score 70+",
      href: "/screener?v2QualityMin=70&sort=v2Quality&dir=desc",
      predicate: (row) => (row.v2Quality ?? -Infinity) >= 70,
      sort: "v2Quality",
    },
    {
      id: "valuation",
      title: "Attractive valuations",
      description: "Strong valuation scores versus own history and peers.",
      criteria: "Valuation score 70+",
      href: "/screener?v2ValuationMin=70&sort=v2Valuation&dir=desc",
      predicate: (row) => (row.v2Valuation ?? -Infinity) >= 70,
      sort: "v2Valuation",
    },
    {
      id: "momentum",
      title: "Strong momentum",
      description:
        "Improving trend, relative strength and technical structure.",
      criteria: "Technical score 70+",
      href: "/screener?v2TechnicalMin=70&sort=v2Technical&dir=desc",
      predicate: (row) => (row.v2Technical ?? -Infinity) >= 70,
      sort: "v2Technical",
    },
    {
      id: "composite",
      title: "High Stockmonk Scores",
      description:
        "The most balanced four-factor scores in the research universe.",
      criteria: "Stockmonk Score 75+",
      href: "/screener?v2CompositeMin=75&sort=v2Composite&dir=desc",
      predicate: (row) => (row.v2Composite ?? -Infinity) >= 75,
      sort: "v2Composite",
    },
    {
      id: "ai-infrastructure",
      title: "AI infrastructure leaders",
      description:
        "Compute, power and data-centre businesses in the AI build-out.",
      criteria: "AI Infrastructure & Power",
      href: "/screener?group=AI%20Infrastructure%20%26%20Power&sort=v2Composite&dir=desc",
      predicate: (row) => row.group === "AI Infrastructure & Power",
      sort: "v2Composite",
    },
  ];

  return definitions.map((definition) => {
    const matched = rows.filter(definition.predicate);
    return {
      id: definition.id,
      title: definition.title,
      description: definition.description,
      criteria: definition.criteria,
      count: matched.length,
      href: definition.href,
      featured: sortBy(matched, definition.sort).slice(0, 3).map(toCompany),
    };
  });
}
