import { ChevronDown } from "lucide-react";
import type { ScoreKey, V2ScoreRecord } from "@/lib/scoring-v2/types";
import {
  factorBand,
  statusFromClassification,
  statusFromScore,
  statusStyle,
} from "@/lib/score-presentation";
import { formatPercent, formatScore } from "@/lib/format-financial";
import { ScoreEvidenceTable } from "./score-evidence-table";
import { ScoreStatusChip } from "./score-status-chip";

const FACTORS: Array<{ key: ScoreKey; label: string }> = [
  { key: "growth", label: "Growth" },
  { key: "quality", label: "Quality" },
  { key: "valuation", label: "Valuation" },
  { key: "technical", label: "Technical" },
];

export function ScoreOverview({ record }: { record: V2ScoreRecord }) {
  const composite = record.composite;
  const compositeStatus = statusFromClassification(composite.classification);
  const compositeStyle = statusStyle(compositeStatus);
  const partial = composite.score != null && composite.factors.length < 4;

  return (
    <section
      id="overview"
      aria-labelledby="score-overview-heading"
      className="scroll-mt-36"
    >
      <div>
        <p className="eyebrow">Stockmonk Score</p>
        <h2
          id="score-overview-heading"
          className="display mt-1 text-[26px] tracking-[-0.025em] text-ink"
        >
          What the evidence says
        </h2>
      </div>

      <div className="mt-3 overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line p-4 sm:p-5">
          <div className="flex items-end gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
                Overall score
              </p>
              <p
                className={`tabular mt-1 text-[40px] font-semibold leading-none tracking-[-0.04em] ${
                  composite.score == null ? "text-muted" : compositeStyle.text
                }`}
              >
                {composite.score == null
                  ? "Incomplete"
                  : formatScore(composite.score)}
              </p>
            </div>
            <div className="pb-1">
              <ScoreStatusChip
                status={partial ? "Unavailable" : compositeStatus}
                label={
                  composite.score == null
                    ? "Incomplete"
                    : partial
                      ? `Partial · ${composite.factors.length}/4`
                      : composite.classification
                }
              />
            </div>
          </div>
          <dl className="grid w-full grid-cols-2 gap-4 text-[11px] sm:w-auto sm:flex sm:gap-6 sm:text-right">
            <div>
              <dt className="text-muted">Factors used</dt>
              <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                {composite.factors.length} of 4
              </dd>
            </div>
            <div>
              <dt
                className="text-muted"
                title="Coverage of the factors included in this composite; excluded factors are not counted."
              >
                Used-factor inputs
              </dt>
              <dd className="tabular mt-0.5 text-[13px] font-semibold text-ink">
                {composite.status === "complete"
                  ? formatPercent(composite.includedCoverage, { digits: 0 })
                  : "N/A"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="divide-y divide-line">
          {FACTORS.map(({ key, label }) => {
            const component = record.scores[key];
            const included = composite.factors.includes(key);
            const status = statusFromScore(component.score);
            const style = statusStyle(status);
            const band = factorBand(component.score);
            return (
              <details key={key} className="group">
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_66px_90px_16px] items-center gap-x-2.5 px-4 py-3.5 hover:bg-paper-deep/50 sm:grid-cols-[minmax(0,1fr)_80px_104px_16px] sm:gap-x-3 sm:px-5">
                  <span className="min-w-0">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 rounded-full ${included ? style.dot : "bg-line-strong"}`}
                      />
                      <span className="truncate text-[14px] font-semibold text-ink sm:text-[15px]">
                        {label}
                      </span>
                      <span className="shrink-0 text-[11.5px] font-medium text-muted">
                        {formatPercent(component.weight, { digits: 0 })}
                      </span>
                      {!included && (
                        <span className="sr-only">
                          Not included in the score.
                        </span>
                      )}
                      {component.status === "provisional" && (
                        <span className="sr-only">Provisional coverage.</span>
                      )}
                    </span>
                    <span className="mt-1.5 flex min-w-0 items-center gap-2">
                      <span className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-line sm:w-48">
                        <span
                          className={`block h-full rounded-full ${included ? style.bar : "bg-line-strong"}`}
                          style={{
                            width: `${Math.max(0, Math.min(100, component.score ?? 0))}%`,
                          }}
                        />
                      </span>
                    </span>
                  </span>
                  <span
                    className={`tabular text-right text-[16px] font-semibold sm:text-[17px] ${
                      included ? "text-ink" : "text-muted line-through"
                    }`}
                  >
                    {component.score == null
                      ? "N/A"
                      : formatScore(component.score)}
                  </span>
                  <span className="flex justify-end">
                    {included ? (
                      <ScoreStatusChip status={status} label={band} />
                    ) : (
                      <span className="text-[10.5px] font-medium text-muted">
                        Not counted
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-muted transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="border-t border-line px-4 py-3 sm:px-5">
                  <p className="mb-2 text-[11.5px] leading-relaxed text-muted">
                    {component.summary}
                  </p>
                  <ScoreEvidenceTable
                    evidence={component.evidence}
                    asOf={record.asOf}
                  />
                </div>
              </details>
            );
          })}
        </div>

        {partial && (
          <p className="border-t border-line px-4 py-2.5 text-[10.5px] leading-relaxed text-muted sm:px-5">
            Partial composite: struck factors did not meet the coverage
            threshold and are excluded; the weights are renormalised.
          </p>
        )}
        <p className="border-t border-line px-4 py-2 text-[10px] text-muted sm:px-5">
          The composite uses unrounded factor inputs; displayed factor scores
          are rounded. Descriptive score, not an investment recommendation.
        </p>

        {composite.status === "incomplete" && (
          <p className="border-t border-line px-4 py-2.5 text-[11.5px] leading-relaxed text-score-weak sm:px-5">
            {composite.reason ??
              "Fewer than two factors have enough data for a composite. Component scores remain visible."}
          </p>
        )}
      </div>
    </section>
  );
}
