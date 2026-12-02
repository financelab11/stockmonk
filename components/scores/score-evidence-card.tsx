import { ChevronDown } from "lucide-react";
import {
  formatDate,
  formatMetricValue,
  formatPoints,
} from "@/lib/format-financial";
import { statusFromContribution, statusStyle } from "@/lib/score-presentation";
import type { ScoreEvidence } from "@/lib/scoring-v2/types";
import { ScoreStatusChip } from "./score-status-chip";

const GROWTH_LIKE = /(growth|cagr|revision|surprise|acceleration)/i;

function interpretation(
  item: ScoreEvidence,
  status: ReturnType<typeof statusFromContribution>,
  factorLabel: string,
): string {
  if (!item.available || item.points == null) {
    return `Not scored: ${item.reason ?? "the required input is unavailable"}.`;
  }
  const article = /^[aeiou]/i.test(status) ? "An" : "A";
  return `${article} ${status.toLowerCase()} reading for ${
    item.period ?? "the latest reported period"
  }; it contributes ${formatPoints(item.points, item.maxPoints)} points to the ${factorLabel} score.`;
}

export function ScoreEvidenceCard({
  item,
  factorLabel,
  asOf,
}: {
  item: ScoreEvidence;
  factorLabel: string;
  asOf: string | null;
}) {
  const status = item.available
    ? statusFromContribution(item.points, item.maxPoints)
    : "Unavailable";
  const style = statusStyle(status);
  const value = formatMetricValue(item.value, item.unit);
  const growthNote =
    GROWTH_LIKE.test(item.label) ||
    GROWTH_LIKE.test(item.id) ||
    GROWTH_LIKE.test(item.formula);
  const available = item.available && item.points != null;

  return (
    <article
      className={`rounded-xl border p-3.5 ${
        available
          ? "border-line bg-surface"
          : "border-line bg-score-unavailable-soft/70"
      }`}
      aria-label={`${item.label} evidence`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-ink">
          {item.label}
        </h4>
        <ScoreStatusChip status={status} />
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <p
          className={`tabular text-right text-[23px] font-semibold leading-none ${
            available ? "text-ink" : "text-ink-soft"
          }`}
        >
          {value}
        </p>
        <div className="text-right">
          <p className="text-[9.5px] uppercase tracking-[0.05em] text-muted">
            Contribution
          </p>
          <p
            className={`tabular mt-0.5 text-[12px] font-semibold ${
              available ? style.text : "text-muted"
            }`}
          >
            {available
              ? `${formatPoints(item.points, item.maxPoints)} pts`
              : "N/A"}
          </p>
        </div>
      </div>

      <p className="mt-2 text-[10.5px] leading-relaxed text-ink-soft">
        {interpretation(item, status, factorLabel)}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted">
        <span>{item.period ?? "Latest reported period"}</span>
        <span aria-hidden="true" className="text-line-strong">
          /
        </span>
        <span className="truncate">{item.source}</span>
        {asOf && (
          <>
            <span aria-hidden="true" className="text-line-strong">
              /
            </span>
            <span>Updated {formatDate(asOf)}</span>
          </>
        )}
      </div>

      <details className="group mt-3 border-t border-line pt-2">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[10.5px] font-semibold text-muted hover:text-ink">
          Calculation & source
          <ChevronDown
            aria-hidden="true"
            className="size-3.5 transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-muted">
          <p>
            <span className="font-semibold text-ink-soft">Formula:</span>{" "}
            {item.formula}
          </p>
          <p>
            <span className="font-semibold text-ink-soft">Source:</span>{" "}
            {item.source}
          </p>
          <p>
            <span className="font-semibold text-ink-soft">Period:</span>{" "}
            {item.period ?? "Latest reported period"}
          </p>
          {growthNote && (
            <p className="rounded-md border border-line bg-paper-deep px-2 py-1.5">
              Percentage growth can be distorted when the prior-period base is
              negative, zero or unusually small. The reported value is shown
              without adjustment.
            </p>
          )}
          {!item.available && item.reason && (
            <p className="rounded-md border border-line bg-paper-deep px-2 py-1.5">
              {item.reason}
            </p>
          )}
        </div>
      </details>
    </article>
  );
}
