import { ArrowUpRight } from "lucide-react";
import { Sparkline } from "@/components/charts/sparkline";
import { StockLogoStatic } from "@/components/stock-logo-static";
import { getV2Score } from "@/lib/scores-v2-data";
import { formatCurrency, formatSignedPercent } from "@/lib/format";
import type { RangePricePoint, UniverseEntry } from "@/lib/schemas";

function scoreTone(value: number | null | undefined) {
  if (value == null) return "text-muted";
  if (value >= 80) return "text-score-strong";
  if (value >= 65) return "text-score-good";
  if (value >= 50) return "text-score-average";
  if (value >= 35) return "text-score-weak";
  return "text-score-poor";
}

export function StockListRow({
  entry,
  prices,
  rank,
}: {
  entry: UniverseEntry;
  prices?: RangePricePoint[];
  rank: number;
}) {
  const v2 = getV2Score(entry.ticker);
  const currency = entry.currency ?? "USD";
  const href = entry.isResearch
    ? `/stocks/${entry.ticker}`
    : `/stocks/${entry.ticker}/scores`;
  const dayTone =
    entry.changePct == null
      ? "text-muted"
      : entry.changePct >= 0
        ? "text-positive"
        : "text-danger";
  const returnTone =
    entry.return1y == null
      ? "text-muted"
      : entry.return1y >= 0
        ? "text-positive"
        : "text-danger";
  const composite = v2?.composite.score ?? null;
  const factorsUsed = v2?.composite.factors.length ?? 0;
  const incomplete = composite == null;
  const includedKeys = new Set<string>(v2?.composite.factors ?? []);
  const factorScores = [
    ["G", "growth", v2?.scores.growth.score],
    ["Q", "quality", v2?.scores.quality.score],
    ["V", "valuation", v2?.scores.valuation.score],
    ["T", "technical", v2?.scores.technical.score],
  ] as Array<[string, string, number | null | undefined]>;

  return (
    <a
      href={href}
      data-stock-row
      data-return1y={entry.return1y ?? ""}
      data-score={composite ?? ""}
      className="group block border-b border-line py-3 transition-colors hover:bg-paper-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink lg:grid lg:h-[52px] lg:grid-cols-[26px_minmax(0,1fr)_92px_68px_176px_54px_14px] lg:items-center lg:gap-x-3 lg:py-0 xl:grid-cols-[26px_minmax(0,1.25fr)_96px_70px_84px_176px_54px_14px]"
    >
      <span className="hidden tabular text-[11px] text-faint lg:block">
        {String(rank).padStart(2, "0")}
      </span>

      <span className="hidden min-w-0 items-center gap-2.5 lg:flex">
        <StockLogoStatic ticker={entry.ticker} size={26} />
        <span className="min-w-0">
          <span className="flex items-baseline gap-2">
            <span className="w-[52px] shrink-0 truncate text-[12px] font-semibold text-ink group-hover:underline">
              {entry.ticker}
            </span>
            <span
              className="min-w-0 truncate text-[12px] text-muted"
              title={entry.name}
            >
              {entry.name}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-[10.5px] text-faint">
            {entry.sector}
          </span>
        </span>
      </span>

      <span className="hidden text-right lg:block">
        <span className="tabular block text-[12px] font-medium text-ink">
          {entry.price != null
            ? formatCurrency(entry.price, 2, currency)
            : "N/A"}
        </span>
        <span className={`tabular block text-[11px] font-semibold ${dayTone}`}>
          {formatSignedPercent(entry.changePct)} 1D
        </span>
      </span>

      <span
        className={`tabular hidden text-right text-[11.5px] font-medium lg:block ${returnTone}`}
      >
        {formatSignedPercent(entry.return1y)}
      </span>

      <span className="hidden xl:block">
        {prices && prices.length > 1 ? (
          <Sparkline
            points={prices}
            width={72}
            height={22}
            positive={entry.return1y != null ? entry.return1y >= 0 : undefined}
          />
        ) : (
          <span className="text-[10.5px] text-faint">No history</span>
        )}
      </span>

      <span className="hidden grid-cols-4 gap-1 lg:grid">
        {factorScores.map(([label, key, value]) => {
          const included = includedKeys.has(key);
          return (
            <span
              key={label}
              className="min-w-0 text-right"
              title={
                included
                  ? `${key} score`
                  : "Not counted in the Stockmonk Score: factor coverage is below the threshold."
              }
            >
              <span
                className={`tabular block text-[12px] font-medium ${
                  included ? scoreTone(value) : "text-muted line-through"
                }`}
              >
                {value == null ? "–" : Math.round(value)}
              </span>
            </span>
          );
        })}
      </span>

      <span className="hidden text-right lg:block">
        <span
          className={`tabular text-[13.5px] font-semibold ${scoreTone(composite)}`}
          title={
            incomplete
              ? (v2?.composite.reason ??
                "Not enough factor coverage for a composite score.")
              : factorsUsed < 4
                ? `Partial composite: ${factorsUsed} of 4 factors meet the coverage threshold.`
                : undefined
          }
        >
          {composite == null ? "N/A" : Math.round(composite)}
        </span>
        {factorsUsed > 0 && factorsUsed < 4 && (
          <span className="ml-0.5 text-[10.5px] text-faint">*</span>
        )}
      </span>

      <ArrowUpRight
        aria-hidden="true"
        className="hidden size-3 text-faint group-hover:text-ink lg:block"
      />

      {/* Mobile */}
      <span className="block lg:hidden">
        <span className="flex items-start gap-2.5">
          <StockLogoStatic ticker={entry.ticker} size={32} />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-1.5">
              <span className="shrink-0 text-[13px] font-semibold text-ink">
                {entry.ticker}
              </span>
              <span
                className="truncate text-[12px] text-muted"
                title={entry.name}
              >
                {entry.name}
              </span>
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-faint">
              {entry.sector}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="tabular block text-[12px] font-medium text-ink">
              {entry.price != null
                ? formatCurrency(entry.price, 2, currency)
                : "N/A"}
            </span>
            <span
              className={`tabular mt-0.5 block text-[11px] font-semibold ${dayTone}`}
            >
              {formatSignedPercent(entry.changePct)}{" "}
              <span className="font-normal text-muted">1D</span>
            </span>
          </span>
        </span>

        <span className="mt-2 flex items-end gap-4 pl-[42px]">
          <span className="shrink-0">
            <span className="block text-[10.5px] uppercase tracking-[0.06em] text-faint">
              Score
            </span>
            <span
              className={`tabular mt-0.5 block text-[14px] font-semibold ${scoreTone(composite)}`}
            >
              {composite == null ? "N/A" : Math.round(composite)}
            </span>
          </span>
          <span className="grid flex-1 grid-cols-4 gap-2 border-l border-line pl-4">
            {factorScores.map(([label, key, value]) => {
              const included = includedKeys.has(key);
              return (
                <span key={label} className="min-w-0">
                  <span className="block text-[10.5px] uppercase tracking-[0.04em] text-faint">
                    {label}
                  </span>
                  <span
                    className={`tabular mt-0.5 block text-[12px] font-semibold ${
                      included ? scoreTone(value) : "text-muted line-through"
                    }`}
                  >
                    {value == null ? "–" : Math.round(value)}
                  </span>
                </span>
              );
            })}
          </span>
        </span>
      </span>
    </a>
  );
}
