import Link from "next/link";
import type { V2ScoreRecord } from "@/lib/scoring-v2/types";
import {
  factorBand,
  statusFromScore,
  statusStyle,
} from "@/lib/score-presentation";
import { formatDate, formatScore } from "@/lib/format-financial";

const FACTORS = [
  ["growth", "Growth"],
  ["quality", "Quality"],
  ["valuation", "Valuation"],
  ["technical", "Technical"],
] as const;

export function V2Scorecard({
  record,
  showEvidenceLink = true,
}: {
  record: V2ScoreRecord;
  compact?: boolean;
  showEvidenceLink?: boolean;
}) {
  const composite = record.composite;
  const compositeStatus = statusFromScore(composite.score);
  const compositeStyle = statusStyle(compositeStatus);
  const partial = composite.score != null && composite.factors.length < 4;
  const includedKeys = new Set<string>(composite.factors);

  return (
    <section
      aria-label="Stockmonk research scores"
      className="overflow-hidden rounded-lg border border-line bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            Stockmonk Score
          </p>
          <p
            className={`tabular text-[30px] font-semibold leading-none tracking-[-0.03em] ${
              composite.score == null ? "text-muted" : compositeStyle.text
            }`}
          >
            {composite.score == null
              ? "Incomplete"
              : formatScore(composite.score)}
          </p>
          {composite.score != null && (
            <span className="text-[12px] font-medium text-muted">
              {partial
                ? `Partial · ${composite.factors.length}/4`
                : composite.classification}
            </span>
          )}
          <span className="text-[10.5px] text-muted">
            {composite.factors.length} of 4 factors ·{" "}
            {record.asOf ? formatDate(record.asOf) : "latest data"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          {showEvidenceLink && (
            <Link
              href={`/stocks/${record.ticker}/scores`}
              className="text-brand hover:text-brand-deep"
            >
              Score evidence →
            </Link>
          )}
          <Link href="/framework/scores" className="text-muted hover:text-ink">
            Methodology
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-line lg:grid-cols-4 lg:divide-y-0">
        {FACTORS.map(([key, label]) => {
          const component = record.scores[key];
          const status = statusFromScore(component.score);
          const style = statusStyle(status);
          const band = factorBand(component.score);
          const included = includedKeys.has(key);
          return (
            <div
              key={key}
              className="px-4 py-3 sm:px-5"
              title={
                included
                  ? undefined
                  : "Not counted in the Stockmonk Score: factor coverage is below the threshold."
              }
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[12px] font-semibold text-ink">
                  {label}
                </span>
                <span
                  className={`tabular text-[13px] font-semibold ${
                    included ? "text-ink" : "text-muted line-through"
                  }`}
                >
                  {component.score == null
                    ? "N/A"
                    : formatScore(component.score)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-deep">
                  <span
                    className={`block h-full rounded-full ${
                      included ? style.bar : "bg-transparent"
                    }`}
                    style={{
                      width: `${Math.max(0, Math.min(100, component.score ?? 0))}%`,
                    }}
                  />
                </span>
                <span
                  className={`shrink-0 text-[10.5px] font-medium ${
                    included ? style.text : "text-muted"
                  }`}
                >
                  {included ? band : "Not counted"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {partial && (
        <p className="border-t border-line px-4 py-2.5 text-[10.5px] leading-relaxed text-muted sm:px-5">
          Partial composite: factors without enough coverage are struck and
          excluded from the score; weights are renormalised.
        </p>
      )}
      <p className="border-t border-line px-4 py-2 text-[10px] text-muted sm:px-5">
        Descriptive score, not an investment recommendation.
      </p>

      {composite.status === "incomplete" && (
        <p className="border-t border-line px-4 py-2.5 text-[11px] leading-relaxed text-score-weak sm:px-5">
          {composite.reason ??
            "Fewer than two factors have enough data for a composite. Component scores remain visible."}
        </p>
      )}
    </section>
  );
}
