import { ArrowUpRight } from "lucide-react";
import { Sparkline } from "@/components/charts/sparkline";
import { formatCurrency, formatDate, formatSignedPercent } from "@/lib/format";
import type { TapeQuote } from "@/lib/market-tape";
import type { SectorMove } from "@/lib/market-summary";
import type { RangePricePoint } from "@/lib/schemas";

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
  quote,
  spyPoints,
  sectors,
  asOf,
}: {
  quote: TapeQuote | null;
  spyPoints: RangePricePoint[];
  sectors: SectorMove[];
  asOf: string | null;
}) {
  const changeTone =
    quote?.change == null
      ? "text-muted"
      : quote.change >= 0
        ? "text-positive"
        : "text-danger";

  return (
    <aside className="flex h-full min-h-0 flex-col border border-line bg-surface">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-line px-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
          Markets today
        </h2>
        <span className="text-[10.5px] text-faint">
          {asOf ? formatDate(asOf) : "Latest"}
        </span>
      </div>

      {quote && (
        <a
          href="/screener?q=SPY"
          className="flex items-center gap-2 border-b border-line px-3 py-2 transition-colors hover:bg-paper-deep"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-semibold text-ink">
              {quote.ticker}
            </span>
            <span className="block truncate text-[11px] text-muted">
              {quote.label}
            </span>
          </span>
          {spyPoints.length > 1 && (
            <Sparkline
              points={spyPoints}
              width={54}
              height={20}
              positive={quote.change != null ? quote.change >= 0 : undefined}
              className="shrink-0"
            />
          )}
          <span className="w-[58px] shrink-0 text-right">
            <span className="tabular block text-[12px] font-semibold text-ink">
              {formatCurrency(quote.price)}
            </span>
            <span
              className={`tabular block text-[11px] font-medium ${changeTone}`}
            >
              {formatSignedPercent(quote.change)}
            </span>
          </span>
        </a>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {sectors.slice(0, 11).map((sector) => (
          <a
            key={sector.sector}
            href={`/screener?q=${encodeURIComponent(sector.sector)}`}
            className="flex h-[34px] items-center gap-2 border-b border-line px-3 last:border-b-0 hover:bg-paper-deep"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-medium text-ink">
                {sector.sector}
              </span>
              <span className="block text-[10.5px] text-faint">
                {sector.count.toLocaleString("en-US")} stocks
              </span>
            </span>
            <MoveBar value={sector.median} />
            <span
              className={`tabular w-[46px] shrink-0 text-right text-[11px] font-semibold ${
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
        ))}
      </div>

      <div className="mt-auto flex shrink-0 items-center justify-between border-t border-line px-3 py-2">
        <span className="text-[10.5px] text-faint">Median 1D move</span>
        <a
          href="/discover/all-stocks"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink hover:underline"
        >
          All companies
          <ArrowUpRight aria-hidden="true" className="size-3" />
        </a>
      </div>
    </aside>
  );
}
