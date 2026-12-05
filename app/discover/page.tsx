import type { Metadata } from "next";
import { ArrowUpRight, Search } from "lucide-react";
import { MarketPagination } from "@/components/market/market-pagination";
import { StockLogoStatic } from "@/components/stock-logo-static";
import { Disclaimer } from "@/components/ui/disclaimer";
import { JsonLd } from "@/components/seo/json-ld";
import { formatDate } from "@/lib/format";
import {
  RESEARCH_SORTS,
  filterResearchLibrary,
  getResearchLibrary,
  latestResearchDate,
  parseResearchSort,
  researchSectors,
} from "@/lib/research-library";
import { breadcrumbJsonLd } from "@/lib/seo";

export const revalidate = false;

export const metadata: Metadata = {
  title: "Deep-dive Research",
  description:
    "The complete Stockmonk research library: 500 company reports built from SEC filings and financial statements, with sourced fundamentals, factor scores and publication dates.",
  alternates: { canonical: "/discover" },
  openGraph: {
    title: "Deep-dive Research · Stockmonk",
    description:
      "500 company research reports built from filings and financial statements, with the sources shown next to the numbers.",
    url: "/discover",
  },
};

const PAGE_SIZE = 30;

function param(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function ResearchLibraryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = param(params.q).trim();
  const sector = param(params.sector).trim();
  const sort = parseResearchSort(param(params.sort));

  const all = getResearchLibrary();
  const sectors = researchSectors(all);
  const filtered = filterResearchLibrary(all, { q, sector, sort });
  const updated = latestResearchDate(all);

  const requestedPage = Math.max(
    1,
    Number.parseInt(String(params.page ?? "1"), 10) || 1,
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hrefFor = (overrides: {
    page?: number;
    q?: string;
    sector?: string;
    sort?: string;
  }) => {
    const nextQ = overrides.q ?? q;
    const nextSector = overrides.sector ?? sector;
    const nextSort = overrides.sort ?? sort;
    const nextPage = overrides.page ?? page;
    const search = new URLSearchParams();
    if (nextQ) search.set("q", nextQ);
    if (nextSector) search.set("sector", nextSector);
    if (nextSort !== "newest") search.set("sort", nextSort);
    if (nextPage > 1) search.set("page", String(nextPage));
    const query = search.toString();
    return query ? `/discover?${query}` : "/discover";
  };

  const hasFilters = Boolean(q || sector);
  const firstResult = filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastResult = Math.min(page * PAGE_SIZE, filtered.length);
  const activeSort =
    RESEARCH_SORTS.find((option) => option.id === sort)?.label ??
    "Newest first";

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Research", path: "/discover" },
        ])}
      />

      <header className="container-page pt-4 pb-1 sm:pt-5">
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-[13px] text-muted sm:flex"
        >
          <a href="/" className="hover:text-ink">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink">Research</span>
        </nav>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 sm:mt-2">
          <div>
            <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[36px]">
              Deep-dive Research
            </h1>
            <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-muted">
              Long-form company research built statement by statement from SEC
              filings. Browse all 500 reports, search the library and follow the
              businesses behind the numbers.
            </p>
            <p className="mt-2 text-[13px] text-faint">
              {all.length} research reports
              {updated ? ` · latest analysis ${formatDate(updated)}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/discover/all-stocks"
              className="inline-flex h-11 items-center border border-line-strong bg-surface px-4 text-[13.5px] font-semibold text-ink hover:bg-paper-deep"
            >
              Company directory
            </a>
            <a
              href="/screener"
              className="inline-flex h-11 items-center border border-line-strong bg-surface px-4 text-[13.5px] font-semibold text-ink hover:bg-paper-deep"
            >
              Screener
            </a>
          </div>
        </div>

        <form
          action="/discover"
          method="get"
          className="mt-6 grid gap-2 border-y border-line py-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_210px_190px_auto]"
        >
          <label className="relative sm:col-span-2 lg:col-span-1">
            <span className="sr-only">Search research</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
            />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search companies, tickers or research titles"
              className="terminal-input pl-9"
            />
          </label>
          <label>
            <span className="sr-only">Sector</span>
            <select
              name="sector"
              defaultValue={
                sectors.find(
                  (item) => item.toLowerCase() === sector.toLowerCase(),
                ) ?? ""
              }
              className="terminal-select w-full"
              aria-label="Sector"
            >
              <option value="">All sectors</option>
              {sectors.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Sort research</span>
            <select
              name="sort"
              defaultValue={sort}
              className="terminal-select w-full"
              aria-label="Sort research"
            >
              {RESEARCH_SORTS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="btn btn-primary h-11 min-h-0 px-5 text-[14px] sm:col-span-2 lg:col-span-1"
          >
            Search research
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <p className="text-[13.5px] text-muted">
            {filtered.length === 0
              ? "No reports match those filters"
              : `Showing ${firstResult}–${lastResult} of ${filtered.length} reports`}
            <span className="hidden sm:inline"> · {activeSort}</span>
          </p>
          <div className="flex items-center gap-3">
            {hasFilters && (
              <a
                href={hrefFor({ q: "", sector: "", page: 1 })}
                className="text-[13px] font-semibold text-muted hover:text-ink"
              >
                Clear filters
              </a>
            )}
            <a
              href="/discover/all-stocks"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink hover:underline"
            >
              Browse by sector
              <ArrowUpRight aria-hidden="true" className="size-3" />
            </a>
          </div>
        </div>
      </header>

      <div className="container-page pb-12">
        {visible.length === 0 ? (
          <div className="border-t border-line py-16 text-center">
            <p className="text-[17px] font-semibold text-ink">
              No research reports found
            </p>
            <p className="mx-auto mt-1 max-w-md text-[14px] leading-relaxed text-muted">
              Try a company name, a ticker such as NVDA, or a phrase from a
              research title.
            </p>
            <a href="/discover" className="btn btn-primary mt-5">
              Reset the library
            </a>
          </div>
        ) : (
          <div
            id="research-library"
            className="grid border-t border-line lg:grid-cols-2"
          >
            {visible.map((item, index) => (
              <a
                key={item.ticker}
                href={item.href}
                data-research-row
                className="group grid grid-cols-[24px_minmax(0,1fr)] gap-x-3 border-b border-line py-5 transition-colors hover:bg-paper-deep/60 lg:grid-cols-[30px_minmax(0,1fr)] lg:px-6 lg:even:border-l"
              >
                <span className="tabular pt-0.5 text-[12.5px] text-faint">
                  {String(firstResult + index).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <StockLogoStatic
                        ticker={item.ticker}
                        size={36}
                        priority={page === 1 && index < 6}
                      />
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-[13.5px] font-semibold text-ink">
                            {item.ticker}
                          </span>
                          <span className="truncate text-[13px] text-muted">
                            {item.name}
                          </span>
                          {item.archived && (
                            <span className="border border-line bg-paper-deep px-1.5 py-0.5 text-[12px] font-medium text-faint">
                              Archived
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-faint">
                          {item.sector}
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3 text-right">
                      <time
                        dateTime={item.publishedAt ?? undefined}
                        className="text-[12.5px] text-faint"
                      >
                        {item.publishedAt
                          ? formatDate(item.publishedAt)
                          : "Undated"}
                      </time>
                      <span className="tabular flex min-w-8 items-center justify-end gap-0.5 text-[13.5px] font-semibold text-ink">
                        {item.score == null ? "—" : Math.round(item.score)}
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-3 text-faint group-hover:text-ink"
                        />
                      </span>
                    </span>
                  </span>

                  <span className="mt-3 block text-[18px] font-semibold leading-[1.3] tracking-[-0.015em] text-ink group-hover:underline">
                    {item.title}
                  </span>
                  <span className="mt-1.5 line-clamp-2 block text-[14px] leading-relaxed text-muted">
                    {item.dek}
                  </span>
                  <span className="mt-2 block text-[12px] text-faint">
                    {item.readingMinutes} min read
                  </span>
                </span>
              </a>
            ))}
          </div>
        )}

        <MarketPagination
          page={page}
          pageCount={pageCount}
          hrefFor={(nextPage) => hrefFor({ page: nextPage })}
          label="Research pagination"
        />

        <p className="mt-8 border-t border-line pt-4 text-[12.5px] leading-relaxed text-faint">
          Reports are descriptive research, not investment advice. Stockmonk
          does not publish buy, sell or hold ratings or price targets.
        </p>
      </div>

      <div className="container-page pb-12">
        <Disclaimer variant="inline" />
      </div>
    </>
  );
}
