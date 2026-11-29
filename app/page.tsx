import type { Metadata } from "next";
import { ArrowRight, Search } from "lucide-react";
import { FeaturedResearch } from "@/components/home/featured-research";
import { FinalCta } from "@/components/home/final-cta";
import { HeroPreview } from "@/components/home/hero-preview";
import { PageViewTracker } from "@/components/home/page-view-tracker";
import { PortfolioShowcase } from "@/components/home/portfolio-showcase";
import { QuickScreens } from "@/components/home/quick-screens";
import { HomeSectionHeading } from "@/components/home/section-heading";
import { TrackedLink } from "@/components/home/tracked-link";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import {
  getFeaturedPortfolios,
  getFeaturedResearch,
  getHeroCompanies,
  getHomepageStatistics,
  getQuickScreens,
} from "@/lib/homepage-data";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";

export const revalidate = false;

export const metadata: Metadata = {
  title: "StockMonk | US Stock Research, Stock Screener & Model Portfolios",
  description:
    "Discover and analyse US-listed companies with StockMonk. Explore fundamental research, quantitative stock screening, factor-based rankings and systematic investment portfolios.",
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
    title: "StockMonk | US Stock Research, Stock Screener & Model Portfolios",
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
    title: "StockMonk | US Stock Research, Stock Screener & Model Portfolios",
    description:
      "Discover US companies, analyse fundamentals with four-factor scores and explore systematic model portfolios.",
    images: ["/og.png"],
  },
};

export default function HomePage() {
  const stats = getHomepageStatistics();
  const heroCompanies = getHeroCompanies();
  const portfolios = getFeaturedPortfolios();
  const research = getFeaturedResearch();
  const screens = getQuickScreens();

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

      <section className="border-b border-hairline bg-canvas">
        <div className="container-page grid gap-8 py-9 sm:py-11 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:py-12">
          <div>
            <h1 className="max-w-[620px] text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] text-graphite sm:text-[40px] lg:text-[44px]">
              Your next investment idea starts here.
            </h1>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <TrackedLink
                href="/portfolio"
                event="hero_primary_cta_clicked"
                className="home-button home-button-primary"
              >
                Explore portfolios
                <ArrowRight aria-hidden="true" className="size-4" />
              </TrackedLink>
              <TrackedLink
                href="/discover"
                event="hero_secondary_cta_clicked"
                className="home-button home-button-secondary"
              >
                Discover stocks
              </TrackedLink>
            </div>

            <dl className="mt-8 grid max-w-[560px] grid-cols-3 divide-x divide-hairline border-y border-hairline">
              {[
                ["US companies", stats.companies.toLocaleString("en-US")],
                ["Research reports", stats.reports.toLocaleString("en-US")],
                ["Model strategies", stats.portfolios.toLocaleString("en-US")],
              ].map(([label, value]) => (
                <div key={label} className="px-3 py-3 first:pl-0 last:pr-0">
                  <dd className="tabular text-[22px] font-semibold leading-none tracking-[-0.025em] text-graphite">
                    {value}
                  </dd>
                  <dt className="mt-1 text-[10px] text-steel">{label}</dt>
                </div>
              ))}
            </dl>

            <p className="mt-3 text-[10px] leading-relaxed text-steel">
              Market data{" "}
              {stats.asOf ? formatDate(stats.asOf) : "refreshed daily"}
              {stats.scoreAsOf
                ? ` / scores ${formatDate(stats.scoreAsOf)}`
                : ""}
            </p>
          </div>

          <div className="min-w-0">
            <HeroPreview companies={heroCompanies} />
            <p className="mt-2 text-[9.5px] leading-relaxed text-steel">
              Scores are descriptive, not recommendations.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="portfolios-title"
        className="container-page border-b border-hairline py-9 sm:py-11"
      >
        <HomeSectionHeading
          id="portfolios-title"
          title="Model portfolios"
          href="/portfolio"
          linkLabel="All portfolios"
        />
        <div className="mt-4">
          <PortfolioShowcase portfolios={portfolios} stats={stats} />
        </div>
      </section>

      <section
        aria-labelledby="research-title"
        className="container-page border-b border-hairline py-9 sm:py-11"
      >
        <HomeSectionHeading
          id="research-title"
          title="Company research"
          href="/discover"
          linkLabel="All research"
        />
        <div className="mt-4">
          {research ? (
            <FeaturedResearch research={research} />
          ) : (
            <div className="home-card px-4 py-10 text-center text-[12px] text-steel">
              Company research is being rebuilt. Browse the research library in
              the meantime.
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="screener-title"
        className="container-page border-b border-hairline py-9 sm:py-11"
      >
        <HomeSectionHeading
          id="screener-title"
          title="Stock screener"
          href="/screener"
          linkLabel="Open screener"
        />

        <form
          action="/screener"
          method="get"
          role="search"
          className="mt-4 flex max-w-2xl items-center gap-2 rounded-lg border border-hairline bg-surface p-1.5"
        >
          <Search
            aria-hidden="true"
            className="ml-2 size-4 shrink-0 text-steel"
          />
          <label htmlFor="home-screener-search" className="sr-only">
            Search the US equity screener
          </label>
          <input
            id="home-screener-search"
            name="q"
            placeholder="Search a ticker, company or sector"
            className="h-9 min-w-0 flex-1 bg-transparent text-[12px] text-graphite outline-none placeholder:text-steel"
          />
          <button
            type="submit"
            className="home-button home-button-primary h-9 min-h-0 px-3"
          >
            Search
          </button>
        </form>

        <div className="mt-4">
          <QuickScreens screens={screens} />
        </div>
      </section>

      <section className="container-page py-9 sm:py-11">
        <FinalCta />
      </section>
    </>
  );
}
