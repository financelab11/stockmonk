import { ArrowUpRight, Clock3, Target, ShieldAlert } from "lucide-react";
import { StockLogoStatic } from "@/components/stock-logo-static";
import type { CurrentQuote } from "@/lib/alpha/data";
import type { AlphaRecommendationSummary } from "@/lib/alpha/types";
import {
  formatCurrency,
  formatDate,
  formatMultiple,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";

const FACTOR_ORDER = [
  { key: "growth", label: "Growth" },
  { key: "quality", label: "Quality" },
  { key: "valuation", label: "Valuation" },
  { key: "technical", label: "Technical" },
] as const;

function returnTone(value: number | null): string {
  if (value == null) return "text-muted";
  if (value > 0) return "text-positive";
  if (value < 0) return "text-danger";
  return "text-muted";
}

function outcomeTone(outcome: string): string {
  if (outcome === "WIN") return "chip-positive";
  if (outcome === "LOSS") return "chip-danger";
  if (outcome === "BREAKEVEN") return "chip-caution";
  return "chip-info";
}

export function AlphaFactorPills({
  rec,
}: {
  rec: AlphaRecommendationSummary;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {FACTOR_ORDER.map((factor) => {
        const item = rec.factors[factor.key];
        return (
          <span
            key={factor.key}
            className={`inline-flex items-baseline gap-1.5 border px-2 py-1 text-[12px] ${
              item.included
                ? "border-line bg-surface text-ink-soft"
                : "border-line bg-paper-deep text-faint"
            }`}
            title={
              item.included
                ? `${factor.label} included in the composite`
                : `${factor.label} excluded by the existing coverage rule`
            }
          >
            <span className="font-medium">{factor.label}</span>
            <span className="tabular font-semibold text-ink">
              {item.score == null ? "—" : item.score.toFixed(1)}
            </span>
            {!item.included && (
              <span className="text-[10.5px] uppercase tracking-wide">prov.</span>
            )}
          </span>
        );
      })}
    </div>
  );
}

function PriceCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="min-w-0 border-t border-line pt-2">
      <p className="text-[11.5px] font-medium text-faint">{label}</p>
      <p className={`tabular mt-0.5 text-[16px] font-semibold ${tone ?? "text-ink"}`}>
        {value}
      </p>
    </div>
  );
}

