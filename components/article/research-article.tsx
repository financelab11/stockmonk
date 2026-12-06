import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  MessageSquareText,
  PenLine,
} from "lucide-react";
import { MobileToc, Toc } from "@/components/article/toc";
import { ShareButtons } from "@/components/article/share-buttons";
import { SectionHeading } from "@/components/article/section-heading";
import { FactorEvidencePanel } from "@/components/article/factor-evidence";

import { RangeBar } from "@/components/article/range-bar";
import { SegmentBars } from "@/components/article/segment-bars";
import { ConsensusPanel } from "@/components/article/consensus-panel";
import { PeerTable } from "@/components/article/peer-table";
import { RiskList } from "@/components/article/risk-list";
import {
  LazyCashFlowChart,
  LazyDrawdownChart,
  LazyGrowthChart,
  LazyMarginChart,
  LazyMixDonut,
  LazyPeerBarChart,
  LazyPriceChart,
  LazySurpriseChart,
  LazyValuationChart,
} from "@/components/charts/lazy-charts";
import { StockLogoStatic } from "@/components/stock-logo-static";
import { V2Scorecard } from "@/components/scores/v2-scorecard";
import { FactorChips } from "@/components/ui/factor-chips";
import { PriceChange } from "@/components/ui/price-change";
import { ProCTA } from "@/components/ui/pro-cta";
import { StatTile } from "@/components/ui/stat-tile";
import { Disclaimer } from "@/components/ui/disclaimer";
import { WatchlistButton } from "@/components/watchlist/watchlist-button";
import type { ResearchBundle } from "@/lib/data";
import { getV2Kpis, getV2Score } from "@/lib/scores-v2-data";
import { getArchivedCompany } from "@/config/archive";
import { resolveStory } from "@/lib/story-tokens";
import type { StockStory } from "@/content/stocks/types";
import {
  buildArticleSources,
  buildDrawdown,
  buildPeerRows,
  buildSurprisePoints,
  latestQuarter,
  peerMedian,
  quarterLabel,
  valuationRange,
} from "@/lib/article";
import {
  annualCashSeries,
  annualMarginSeries,
  quarterlyRevenueSeries,
  valuationSeries,
} from "@/lib/analytics";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatFiscalQuarter,
  formatMultiple,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";

function Paragraphs({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="prose-editorial">
      {paragraphs.map((paragraph) => (
        <p key={paragraph.slice(0, 48)}>{paragraph}</p>
      ))}
    </div>
  );
}

function DataRow({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line py-2 last:border-0">
      <span className="text-[13.5px] text-muted">
        {label}
        {hint && (
          <span className="ml-1 text-[12.5px] text-faint">({hint})</span>
        )}
      </span>
      <span className="tabular text-right text-[14px] font-semibold text-ink">
        {value}
      </span>
    </div>
  );
}

