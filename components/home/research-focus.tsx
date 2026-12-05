import { ArrowRight } from "lucide-react";
import { RevenueMarginChart } from "@/components/charts/revenue-margin-chart";
import { Sparkline } from "@/components/charts/sparkline";
import { StockLogoStatic } from "@/components/stock-logo-static";
import { WatchlistToggle } from "./watchlist-toggle";
import {
  formatCompactCurrency,
  formatCurrency,
  formatMultiple,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import type { HomeFeaturedResearch } from "@/lib/homepage-types";
import type { RangePricePoint } from "@/lib/schemas";

const FACTORS = [
  ["growth", "Growth"],
  ["quality", "Quality"],
  ["valuation", "Valuation"],
  ["technical", "Technical"],
] as const;

function scoreTone(value: number | null): string {
  if (value == null) return "text-muted";
  if (value >= 65) return "text-positive";
  if (value >= 35) return "text-ink";
  return "text-danger";
}

export function ResearchFocus({
  research,
  prices,
}: {
  research: HomeFeaturedResearch;
  prices: RangePricePoint[];
}) {
  const { company, scoreRecord } = research;
  const up = company.return1d != null && company.return1d >= 0;

  return (
    <div className="grid border border-line bg-surface lg:grid-cols-[290px_minmax(0,1fr)_250px]">
      <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
        <div className="flex items-start gap-2.5">
          <StockLogoStatic ticker={company.ticker} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-1.5">
              <h3 className="min-w-0 truncate text-[16px] font-semibold leading-tight text-ink">
                {company.name}
              </h3>
              <WatchlistToggle ticker={company.ticker} />
            </div>
            <p className="mt-0.5 text-[12.5px] text-muted">
              {company.ticker} · {company.sector}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2">
          <p className="tabular text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink">
            {formatCurrency(company.price)}
          </p>
          <span
            className={`tabular inline-flex items-center px-1.5 py-1 text-[13.5px] font-semibold ${
              company.return1d == null
                ? "bg-paper-deep text-muted"
                : up
                  ? "bg-positive-soft text-positive"
                  : "bg-danger-soft text-danger"
            }`}
          >
            {formatSignedPercent(company.return1d)}
          </span>
        </div>
        <p className="mt-1 text-[12.5px] text-faint">
          Latest close · 1D change
        </p>

        <div className="mt-3 border-t border-line pt-3">
          {prices.length > 1 ? (
            <Sparkline
              points={prices}
              width={250}
              height={58}
              positive={up}
              className="w-full"
            />
          ) : (
            <div className="h-[58px] bg-paper-deep" />
          )}
          <div className="mt-1 flex items-center justify-between text-[12px] text-faint">
            <span>1Y price</span>
            <span className="tabular font-medium text-ink-soft">
              {formatSignedPercent(company.return1y)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex gap-1.5">
          <a
            href={company.href}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1 border border-ink bg-ink px-2 text-[13px] font-semibold text-white hover:bg-[#262626]"
          >
            Read research
            <ArrowRight aria-hidden="true" className="size-3" />
          </a>
          <a
            href={`/stocks/${company.ticker}/scores`}
            className="inline-flex h-8 items-center justify-center border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink hover:bg-paper-deep"
          >
            Scores
          </a>
        </div>
      </div>

      <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
        <div className="flex items-baseline justify-between gap-2">
          <p className="terminal-label">Financial snapshot</p>
          <span className="text-[12px] text-faint">TTM</span>
        </div>
        <dl className="mt-2 grid grid-cols-2 gap-x-5">
          {research.metrics.map((metric, index) => (
            <div
              key={metric.label}
              className={`flex items-baseline justify-between gap-2 py-2 ${
                index < 2 ? "" : "border-t border-line"
              } ${index % 2 === 1 ? "border-l border-line pl-5" : ""}`}
            >
              <dt className="text-[12.5px] text-muted">{metric.label}</dt>
              <dd className="tabular text-[14px] font-semibold text-ink">
                {metric.kind === "multiple"
                  ? formatMultiple(metric.value)
                  : metric.kind === "currency"
                    ? formatCurrency(metric.value, 2)
                    : formatPercent(metric.value)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-3 border-t border-line pt-3">
          <div className="flex items-baseline justify-between gap-2 pb-1">
            <p className="terminal-label">Revenue and operating margin</p>
            <span className="text-[12px] text-faint">Annual</span>
          </div>
          <RevenueMarginChart points={research.chartPoints} />
        </div>
      </div>

      <div className="p-4">
        <p className="terminal-label">Key financials</p>
        <dl className="mt-2 divide-y divide-line">
          {[
            ["Market cap", formatCompactCurrency(company.marketCap)],
            ["Price", formatCurrency(company.price)],
            ["1Y return", formatSignedPercent(company.return1y)],
            ["P/E (TTM)", formatMultiple(company.pe)],
            ["EV/EBITDA", formatMultiple(company.evEbitda)],
            ["Revenue growth", formatPercent(company.revenueGrowth)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-2 py-[7px]"
            >
              <dt className="text-[12.5px] text-muted">{label}</dt>
              <dd className="tabular text-[13.5px] font-semibold text-ink">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 border-t border-line pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="terminal-label">Stockmonk Score</p>
            <p
              className={`tabular text-[28px] font-semibold leading-none ${scoreTone(scoreRecord.composite)}`}
            >
              {scoreRecord.composite == null
                ? "N/A"
                : Math.round(scoreRecord.composite)}
            </p>
          </div>
          <p className="mt-0.5 text-right text-[12px] text-faint">
            {scoreRecord.classification}
          </p>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5">
            {FACTORS.map(([key, label]) => {
              const value = scoreRecord[key];
              return (
                <div
                  key={key}
                  className="flex items-baseline justify-between gap-1"
                >
                  <dt className="text-[12.5px] text-muted">{label}</dt>
                  <dd
                    className={`tabular text-[13px] font-semibold ${scoreTone(value)}`}
                  >
                    {value == null ? "N/A" : Math.round(value)}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
        <p className="mt-3 border-t border-line pt-2 text-[12px] leading-relaxed text-faint">
          Descriptive score, not a rating or price target.
        </p>
      </div>
    </div>
  );
}
