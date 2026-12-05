"use client";

import { Bookmark } from "lucide-react";
import { useWatchlist } from "@/lib/watchlist";

export function WatchlistNavLink() {
  const { tickers } = useWatchlist();

  return (
    <a
      href="/watchlist"
      aria-label={
        tickers.length
          ? `Open watchlist, ${tickers.length} companies saved`
          : "Open watchlist"
      }
      className="relative inline-flex h-10 shrink-0 items-center gap-1.5 border border-line-strong bg-surface px-2 text-[12px] font-semibold text-ink transition-colors hover:bg-paper-deep md:px-2.5"
    >
      <Bookmark aria-hidden="true" className="size-[15px] stroke-[1.8]" />
      <span className="hidden xl:inline">Watchlist</span>
      {tickers.length > 0 && (
        <span className="tabular inline-flex h-4 min-w-4 items-center justify-center bg-ink px-1 text-[10.5px] font-semibold text-white">
          {tickers.length}
        </span>
      )}
    </a>
  );
}
