import "server-only";

import { getStockStory } from "@/content/stocks";
import { getResearchBundle, getTicker } from "./data";
import { getScreenerRows } from "./screener-data";
import { resolveStory } from "./story-tokens";

export type ResearchLibraryItem = {
  ticker: string;
  name: string;
  sector: string;
  group: string;
  href: string;
  title: string;
  dek: string;
  publishedAt: string | null;
  readingMinutes: number;
  score: number | null;
  archived: boolean;
};

export type ResearchSort = "newest" | "name" | "score" | "sector";

export const RESEARCH_SORTS: Array<{ id: ResearchSort; label: string }> = [
  { id: "newest", label: "Newest first" },
  { id: "name", label: "Company A–Z" },
  { id: "score", label: "Highest score" },
  { id: "sector", label: "Sector" },
];

export function parseResearchSort(value: string): ResearchSort {
  if (value === "name" || value === "score" || value === "sector") {
    return value;
  }
  return "newest";
}

function resolvedDek(ticker: string, dek: string): string {
  if (!dek.includes("{{")) return dek;
  const data = getTicker(ticker);
  if (!data) return dek.replace(/\{\{[^}]+\}\}/g, "—");
  const bundle = getResearchBundle(ticker);
  return resolveStory(getStockStory(ticker)!, {
    data,
    consensus: bundle?.consensus ?? null,
    segments: bundle?.segments ?? null,
  }).dek;
}

/**
 * The complete 500-name research library. Archived coverage is kept in the
 * library and labelled in the UI so the public count never contradicts the
 * story index.
 */
export function getResearchLibrary(): ResearchLibraryItem[] {
  return getScreenerRows()
    .filter((row) => row.research)
    .map((row) => {
      const story = getStockStory(row.ticker);
      const dek = story?.dek ?? "";
      return {
        ticker: row.ticker,
        name: row.name,
        sector: row.sector,
        group: row.group,
        href: `/stocks/${row.ticker}`,
        title:
          story?.title ??
          `${row.name}: business, financials and market position`,
        dek: dek
          ? resolvedDek(row.ticker, dek)
          : `A statement-level review of ${row.name}'s financials, growth and valuation.`,
        publishedAt: story?.narrativeUpdatedAt ?? row.asOf,
        readingMinutes: story?.readingMinutes ?? 10,
        score: row.v2Composite,
        archived: row.archived,
      } satisfies ResearchLibraryItem;
    });
}

export function researchSectors(items: ResearchLibraryItem[]): string[] {
  return [...new Set(items.map((item) => item.sector))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export function filterResearchLibrary(
  items: ResearchLibraryItem[],
  options: { q?: string; sector?: string; sort?: string },
): ResearchLibraryItem[] {
  const query = (options.q ?? "").trim().toLowerCase();
  const sector = (options.sector ?? "").trim().toLowerCase();
  const sort = parseResearchSort(options.sort ?? "");

  const filtered = items.filter((item) => {
    if (sector && item.sector.toLowerCase() !== sector) return false;
    if (!query) return true;
    return (
      item.name.toLowerCase().includes(query) ||
      item.ticker.toLowerCase().includes(query) ||
      item.title.toLowerCase().includes(query)
    );
  });

  return filtered.sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "score") {
      return (b.score ?? -1) - (a.score ?? -1) || a.name.localeCompare(b.name);
    }
    if (sort === "sector") {
      return (
        a.sector.localeCompare(b.sector) ||
        (b.score ?? -1) - (a.score ?? -1) ||
        a.name.localeCompare(b.name)
      );
    }
    return (
      (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") ||
      (b.score ?? -1) - (a.score ?? -1) ||
      a.name.localeCompare(b.name)
    );
  });
}

export function latestResearchDate(
  items: ResearchLibraryItem[],
): string | null {
  return (
    items
      .map((item) => item.publishedAt)
      .filter((date): date is string => Boolean(date))
      .sort()
      .at(-1) ?? null
  );
}

export function researchSummaryLine(item: ResearchLibraryItem): string {
  const score =
    item.score == null ? null : `Stockmonk Score ${Math.round(item.score)}`;
  const reading = `${item.readingMinutes} min read`;
  return score ? `${reading} · ${score}` : reading;
}
