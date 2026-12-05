import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/json-ld";
import { RecentlyViewedTracker } from "@/components/home/recently-viewed-tracker";
import { CompanyIdentityHeader } from "@/components/scores/company-identity-header";
import { ScoreOverview } from "@/components/scores/score-overview";
import { ScorePriceChartPanel } from "@/components/scores/score-price-chart-lazy";
import { ScoreSectionNav } from "@/components/scores/score-section-nav";
import {
  FinancialPerformanceSection,
  GrowthAnalysisSection,
  MomentumSection,
  ValuationSection,
} from "@/components/scores/financial/financial-sections";
import { InvestmentInsights } from "@/components/scores/financial/investment-insights";
import { Disclaimer } from "@/components/ui/disclaimer";
import {
  getCompanyIdentity,
  getCompanyPriceHistory,
} from "@/lib/company-identity";
import {
  getBenchmarkReturns,
  getCompanyFinancials,
} from "@/lib/company-financials";
import { buildInvestmentInsights } from "@/lib/investment-insights";
import { getV2Score } from "@/lib/scores-v2-data";
import { breadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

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
    description: `Financial performance, valuation, momentum and score evidence for ${record.name}.`,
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
  const financials = getCompanyFinancials(record.ticker);
  const benchmark = getBenchmarkReturns();
  const insights = buildInvestmentInsights(record, financials);
  const hasResearch = identity.isResearch;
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
          className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted"
        >
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/discover" className="hover:text-ink">
            Discover
          </Link>
          <span aria-hidden="true">/</span>
          {hasResearch ? (
            <>
              <Link
                href={`/stocks/${record.ticker}`}
                className="hover:text-ink"
              >
                {record.ticker}
              </Link>
              <span aria-hidden="true">/</span>
            </>
          ) : null}
          <span className="text-ink">Score evidence</span>
        </nav>

        <div className="mt-3">
          <CompanyIdentityHeader identity={identity} />
        </div>

        <ScoreSectionNav />

        <div className="mt-5 space-y-6">
          <ScoreOverview record={record} />
          <ScorePriceChartPanel
            points={history}
            ticker={record.ticker}
            currency={identity.currency}
            asOf={identity.asOf ?? record.asOf}
          />
        </div>

        <div className="mt-8 space-y-10">
          <FinancialPerformanceSection financials={financials} />
          <GrowthAnalysisSection financials={financials} />
          <ValuationSection financials={financials} record={record} />
          <MomentumSection
            financials={financials}
            history={history}
            record={record}
            benchmark={benchmark}
          />
          <InvestmentInsights
            strengths={insights.strengths}
            watch={insights.watch}
          />
        </div>

        <div className="mt-10">
          <Disclaimer variant="boxed" />
        </div>
      </div>
    </>
  );
}