export function LiveRecommendationCard({
  rec,
  quote,
}: {
  rec: AlphaRecommendationSummary;
  quote: CurrentQuote;
}) {
  const current = quote.price ?? rec.entryPrice;
  const currentReturn = current / rec.entryPrice - 1;
  const currentDate = quote.asOf ?? rec.recommendationDate;
  const daysSince = Math.max(
    0,
    Math.round(
      (Date.parse(`${currentDate}T00:00:00Z`) -
        Date.parse(`${rec.recommendationDate}T00:00:00Z`)) /
        86_400_000,
    ),
  );
  return (
    <article className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <StockLogoStatic ticker={rec.ticker} size={40} initials={rec.ticker.slice(0, 2)} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <a href={rec.reportPath} className="truncate text-[17px] font-semibold text-ink hover:underline">
                {rec.name}
              </a>
              <span className="text-[13px] font-semibold text-muted">{rec.ticker}</span>
              <span className="border border-line px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                {rec.exchange ?? "US"}
              </span>
            </div>
            <p className="mt-0.5 text-[12.5px] text-faint">
              {rec.sector} · Recommended {formatDate(rec.recommendationDate)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 bg-positive px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-white" />
            </span>
            Active
          </span>
          <span className="chip chip-info">
            {rec.track === "paper" ? "Paper" : "Reconstructed · not originally published"}
          </span>
        </div>
      </div>

      <div className="grid gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <PriceCell label="Entry" value={formatCurrency(rec.entryPrice, 2)} />
            <PriceCell
              label={`Current · ${formatDate(currentDate)}`}
              value={formatCurrency(current, 2)}
            />
            <PriceCell label="Target" value={formatCurrency(rec.targetPrice, 2)} tone="text-positive" />
            <PriceCell label="Stop" value={formatCurrency(rec.stopLoss, 2)} tone="text-danger" />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 aria-hidden="true" className="size-3.5" />
              {daysSince} days since recommendation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Target aria-hidden="true" className="size-3.5" />
              Up to {rec.maxHoldingDays} days
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert aria-hidden="true" className="size-3.5" />
              Risk/reward {formatMultiple(rec.riskReward)}
            </span>
            <span>
              Rank {rec.selectionRank}/{rec.eligibleCount} · Composite{" "}
              {rec.composite?.toFixed(1) ?? "N/A"}
            </span>
          </div>
          <div className="mt-3">
            <AlphaFactorPills rec={rec} />
          </div>
        </div>

        <div className="border border-line bg-paper-deep p-3.5">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-faint">
            Return since recommendation
          </p>
          <p className={`tabular mt-1 text-[32px] font-semibold leading-none ${returnTone(currentReturn)}`}>
            {formatSignedPercent(currentReturn)}
          </p>
          <p className="mt-1 text-[12px] text-muted">
            Entry {formatCurrency(rec.entryPrice, 2)} → current{" "}
            {formatCurrency(current, 2)}
          </p>
          <div className="mt-3 border-t border-line pt-2 text-[12px] text-muted">
            <p>
              Model target {formatPercent(rec.targetPct)} · stop{" "}
              {formatPercent(-rec.stopPct)}
            </p>
            <p className="mt-1">
              ATR at entry {formatPercent(rec.atrPct)}. Marked to market; costs are
              applied when a position closes.
            </p>
            {rec.cumulativeSplitFactor !== 1 && (
              <p className="mt-1 text-faint">
                Entry shown split-adjusted from the original traded price of{" "}
                {formatCurrency(rec.rawEntryPrice, 2)} (factor{" "}
                {rec.cumulativeSplitFactor.toFixed(4)}).
              </p>
            )}
          </div>
          <a
            href={rec.reportPath}
            className="mt-3 flex items-center justify-between border-t border-line pt-2 text-[13px] font-semibold text-ink hover:text-coral-deep"
          >
            Read the Alpha report
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function HistoricalRecommendationCard({
  rec,
}: {
  rec: AlphaRecommendationSummary;
}) {
  return (
    <article className="card px-4 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <StockLogoStatic ticker={rec.ticker} size={34} initials={rec.ticker.slice(0, 2)} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <a href={rec.reportPath} className="truncate text-[15.5px] font-semibold text-ink hover:underline">
                {rec.name}
              </a>
              <span className="text-[12px] font-semibold text-muted">{rec.ticker}</span>
            </div>
            <p className="mt-0.5 text-[12px] text-faint">
              {formatDate(rec.recommendationDate)} · {rec.sector}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`chip ${outcomeTone(rec.outcome)}`}>{rec.outcome}</span>
          <span className={rec.track === "paper" ? "chip chip-info" : "chip chip-caution"}>
            {rec.track === "paper" ? "Paper" : "Reconstructed · not originally published"}
          </span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 sm:grid-cols-4 lg:grid-cols-7">
        <div>
          <p className="text-[11px] text-faint">Entry</p>
          <p className="tabular text-[13.5px] font-semibold text-ink">{formatCurrency(rec.entryPrice, 2)}</p>
          {rec.cumulativeSplitFactor !== 1 && (
            <p className="text-[10.5px] text-faint">
              orig. {formatCurrency(rec.rawEntryPrice, 2)}
            </p>
          )}
        </div>
        <div>
          <p className="text-[11px] text-faint">Target</p>
          <p className="tabular text-[13.5px] font-semibold text-ink">{formatCurrency(rec.targetPrice, 2)}</p>
        </div>
        <div>
          <p className="text-[11px] text-faint">Stop</p>
          <p className="tabular text-[13.5px] font-semibold text-ink">{formatCurrency(rec.stopLoss, 2)}</p>
        </div>
        <div>
          <p className="text-[11px] text-faint">Exit</p>
          <p className="tabular text-[13.5px] font-semibold text-ink">{formatCurrency(rec.exitPrice, 2)}</p>
          <p className="text-[10.5px] text-faint">{rec.exitDate ? formatDate(rec.exitDate) : "—"}</p>
        </div>
        <div>
          <p className="text-[11px] text-faint">Holding</p>
          <p className="tabular text-[13.5px] font-semibold text-ink">{rec.holdingDays ?? "—"}d</p>
        </div>
        <div>
          <p className="text-[11px] text-faint">Net return</p>
          <p className={`tabular text-[13.5px] font-semibold ${returnTone(rec.netReturn)}`}>
            {formatSignedPercent(rec.netReturn)}
          </p>
          <p className="text-[10.5px] text-faint">Gross {formatSignedPercent(rec.grossReturn)}</p>
        </div>
        <div>
          <p className="text-[11px] text-faint">Annualised</p>
          <p className={`tabular text-[13.5px] font-semibold ${returnTone(rec.annualizedReturn)}`}>
            {formatSignedPercent(rec.annualizedReturn)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <AlphaFactorPills rec={rec} />
        <div className="flex items-center gap-3 text-[12px] text-muted">
          <span>Composite {rec.composite?.toFixed(1) ?? "N/A"}</span>
          <span>R/R {formatMultiple(rec.riskReward)}</span>
          <a href={rec.reportPath} className="inline-flex items-center gap-1 font-semibold text-ink hover:text-coral-deep">
            Report
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
