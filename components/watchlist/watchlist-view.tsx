"use client";

import Link from "next/link";
import { ArrowRight, Bookmark, Trash2 } from "lucide-react";
import { StockCard } from "@/components/cards/stock-card";
import { StockLogo } from "@/components/stock-logo";
import { useWatchlist } from "@/lib/watchlist";
import type { RangePricePoint, UniverseEntry } from "@/lib/schemas";
import { formatPercent } from "@/lib/format";

export type WatchlistItem = {
  entry: UniverseEntry;
  prices?: RangePricePoint[];
};

export function WatchlistView({ items }: { items: WatchlistItem[] }) {
  const { tickers, clear } = useWatchlist();

  if (tickers.length === 0) {
    const suggestions = [...items]
      .filter((item) => item.entry.isResearch)
      .sort(
        (a, b) =>
          (b.entry.marketCap ?? Number.NEGATIVE_INFINITY) -
          (a.entry.marketCap ?? Number.NEGATIVE_INFINITY),
      )
      .slice(0, 3);

    return (
      <div className="rounded-lg border border-line bg-surface">
        <div className="grid gap-6 px-5 py-6 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <span className="flex size-9 items-center justify-center rounded-md bg-brand-soft text-brand">
              <Bookmark aria-hidden="true" className="size-4" />
            </span>
            <h2 className="display mt-3 text-[26px] leading-tight tracking-[-0.025em] text-ink">
              No companies saved yet
            </h2>
            <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-muted">
              Add a company from any research page. Your list stays in this
              browser and works offline.
            </p>
            <Link href="/discover" className="btn btn-primary mt-4">
              Browse research
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
              Start with
            </p>
            <ul className="mt-1 border-t border-line">
              {suggestions.map((item) => (
                <li key={item.entry.ticker}>
                  <Link
                    href={`/stocks/${item.entry.ticker}`}
                    className="flex items-center gap-3 border-b border-line py-2.5 transition-colors hover:bg-paper-deep/60"
                  >
                    <StockLogo
                      ticker={item.entry.ticker}
                      size={28}
                      className="rounded-md border-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-ink">
                        {item.entry.name}
                      </span>
                      <span className="block text-[10px] text-muted">
                        {item.entry.ticker} · {item.entry.sector}
                      </span>
                    </span>
                    <span className="tabular shrink-0 text-[10px] text-muted">
                      Rev growth {formatPercent(item.entry.revenueGrowthTtm)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const selected = items.filter((item) => tickers.includes(item.entry.ticker));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[11px] text-muted">
          {selected.length} {selected.length === 1 ? "company" : "companies"}{" "}
          saved in this browser.
        </p>
        <button
          type="button"
          onClick={clear}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted hover:text-danger"
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
          Clear all
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {selected.map(({ entry, prices }) => (
          <StockCard key={entry.ticker} entry={entry} prices={prices} />
        ))}
      </div>
    </div>
  );
}
