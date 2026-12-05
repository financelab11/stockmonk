import { ArrowRight } from "lucide-react";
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
  const dailyUp = company.return1d != null && company.return1d >= 0;
  const yearUp = company.return1y != null && company.return1y >= 0;

  return (
    <div className="grid border border-line bg-surface lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[310px_minmax(0,1fr)_260px]">
      <div className="border-b border-line p-5 lg:border-b-0 lg:border-r">
        <div className="flex items-start gap-3">
          <StockLogoStatic ticker={company.ticker} size={42} priority />
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-1.5">
              <h3 className="min-w-0 truncate text-[17px] font-semibold leading-tight tracking-[-0.015em] text-ink">
                {company.name}
              </h3>
              <WatchlistToggle ticker={company.ticker} />
            </div>
            <p className="mt-1 text-[12.5px] text-muted">
              {company.ticker} · {company.sector}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-2">
          <p className="tabular text-[32px] font-semibold leading-none tracking-[-0.03em] text-ink">
            {formatCurrency(company.price)}
          </p>
          <span
            className={`tabular inline-flex items-center px-2 py-1 text-[13.5px] font-semibold ${
              company.return1d == null
                ? "bg-paper-deep text-muted"
                : dailyUp
                  ? "bg-positive-soft text-positive"
                  : "bg-danger-soft text-danger"
            }`}
          >
            {formatSignedPercent(company.return1d)}
          </span>
        </div>
        <p className="mt-1.5 text-[12.5px] text-faint">
          Latest close · 1D change
        </p>

        <div className="mt-4 border-t border-line pt-4">
          {prices.length > 1 ? (
            <Sparkline
              points={prices}
              width={270}
              height={62}
              positive={yearUp}
              className="w-full"
            />
          ) : (
            <div className="h-[62px] bg-paper-deep" />
          )}
          <div className="mt-1.5 flex items-center justify-between text-[12px] text-faint">
            <span>1Y price</span>
            <span
              className={`tabular font-semibold ${yearUp ? "text-positive" : "text-danger"}`}
            >
              {formatSignedPercent(company.return1y)}
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <a
            href={company.href}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 border border-ink bg-ink px-3 text-[13.5px] font-semibold text-white hover:bg-[#262626]"
          >
            Explore company research
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </a>
          <a
            href={`/stocks/${company.ticker}/scores`}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 border border-line-strong bg-surface px-3 text-[13.5px] font-semibold text-ink hover:bg-paper-deep"
          >
            View scores
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </a>
        </div>
      </div>

      <div className="border-b border-line p-5 lg:border-b-0 xl:border-r sm:p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-faint">
          <span>Featured research</span>
          <span aria-hidden="true">·</span>
          <span>Updated daily</span>
        </div>
        <h3 className="mt-2 max-w-2xl text-[24px] font-semibold leading-[1.2] tracking-[-0.025em] text-ink sm:text-[28px]">
          {research.title}
        </h3>
        <p className="mt-3 max-w-3xl text-[14.5px] leading-relaxed text-muted">
          {research.dek}
        </p>

        <dl className="mt-6 grid grid-cols-2 border-t border-line sm:grid-cols-4">
          {[
            ["Revenue growth", formatPercent(company.revenueGrowth), "TTM"],
            ["Operating margin", formatPercent(company.operatingMargin), "TTM"],
            ["P/E", formatMultiple(company.pe), "TTM"],
            ["Market cap", formatCompactCurrency(company.marketCap), "Latest"],
          ].map(([label, value, basis], index) => (
            <div
              key={label}
              className={`py-3 ${index > 0 ? "border-l border-line pl-3" : ""} ${
                index > 1 ? "max-sm:border-t max-sm:border-line" : ""
              } ${index === 2 ? "max-sm:border-l-0 max-sm:pl-0" : ""}`}
            >
              <dd className="tabular text-[17px] font-semibold leading-none text-ink">
                {value}
              </dd>
              <dt className="mt-1 text-[12px] text-faint">
                {label} · {basis}
              </dt>
            </div>
          ))}
        </dl>

        <p className="mt-4 text-[12.5px] leading-relaxed text-faint">
          Statement-level work on the 500-name research library. Every figure
          traces to a filing or the latest market data.
        </p>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[13px] font-semibold text-muted">
            Stockmonk Score
          </p>
          <p
            className={`tabular text-[42px] font-semibold leading-none tracking-[-0.04em] ${scoreTone(scoreRecord.composite)}`}
          >
            {scoreRecord.composite == null
              ? "N/A"
              : Math.round(scoreRecord.composite)}
          </p>
        </div>
        <p className="mt-1 text-right text-[12.5px] text-faint">
          {scoreRecord.classification}
        </p>
        <dl className="mt-4 divide-y divide-line border-y border-line">
          {FACTORS.map(([key, label]) => {
            const value = scoreRecord[key];
            return (
              <div
                key={key}
                className="flex items-baseline justify-between gap-2 py-2"
              >
                <dt className="text-[12.5px] text-muted">{label}</dt>
                <dd
                  className={`tabular text-[13.5px] font-semibold ${scoreTone(value)}`}
                >
                  {value == null ? "N/A" : Math.round(value)}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="mt-3 text-[12px] leading-relaxed text-faint">
          Descriptive score, not a rating or price target.
        </p>
      </div>
    </div>
  );
}
