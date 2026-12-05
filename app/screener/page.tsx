import type { Metadata } from "next";
import { ChevronDown, Download, Search, ShieldCheck } from "lucide-react";
import { ColumnsMenu } from "@/components/screener/columns-menu";
import { ScreenerControls } from "@/components/screener/screener-controls";
import { ScreenerTable } from "@/components/screener/screener-table";
import { Disclaimer } from "@/components/ui/disclaimer";
import { JsonLd } from "@/components/seo/json-ld";
import { formatDate } from "@/lib/format";
import {
  applyScreenerFilters,
  buildScreenerUrl,
  parseScreenerParams,
  SCREENER_COLUMNS,
} from "@/lib/screener-filters";
import {
  getScreenerDistributions,
  getScreenerFactorConfig,
  getScreenerGroups,
  getScreenerResearchScreens,
  getScreenerRows,
  getScreenerSummary,
} from "@/lib/screener-data";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "US equity screener",
  description:
    "A four-factor US equity screener with Growth, Quality, Valuation and Technical scores, plus momentum and volatility lenses for thousands of listed companies.",
  alternates: { canonical: "/screener" },
  openGraph: {
    title: "US equity screener · Stockmonk",
    description:
      "Four-factor scores, screening lenses and every underlying parameter for thousands of US-listed companies.",
    url: "/screener",
  },
};

