import { ArrowRight } from "lucide-react";
import { LazyGrowthChart } from "@/components/charts/lazy-charts";
import { StockLogo } from "@/components/stock-logo";
import { WatchlistToggle } from "./watchlist-toggle";
import { TrackedLink } from "./tracked-link";
import {
  formatMultiple,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import type { HomeFeaturedResearch } from "@/lib/homepage-types";

const FACTORS = [
  ["growth", "Growth"],
  ["quality", "Quality"],
  ["valuation", "Valuation"],
  ["technical", "Technical"],
] as const;

function scoreTone(value: number | null): string {
  if (value == null) return "bg-hairline";
  if (value >= 75) return "bg-positive";
  if (value >= 55) return "bg-chart-1";
  if (value >= 35) return "bg-warning";
  return "bg-danger";
}

export function FeaturedResearch({
  research,
}: {
  research: HomeFeaturedResearch;
}) {
  const { company, scoreRecord } = research;

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[0.82fr_1.18fr]">
      <div className="home-card min-w-0 p-5">
        <div className="flex items-start gap-3">
          <StockLogo ticker={company.ticker} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-[16px] font-semibold leading-tight text-graphite">
                {company.name}
              </h3>
              <WatchlistToggle ticker={company.ticker} />
            </div>
            <p className="mt-0.5 text-[11px] text-steel">
              {company.ticker} / {company.sector}
            </p>
          </div>
          <div className="text-right">
            <p className="tabular text-[20px] font-semibold leading-none text-graphite">
              {scoreRecord.composite == null
                ? "-"
                : Math.round(scoreRecord.composite)}
            </p>
            <p className="mt-0.5 text-[9.5px] text-steel">composite</p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-2 border-t border-hairline pt-4">
          {research.metrics.map((metric) => (
            <div
              key={metric.label}
              className="flex items-baseline justify-between gap-2"
            >
              <dt className="text-[10px] text-steel">{metric.label}</dt>
              <dd className="tabular text-[11px] font-semibold text-graphite">
                {metric.kind === "multiple"
                  ? formatMultiple(metric.value)
                  : formatPercent(metric.value)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 space-y-2.5 border-t border-hairline pt-4">
          {FACTORS.map(([key, label]) => {
            const value = scoreRecord[key];
            return (
              <div key={key}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[10.5px] font-medium text-graphite">
                    {label}
                  </span>
                  <span className="tabular text-[10.5px] font-semibold text-graphite">
                    {value == null ? "N/A" : Math.round(value)}
                  </span>
                </div>
                <div className="home-score-track mt-1">
                  <div
                    className={`home-score-fill ${scoreTone(value)}`}
                    style={{
                      width: `${Math.max(0, Math.min(100, value ?? 0))}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <TrackedLink
          href={company.href}
          event="research_report_opened"
          eventProps={{ ticker: company.ticker, surface: "featured_research" }}
          className="home-button home-button-primary mt-5 w-full"
        >
          Read report
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </TrackedLink>
      </div>

      <div className="min-w-0 overflow-hidden">
        <LazyGrowthChart
          points={research.chartPoints}
          title={research.chartTitle}
          valueLabel="Revenue"
          secondaryLabel="Operating margin"
          height={330}
          currency="USD"
          eager
        />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            ["1Y return", formatSignedPercent(company.return1y)],
            ["Revenue growth", formatPercent(company.revenueGrowth)],
            ["Operating margin", formatPercent(company.operatingMargin)],
          ].map(([label, value]) => (
            <div key={label} className="home-card px-3 py-2.5">
              <p className="text-[9.5px] text-steel">{label}</p>
              <p className="tabular mt-1 text-[12px] font-semibold text-graphite">
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
