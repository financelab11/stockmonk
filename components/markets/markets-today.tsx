import {
  ArrowUpRight,
  Building2,
  Cpu,
  Factory,
  Flame,
  HeartPulse,
  Landmark,
  Layers,
  Radio,
  ShoppingBag,
  ShoppingBasket,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Sparkline } from "@/components/charts/sparkline";
import { formatCurrency, formatDate, formatSignedPercent } from "@/lib/format";
import type { TapeQuote } from "@/lib/market-tape";
import type { SectorMove } from "@/lib/market-summary";
import type { RangePricePoint } from "@/lib/schemas";

const SECTOR_ICONS: Record<string, LucideIcon> = {
  Technology: Cpu,
  "Financial Services": Landmark,
  "Health Care": HeartPulse,
  "Consumer Cyclical": ShoppingBag,
  Industrials: Factory,
  Energy: Flame,
  "Basic Materials": Layers,
  "Communication Services": Radio,
  "Consumer Defensive": ShoppingBasket,
  Utilities: Zap,
  "Real Estate": Building2,
};

function MoveBar({ value }: { value: number | null }) {
  if (value == null) {
    return <span className="block h-[3px] w-11 bg-line" aria-hidden="true" />;
  }
  const width = Math.min(50, (Math.abs(value) / 0.03) * 50);
  return (
    <span
      className="relative block h-[3px] w-11 bg-[#f0f0f0]"
      aria-hidden="true"
    >
      <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#cfcfcf]" />
      <span
        className={
          value >= 0
            ? "absolute inset-y-0 bg-positive"
            : "absolute inset-y-0 bg-danger"
        }
        style={
          value >= 0
            ? { left: "50%", width: `${width}%` }
            : { right: "50%", width: `${width}%` }
        }
      />
    </span>
  );
}

export function MarketsToday({
  quotes,
  pointsByTicker,
  sectors,
  asOf,
}: {
  quotes: TapeQuote[];
  pointsByTicker: Record<string, RangePricePoint[]>;
  sectors: SectorMove[];
  asOf: string | null;
}) {
  return (
    <aside className="flex h-full min-h-0 flex-col border border-line bg-surface">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
        <h2 className="text-[15px] font-semibold text-ink">Markets today</h2>
        <span className="text-[12.5px] text-faint">
          {asOf ? formatDate(asOf) : "Latest"}
        </span>
      </div>

      <div className="border-b border-line">
        {quotes.map((quote) => {
          const up = quote.change != null && quote.change >= 0;
          const points = pointsByTicker[quote.ticker] ?? [];
          return (
            <a
              key={quote.ticker}
              href={`/screener?q=${encodeURIComponent(quote.ticker)}`}
              className="flex items-center gap-3 border-b border-line px-4 py-2.5 transition-colors last:border-b-0 hover:bg-paper-deep"
            >
              <span className="flex size-9 shrink-0 items-center justify-center border border-line bg-paper-deep text-[12px] font-semibold text-ink">
                {quote.ticker.slice(0, 3)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-ink">
                  {quote.ticker}
                </span>
                <span className="block truncate text-[12.5px] text-muted">
                  {quote.label}
                </span>
              </span>
              {points.length > 1 && (
                <Sparkline
                  points={points}
                  width={52}
                  height={20}
                  positive={
                    quote.change != null ? quote.change >= 0 : undefined
                  }
                  className="hidden shrink-0 sm:block"
                />
              )}
              <span className="w-[64px] shrink-0 text-right">
                <span className="tabular block text-[13.5px] font-semibold text-ink">
                  {formatCurrency(quote.price)}
                </span>
                <span
                  className={`tabular block text-[12.5px] font-medium ${
                    quote.change == null
                      ? "text-muted"
                      : up
                        ? "text-positive"
                        : "text-danger"
                  }`}
                >
                  {formatSignedPercent(quote.change)}
                </span>
              </span>
            </a>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {sectors.slice(0, 11).map((sector) => {
          const Icon = SECTOR_ICONS[sector.sector] ?? Layers;
          return (
            <a
              key={sector.sector}
              href={`/screener?q=${encodeURIComponent(sector.sector)}`}
              className="flex items-center gap-2.5 border-b border-line px-4 py-2.5 last:border-b-0 hover:bg-paper-deep"
            >
              <Icon
                aria-hidden="true"
                className="size-4 shrink-0 text-faint"
                strokeWidth={1.7}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium text-ink">
                  {sector.sector}
                </span>
                <span className="block text-[12px] text-faint">
                  {sector.count.toLocaleString("en-US")} stocks
                </span>
              </span>
              <MoveBar value={sector.median} />
              <span
                className={`tabular w-[48px] shrink-0 text-right text-[12.5px] font-semibold ${
                  sector.median == null
                    ? "text-muted"
                    : sector.median >= 0
                      ? "text-positive"
                      : "text-danger"
                }`}
              >
                {formatSignedPercent(sector.median)}
              </span>
            </a>
          );
        })}
      </div>

      <div className="mt-auto flex shrink-0 items-center justify-between border-t border-line px-4 py-3">
        <span className="text-[12.5px] text-faint">Median 1D move</span>
        <a
          href="/discover/all-stocks"
          className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink hover:underline"
        >
          All companies
          <ArrowUpRight aria-hidden="true" className="size-3" />
        </a>
      </div>
    </aside>
  );
}
