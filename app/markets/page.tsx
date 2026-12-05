import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { MarketHeatmap } from "@/components/markets/market-heatmap";
import { MarketsToday } from "@/components/markets/markets-today";
import { TodaysBoard } from "@/components/markets/todays-board";
import { JsonLd } from "@/components/seo/json-ld";
import { Disclaimer } from "@/components/ui/disclaimer";
import { getPrices } from "@/lib/data";
import { formatDate, formatPercent, formatSignedPercent } from "@/lib/format";
import { getResearchBoardCompanies } from "@/lib/homepage-data";
import { getTapeQuotes } from "@/lib/market-tape";
import { getHeatmapSectors, getSectorMoves } from "@/lib/market-summary";
import { getScreenerRows } from "@/lib/screener-data";
import { breadcrumbJsonLd } from "@/lib/seo";

export const revalidate = false;

export const metadata: Metadata = {
  title: "Markets",
  description:
    "The US market in one view: a sector heatmap, today's index and sector moves, and the research names driving the session. Built from Stockmonk's own market data.",
  alternates: { canonical: "/markets" },
  openGraph: {
    title: "Markets · Stockmonk",
    description:
      "A live-style US market briefing: heatmap, index moves, sector breadth and today's research board.",
    url: "/markets",
  },
};

const ETF_TICKERS = ["SPY", "QQQ", "DIA", "IWM"];

function finite(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value);
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

export default function MarketsPage() {
  const allRows = getScreenerRows();
  const rows = allRows.filter((row) => !row.archived);
  const moves = rows.filter((row) => finite(row.return1d));
  const advancers = moves.filter((row) => (row.return1d as number) > 0).length;
  const decliners = moves.filter((row) => (row.return1d as number) < 0).length;
  const medianMove = median(moves.map((row) => row.return1d).filter(finite));
  const sectors = getHeatmapSectors();
  const sectorMoves = getSectorMoves();
  const visibleSectors = sectorMoves.slice(0, 11);
  const positiveSectors = visibleSectors.filter(
    (sector) => sector.median != null && sector.median > 0,
  ).length;
  const tape = getTapeQuotes();
  const quotes = ETF_TICKERS.map((ticker) =>
    tape.find((quote) => quote.ticker === ticker),
  ).filter((quote): quote is NonNullable<typeof quote> => quote != null);
  const pointsByTicker = Object.fromEntries(
    quotes.map((quote) => [
      quote.ticker,
      getPrices(quote.ticker, "1M").slice(-30),
    ]),
  );
  const board = getResearchBoardCompanies();
  const asOf =
    rows
      .map((row) => row.asOf)
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Markets", path: "/markets" },
        ])}
      />

      <header className="container-page pt-4 pb-5 sm:pt-5">
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-[13px] text-muted sm:flex"
        >
          <a href="/" className="hover:text-ink">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink">Markets</span>
        </nav>
        <div className="mt-1 flex flex-col gap-4 sm:mt-2 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[36px]">
              Markets
            </h1>
            <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-muted">
              The US session in one view. Sector breadth, index moves and the
              research names behind the tape, all from the Stockmonk market
              data.
            </p>
          </div>
          <div className="grid w-full shrink-0 grid-cols-2 border border-line sm:grid-cols-4 lg:w-auto">
            {[
              ["Advancing", advancers.toLocaleString("en-US")],
              ["Declining", decliners.toLocaleString("en-US")],
              ["Median 1D", formatSignedPercent(medianMove)],
              ["Sectors up", `${positiveSectors} / ${visibleSectors.length}`],
            ].map(([label, value], index) => (
              <div
                key={label}
                className={`px-3 py-2.5 ${
                  index % 2 === 1 ? "border-l border-line" : ""
                } ${index > 1 ? "border-t border-line sm:border-t-0 sm:border-l" : ""}`}
              >
                <dd className="tabular text-[16px] font-semibold leading-none text-ink">
                  {value}
                </dd>
                <dt className="mt-1 text-[12px] text-faint">{label}</dt>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[12.5px] text-faint">
          {allRows.length.toLocaleString("en-US")} US-listed companies
          {asOf ? ` · Market data ${formatDate(asOf)}` : ""} · Delayed data, not
          investment advice
        </p>
      </header>

      <div className="container-page">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
          <div className="border border-line bg-surface p-3 sm:p-4">
            <MarketHeatmap sectors={sectors} asOf={asOf} />
          </div>
          <div className="min-h-0 xl:sticky xl:top-[88px]">
            <MarketsToday
              quotes={quotes}
              pointsByTicker={pointsByTicker}
              sectors={sectorMoves}
              asOf={asOf}
            />
          </div>
        </div>

        <section aria-labelledby="boards-title" className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
            <div>
              <h2
                id="boards-title"
                className="text-[22px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink sm:text-[26px]"
              >
                Today&apos;s board
              </h2>
              <p className="mt-1 text-[13px] text-faint">
                Research names by score, session move and one-year return.
                Descriptive scores, not recommendations.
              </p>
            </div>
            <a
              href="/screener"
              className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold text-ink hover:underline"
            >
              Open the screener
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </a>
          </div>
          <div className="mt-2">
            <TodaysBoard rows={board} />
          </div>
        </section>

        <p className="mt-6 text-[12.5px] leading-relaxed text-faint">
          The heatmap covers the largest research names by sector. Colour and
          percentages show price return over the selected period; sector rows
          show the median daily move across the companies in that sector.
          {medianMove != null
            ? ` The median US stock moved ${formatPercent(medianMove)} today.`
            : ""}
        </p>
      </div>

      <div className="container-page pt-8 pb-12">
        <Disclaimer variant="inline" />
      </div>
    </>
  );
}
