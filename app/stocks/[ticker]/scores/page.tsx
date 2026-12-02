import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/json-ld";
import { RecentlyViewedTracker } from "@/components/home/recently-viewed-tracker";
import { CompanyIdentityHeader } from "@/components/scores/company-identity-header";
import { FactorScoreGrid } from "@/components/scores/factor-score-grid";
import { ScoreFactorSection } from "@/components/scores/score-factor-section";
import { ScorePriceChartPanel } from "@/components/scores/score-price-chart-lazy";
import { ScoreSectionNav } from "@/components/scores/score-section-nav";
import { Disclaimer } from "@/components/ui/disclaimer";
import {
  getCompanyIdentity,
  getCompanyPriceHistory,
} from "@/lib/company-identity";
import { getV2Score } from "@/lib/scores-v2-data";
import type { ScoreKey } from "@/lib/scoring-v2/types";
import { breadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

const ORDER: Array<{
  key: ScoreKey;
  body: string;
}> = [
  {
    key: "growth",
    body: "Revenue and EPS growth, demand quality, surprises, revisions, forward estimates and reinvestment.",
  },
  {
    key: "quality",
    body: "Returns, margins, cash conversion, moat evidence, capital allocation and balance-sheet resilience.",
  },
  {
    key: "valuation",
    body: "Own-history and peer multiples, growth-adjusted multiples, earnings and free-cash-flow yields.",
  },
  {
    key: "technical",
    body: "Market and sector trend, moving averages, relative strength, volume, base/breakout, momentum and entry risk.",
  },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ ticker: string }>;
}): Promise<Metadata> {
  const { ticker } = await params;
  const record = getV2Score(ticker);
  if (!record) return { title: "Score evidence" };
  return {
    title: `${record.name} (${record.ticker}) score evidence`,
    description: `Evidence behind the Stockmonk Growth, Quality, Valuation and Technical scores for ${record.name}.`,
    alternates: { canonical: `/stocks/${record.ticker}/scores` },
  };
}

export default async function ScoreEvidencePage({
  params,
}: {
  params: Promise<{ ticker: string }>;
}) {
  const { ticker } = await params;
  const record = getV2Score(ticker);
  if (!record) notFound();
  const identity = getCompanyIdentity(record.ticker);
  if (!identity) notFound();

  const history = getCompanyPriceHistory(record.ticker);
  const hasResearch = identity.isResearch;
  const asOf = identity.asOf ?? record.asOf;
  const crumbs = hasResearch
    ? [
        { name: "Home", path: "/" },
        { name: "Discover", path: "/discover" },
        { name: record.name, path: `/stocks/${record.ticker}` },
        { name: "Score evidence", path: `/stocks/${record.ticker}/scores` },
      ]
    : [
        { name: "Home", path: "/" },
        { name: "Discover", path: "/discover" },
        { name: "Score evidence", path: `/stocks/${record.ticker}/scores` },
      ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <RecentlyViewedTracker ticker={record.ticker} />

      <div className="container-page max-w-[1180px] py-5 sm:py-7">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted"
        >
          <Link href="/discover" className="hover:text-ink">
            Discover
          </Link>
          <span aria-hidden="true">›</span>
          {hasResearch ? (
            <>
              <Link
                href={`/stocks/${record.ticker}`}
                className="hover:text-ink"
              >
                {record.ticker}
              </Link>
              <span aria-hidden="true">›</span>
            </>
          ) : null}
          <span className="text-ink">Score evidence</span>
        </nav>

        <div className="mt-3">
          <CompanyIdentityHeader identity={identity} />
        </div>

        <div className="mt-3">
          <ScorePriceChartPanel
            points={history}
            ticker={record.ticker}
            currency={identity.currency}
            asOf={asOf}
          />
        </div>

        <ScoreSectionNav />

        <div className="mt-6 space-y-9">
          <section
            id="overview"
            aria-labelledby="overview-heading"
            className="scroll-mt-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="eyebrow">Overview</p>
                <h2
                  id="overview-heading"
                  className="mt-1 text-[22px] font-semibold tracking-[-0.025em] text-ink"
                >
                  How the score is built
                </h2>
              </div>
              <Link
                href="/framework/scores"
                className="text-[10.5px] font-semibold text-brand hover:text-brand-deep"
              >
                Full methodology →
              </Link>
            </div>
            <div className="mt-3">
              <FactorScoreGrid record={record} />
            </div>
            <p className="mt-3 max-w-3xl text-[10.5px] leading-relaxed text-muted">
              Each factor is built from the metric evidence below. A
              metric&apos;s status is derived from the points it earned in the
              scoring engine, not from whether the raw number looks high or low.
              Expand any metric to see its formula, source and reporting period.
            </p>
            {!hasResearch && (
              <p className="mt-3 rounded-lg border border-line bg-paper-deep px-3 py-2.5 text-[11px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">
                  Research coverage coming soon.
                </span>{" "}
                The four-factor score and complete evidence trail are live for
                this company. A ten-section research report is not published
                yet.
              </p>
            )}
          </section>

          {ORDER.map((section) => (
            <ScoreFactorSection
              key={section.key}
              record={record}
              factorKey={section.key}
              description={section.body}
              asOf={asOf}
            />
          ))}
        </div>

        <div className="mt-10">
          <Disclaimer variant="boxed" />
        </div>
      </div>
    </>
  );
}
