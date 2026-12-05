import type { Metadata } from "next";
import { PageViewTracker } from "@/components/home/page-view-tracker";
import { MarketHeatmap } from "@/components/home/market-heatmap";
import { MarketsToday } from "@/components/home/markets-today";
import { ResearchFocus } from "@/components/home/research-focus";
import { ResearchBoard } from "@/components/home/research-board";
import { HomePortfolioTable } from "@/components/home/home-portfolio-table";
import { ScreenerPreview } from "@/components/home/screener-preview";
import { LatestResearch } from "@/components/home/latest-research";
import { FeatureLinks } from "@/components/home/feature-links";
import { HomeFaq } from "@/components/home/home-faq";
import { HomeSectionHeading } from "@/components/home/section-heading";
import { Disclaimer } from "@/components/ui/disclaimer";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE } from "@/lib/constants";
import { getPrices } from "@/lib/data";
import { formatDate } from "@/lib/format";
import {
  getFeaturedPortfolios,
  getFeaturedResearch,
  getHomepageStatistics,
  getQuickScreens,
  getResearchBoardCompanies,
  getResearchHighlights,
  getScreenerPreviewRows,
} from "@/lib/homepage-data";
import { getTapeQuotes } from "@/lib/market-tape";
import { getHeatmapSectors, getSectorMoves } from "@/lib/market-summary";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";

export const revalidate = false;

export const metadata: Metadata = {
  title: "Stockmonk | US Stock Research, Stock Screener & Model Portfolios",
  description:
    "Discover and analyse US-listed companies with Stockmonk. Explore fundamental research, quantitative stock screening, factor-based rankings and systematic investment portfolios.",
  alternates: { canonical: "/" },
  keywords: [
    "US stock research",
    "stock screener",
    "equity research",
    "factor scores",
    "model portfolios",
    "fundamental analysis",
    "Stockmonk",
  ],
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_US",
    url: SITE.url,
    title: "Stockmonk | US Stock Research, Stock Screener & Model Portfolios",
    description:
      "Discover exceptional US-listed companies, analyse businesses through institutional-grade research and explore systematic investment strategies.",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Stockmonk US equity research, screening and model portfolios",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Stockmonk | US Stock Research, Stock Screener & Model Portfolios",
    description:
      "Discover US companies, analyse fundamentals with four-factor scores and explore systematic model portfolios.",
    images: ["/og.png"],
  },
};