export default async function ScreenerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = parseScreenerParams(raw);
  const rows = getScreenerRows();
  const summary = getScreenerSummary();
  const factors = getScreenerFactorConfig();
  const filteredRows = applyScreenerFilters(rows, params);
  const distributions = getScreenerDistributions();
  const researchScreens = getScreenerResearchScreens();
  const groups = getScreenerGroups();
  const selectedColumns = SCREENER_COLUMNS.filter((column) =>
    params.cols.includes(column.key),
  );
  const columnChoices = SCREENER_COLUMNS.map(({ key, label, group }) => ({
    key,
    label,
    group,
  }));
  const baseSearch = buildScreenerUrl(params, {}).split("?")[1] ?? "";
  const activeCount =
    Object.values(params.ranges).filter((value) => value != null).length +
    (params.q ? 1 : 0) +
    (params.group ? 1 : 0) +
    (params.min ? 1 : 0);

  const sidebarProps = {
    params,
    distributions,
    researchScreens,
    groups,
    activeCount,
    initialCount: filteredRows.length,
  };

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "US equity screener", path: "/screener" },
        ])}
      />

      <header className="container-page pt-4 pb-3 sm:pt-5">
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-[11.5px] text-muted sm:flex"
        >
          <a href="/" className="hover:text-ink">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink">Screener</span>
          <span aria-hidden="true">/</span>
          <span className="text-ink">Street Grid</span>
        </nav>
        <div className="mt-1 flex flex-col gap-3 sm:mt-2 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
              Screen the market.
            </h1>
            <p className="mt-1 hidden max-w-2xl text-[12px] leading-relaxed text-muted sm:block">
              Filter {summary.count.toLocaleString("en-US")} US-listed companies
              by four-factor score, valuation, quality and technical structure.
              Momentum and low volatility remain separate screening lenses.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <a
              href="/framework/scores"
              className="inline-flex h-8 items-center gap-1.5 border border-line-strong bg-surface px-2.5 text-[11.5px] font-semibold text-ink hover:bg-paper-deep"
            >
              Score methodology
            </a>
            <span className="hidden h-8 items-center gap-1.5 border border-line bg-surface px-2.5 text-[11.5px] font-medium text-muted sm:inline-flex">
              <ShieldCheck className="size-3.5 text-positive" />
              Sourced fundamentals
            </span>
            <span className="hidden h-8 items-center border border-line bg-surface px-2.5 text-[11.5px] font-medium text-muted xl:inline-flex">
              {summary.count.toLocaleString("en-US")} stocks
            </span>
          </div>
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted sm:mt-3">
          <span>{summary.count.toLocaleString("en-US")} US stocks</span>
          <span aria-hidden="true">·</span>
          <span>
            {summary.asOf
              ? `Market data ${formatDate(summary.asOf)}`
              : "Latest dataset"}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Median{" "}
            <span className="tabular font-semibold text-ink">
              {summary.median ?? "N/A"}
            </span>{" "}
            · Avg{" "}
            <span className="tabular font-semibold text-ink">
              {summary.average ?? "N/A"}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span>Descriptive scores, not investment recommendations</span>
        </p>
      </header>

      <main className="container-page pb-36 pt-2 lg:pb-14">
        <div className="grid gap-3 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
          <ScreenerControls {...sidebarProps} />

          <section className="min-w-0">
            <div className="border border-line bg-surface p-2">
              <div className="flex items-center gap-2">
                <form
                  action="/screener"
                  method="get"
                  className="flex min-w-0 flex-1 items-center gap-2"
                >
                  {Object.entries(params.ranges).map(([key, value]) =>
                    value == null ? null : (
                      <input
                        key={key}
                        type="hidden"
                        name={key}
                        value={String(value)}
                      />
                    ),
                  )}
                  {params.group && (
                    <input type="hidden" name="group" value={params.group} />
                  )}
                  {params.min > 0 && (
                    <input
                      type="hidden"
                      name="min"
                      value={String(params.min)}
                    />
                  )}
                  {params.view !== "overview" && (
                    <input type="hidden" name="view" value={params.view} />
                  )}
                  <input type="hidden" name="sort" value={params.sort} />
                  <input type="hidden" name="dir" value={params.dir} />
                  <input
                    type="hidden"
                    name="cols"
                    value={params.cols.join(",")}
                  />
                  <label className="flex h-9 min-w-0 flex-1 items-center gap-2 border border-line-strong bg-white px-3">
                    <Search
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted"
                    />
                    <span className="sr-only">Search stocks</span>
                    <input
                      name="q"
                      defaultValue={params.q}
                      placeholder="Search stocks…"
                      className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink outline-none placeholder:text-faint"
                    />
                  </label>
                  <button
                    type="submit"
                    className="btn btn-ghost h-9 min-h-0 px-3 text-[12px]"
                  >
                    Search
                  </button>
                </form>
                <div className="flex items-center gap-2">
                  <span className="hidden text-[11.5px] text-muted sm:inline">
                    {filteredRows.length.toLocaleString("en-US")}{" "}
                    {filteredRows.length === 1 ? "stock" : "stocks"}
                    {activeCount > 0 ? ` · ${activeCount} active` : ""}
                  </span>
                  <div className="hidden lg:block">
                    <ColumnsMenu
                      columns={columnChoices}
                      selected={params.cols}
                      baseSearch={baseSearch}
                    />
                  </div>
                  <a
                    href={`/api/data/screener-export?${baseSearch}`}
                    aria-label="Download screener CSV"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-line-strong bg-surface px-2 text-[12px] font-semibold text-ink-soft hover:bg-paper-deep hover:text-ink sm:px-3"
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    <span className="hidden sm:inline">Download</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-2">
              <ScreenerTable
                rows={filteredRows}
                factors={factors}
                params={params}
                columns={selectedColumns}
              />
            </div>
          </section>
        </div>

        <section
          id="methodology"
          className="mt-9 scroll-mt-24 border-t border-line pt-6"
        >
          <details className="group">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
              <div>
                <p className="kicker">Model architecture</p>
                <h2 className="mt-1 text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                  One score, two research models
                </h2>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">
                  The four-factor Stockmonk Score leads every screen. The five
                  research lenses remain available for factor-level work.
                </p>
              </div>
              <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center border border-line text-muted transition-transform group-open:rotate-180">
                <ChevronDown aria-hidden="true" className="size-4" />
              </span>
            </summary>
            <div className="mt-5 max-w-3xl">
              <div className="border border-line bg-paper-deep px-3.5 py-3">
                <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-muted">
                  Four-factor Stockmonk Score
                </p>
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px] sm:grid-cols-4">
                  {[
                    ["Growth", "25%"],
                    ["Quality", "35%"],
                    ["Valuation", "25%"],
                    ["Technical", "15%"],
                  ].map(([label, weight]) => (
                    <div
                      key={label}
                      className="flex items-baseline justify-between gap-2"
                    >
                      <dt className="text-ink-soft">{label}</dt>
                      <dd className="tabular font-semibold text-ink">
                        {weight}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                  Weights are renormalised over the factors with at least 70%
                  coverage. The composite requires at least two factors.
                </p>
              </div>

              <p className="mt-4 text-[13px] leading-relaxed text-muted">
                Raw parameters are winsorized at the 2nd and 98th percentile and
                converted to 0–100 percentiles within the company&apos;s
                coverage group where enough peers exist, otherwise across the
                full universe. Lower-is-better metrics are reversed. Factor
                scores are weighted averages of available parameters. Missing
                data is shown as n/a.
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Coverage is the current score universe of{" "}
                {summary.count.toLocaleString("en-US")} US-listed securities.
                The 500-name research library is a subset; every other name
                links directly to its four-factor score evidence. Fundamentals
                come from SEC EDGAR XBRL statements, and prices, market data and
                company profiles come from Yahoo Finance. The snapshot date is
                shown above and each row&apos;s price date appears in its detail
                panel. Missing parameters are shown as n/a rather than filled
                with an estimate.
              </p>
            </div>
            <h3 className="mt-6 text-[12px] font-bold uppercase tracking-[0.1em] text-muted">
              Five screening lenses
            </h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {factors.map((factor) => (
                <div key={factor.key} className="card p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink">
                        {factor.label}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-muted">
                        {factor.description}
                      </p>
                    </div>
                    <span className="border border-line bg-paper-deep px-2 py-0.5 text-[10.5px] font-semibold text-ink">
                      {Math.round(factor.weight * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 grid gap-1 text-[11px] text-muted">
                    {factor.parameters.map((parameter) => (
                      <div
                        key={parameter.key}
                        className="flex items-baseline justify-between gap-2"
                      >
                        <span>{parameter.label}</span>
                        <span className="tabular text-[10.5px] text-faint">
                          {Math.round(
                            (parameter.weight /
                              factor.parameters.reduce(
                                (sum, item) => sum + item.weight,
                                0,
                              )) *
                              1000,
                          ) / 10}
                          %
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 max-w-3xl text-[11.5px] leading-relaxed text-muted">
              The optional legacy five-factor composite weights these lenses:
              Growth 20%, Quality 25%, Valuation 20%, Momentum 20%, Low
              volatility 15%. Score bands are descriptive ranges, not investment
              recommendations. The model does not use Stockmonk ratings or price
              targets.
            </p>
          </details>
        </section>

        <div className="mt-8">
          <Disclaimer variant="boxed" />
        </div>
      </main>
    </>
  );
}
