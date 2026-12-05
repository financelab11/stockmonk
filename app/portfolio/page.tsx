import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bookmark, ShieldCheck } from "lucide-react";
import { PortfolioDiscovery } from "@/components/portfolios/portfolio-discovery";
import { getLatestDataDate } from "@/lib/data-date";
import { Disclaimer } from "@/components/ui/disclaimer";
import { JsonLd } from "@/components/seo/json-ld";
import { getPortfolioIndex } from "@/lib/portfolios/data";
import { breadcrumbJsonLd, websiteJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Portfolio - research-backed US equity model portfolios",
  description:
    "Explore 105 US equity model portfolios built from the Stockmonk 3,696-company coverage universe, with transparent methodology, constituents, benchmark comparisons and rules-based rebalancing reviews.",
  alternates: { canonical: "/portfolio" },
  openGraph: {
    title: "Stockmonk Portfolio - invest in strategies, not stock tips",
    description:
      "A curated library of quantitative, thematic, sector and factor model portfolios. Understand every holding and review every proposed change.",
    url: "/portfolio",
  },
};

export default function PortfolioPage() {
  const index = getPortfolioIndex();

  return (
    <>
      <JsonLd
        data={[
          websiteJsonLd(),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Portfolio", path: "/portfolio" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Stockmonk Portfolio",
            description:
              "Research-backed US equity model portfolios built from the Stockmonk coverage universe.",
            url: "https://stockmonk.app/portfolio",
            hasPart: index.portfolios.slice(0, 30).map((portfolio) => ({
              "@type": "WebPage",
              name: portfolio.name,
              url: `https://stockmonk.app/portfolio/${portfolio.slug}`,
            })),
          },
        ]}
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
          <span className="text-ink">Portfolio</span>
        </nav>
        <div className="mt-1 flex flex-col gap-4 sm:mt-2 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="max-w-3xl text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[36px]">
              Strategies, not stock tips.
            </h1>
            <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">
              {index.portfolios.length} model portfolios built from{" "}
              {index.universeSize.toLocaleString("en-US")} scored US companies
              and {index.researchUniverseSize.toLocaleString("en-US")} research
              reports. Every holding, weight and review is visible.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                href="#portfolios"
                className="btn btn-primary h-8 min-h-0 px-3 text-[11.5px]"
              >
                Explore portfolios
                <ArrowRight aria-hidden="true" className="size-3" />
              </a>
              <a
                href="#how-it-works"
                className="btn btn-ghost h-8 min-h-0 px-3 text-[11.5px]"
              >
                How it works
              </a>
              <span className="ml-1 flex items-center gap-1.5 text-[11px] text-faint">
                <ShieldCheck aria-hidden="true" className="size-3" />
                Model portfolios, not personal advice
              </span>
            </div>
          </div>

          <dl className="grid shrink-0 grid-cols-2 border border-line sm:grid-cols-4 lg:w-[420px]">
            {[
              ["Coverage", index.universeSize.toLocaleString("en-US")],
              ["Research", index.researchUniverseSize.toLocaleString("en-US")],
              ["Strategies", index.portfolios.length.toLocaleString("en-US")],
              ["Factors", "G / Q / V / T"],
            ].map(([label, value], position) => (
              <div
                key={label}
                className={`px-3 py-2.5 ${
                  position % 2 === 1 ? "border-l border-line" : ""
                } ${position > 1 ? "border-t border-line sm:border-t-0" : ""} ${
                  position > 0 ? "sm:border-l sm:border-line" : ""
                }`}
              >
                <dt className="text-[10.5px] uppercase tracking-[0.06em] text-faint">
                  {label}
                </dt>
                <dd className="tabular mt-0.5 text-[14px] font-semibold text-ink">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="pt-2">
        <PortfolioDiscovery
          portfolios={index.portfolios}
          asOf={getLatestDataDate()}
        />
      </div>

      <section
        id="how-it-works"
        className="container-page scroll-mt-24 py-8 sm:py-10"
      >
        <div className="max-w-2xl">
          <p className="kicker">How it works</p>
          <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.025em] text-ink sm:text-[26px]">
            Systematic construction, transparent reviews.
          </h2>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Start with real coverage",
              body: "The eligible universe is the existing 3,696-name US screener, not a separate list. Research-covered companies are linked to their full reports.",
            },
            {
              step: "02",
              title: "Rank inside a strategy",
              body: "Each portfolio has its own factor weights, size, sector and quality rules. The engine selects and sizes holdings with stock and sector caps.",
            },
            {
              step: "03",
              title: "Review the evidence",
              body: "Performance is a clearly labelled current-constituent simulation. Rebalancing proposals are explainable candidates, never automatic trades.",
            },
          ].map((item) => (
            <article
              key={item.step}
              className="border border-line bg-surface p-4"
            >
              <span className="tabular text-[11px] font-medium text-faint">
                {item.step}
              </span>
              <h3 className="mt-1.5 text-[14px] font-semibold leading-[1.25] text-ink">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-[1.6] text-muted">
                {item.body}
              </p>
            </article>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border border-line bg-paper-deep px-3.5 py-3">
          <Bookmark aria-hidden="true" className="size-4 text-brand" />
          <p className="mr-auto text-[12px] text-muted">
            Save portfolios to your local-first watchlist. No account required.
          </p>
          <Link
            href="/watchlist"
            prefetch={false}
            className="text-[12px] font-semibold text-brand hover:text-brand-deep"
          >
            Open saved portfolios
          </Link>
        </div>
      </section>

      <div className="container-page pb-8">
        <Disclaimer />
      </div>
    </>
  );
}