export default function HomePage() {
  const stats = getHomepageStatistics();
  const sectors = getHeatmapSectors();
  const sectorMoves = getSectorMoves();
  const tape = getTapeQuotes();
  const spyQuote = tape.find((quote) => quote.ticker === "SPY") ?? null;
  const spyPoints = getPrices("SPY", "1M").slice(-30);
  const research = getFeaturedResearch();
  const researchPrices = research
    ? getPrices(research.company.ticker, "1Y").slice(-120)
    : [];
  const board = getResearchBoardCompanies();
  const preview = getScreenerPreviewRows(10);
  const screens = getQuickScreens();
  const portfolios = getFeaturedPortfolios();
  const highlights = getResearchHighlights(6);

  return (
    <>
      <PageViewTracker />
      <JsonLd
        data={[
          organizationJsonLd(),
          websiteJsonLd(),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Stockmonk US equity research",
            description:
              "Company research, four-factor scores, a US stock screener and systematic model portfolios.",
            url: SITE.url,
            hasPart: portfolios.slice(0, 6).map((portfolio) => ({
              "@type": "WebPage",
              name: portfolio.name,
              url: `${SITE.url}/portfolio/${portfolio.slug}`,
            })),
          },
        ]}
      />

      <div className="container-page pt-5">
        <section
          aria-label="Market heatmap"
          className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_288px]"
        >
          <div>
            <MarketHeatmap sectors={sectors} asOf={stats.asOf} />
          </div>
          <div className="hidden min-h-0 xl:block">
            <MarketsToday
              quote={spyQuote}
              spyPoints={spyPoints}
              sectors={sectorMoves}
              asOf={stats.asOf}
            />
          </div>
        </section>

        <div className="mt-4 xl:hidden">
          <MarketsToday
            quote={spyQuote}
            spyPoints={spyPoints}
            sectors={sectorMoves.slice(0, 6)}
            asOf={stats.asOf}
          />
        </div>

        <dl className="mt-4 grid grid-cols-2 border-y border-line sm:grid-cols-4">
          {[
            ["US companies", stats.companies.toLocaleString("en-US")],
            ["Research reports", stats.reports.toLocaleString("en-US")],
            ["Model portfolios", stats.portfolios.toLocaleString("en-US")],
            [
              "Score model",
              `${Math.round(stats.weights.growth * 100)} / ${Math.round(
                stats.weights.quality * 100,
              )} / ${Math.round(stats.weights.valuation * 100)} / ${Math.round(
                stats.weights.technical * 100,
              )}`,
            ],
          ].map(([label, value], index) => (
            <div
              key={label}
              className={`px-3 py-3 ${
                index > 0 ? "border-l border-line" : ""
              } ${index > 1 ? "max-sm:border-t max-sm:border-line" : ""} ${
                index === 2 ? "max-sm:border-l-0" : ""
              }`}
            >
              <dd className="tabular text-[17px] font-semibold leading-none tracking-[-0.02em] text-ink">
                {value}
              </dd>
              <dt className="mt-1 text-[10.5px] uppercase tracking-[0.06em] text-faint">
                {label}
              </dt>
            </div>
          ))}
        </dl>
        <p className="mt-1.5 text-[10.5px] text-faint">
          As of {stats.asOf ? formatDate(stats.asOf) : "the latest ingestion"}
          {stats.scoreAsOf
            ? ` · scores calculated ${formatDate(stats.scoreAsOf)}`
            : ""}{" "}
          · descriptive, not investment advice
        </p>

        <section aria-labelledby="research-title" className="mt-9">
          <HomeSectionHeading
            id="research-title"
            title="Company research"
            href="/discover"
            linkLabel="All research"
            note="Statement-level work on the 500-name research library"
          />
          {research ? (
            <div className="mt-3">
              <ResearchFocus research={research} prices={researchPrices} />
            </div>
          ) : (
            <div className="mt-3 border border-line px-4 py-10 text-center text-[12.5px] text-muted">
              Company research is being rebuilt. Browse the research library in
              the meantime.
            </div>
          )}
        </section>

        <section aria-labelledby="board-title" className="mt-9">
          <HomeSectionHeading
            id="board-title"
            title="Today's board"
            href="/screener"
            linkLabel="Open the screener"
            note="Research names by score, move and one-year return"
          />
          <ResearchBoard rows={board} />
        </section>

        <section aria-labelledby="portfolios-title" className="mt-9">
          <HomeSectionHeading
            id="portfolios-title"
            title="Model portfolios"
            href="/portfolio"
            linkLabel="All portfolios"
            note="Simulated from current constituents"
          />
          <div className="mt-3">
            <HomePortfolioTable portfolios={portfolios} />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-faint">
            Returns are simulated from current constituents at target weights,
            price-only and before fees. They are not live portfolio returns.
          </p>
        </section>

        <section aria-labelledby="screener-title" className="mt-9">
          <HomeSectionHeading
            id="screener-title"
            title="Stock screener"
            href="/screener"
            linkLabel="Screen the market"
            note="3,696 US-listed companies"
          />
          <ScreenerPreview rows={preview} screens={screens} />
        </section>

        <section aria-labelledby="news-title" className="mt-9">
          <HomeSectionHeading
            id="news-title"
            title="Latest research"
            href="/discover"
            linkLabel="Research library"
            note="Updated from filings and market data"
          />
          {highlights.length > 0 ? (
            <LatestResearch items={highlights} />
          ) : (
            <p className="py-6 text-[12px] text-muted">
              Research reports are being rebuilt.
            </p>
          )}
        </section>

        <section aria-labelledby="else-title" className="mt-9">
          <HomeSectionHeading
            id="else-title"
            title="Everything else"
            note="The rest of the desk"
          />
          <div className="mt-3">
            <FeatureLinks />
          </div>
        </section>

        <section aria-labelledby="faq-title" className="mt-9">
          <HomeFaq />
        </section>

        <section className="mt-9 border border-line">
          <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="terminal-label">Research, not tips</p>
              <h2 className="mt-1 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[26px]">
                Know the business before the ticker.
              </h2>
              <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">
                Sourced statements, four-factor scores and model portfolios for
                3,696 US companies. Built for research, not recommendations.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="/screener" className="btn btn-primary">
                Open the screener
              </a>
              <a href="/portfolio" className="btn btn-ghost">
                Explore portfolios
              </a>
            </div>
          </div>
        </section>
      </div>

      <div className="container-page mt-6">
        <Disclaimer variant="inline" />
      </div>
    </>
  );
}
