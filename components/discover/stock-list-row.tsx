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

function scoreBar(value: number | null | undefined) {
  if (value == null) return "bg-line-strong";
  if (value >= 65) return "bg-score-good";
  if (value >= 35) return "bg-score-weak";
  return "bg-score-poor";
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
  const returnTone =
    entry.return1y == null
      ? "text-muted"
      : entry.return1y >= 0
        ? "text-positive"
        : "text-danger";
  const composite = v2?.composite.score ?? null;
  const factorsUsed = v2?.composite.factors.length ?? 0;
  const incomplete = composite == null;
  const partial = !incomplete && factorsUsed < 4;
  const mobileScoreLabel = incomplete
    ? "Incomplete"
    : partial
      ? `${factorsUsed}/4`
      : "Score";
  const desktopScoreLabel = incomplete
    ? "Incomplete"
    : partial
      ? `${factorsUsed}/4 factors`
      : "score";
  const scoreTitle = incomplete
    ? (v2?.composite.reason ??
      "Not enough factor coverage for a composite score.")
    : partial
      ? `Partial composite: ${factorsUsed} of 4 factors meet the coverage threshold; weights are renormalised.`
      : undefined;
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
      className="group block border-b border-line py-3.5 transition-colors hover:bg-surface/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand lg:grid lg:h-[70px] lg:grid-cols-[28px_minmax(0,1.55fr)_100px_minmax(180px,1fr)_66px_18px] lg:items-center lg:gap-x-3 xl:grid-cols-[28px_minmax(0,1.6fr)_100px_78px_minmax(220px,1fr)_66px_18px]"
    >
      {/* Mobile: identity, quote, then one compact score band. */}
      <span className="block lg:hidden">
        <span className="flex items-start gap-3">
          <StockLogoStatic ticker={entry.ticker} size={36} />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-1.5">
              <span
                className="truncate text-[14px] font-semibold text-ink group-hover:text-brand"
                title={entry.name}
              >
                {entry.name}
              </span>
              <span className="shrink-0 font-mono text-[9.5px] font-semibold text-muted">
                {entry.ticker}
              </span>
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-muted">
              {entry.sector}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="tabular block text-[14px] font-semibold text-ink">
              {entry.price != null
                ? formatCurrency(entry.price, 2, currency)
                : "N/A"}
            </span>
            <span
              className={`tabular mt-0.5 block text-[11px] font-semibold ${returnTone}`}
            >
              {formatSignedPercent(entry.return1y)}{" "}
              <span className="font-normal text-muted">1Y</span>
            </span>
          </span>
        </span>

        <span className="mt-3 flex items-center gap-3">
          <span className="flex shrink-0 flex-col gap-0.5">
            <span className="flex items-baseline gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                Stockmonk
              </span>
              <span
                className={`tabular text-[17px] font-semibold leading-none ${scoreTone(composite)}`}
                title={scoreTitle}
              >
                {composite == null ? "N/A" : Math.round(composite)}
              </span>
            </span>
            <span className="text-[9.5px] text-muted" title={scoreTitle}>
              {mobileScoreLabel}
            </span>
          </span>
          <span className="grid min-w-0 flex-1 grid-cols-4 gap-2.5">
            {factorScores.map(([label, key, value]) => {
              const included = includedKeys.has(key);
              return (
                <span
                  key={label}
                  className="min-w-0"
                  title={
                    included
                      ? undefined
                      : "Not counted in the Stockmonk Score: factor coverage is below the threshold."
                  }
                >
                  <span className="flex items-baseline justify-between gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {label}
                    </span>
                    <span
                      className={`tabular text-[11px] font-semibold ${
                        included ? scoreTone(value) : "text-muted line-through"
                      }`}
                    >
                      {value == null ? "N/A" : Math.round(value)}
                    </span>
                  </span>
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-paper-deep">
                    <span
                      className={`block h-full rounded-full ${
                        included ? scoreBar(value) : "bg-transparent"
                      }`}
                      style={{
                        width: `${Math.max(0, Math.min(100, value ?? 0))}%`,
                      }}
                    />
                  </span>
                </span>
              );
            })}
          </span>
        </span>
      </span>

      {/* Desktop: ranked research row. */}
      <span className="tabular hidden text-[11px] font-medium text-faint lg:block">
        {String(rank).padStart(2, "0")}
      </span>

      <span className="hidden min-w-0 items-center gap-3 lg:flex">
        <StockLogoStatic ticker={entry.ticker} size={34} />
        <span className="min-w-0">
          <span className="flex items-baseline gap-2">
            <span
              className="truncate text-[14px] font-semibold text-ink group-hover:text-brand"
              title={entry.name}
            >
              {entry.name}
            </span>
            <span className="shrink-0 font-mono text-[10px] font-semibold text-muted">
              {entry.ticker}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-muted">
            {entry.sector}
          </span>
        </span>
      </span>

      <span className="hidden text-left lg:block">
        <span className="tabular block text-[14px] font-semibold text-ink">
          {entry.price != null
            ? formatCurrency(entry.price, 2, currency)
            : "N/A"}
        </span>
        <span
          className={`tabular mt-0.5 block text-[11px] font-semibold ${returnTone}`}
        >
          {formatSignedPercent(entry.return1y)}{" "}
          <span className="font-normal text-muted">1Y</span>
        </span>
      </span>

      <span className="hidden xl:block">
        {prices && prices.length > 1 ? (
          <Sparkline
            points={prices}
            width={72}
            height={26}
            positive={entry.return1y != null ? entry.return1y >= 0 : undefined}
          />
        ) : (
          <span className="text-[10px] text-faint">No history</span>
        )}
      </span>

      <span className="hidden grid-cols-4 gap-3 lg:grid">
        {factorScores.map(([label, key, value]) => {
          const included = includedKeys.has(key);
          return (
            <span
              key={label}
              className="min-w-0"
              title={
                included
                  ? undefined
                  : "Not counted in the Stockmonk Score: factor coverage is below the threshold."
              }
            >
              <span className="flex items-baseline justify-between gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                  {label}
                </span>
                <span
                  className={`tabular text-[11px] font-semibold ${
                    included ? scoreTone(value) : "text-muted line-through"
                  }`}
                >
                  {value == null ? "N/A" : Math.round(value)}
                </span>
              </span>
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-paper-deep">
                <span
                  className={`block h-full rounded-full ${
                    included ? scoreBar(value) : "bg-transparent"
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, value ?? 0))}%`,
                  }}
                />
              </span>
            </span>
          );
        })}
      </span>

      <span className="hidden text-right lg:block">
        <span
          className={`tabular text-[15px] font-semibold ${scoreTone(composite)}`}
          title={scoreTitle}
        >
          {composite == null ? "N/A" : Math.round(composite)}
        </span>
        <span
          className="mt-0.5 block text-[9.5px] uppercase tracking-[0.08em] text-muted"
          title={scoreTitle}
        >
          {desktopScoreLabel}
        </span>
      </span>

      <ArrowUpRight
        aria-hidden="true"
        className="hidden size-4 text-faint transition-colors group-hover:text-brand lg:block"
      />
    </a>
  );
}
