import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StockListRow } from "@/components/discover/stock-list-row";
import { DiscoveryTabs } from "@/components/discover/discovery-tabs";
import { FilterForm } from "@/components/discover/filter-form";
import { SortSummary } from "@/components/discover/sort-summary";
import { SectorIcon } from "@/components/sectors/sector-icon";
import { Disclaimer } from "@/components/ui/disclaimer";
import { JsonLd } from "@/components/seo/json-ld";
import { getPrices, getUniverse } from "@/lib/data";
import {
  filterUniverse,
  groupUniverse,
  parseSort,
  sortEntries,
} from "@/lib/discover";
import { DEFAULT_SORT } from "@/lib/constants";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Research library",
  description:
    "The 500-name Stockmonk research library, grouped by sector, with sourced price, growth, margin and valuation context. The screener covers the full scored universe.",
  alternates: { canonical: "/discover/all-stocks" },
  openGraph: {
    title: "Research library · Stockmonk",
    description:
      "The 500-name Stockmonk research library, grouped by sector and linked to the full scored universe.",
    url: "/discover/all-stocks",
  },
};

export default async function AllStocksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const sector = typeof params.sector === "string" ? params.sector : "";
  const sort = parseSort(
    typeof params.sort === "string" ? params.sort : undefined,
  );

  const universe = getUniverse();
  const filtered = filterUniverse(universe, { q, sector, sort });
  const groups = groupUniverse(filtered).map((group) => ({
    ...group,
    entries: sortEntries(group.entries, sort),
  }));
  const expanded = Boolean(sector || q.trim());
  const visibleEntries = groups.flatMap((group) =>
    expanded ? group.entries : group.entries.slice(0, 5),
  );
  const priceMap = new Map(
    visibleEntries.map((entry) => [
      entry.ticker,
      getPrices(entry.ticker, "1Y"),
    ]),
  );

  const featuredCount = universe.filter((entry) => entry.isResearch).length;
  const carried = new URLSearchParams();
  if (q) carried.set("q", q);
  if (sector) carried.set("sector", sector);
  if (sort !== DEFAULT_SORT) carried.set("sort", sort);
  const carry = carried.toString();
  const featuredHref = carry ? `/discover?${carry}` : "/discover";
  const screensHref = carry
    ? `/discover?tab=screens&${carry}`
    : "/discover?tab=screens";
  const sectorHref = (id: string) => {
    const search = new URLSearchParams();
    if (sort !== DEFAULT_SORT) search.set("sort", sort);
    search.set("sector", id);
    return `/discover/all-stocks?${search.toString()}`;
  };

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Discover", path: "/discover" },
          { name: "Research library", path: "/discover/all-stocks" },
        ])}
      />

      <header className="container-page pt-4 pb-4 sm:pt-5">
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-[10.5px] text-muted sm:flex"
        >
          <a href="/" className="hover:text-ink">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <a href="/discover" className="hover:text-ink">
            Research
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink">Research library</span>
        </nav>
        <div className="mt-1 sm:mt-2">
          <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
            Research library
          </h1>
          <p className="mt-1 max-w-2xl text-[11.5px] leading-relaxed text-muted">
            The {universe.length}-name research library, grouped by sector. Rows
            are ranked within each sector; the screener covers all 3,696 scored
            US companies.
          </p>
        </div>
      </header>

      <div className="container-page" id="directory">
        <DiscoveryTabs
          active="all"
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
              href: "/discover/all-stocks",
              label: "By sector",
              count: universe.length,
            },
          ]}
        />

        <div className="mt-4">
          <FilterForm
            key={`${q}|${sector}|${sort}`}
            action="/discover/all-stocks"
            q={q}
            sector={sector}
            sort={sort}
            showExtraFilters={false}
          />

          <SortSummary sort={sort} total={filtered.length} />
          <p className="mt-1 text-[10px] text-muted">
            Stockmonk Scores are descriptive, not investment recommendations.
          </p>

          {groups.length === 0 ? (
            <div className="mt-4 border border-line bg-surface p-6 text-center">
              <p className="text-[13px] font-semibold text-ink">
                No companies match those filters.
              </p>
              <p className="mt-1 text-[11.5px] text-muted">
                Try a broader search or reset the sector filter.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-9">
              {groups.map((group) => {
                const visible = expanded
                  ? group.entries
                  : group.entries.slice(0, 3);
                return (
                  <section
                    key={group.id}
                    aria-labelledby={`sector-${group.id}`}
                  >
                    <div className="flex items-end justify-between gap-3 border-b border-line pb-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-7 items-center justify-center border border-line bg-surface text-ink-soft">
                          <SectorIcon name={group.icon} />
                        </span>
                        <div>
                          <h2
                            id={`sector-${group.id}`}
                            className="text-[17px] font-semibold leading-tight tracking-[-0.015em] text-ink"
                          >
                            {group.name}
                          </h2>
                          <p className="text-[11px] text-muted">
                            {group.entries.length}{" "}
                            {group.entries.length === 1
                              ? "company"
                              : "companies"}{" "}
                            · {group.blurb}
                          </p>
                        </div>
                      </div>
                      <Link
                        prefetch={false}
                        href={sectorHref(group.id)}
                        className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold text-ink hover:underline"
                      >
                        View all
                        <ArrowRight aria-hidden="true" className="size-3" />
                      </Link>
                    </div>
                    <div className="border-t border-line sm:border-t-0">
                      {visible.map((entry, index) => (
                        <StockListRow
                          key={entry.ticker}
                          entry={entry}
                          prices={priceMap.get(entry.ticker)}
                          rank={index + 1}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="container-page pb-14">
        <Disclaimer variant="boxed" />
      </div>
    </>
  );
}
