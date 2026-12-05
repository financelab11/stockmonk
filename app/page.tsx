import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { PageViewTracker } from "@/components/home/page-view-tracker";
import { HomeHero } from "@/components/home/hero";
import { HomePortfolioGrid } from "@/components/home/home-portfolios";
import { LatestResearch } from "@/components/home/latest-research";
import { ResearchFocus } from "@/components/home/research-focus";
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
  getResearchHighlights,
} from "@/lib/homepage-data";
import { getTapeQuotes } from "@/lib/market-tape";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Stockmonk | Research beyond the headlines",
  description:
    "In-depth US company research, financial statement analysis, fundamental scores and systematic model portfolios. Built from SEC filings and market data, with the sources shown next to the numbers.",
  alternates: { canonical: "/" },
  keywords: [
    "US stock research",
    "equity research",
    "financial statement analysis",
    "stock screener",
    "factor scores",
    "model portfolios",
    "Stockmonk",
  ],
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_US",
    url: SITE.url,
    title: "Stockmonk | Research beyond the headlines",
    description:
      "Explore in-depth company research, financial statement analysis, fundamental scores and systematic investment strategies — all in one place.",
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
    title: "Stockmonk | Research beyond the headlines",
    description:
      "In-depth US company research, fundamental scores and systematic model portfolios.",
    images: ["/og.png"],
  },
};

export default function HomePage() {
  const stats = getHomepageStatistics();
  const tape = getTapeQuotes();
  const heroCompanies = ["NVDA", "MSFT", "AAPL", "AMZN", "GOOGL", "META"]
    .map((ticker) => tape.find((quote) => quote.ticker === ticker))
    .filter((quote): quote is NonNullable<typeof quote> => quote != null);
  const research = getFeaturedResearch();
  const researchPrices = research
    ? getPrices(research.company.ticker, "1Y").slice(-120)
    : [];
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
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Latest Stockmonk research",
            itemListElement: highlights.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.title,
              url: `${SITE.url}${item.href}`,
            })),
          },
        ]}
      />

      <HomeHero stats={stats} companies={heroCompanies} />

      <div className="container-page">
        <section aria-labelledby="latest-research-title" className="mt-12">
          <HomeSectionHeading
            id="latest-research-title"
            title="Latest research"
            href="/discover"
            linkLabel="View all research"
            note="Updated from filings and market data"
          />
          {highlights.length > 0 ? (
            <LatestResearch items={highlights} />
          ) : (
            <p className="py-6 text-[13.5px] text-muted">
              Research reports are being rebuilt.
            </p>
          )}
        </section>

        <section aria-labelledby="company-research-title" className="mt-12">
          <HomeSectionHeading
            id="company-research-title"
            title="Company research"
            href="/discover"
            linkLabel="All research"
            note={`Featured company${
              research?.company.asOf
                ? ` · market data ${formatDate(research.company.asOf)}`
                : ""
            }`}
          />
          {research ? (
            <div className="mt-4">
              <ResearchFocus research={research} prices={researchPrices} />
            </div>
          ) : (
            <div className="mt-4 border border-line px-4 py-10 text-center text-[14px] text-muted">
              Company research is being rebuilt. Browse the research library in
              the meantime.
            </div>
          )}
        </section>

        <section aria-labelledby="model-portfolios-title" className="mt-12">
          <HomeSectionHeading
            id="model-portfolios-title"
            title="Model portfolios"
            href="/portfolio"
            linkLabel="All portfolios"
            note="Simulated from current constituents"
          />
          <HomePortfolioGrid portfolios={portfolios} />
          <p className="mt-4 text-center text-[12.5px] leading-relaxed text-faint">
            Returns are simulated from current constituents at target weights,
            price-only and before fees. They are not live portfolio returns.
          </p>
        </section>

        <section aria-labelledby="markets-link-title" className="mt-12">
          <a
            href="/markets"
            className="group flex flex-col justify-between gap-4 border-y border-line py-6 transition-colors hover:bg-paper-deep/60 sm:flex-row sm:items-center sm:px-4"
          >
            <div>
              <h2
                id="markets-link-title"
                className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink group-hover:underline sm:text-[26px]"
              >
                The market, in one view.
              </h2>
              <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-muted">
                Sector heatmap, index and sector moves, and today&apos;s
                research board — all on the new Markets page.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-semibold text-ink">
              Open markets
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform group-hover:translate-x-0.5"
              />
            </span>
          </a>
        </section>
      </div>

      <div className="container-page mt-8">
        <Disclaimer variant="inline" />
      </div>
    </>
  );
}
