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

      <header className="container-page pt-4 pb-4 sm:pt-5">
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-[11.5px] text-muted sm:flex"
        >
          <a href="/" className="hover:text-ink">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink">Research</span>
          <span aria-hidden="true">/</span>
          <span className="text-ink">Discover</span>
        </nav>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3 sm:mt-2">
          <div>
            <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
              Discover companies
            </h1>
            <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">
              Sourced research, factor scores and financial context for the
              500-name research library.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <p className="shrink-0 whitespace-nowrap text-[11.5px] text-muted">
              <span className="tabular font-semibold text-ink">
                {universe.length}
              </span>{" "}
              research names
              {marketAsOf && (
                <span className="hidden sm:inline">
                  {" "}
                  · Market data {formatDate(marketAsOf)}
                </span>
              )}
            </p>
            <a
              href="/screener"
              className="hidden h-8 items-center border border-line-strong bg-surface px-2.5 text-[11.5px] font-semibold text-ink hover:bg-paper-deep sm:inline-flex"
            >
              Screener
            </a>
          </div>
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
            <p className="mt-1 text-[11px] text-muted">
              Stockmonk Scores are descriptive, not investment recommendations.
            </p>

            {allFiltered.length === 0 ? (
              <div className="mt-4 border border-line bg-surface p-6 text-center">
                <p className="text-[13.5px] font-semibold text-ink">
                  No companies found.
                </p>
                <p className="mt-1 text-[12.5px] text-muted">
                  Try a broader search or clear a filter.
                </p>
                <a
                  href="/discover"
                  className="mt-3 inline-flex text-[12.5px] font-semibold text-brand hover:text-brand-deep"
                >
                  Clear all filters
                </a>
              </div>
            ) : (
              <>
                <div className="hidden grid-cols-[26px_minmax(0,1fr)_92px_68px_176px_54px_14px] gap-x-3 border-b border-line pb-1.5 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-faint lg:grid xl:grid-cols-[26px_minmax(0,1.25fr)_96px_70px_84px_176px_54px_14px]">
                  <span />
                  <span>Company</span>
                  <span className="text-right">Price / 1D</span>
                  <span className="text-right">1Y</span>
                  <span className="hidden xl:block">1Y trend</span>
                  <span className="grid grid-cols-4 gap-1 text-right">
                    <span>G</span>
                    <span>Q</span>
                    <span>V</span>
                    <span>T</span>
                  </span>
                  <span className="text-right">Score</span>
                  <span />
                </div>
                <div>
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
