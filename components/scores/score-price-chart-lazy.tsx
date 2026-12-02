"use client";

import dynamic from "next/dynamic";
import { LineChart } from "lucide-react";
import type { ChartPoint } from "@/lib/company-identity";
import { formatDate } from "@/lib/format-financial";

const ScorePriceChart = dynamic(() => import("./score-price-chart"), {
  ssr: false,
  loading: () => (
    <div className="card-flat overflow-hidden">
      <div className="border-b border-line px-5 py-3">
        <p className="text-[16px] font-semibold text-ink">Share price</p>
        <p className="mt-0.5 text-[11px] text-muted">
          Loading daily price history…
        </p>
      </div>
      <div className="h-[320px] p-4">
        <div className="skeleton h-full w-full rounded-lg" />
      </div>
    </div>
  ),
});

export function ScorePriceChartPanel({
  points,
  ticker,
  currency = "USD",
  asOf,
}: {
  points: ChartPoint[];
  ticker: string;
  currency?: string;
  asOf: string | null;
}) {
  if (points.length < 2) {
    return (
      <section
        aria-labelledby="share-price-empty-heading"
        className="card-flat overflow-hidden"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h2
              id="share-price-empty-heading"
              className="text-[16px] font-semibold tracking-[-0.02em] text-ink"
            >
              Share price
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              {ticker} · daily price history
            </p>
          </div>
          {asOf && (
            <p className="text-[10.5px] text-muted">
              Latest close {formatDate(asOf)}
            </p>
          )}
        </div>
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <span className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-paper-deep text-muted">
            <LineChart aria-hidden="true" className="size-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-ink">
              Historical price data is not available for this security yet.
            </p>
            <p className="mx-auto mt-1 max-w-md text-[11.5px] leading-relaxed text-muted">
              The score evidence remains available, but the market-data feed
              does not currently include a daily history for this listing. No
              prices have been estimated or filled in.
            </p>
          </div>
        </div>
        <p className="border-t border-line px-4 py-2.5 text-[10px] leading-relaxed text-muted sm:px-5">
          Market data may be delayed. This page does not fabricate historical
          prices.
        </p>
      </section>
    );
  }

  return (
    <ScorePriceChart
      points={points}
      ticker={ticker}
      currency={currency}
      asOf={asOf}
    />
  );
}
