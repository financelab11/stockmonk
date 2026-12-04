import type { Metadata } from "next";
import { StockListRow } from "@/components/discover/stock-list-row";
import { DiscoveryTabs } from "@/components/discover/discovery-tabs";
import { FilterForm } from "@/components/discover/filter-form";
import {
  ScreensPanel,
  type ScreenDetail,
} from "@/components/discover/screens-panel";
import { SortSummary } from "@/components/discover/sort-summary";
import { MarketPagination } from "@/components/market/market-pagination";
import { Disclaimer } from "@/components/ui/disclaimer";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllCompanies, getPrices, getUniverse } from "@/lib/data";
import { getLatestDataDate } from "@/lib/data-date";
import { filterUniverse, parseSort } from "@/lib/discover";
import { DEFAULT_SORT } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Discover companies",
  description:
    "Explore 500 US-listed companies through structured financial research: growth, profitability, cash generation, valuation and sourced fundamentals.",
  alternates: { canonical: "/discover" },
  openGraph: {
    title: "Discover companies · Stockmonk",
    description:
      "Company research built from filings and financial statements, with the sources shown next to the numbers.",
    url: "/discover",
  },
};

function param(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function numeric(value: string): number | null {
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = param(params.q);
  const sector = param(params.sector);
  const sort = parseSort(param(params.sort));
  const tab = params.tab === "screens" ? "screens" : "featured";
  const minCap = param(params.minCap);
  const minGrowth = param(params.minGrowth);
  const minMargin = param(params.minMargin);
  const minV2Composite = param(params.minV2Composite);
  const minV2Growth = param(params.minV2Growth);
  const minV2Quality = param(params.minV2Quality);
  const minV2Valuation = param(params.minV2Valuation);
  const minV2Technical = param(params.minV2Technical);
  const minMarketCap = numeric(minCap);
  const minRevenueGrowth = numeric(minGrowth);
  const minOperatingMargin = numeric(minMargin);
  const minCompositeScore = numeric(minV2Composite);
  const minGrowthScore = numeric(minV2Growth);
  const minQualityScore = numeric(minV2Quality);
  const minValuationScore = numeric(minV2Valuation);
  const minTechnicalScore = numeric(minV2Technical);

  const universe = getUniverse();
  const companies = getAllCompanies();
  const marketAsOf = getLatestDataDate();

  const allFiltered = filterUniverse(universe, {
    q,
    sector,
    sort,
    researchOnly: !q.trim(),
    minMarketCap: minMarketCap == null ? null : minMarketCap * 1_000_000_000,
    minRevenueGrowth: minRevenueGrowth == null ? null : minRevenueGrowth / 100,
    minOperatingMargin:
      minOperatingMargin == null ? null : minOperatingMargin / 100,
    minV2Composite: minCompositeScore,
    minV2Growth: minGrowthScore,
    minV2Quality: minQualityScore,
    minV2Valuation: minValuationScore,
    minV2Technical: minTechnicalScore,
  });
  const pageSize = 24;
  const requestedPage = Math.max(
    1,
    Number.parseInt(String(params.page ?? "1"), 10) || 1,
  );
  const pageCount = Math.max(1, Math.ceil(allFiltered.length / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const filtered = allFiltered.slice((page - 1) * pageSize, page * pageSize);
  const priceMap = new Map(
    filtered.map((entry) => [entry.ticker, getPrices(entry.ticker, "1Y")]),
  );

  const pageHref = (nextPage: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (sector) search.set("sector", sector);
    if (sort !== DEFAULT_SORT) search.set("sort", sort);
    if (minCap) search.set("minCap", minCap);
    if (minGrowth) search.set("minGrowth", minGrowth);
    if (minMargin) search.set("minMargin", minMargin);
    if (minV2Composite) search.set("minV2Composite", minV2Composite);
    if (minV2Growth) search.set("minV2Growth", minV2Growth);
    if (minV2Quality) search.set("minV2Quality", minV2Quality);
    if (minV2Valuation) search.set("minV2Valuation", minV2Valuation);
    if (minV2Technical) search.set("minV2Technical", minV2Technical);
    if (nextPage > 1) search.set("page", String(nextPage));
    const query = search.toString();
    return query ? `/discover?${query}` : "/discover";
  };

  const carried = new URLSearchParams();
  if (q) carried.set("q", q);
  if (sector) carried.set("sector", sector);
  if (sort !== DEFAULT_SORT) carried.set("sort", sort);
  if (minCap) carried.set("minCap", minCap);
  if (minGrowth) carried.set("minGrowth", minGrowth);
  if (minMargin) carried.set("minMargin", minMargin);
  if (minV2Composite) carried.set("minV2Composite", minV2Composite);
  if (minV2Growth) carried.set("minV2Growth", minV2Growth);
  if (minV2Quality) carried.set("minV2Quality", minV2Quality);
  if (minV2Valuation) carried.set("minV2Valuation", minV2Valuation);
  if (minV2Technical) carried.set("minV2Technical", minV2Technical);
  const carry = carried.toString();
  const featuredHref = carry ? `/discover?${carry}` : "/discover";
  const screensHref = carry
    ? `/discover?tab=screens&${carry}`
    : "/discover?tab=screens";
  const allHref = carry
    ? `/discover/all-stocks?${carry}`
    : "/discover/all-stocks";
  const featuredCount = universe.filter((entry) => entry.isResearch).length;

  const details: Record<string, ScreenDetail> = Object.fromEntries(
    companies.map((company) => [
      company.ticker,
      {
        fcfMargin: company.metrics.fcfMargin,
        netDebt: company.metrics.netDebt,
        roic: company.metrics.roic,
        currency: company.currency ?? "USD",
      },
    ]),
  );

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Discover", path: "/discover" },
        ])}
      />

      <header className="container-page pt-8 pb-5 sm:pt-10 sm:pb-7">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="kicker">Research directory</p>
            <h1 className="display mt-1 text-[34px] leading-[1.03] tracking-[-0.03em] text-ink sm:text-[44px]">
              Discover companies
            </h1>
            <p className="mt-2 min-h-[44px] max-w-xl text-[14px] leading-relaxed text-ink-soft">
              Sourced research, factor scores and financial context for the
              500-name research library.
            </p>
          </div>
          <p className="shrink-0 whitespace-nowrap text-[11px] text-muted">
            <span className="tabular font-semibold text-ink">
              {universe.length}
            </span>{" "}
            research names
            {marketAsOf && <> · Market data {formatDate(marketAsOf)}</>}
          </p>
        </div>
      </header>

      <div className="container-page" id="directory">
        <DiscoveryTabs
          active={tab === "screens" ? "screens" : "featured"}
          items={[
            {
              id: "featured",
              href: featuredHref,
              label: "Directory",
              count: featuredCount,
            },
            {
              id: "screens",
              href: screensHref,
              label: "Screens",
            },
            {
              id: "all",
              href: allHref,
              label: "By sector",
              count: universe.length,
            },
          ]}
        />

        {tab === "screens" ? (
          <div className="mt-4">
            <ScreensPanel entries={universe} details={details} />
          </div>
        ) : (
          <div className="mt-4">
            <FilterForm
              key={`${q}|${sector}|${sort}|${minCap}|${minGrowth}|${minMargin}|${minV2Composite}|${minV2Growth}|${minV2Quality}|${minV2Valuation}|${minV2Technical}`}
              action="/discover"
              q={q}
              sector={sector}
              sort={sort}
              minCap={minCap}
              minGrowth={minGrowth}
              minMargin={minMargin}
              minV2Composite={minV2Composite}
              minV2Growth={minV2Growth}
              minV2Quality={minV2Quality}
              minV2Valuation={minV2Valuation}
              minV2Technical={minV2Technical}
            />

            <SortSummary
              sort={sort}
              total={allFiltered.length}
              shown={filtered.length}
            />
            <p className="mt-1 text-[10px] text-muted">
              Stockmonk Scores are descriptive, not investment recommendations.
            </p>

            {allFiltered.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-line bg-surface p-6 text-center">
                <p className="text-[13px] font-semibold text-ink">
                  No companies found.
                </p>
                <p className="mt-1 text-[12px] text-muted">
                  Try a broader search or clear a filter.
                </p>
                <a
                  href="/discover"
                  className="mt-3 inline-flex text-[12px] font-semibold text-brand hover:text-brand-deep"
                >
                  Clear all filters
                </a>
              </div>
            ) : (
              <>
                <div className="mt-3 hidden grid-cols-[28px_minmax(0,1.55fr)_100px_minmax(180px,1fr)_66px_18px] gap-x-3 border-b border-line pb-2 text-[9.5px] font-bold uppercase tracking-[0.1em] text-muted lg:grid xl:grid-cols-[28px_minmax(0,1.6fr)_100px_78px_minmax(220px,1fr)_66px_18px]">
                  <span />
                  <span>Company</span>
                  <span>Price</span>
                  <span className="hidden xl:block">1Y trend</span>
                  <span>Factor scores</span>
                  <span className="text-right">Stockmonk</span>
                  <span />
                </div>
                <div className="border-t border-line sm:border-t-0">
                  {filtered.map((entry, index) => (
                    <StockListRow
                      key={entry.ticker}
                      entry={entry}
                      prices={priceMap.get(entry.ticker)}
                      rank={(page - 1) * pageSize + index + 1}
                    />
                  ))}
                </div>
                <MarketPagination
                  page={page}
                  pageCount={pageCount}
                  hrefFor={pageHref}
                  label="Research pagination"
                />
              </>
            )}
          </div>
        )}
      </div>

      <div className="container-page pt-8 pb-12">
        <Disclaimer variant="inline" />
      </div>
    </>
  );
}