export function ResearchArticle({
  bundle,
  story: sourceStory,
  related,
}: {
  bundle: ResearchBundle;
  story: StockStory;
  related: ResearchBundle[];
}) {
  const { data, consensus, segments, prices } = bundle;
  const segmentSlices = segments?.segments ?? [];
  const currency = data.currency ?? "USD";
  // Price and market cap are quoted in the local trading currency, which can
  // differ from the reporting currency (for example USD-reporting ADX names).
  const quoteCurrency = data.quoteCurrency ?? currency;
  const money = (value: number | null | undefined, digits = 2): string =>
    formatCurrency(value, digits, currency);
  const compact = (value: number | null | undefined): string =>
    formatCompactCurrency(value, currency);
  const quoteMoney = (value: number | null | undefined, digits = 2): string =>
    formatCurrency(value, digits, quoteCurrency);
  const quoteCompact = (value: number | null | undefined): string =>
    formatCompactCurrency(value, quoteCurrency);
  const latest = latestQuarter(data);
  const quarterSeries = quarterlyRevenueSeries(data, 10);
  const marginSeries = annualMarginSeries(data, 7);
  const cashSeries = annualCashSeries(data, 7);
  const multipleSeries = valuationSeries(data, 60);
  const draws = buildDrawdown(prices);
  const surprise = buildSurprisePoints(consensus);
  const { rows: peerRows, basis } = buildPeerRows(bundle);
  const peerRevenueGrowth = peerMedian(peerRows, "revenueGrowth");
  const peerEv = peerMedian(peerRows, "evEbitda");
  const peerPe = peerMedian(peerRows, "pe");
  const peerOperatingMargin = peerMedian(peerRows, "operatingMargin");
  const peerRoic = peerMedian(peerRows, "roic");
  const story = resolveStory(sourceStory, {
    data,
    consensus,
    segments,
    peerPe,
    peerEvEbitda: peerEv,
    peerRevenueGrowth,
    peerOperatingMargin,
    peerRoic,
    latestQuarter: latest,
  });
  const sources = buildArticleSources(story, bundle);
  const ranges = valuationRange(bundle);
  const cyclePosition = bundle.rangePosition ?? 0;
  const v2Score = getV2Score(data.ticker);
  const v2Kpis = getV2Kpis(data.ticker);
  const archived = getArchivedCompany(data.ticker);
  const rankedEvidence = v2Score
    ? Object.values(v2Score.scores)
        .flatMap((score) => score.evidence)
        .filter((item) => item.available && item.maxPoints > 0)
        .map((item) => ({
          ...item,
          ratio: (item.points ?? 0) / item.maxPoints,
        }))
    : [];
  const keyStrengths = [...rankedEvidence]
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, 3);
  const keyConcerns = [...rankedEvidence]
    .sort((a, b) => a.ratio - b.ratio)
    .slice(0, 3);
  const peerCount = peerRows.filter((row) => !row.isSubject).length;

  const premiumDiscount =
    data.metrics.evEbitda != null && peerEv != null
      ? data.metrics.evEbitda / peerEv - 1
      : null;

  const formatKpi = (value: number | null, unit: string): string => {
    if (value == null) return "N/A";
    if (unit === "%") return `${value}%`;
    if (unit === "x") return `${value}x`;
    if (unit === "points") return `${value}`;
    return `${value} ${unit}`;
  };

  const marketHref = "/discover";
  const marketLabel = "Research";
  const allStocksHref = "/discover/all-stocks";
  const priceBasePath = "/data/prices";
  const stockHref = (ticker: string) => `/stocks/${ticker}`;
  const relatedStories = related
    .filter((item) => item.data.ticker !== data.ticker)
    .slice(0, 3);

  const quarters = data.quarterly.filter((row) => !row.ttm).slice(-6);

  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="container-page py-4 sm:py-5">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted"
          >
            <Link href="/" className="hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href={marketHref} className="hover:text-ink">
              {marketLabel}
            </Link>
            <span aria-hidden="true">/</span>
            <Link href={allStocksHref} className="hover:text-ink">
              {data.sector}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">{data.ticker}</span>
          </nav>

          {archived && (
            <div className="mt-3 border border-line bg-paper-deep px-3 py-2 text-[13.5px] leading-relaxed text-muted">
              <span className="font-semibold text-ink">Archived coverage.</span>{" "}
              {archived.name} last traded on {formatDate(archived.lastTraded)}{" "}
              after the {archived.acquirer} transaction. Final consideration:{" "}
              {archived.consideration}. The figures below are the final SEC
              record, not a live market snapshot.
            </div>
          )}

          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 gap-3">
              <StockLogoStatic
                ticker={data.ticker}
                size={50}
                className="mt-0.5"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <h1 className="text-[34px] font-semibold leading-[1.06] tracking-[-0.035em] text-ink sm:text-[40px]">
                    {data.name}
                  </h1>
                  <span className="text-[14px] font-semibold text-muted">
                    {data.ticker}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <span className="border border-line bg-surface px-1.5 py-0.5 text-[12px] font-medium text-muted">
                    {marketLabel}
                  </span>
                  <span className="border border-line bg-surface px-1.5 py-0.5 text-[12px] font-medium text-muted">
                    {data.sector}
                  </span>
                  {data.industry && data.industry !== data.sector && (
                    <span className="border border-line bg-surface px-1.5 py-0.5 text-[12px] font-medium text-muted">
                      {data.industry}
                    </span>
                  )}
                  {archived && (
                    <span className="border border-line bg-paper-deep px-1.5 py-0.5 text-[12px] font-medium text-muted">
                      Archived
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-faint">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays aria-hidden="true" className="size-3" />
                    Updated {formatDate(data.updatedAt.slice(0, 10))}
                  </span>
                  {sourceStory.narrativeUpdatedAt && (
                    <span className="inline-flex items-center gap-1">
                      <PenLine aria-hidden="true" className="size-3" />
                      Analysis {formatDate(sourceStory.narrativeUpdatedAt)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock3 aria-hidden="true" className="size-3" />
                    {story.readingMinutes} min read
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-start lg:flex-col lg:items-end">
              {!archived && (
                <div className="text-left sm:text-right">
                  <div className="flex items-baseline gap-2 sm:justify-end">
                    <span className="tabular text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink">
                      {quoteMoney(data.latestPrice.close)}
                    </span>
                    <PriceChange
                      value={data.latestPrice.changePct}
                      className="text-[13.5px]"
                    />
                  </div>
                  <p className="mt-1 text-[12px] text-faint">
                    Close {formatDate(data.latestPrice.asOf)} · {quoteCurrency}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                <WatchlistButton ticker={data.ticker} />
                <ShareButtons
                  title={`${data.name} (${data.ticker}) research — Stockmonk`}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 max-w-4xl border-t border-line pt-3">
            <p className="text-[12.5px] font-semibold text-faint">
              Company research
            </p>
            <h2 className="mt-1.5 text-[24px] font-semibold leading-[1.2] tracking-[-0.03em] text-ink sm:text-[30px]">
              {story.title}
            </h2>
            <p className="mt-2 max-w-3xl text-[14.5px] leading-relaxed text-muted">
              {story.dek}
            </p>
            <div className="mt-2.5 hidden flex-wrap items-center gap-1.5 sm:flex">
              <FactorChips
                chips={data.factorChips.filter((chip) => chip.key !== "growth")}
                limit={4}
              />
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 border border-line sm:grid-cols-3 md:grid-cols-4 lg:flex lg:overflow-visible">
            {[
              {
                label: archived ? "Final close" : "Last close",
                value: quoteMoney(data.latestPrice.close),
                hint: (
                  <>
                    <PriceChange value={data.latestPrice.changePct} />
                    <span className="ml-1 text-faint">
                      · {formatDate(data.latestPrice.asOf)}
                    </span>
                  </>
                ),
              },
              {
                label: "Market cap",
                value: quoteCompact(data.latestPrice.marketCap),
              },
              {
                label: "Revenue TTM",
                value: compact(data.metrics.revenueTtm),
                hint: `${formatPercent(data.metrics.revenueGrowthTtm)} YoY`,
              },
              {
                label: "Operating margin",
                value: formatPercent(data.metrics.operatingMargin),
              },
              {
                label: "P/E (TTM)",
                value: formatMultiple(data.metrics.pe),
                hideOnMobile: true,
              },
              {
                label: "EV/EBITDA",
                value: formatMultiple(data.metrics.evEbitda),
                hideOnMobile: true,
              },
              {
                label: archived ? "Status" : "1Y return",
                value: archived
                  ? "Archived"
                  : formatSignedPercent(data.metrics.return1y),
                hint: archived
                  ? `Last traded ${formatDate(archived.lastTraded)}`
                  : undefined,
                tone: archived
                  ? "text-ink"
                  : data.metrics.return1y != null && data.metrics.return1y >= 0
                    ? "text-positive"
                    : "text-danger",
                fullOnMobile: true,
              },
            ].map(
              (item: {
                label: string;
                value: string;
                hint?: ReactNode;
                tone?: string;
                hideOnMobile?: boolean;
                fullOnMobile?: boolean;
              }) => (
                <div
                  key={item.label}
                  className={`min-w-0 border-b border-r border-line px-3 py-2.5 last:border-r-0 lg:min-w-[118px] lg:flex-1 lg:border-b-0 ${
                    item.fullOnMobile
                      ? "col-span-2 flex items-baseline justify-between gap-3 sm:col-span-1 sm:block md:col-span-2 lg:col-span-1"
                      : ""
                  } ${item.hideOnMobile ? "hidden sm:block" : ""}`}
                >
                  <dt className="text-[12px] font-semibold text-faint">
                    {item.label}
                  </dt>
                  <dd
                    className={`tabular mt-1 text-[16px] font-semibold leading-none ${
                      item.tone ?? "text-ink"
                    }`}
                  >
                    {item.value}
                  </dd>
                  {item.hint && (
                    <dd className="mt-1 text-[12.5px] text-muted">
                      {item.hint}
                    </dd>
                  )}
                </div>
              ),
            )}
          </dl>

          {!archived && (
            <div className="mt-4">
              <LazyPriceChart
                ticker={data.ticker}
                initialData={prices}
                currency={quoteCurrency}
                priceBasePath={priceBasePath}
                height={300}
              />
            </div>
          )}

          {v2Score && (
            <div className="mt-4">
              <V2Scorecard record={v2Score} />
            </div>
          )}
        </div>
      </header>

      <div className="container-page mt-6 lg:mt-9">
        <div className="grid gap-8 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-12">
          <aside className="min-w-0">
            <Toc ticker={data.ticker} />
          </aside>

          <article className="article-body min-w-0">
            <div className="mb-5 lg:hidden">
              <MobileToc />
            </div>

            <section
              id="big-picture"
              className="scroll-mt-28 border-b border-line pb-9"
            >
              <SectionHeading
                number="01"
                id="big-picture"
                title="Executive summary"
                subtitle={`${data.name} (${data.ticker}) · ${data.sector}`}
              />
              <Paragraphs paragraphs={story.bigPicture.paragraphs} />
              {story.bigPicture.quote && (
                <blockquote className="my-5 rounded-lg border-l-4 border-coral bg-coral-soft px-4 py-3.5">
                  <p className="display-italic text-[19px] leading-snug text-ink">
                    “{story.bigPicture.quote}”
                  </p>
                </blockquote>
              )}
              {story.executiveQuestions &&
                story.executiveQuestions.length > 0 && (
                  <div className="mt-5 border border-line">
                    <p className="border-b border-line bg-paper-deep px-4 py-2.5 text-[12.5px] font-semibold text-ink">
                      Three questions that frame the report
                    </p>
                    {story.executiveQuestions.map((item, index) => (
                      <div
                        key={item.question}
                        className="grid gap-2 border-b border-line px-4 py-3.5 last:border-b-0 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-5"
                      >
                        <p className="text-[14px] font-semibold leading-snug text-ink">
                          <span className="tabular mr-2 text-[12.5px] text-faint">
                            0{index + 1}
                          </span>
                          {item.question}
                        </p>
                        <p className="text-[14px] leading-relaxed text-muted">
                          {item.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              {keyStrengths.length > 0 && keyConcerns.length > 0 && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5">
                    <p className="display text-[15px] font-medium text-emerald-900">
                      Key strengths
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[14px] text-ink-soft">
                      {keyStrengths.map((item) => (
                        <li key={item.id}>
                          <span className="font-medium text-ink">
                            {item.label}:
                          </span>{" "}
                          {item.value}
                          {item.unit ? ` ${item.unit}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-warning/25 bg-amber-soft p-3.5">
                    <p className="display text-[15px] font-medium text-[#7a5415]">
                      Key concerns
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[14px] text-ink-soft">
                      {keyConcerns.map((item) => (
                        <li key={item.id}>
                          <span className="font-medium text-ink">
                            {item.label}:
                          </span>{" "}
                          {item.value}
                          {item.unit ? ` ${item.unit}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              {archived && (
                <div className="mt-5 card-flat p-4 text-[14px] leading-relaxed text-muted">
                  Price history is not shown because {archived.name} stopped
                  trading on {formatDate(archived.lastTraded)}. The last
                  available close was{" "}
                  {formatCurrency(archived.lastClose, 2, quoteCurrency)}.
                </div>
              )}
            </section>

            <section
              id="business"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <SectionHeading
                number="02"
                id="business"
                title="Business model and revenue economics"
                subtitle="What the company sells, how it earns revenue and where the economics come from"
              />
              <Paragraphs paragraphs={story.whatItDoes.paragraphs} />
              {story.whatItDoes.bullets && (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  {story.whatItDoes.bullets.map((bullet) => (
                    <div key={bullet.title} className="card-flat p-3">
                      <p className="text-[13.5px] font-semibold text-ink">
                        {bullet.title}
                      </p>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                        {bullet.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {segments && segmentSlices.length > 1 && (
                <div className="mt-5 grid gap-3 md:grid-cols-[1.1fr_0.9fr]">
                  <LazyMixDonut
                    data={segmentSlices}
                    title={`Revenue mix by ${segments.segmentLabel.toLowerCase()}`}
                    description={`Latest annual disclosure dated ${formatDate(segments.asOf)}.`}
                    currency={currency}
                  />
                  <div className="rounded-lg border border-line bg-surface p-4">
                    <SegmentBars
                      slices={segmentSlices}
                      label={segments.segmentLabel}
                      total={segmentSlices.reduce(
                        (sum, slice) => sum + slice.revenue,
                        0,
                      )}
                      currency={currency}
                    />
                  </div>
                </div>
              )}
              {segments && segmentSlices.length === 1 && (
                <div className="mt-5 rounded-lg border border-line bg-surface p-4">
                  <p className="text-[12.5px] font-bold text-muted">
                    Reported revenue
                  </p>
                  <p className="tabular mt-2 text-[21px] font-semibold text-ink">
                    {compact(segmentSlices[0].revenue)}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    Consolidated total from the latest annual disclosure dated{" "}
                    {formatDate(segments.asOf)}. This company does not disclose
                    a revenue split, so no segment mix is shown.
                  </p>
                </div>
              )}
              {v2Kpis && v2Kpis.kpis.some((kpi) => kpi.available) && (
                <div className="mt-5">
                  <h3 className="display text-[20px] leading-tight text-ink">
                    Sector KPIs
                  </h3>
                  <p className="mt-1 text-[13.5px] text-muted">
                    {v2Kpis.groupLabel}. Reported metrics only; unavailable
                    industry metrics are marked N/A in the score evidence.
                  </p>
                  <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {v2Kpis.kpis
                      .filter((kpi) => kpi.available)
                      .slice(0, 6)
                      .map((kpi) => (
                        <div key={kpi.id} className="card-flat p-3">
                          <dt className="text-[13.5px] text-muted">
                            {kpi.label}
                          </dt>
                          <dd className="tabular mt-0.5 text-[17px] font-semibold text-ink">
                            {kpi.value == null
                              ? "N/A"
                              : formatKpi(kpi.value, kpi.unit)}
                            <span className="mt-0.5 block text-[12.5px] font-normal text-faint">
                              {kpi.period}
                            </span>
                          </dd>
                        </div>
                      ))}
                  </dl>
                </div>
              )}

              <div className="mt-4">
                <p className="text-[12.5px] font-bold text-muted">
                  Two comparable companies
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {peerRows
                    .filter((row) => !row.isSubject)
                    .slice(0, 2)
                    .map((row) => {
                      return (
                        <Link
                          key={row.ticker}
                          href={stockHref(row.ticker)}
                          className="card-flat flex items-center gap-2.5 p-3 hover:border-brand/40"
                        >
                          <StockLogoStatic ticker={row.ticker} size={30} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-semibold text-ink">
                              {row.name}
                            </span>
                            <span className="block text-[12.5px] text-muted">
                              {row.ticker} · {quoteCompact(row.marketCap)}
                            </span>
                          </span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className="size-3.5 text-faint"
                          />
                        </Link>
                      );
                    })}
                </div>
              </div>
            </section>

            <section
              id="business-economics"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <div className="mb-4">
                <h3 className="display text-[24px] leading-tight tracking-[-0.02em] text-ink">
                  How it makes money
                </h3>
                <p className="mt-1.5 text-[14px] text-muted">
                  Segment economics, geography and what drives the consolidated
                  margin
                </p>
              </div>
              <Paragraphs paragraphs={story.howItMakesMoney.paragraphs} />
              {segments && segments.geography.length > 0 && (
                <div className="mt-5">
                  <LazyMixDonut
                    data={segments.geography}
                    title={segments.geographyLabel ?? "Geography"}
                    description="Revenue by billing location from the latest annual report."
                    currency={currency}
                  />
                </div>
              )}
              <div className="mt-4 rounded-lg border border-line bg-surface p-4">
                <p className="text-[12.5px] font-bold text-muted">
                  Revenue quality
                </p>
                <div className="mt-1">
                  <DataRow
                    label="Revenue TTM"
                    value={compact(data.metrics.revenueTtm)}
                  />
                  <DataRow
                    label="Gross margin"
                    value={formatPercent(data.metrics.grossMargin)}
                  />
                  <DataRow
                    label="Operating margin"
                    value={formatPercent(data.metrics.operatingMargin)}
                  />
                  <DataRow
                    label="Net margin"
                    value={formatPercent(data.metrics.netMargin)}
                  />
                  <DataRow
                    label="Free-cash-flow margin"
                    value={formatPercent(data.metrics.fcfMargin)}
                  />
                </div>
              </div>
            </section>

            <section
              id="industry"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <SectionHeading
                number="03"
                id="industry"
                title="Industry and competitive positioning"
                subtitle={basis}
              />
              <Paragraphs
                paragraphs={
                  story.industry?.paragraphs ?? [
                    `The comparison set is ${peerCount} ${
                      peerCount === 1 ? "company" : "companies"
                    } (${basis}). The median peer grew revenue ${formatPercent(
                      peerRevenueGrowth,
                    )}, earned an operating margin of ${formatPercent(
                      peerOperatingMargin,
                    )} and a return on invested capital of ${formatPercent(
                      peerRoic,
                    )}, and traded at ${formatMultiple(
                      peerPe,
                    )} trailing earnings and ${formatMultiple(
                      peerEv,
                    )} EV/EBITDA.`,
                  ]
                }
              />
              {story.industry?.bullets && (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  {story.industry.bullets.map((bullet) => (
                    <div key={bullet.title} className="card-flat p-3">
                      <p className="text-[13px] font-semibold text-ink">
                        {bullet.title}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">
                        {bullet.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {peerCount > 0 && (
                <div className="mt-4">
                  <PeerTable rows={peerRows} currency={currency} />
                </div>
              )}
            </section>

            <section
              id="thesis"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <SectionHeading
                number="04"
                id="thesis"
                title="Three thesis pillars"
                subtitle="The structural case, the evidence behind it and the score input that tests it"
              />
              <div className="grid border border-line bg-surface lg:grid-cols-3">
                {(story.pillars ?? []).map((pillar, index) => {
                  const factor = v2Score?.scores[pillar.scoreKey] ?? null;
                  return (
                    <article
                      key={pillar.title}
                      className={`p-4 sm:p-5 ${index > 0 ? "border-t border-line lg:border-l lg:border-t-0" : ""}`}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="tabular text-[12.5px] text-faint">
                          0{index + 1}
                        </span>
                        <a
                          href={`/stocks/${data.ticker}/scores`}
                          className="inline-flex items-baseline gap-1.5 text-[12.5px] font-semibold text-muted hover:text-ink"
                        >
                          {factor?.label ?? pillar.scoreKey}
                          <span className="tabular text-[15px] text-ink">
                            {factor?.score == null
                              ? "N/A"
                              : Math.round(factor.score)}
                          </span>
                        </a>
                      </div>
                      <h3 className="mt-3 text-[18px] font-semibold leading-[1.25] tracking-[-0.015em] text-ink">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-[14px] leading-relaxed text-muted">
                        {pillar.thesis}
                      </p>
                      <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                        {pillar.evidence.map((item) => (
                          <li
                            key={item}
                            className="flex gap-2 text-[13px] leading-relaxed text-ink-soft"
                          >
                            <span aria-hidden="true" className="text-coral">
                              �
                            </span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </article>
                  );
                })}
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-faint">
                The factor scores are descriptive. The full calculation and
                every input are shown on the score evidence page.
              </p>
            </section>

            <section
              id="financial-performance"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <SectionHeading
                number="05"
                id="financial-performance"
                title="Financial performance and earnings quality"
                subtitle={`Latest reported period: ${quarterLabel(latest)}${latest ? ` · reported ${formatDate(latest.reportDate)}` : ""}`}
              />
              <Paragraphs paragraphs={story.growth.paragraphs} />
              {story.growth.bullets && (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  {story.growth.bullets.map((bullet) => (
                    <div key={bullet.title} className="card-flat p-3">
                      <p className="text-[13px] font-semibold text-ink">
                        {bullet.title}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">
                        {bullet.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {quarters.length > 0 && (
                <div className="mt-5">
                  <LazyGrowthChart
                    points={quarterSeries}
                    title="Quarterly revenue and year-over-year growth"
                    description="Discrete quarterly revenue from reported statements; bars are revenue, line is YoY growth."
                    currency={currency}
                  />
                </div>
              )}
              <div className="mt-6 border-t border-line pt-6">
                <Paragraphs paragraphs={story.performance.paragraphs} />
              </div>

              {latest && (
                <div className="mt-4 rounded-lg border border-line bg-brand-soft/60 p-4">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-brand-deep">
                    <MessageSquareText
                      aria-hidden="true"
                      className="size-3.5"
                    />
                    What the latest quarter showed
                  </p>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-ink-soft">
                    {formatFiscalQuarter(latest.period, latest.fyear)} revenue
                    was <strong>{compact(latest.revenue)}</strong>
                    {bundle.latestQYoY != null
                      ? `, ${formatSignedPercent(bundle.latestQYoY)} year over year`
                      : ""}
                    . Operating margin was{" "}
                    <strong>{formatPercent(latest.operatingMargin)}</strong>
                    {latest.epsDiluted != null
                      ? ` and diluted EPS was ${money(latest.epsDiluted)}`
                      : ""}
                    .
                  </p>
                  <ul className="mt-2 space-y-1 text-[13.5px] leading-relaxed text-ink-soft">
                    <li>
                      • Revenue base: {compact(data.metrics.revenueTtm)} on a
                      trailing basis.
                    </li>
                    <li>
                      • Growth: {formatPercent(data.metrics.revenueGrowthTtm)}{" "}
                      trailing revenue growth;{" "}
                      {formatPercent(bundle.latestQYoY)} in the latest quarter.
                    </li>
                    <li>
                      • Profitability:{" "}
                      {formatPercent(data.metrics.operatingMargin)} operating
                      margin and {formatPercent(data.metrics.netMargin)} net
                      margin.
                    </li>
                    <li>
                      • Cash conversion: {formatPercent(data.metrics.fcfMargin)}{" "}
                      free-cash-flow margin.
                    </li>
                  </ul>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                    These observations are derived from reported results and
                    statements. Stockmonk does not republish transcripts and
                    does not attribute quotes to management without a primary
                    source.
                  </p>
                </div>
              )}

              <div className="mt-5">
                <LazyMarginChart
                  points={marginSeries}
                  description="Annual operating margin and free-cash-flow margin from reported statements."
                />
              </div>

              {quarters.length > 0 ? (
                <div className="mt-4 overflow-x-auto rounded-lg border border-line">
                  <table className="data-table min-w-[560px]">
                    <thead>
                      <tr>
                        <th scope="col">Quarter</th>
                        <th scope="col" className="text-right">
                          Revenue
                        </th>
                        <th scope="col" className="text-right">
                          Op margin
                        </th>
                        <th scope="col" className="text-right">
                          Net margin
                        </th>
                        <th scope="col" className="text-right">
                          EPS
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {quarters.map((row) => (
                        <tr key={`${row.period}-${row.fyear}`}>
                          <td className="font-medium text-ink">
                            {formatFiscalQuarter(row.period, row.fyear)}
                          </td>
                          <td className="text-right">{compact(row.revenue)}</td>
                          <td className="text-right">
                            {formatPercent(row.operatingMargin)}
                          </td>
                          <td className="text-right">
                            {formatPercent(row.netMargin)}
                          </td>
                          <td className="text-right">
                            {row.epsDiluted != null
                              ? money(row.epsDiluted)
                              : "N/A"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              <FactorEvidencePanel
                record={v2Score}
                factor="growth"
                context={`Growth evidence for ${data.ticker}, built from reported revenue, EPS and forward estimates`}
              />
            </section>

            <section
              id="cash-and-balance-sheet"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <SectionHeading
                number="06"
                id="cash-and-balance-sheet"
                title="Cash flow and balance sheet"
                subtitle="How much cash the business generates and how it is financed"
              />
              <Paragraphs paragraphs={story.cash.paragraphs} />
              <div className="mt-5">
                <LazyCashFlowChart
                  points={cashSeries}
                  description="Annual free cash flow and capital expenditure. Capex is shown as a positive outflow."
                  currency={currency}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <StatTile
                  label="Cash & investments"
                  value={compact(data.ttm?.cashAndInvestments)}
                />
                <StatTile
                  label="Total debt"
                  value={compact(data.ttm?.totalDebt)}
                />
                <StatTile
                  label={
                    data.metrics.netDebt != null && data.metrics.netDebt < 0
                      ? "Net cash"
                      : "Net debt"
                  }
                  value={
                    data.metrics.netDebt != null
                      ? compact(Math.abs(data.metrics.netDebt))
                      : "N/A"
                  }
                  tone={
                    data.metrics.netDebt != null && data.metrics.netDebt < 0
                      ? "positive"
                      : "default"
                  }
                />
                <StatTile
                  label="Net debt / EBITDA"
                  value={formatMultiple(data.metrics.netDebtToEbitda)}
                />
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Free cash flow is operating cash flow less capital expenditure.
                Net debt is total debt less cash and short-term investments. For
                banks the usual free-cash-flow and net-debt measures are not
                meaningful; the report flags that instead of substituting a
                misleading proxy.
              </p>
              <FactorEvidencePanel
                record={v2Score}
                factor="quality"
                context={`Quality evidence for ${data.ticker}, covering returns, margins, balance sheet and capital allocation`}
              />
            </section>

            <section
              id="valuation"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <SectionHeading
                number="07"
                id="valuation"
                title="Valuation and market expectations"
                subtitle="What the market is paying, how it compares with history and peers, and what the consensus assumes"
              />
              <Paragraphs paragraphs={story.valuation.paragraphs} />
              <div className="mt-5">
                <LazyValuationChart
                  points={multipleSeries}
                  description="Monthly samples of EV/EBITDA and P/E from the multiple history."
                />
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-line bg-surface p-4">
                  <p className="text-[12.5px] font-bold text-muted">
                    Current multiples
                  </p>
                  <div className="mt-1">
                    <DataRow
                      label="P/E (TTM)"
                      value={formatMultiple(data.metrics.pe)}
                    />
                    <DataRow
                      label="EV/EBITDA"
                      value={formatMultiple(data.metrics.evEbitda)}
                    />
                    <DataRow
                      label="EV/Sales"
                      value={formatMultiple(data.metrics.evSales)}
                    />
                    <DataRow
                      label="P/FCF"
                      value={formatMultiple(data.metrics.pfcf)}
                    />
                    <DataRow
                      label="FCF yield"
                      value={formatPercent(data.metrics.fcfYield)}
                    />
                  </div>
                </div>
                <div className="rounded-lg border border-line bg-surface p-4">
                  <p className="text-[12.5px] font-bold text-muted">
                    Own 5-year range
                  </p>
                  <div className="mt-1">
                    <DataRow
                      label="P/E min / median / max"
                      value={
                        ranges.pe
                          ? `${formatMultiple(ranges.pe.min)} / ${formatMultiple(ranges.pe.median)} / ${formatMultiple(ranges.pe.max)}`
                          : "N/A"
                      }
                    />
                    <DataRow
                      label="EV/EBITDA min / median / max"
                      value={
                        ranges.evEbitda
                          ? `${formatMultiple(ranges.evEbitda.min)} / ${formatMultiple(ranges.evEbitda.median)} / ${formatMultiple(ranges.evEbitda.max)}`
                          : "N/A"
                      }
                    />
                    <DataRow
                      label="Peer median EV/EBITDA"
                      value={formatMultiple(peerEv)}
                    />
                    <DataRow
                      label="Peer median P/E (TTM)"
                      value={formatMultiple(peerPe)}
                    />
                    <DataRow
                      label="Peer median ROIC"
                      value={formatPercent(peerRoic)}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-line bg-surface p-4">
                <p className="text-[12.5px] font-bold text-muted">
                  Peer comparison basis
                </p>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">
                  {basis}.
                </p>
                <div className="mt-3">
                  <PeerTable rows={peerRows} currency={currency} />
                </div>
                <div className="mt-3">
                  <LazyPeerBarChart
                    metrics={[
                      {
                        label: "Revenue growth",
                        company:
                          data.metrics.revenueGrowthTtm != null
                            ? data.metrics.revenueGrowthTtm * 100
                            : null,
                        peers:
                          peerRevenueGrowth != null
                            ? peerRevenueGrowth * 100
                            : null,
                        suffix: "%",
                      },
                      {
                        label: "Operating margin",
                        company:
                          data.metrics.operatingMargin != null
                            ? data.metrics.operatingMargin * 100
                            : null,
                        peers:
                          peerMedian(peerRows, "operatingMargin") != null
                            ? (peerMedian(peerRows, "operatingMargin") ?? 0) *
                              100
                            : null,
                        suffix: "%",
                      },
                      {
                        label: "ROIC",
                        company:
                          data.metrics.roic != null
                            ? data.metrics.roic * 100
                            : null,
                        peers: peerRoic != null ? peerRoic * 100 : null,
                        suffix: "%",
                      },
                      {
                        label: "EV/EBITDA",
                        company: data.metrics.evEbitda,
                        peers: peerEv,
                        suffix: "x",
                      },
                    ]}
                    title="Company vs peer median"
                    description="Peer median excludes the subject company. Percentages and multiples use different scales."
                  />
                </div>
              </div>

              <p className="mt-4 rounded-lg border border-line bg-paper-deep px-3.5 py-3 text-[14px] leading-relaxed text-ink-soft">
                {premiumDiscount != null
                  ? `${data.ticker} trades at a ${Math.abs(premiumDiscount * 100).toFixed(1)}% ${premiumDiscount >= 0 ? "premium" : "discount"} to the peer median on EV/EBITDA. `
                  : ""}
                Multiples are a starting point for questions, not a verdict.{" "}
                <strong className="text-ink">
                  Stockmonk does not provide buy, sell or hold ratings.
                </strong>
              </p>

              <FactorEvidencePanel
                record={v2Score}
                factor="valuation"
                context={`Valuation evidence for ${data.ticker}, covering historical, peer-relative and cash-yield measures`}
              />

              <div className="mt-6 border-t border-line pt-6">
                <h3 className="text-[19px] font-semibold leading-tight text-ink">
                  What the consensus assumes
                </h3>
                <div className="mt-3">
                  <Paragraphs paragraphs={story.analysts.paragraphs} />
                </div>
                <div className="mt-4">
                  <ConsensusPanel
                    consensus={consensus}
                    price={data.latestPrice.close}
                    currency={quoteCurrency}
                    estimateCurrency={currency}
                  />
                </div>
                <div className="mt-4">
                  <LazySurpriseChart
                    points={surprise}
                    description="Reported EPS versus the consensus estimate for the last reported quarters. Estimates can be adjusted and may not match the company's own adjusted figure."
                    currency={currency}
                  />
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  Guidance is not machine-readable from the filings used here,
                  so this dataset shows consensus estimates instead of inventing
                  a company guidance range. The latest-quarter figures are
                  reported results, not management forecasts.
                </p>
              </div>
            </section>

            <section
              id="technical"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <SectionHeading
                number="08"
                id="technical"
                title="Technical positioning"
                subtitle="Price trend, drawdown and relative-strength evidence, separated from the business analysis"
              />
              {story.technical?.paragraphs?.length ? (
                <Paragraphs paragraphs={story.technical.paragraphs} />
              ) : (
                <p className="prose-editorial text-[16px] leading-relaxed text-ink-soft">
                  Price history is not available for this listing, so the
                  technical evidence is limited to the reported returns and the
                  52-week range.
                </p>
              )}
              {archived ? (
                <div className="mt-4 rounded-lg border border-line bg-surface p-4">
                  <p className="mb-2 text-[12.5px] font-bold text-muted">
                    Final transaction
                  </p>
                  <p className="text-[15px] leading-relaxed text-ink">
                    {archived.acquirer} completed the transaction on{" "}
                    {formatDate(archived.lastTraded)}. Consideration:{" "}
                    {archived.consideration}.
                  </p>
                </div>
              ) : (
                <div className="mt-4 rounded-lg border border-line bg-surface p-4">
                  <p className="mb-2 text-[12.5px] font-bold text-muted">
                    52-week position
                  </p>
                  <RangeBar
                    low={data.latestPrice.low52}
                    high={data.latestPrice.high52}
                    current={data.latestPrice.close}
                    position={bundle.rangePosition}
                    currency={quoteCurrency}
                  />
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">
                    Trades at {Math.round(cyclePosition * 100)}% of the 52-week
                    range. This is a price observation, not a recommendation.
                  </p>
                </div>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <StatTile
                  label="1Y return"
                  value={formatSignedPercent(data.metrics.return1y)}
                />
                <StatTile
                  label="YTD return"
                  value={formatSignedPercent(data.metrics.returnYtd)}
                />
                <StatTile
                  label="5Y cumulative"
                  value={formatSignedPercent(data.metrics.return5y)}
                />
                <StatTile
                  label="52-week high"
                  value={quoteMoney(data.latestPrice.high52)}
                />
              </div>
              <FactorEvidencePanel
                record={v2Score}
                factor="technical"
                context={`Technical evidence for ${data.ticker}, covering trend, relative strength, volume and entry risk`}
              />
            </section>

            <section
              id="risks"
              className="scroll-mt-28 border-b border-line py-9"
            >
              <SectionHeading
                number="09"
                id="risks"
                title="Risks and thesis breakers"
                subtitle="Company-specific risks, with a qualitative severity descriptor"
              />
              <p className="prose-editorial text-[16px] leading-relaxed text-ink-soft">
                {story.risks.intro}
              </p>
              {!archived && (
                <div className="mt-4">
                  <LazyDrawdownChart
                    points={draws}
                    description="Peak-to-trough decline over the last year. A larger drawdown is not automatically a buying opportunity."
                  />
                </div>
              )}
              <div className="mt-4">
                <RiskList items={story.risks.items} />
              </div>
              <div className="mt-4 rounded-lg border border-line bg-surface p-4">
                <p className="text-[12.5px] font-bold text-muted">
                  What to watch
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {story.risks.watchlist.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-lg bg-paper-deep p-2.5"
                    >
                      <p className="text-[13.5px] font-semibold text-ink">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section id="bottom-line" className="scroll-mt-28 py-9">
              <SectionHeading
                number="10"
                id="bottom-line"
                title="Investment conclusion"
                subtitle="What the data says, what it does not say, and the questions to ask next"
              />
              <Paragraphs paragraphs={story.bottomLine.paragraphs} />
              <div className="mt-5">
                <div className="rounded-lg border border-line bg-surface p-4">
                  <p className="text-[12.5px] font-bold text-muted">
                    Questions to take away
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {story.bottomLine.questions.map((question) => (
                      <li
                        key={question}
                        className="flex gap-2 text-[13.5px] leading-relaxed text-ink-soft"
                      >
                        <ArrowRight
                          aria-hidden="true"
                          className="mt-0.5 size-3.5 shrink-0 text-coral"
                        />
                        {question}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section
              aria-labelledby="article-sources"
              className="border-t border-line pt-6"
            >
              <h2
                id="article-sources"
                className="display text-[23px] tracking-[-0.02em] text-ink"
              >
                Sources
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                Data as of {formatDate(data.latestPrice.asOf)}. Figures are
                rounded. Third-party analyst estimates can change.
                {sourceStory.researchMeta
                  ? ` Research version ${sourceStory.researchMeta.version}.`
                  : ""}
              </p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {sources.map((source) => (
                  <li
                    key={source.id}
                    className="rounded-lg border border-line bg-surface px-3 py-2"
                  >
                    <a
                      href={source.url}
                      target={
                        source.url.startsWith("http") ? "_blank" : undefined
                      }
                      rel={
                        source.url.startsWith("http")
                          ? "noreferrer noopener"
                          : undefined
                      }
                      className="text-[13.5px] font-semibold text-ink underline decoration-line-strong underline-offset-2 hover:text-brand"
                    >
                      {source.name}
                    </a>
                    <p className="mt-0.5 text-[12.5px] text-muted">
                      {source.publisher}
                      {source.date && source.date.toLowerCase() !== "n/a"
                        ? ` · ${formatDate(source.date)}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                Stockmonk does not issue buy, sell or hold recommendations and
                does not publish its own price targets.
              </p>
            </section>

            <div className="my-8">
              <ProCTA context="article" />
            </div>

            <section
              aria-labelledby="related-title"
              className="border-t border-line pt-6"
            >
              <h2
                id="related-title"
                className="display text-[23px] tracking-[-0.02em] text-ink"
              >
                Related research
              </h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {relatedStories.map((item) => (
                  <Link
                    key={item.data.ticker}
                    href={stockHref(item.data.ticker)}
                    className="card-flat p-3 transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-center gap-2">
                      <StockLogoStatic ticker={item.data.ticker} size={28} />
                      <span className="font-mono text-[12.5px] font-semibold text-muted">
                        {item.data.ticker}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink">
                      {item.data.name}
                    </p>
                    <p className="mt-1 text-[12.5px] text-muted">
                      {formatPercent(item.data.metrics.revenueGrowthTtm)} rev
                      growth · {formatMultiple(item.data.metrics.evEbitda)}{" "}
                      EV/EBITDA
                    </p>
                  </Link>
                ))}
              </div>
            </section>

            <Disclaimer variant="boxed" className="mt-6" />
          </article>
        </div>
      </div>
    </>
  );
}
