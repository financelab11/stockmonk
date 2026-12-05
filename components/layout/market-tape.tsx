import { Clock } from "lucide-react";
import { formatCurrency, formatSignedPercent } from "@/lib/format";
import { getTapeQuotes } from "@/lib/market-tape";

export function MarketTape() {
  const quotes = getTapeQuotes();

  return (
    <div
      role="region"
      aria-label="Market tape"
      className="h-9 overflow-hidden bg-tape text-white"
    >
      <div className="screw-scroll mx-auto flex h-9 max-w-[1760px] items-center gap-0 overflow-x-auto whitespace-nowrap px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="flex shrink-0 items-center gap-1.5 pr-4 font-mono text-[11px] text-tape-label">
          <Clock aria-hidden="true" className="size-3" />
          <span className="hidden sm:inline">US market · 09:30–16:00 ET</span>
          <span className="sm:hidden">US market</span>
        </span>
        <span aria-hidden="true" className="h-4 w-px shrink-0 bg-white/20" />
        <div className="flex min-w-0 items-center">
          {quotes.map((quote) => {
            const up = quote.change != null && quote.change >= 0;
            return (
              <div
                key={quote.ticker}
                className="flex shrink-0 items-baseline gap-1.5 border-r border-white/15 px-3 last:border-r-0"
                title={`${quote.label}: ${formatCurrency(quote.price)} (${formatSignedPercent(quote.change)})`}
              >
                <span className="font-mono text-[11.5px] font-semibold tracking-[0.02em] text-white">
                  {quote.ticker}
                </span>
                <span className="tabular hidden text-[11.5px] text-white/75 sm:inline">
                  {formatCurrency(quote.price)}
                </span>
                <span
                  className={`tabular text-[11px] font-medium ${
                    quote.change == null
                      ? "text-white/50"
                      : up
                        ? "text-tape-up"
                        : "text-tape-down"
                  }`}
                >
                  {up ? "▲" : quote.change == null ? "" : "▼"}{" "}
                  {formatSignedPercent(quote.change)}
                </span>
              </div>
            );
          })}
        </div>
        <span className="ml-auto hidden shrink-0 pl-4 font-mono text-[11px] text-tape-label xl:block">
          Delayed data · not investment advice
        </span>
      </div>
    </div>
  );
}
