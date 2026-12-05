"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Sparkline } from "@/components/charts/sparkline";
import { FactorChips } from "@/components/ui/factor-chips";
import { PriceChange } from "@/components/ui/price-change";
import { StockLogo } from "@/components/stock-logo";
import { WatchlistButton } from "@/components/watchlist/watchlist-button";
import { whyInteresting } from "@/lib/insights";
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import type { RangePricePoint, UniverseEntry } from "@/lib/schemas";

export function StockCard({
  entry,
  prices,
  showWhy = true,
  showWatchlist = true,
}: {
  entry: UniverseEntry;
  prices?: RangePricePoint[];
  showWhy?: boolean;
  showWatchlist?: boolean;
}) {
  const href = `/stocks/${entry.ticker}`;
  const currency = entry.currency ?? "USD";

  return (
    <article className="card group flex h-full flex-col p-3.5 transition-colors hover:border-line-strong">
      <div className="flex items-start gap-2.5">
        <StockLogo ticker={entry.ticker} size={32} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <Link
              prefetch={false}
              href={href}
              className="text-[12.5px] font-semibold text-ink hover:underline"
            >
              {entry.ticker}
            </Link>
            {entry.isResearch && (
              <span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-faint">
                Research
              </span>
            )}
            {entry.archived && (
              <span className="border border-line px-1 py-0.5 text-[10.5px] font-medium text-muted">
                Archived
              </span>
            )}
          </div>
          <Link
            prefetch={false}
            href={href}
            className="mt-0.5 block truncate text-[11.5px] text-muted hover:text-ink"
            title={entry.name}
          >
            {entry.name}
          </Link>
          <p className="mt-0.5 truncate text-[10.5px] text-faint">
            {entry.sector}
          </p>
        </div>
        {showWatchlist && <WatchlistButton ticker={entry.ticker} compact />}
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="tabular text-[19px] font-semibold leading-none tracking-[-0.02em] text-ink">
            {entry.price != null
              ? formatCurrency(entry.price, 2, currency)
              : "N/A"}
          </p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <PriceChange value={entry.changePct} className="text-[11.5px]" />
            <span className="text-[10.5px] text-faint">1D</span>
            <span className="tabular ml-1 text-[11px] text-muted">
              {formatSignedPercent(entry.return1y)} 1Y
            </span>
          </div>
        </div>
        {prices && prices.length > 1 && (
          <Sparkline
            points={prices}
            width={78}
            height={28}
            className="shrink-0"
            positive={entry.return1y != null ? entry.return1y >= 0 : undefined}
          />
        )}
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 border-y border-line py-2">
        <div>
          <dt className="text-[10.5px] uppercase tracking-[0.04em] text-faint">
            Mkt cap
          </dt>
          <dd className="tabular mt-0.5 text-[11.5px] font-semibold text-ink">
            {formatCompactCurrency(entry.marketCap, currency)}
          </dd>
        </div>
        <div>
          <dt className="text-[10.5px] uppercase tracking-[0.04em] text-faint">
            Revenue
          </dt>
          <dd className="tabular mt-0.5 text-[11.5px] font-semibold text-ink">
            {formatCompactCurrency(entry.revenueTtm, currency)}
          </dd>
        </div>
        <div>
          <dt className="text-[10.5px] uppercase tracking-[0.04em] text-faint">
            Op margin
          </dt>
          <dd className="tabular mt-0.5 text-[11.5px] font-semibold text-ink">
            {formatPercent(entry.operatingMargin)}
          </dd>
        </div>
      </dl>

      {showWhy && (
        <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-muted">
          {whyInteresting(entry)}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
        <FactorChips chips={entry.factorChips} limit={2} />
        <Link
          prefetch={false}
          href={href}
          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-ink hover:underline"
        >
          Research
          <ArrowUpRight aria-hidden="true" className="size-3" />
        </Link>
      </div>
    </article>
  );
}
