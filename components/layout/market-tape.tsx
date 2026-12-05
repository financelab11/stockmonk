import { Clock } from "lucide-react";
import { formatCurrency, formatSignedPercent } from "@/lib/format";
import { getTapeQuotes } from "@/lib/market-tape";

function TapeGroup({
  quotes,
  hidden = false,
}: {
  quotes: ReturnType<typeof getTapeQuotes>;
  hidden?: boolean;
}) {
  return (
    <div
      className="flex shrink-0 items-center"
      aria-hidden={hidden ? "true" : undefined}
    >
      <span className="flex shrink-0 items-center gap-1.5 border-r border-white/15 px-4 font-mono text-[12.5px] text-tape-label">
        <Clock aria-hidden="true" className="size-3" />
        <span className="hidden sm:inline">US market · 09:30–16:00 ET</span>
        <span className="sm:hidden">US market</span>
      </span>
      {quotes.map((quote) => {
        const up = quote.change != null && quote.change >= 0;
        return (
          <div
            key={quote.ticker}
            className="flex shrink-0 items-baseline gap-2 border-r border-white/15 px-4"
            title={`${quote.label}: ${formatCurrency(quote.price)} (${formatSignedPercent(quote.change)})`}
          >
            <span className="font-mono text-[13px] font-semibold text-white">
              {quote.ticker}
            </span>
            <span className="tabular text-[12.5px] text-white/70">
              {formatCurrency(quote.price)}
            </span>
            <span
              className={`tabular text-[12.5px] font-medium ${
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
      <span className="shrink-0 px-4 font-mono text-[12px] text-tape-label">
        Delayed data · not investment advice
      </span>
    </div>
  );
}

export function MarketTape() {
  const quotes = getTapeQuotes();

  return (
    <div
      role="region"
      aria-label="Market tape"
      className="tape-marquee h-9 bg-tape text-white"
    >
      <div className="tape-track h-9">
        <TapeGroup quotes={quotes} />
        <TapeGroup quotes={quotes} hidden />
      </div>
    </div>
  );
}
