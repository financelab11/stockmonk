import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { ScoreKey, V2ScoreRecord } from "@/lib/scoring-v2/types";
import { COVERAGE_THRESHOLD } from "@/lib/scoring-v2/util";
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
  const factorsUsed = composite.factors
    .map((key) => record.scores[key].label)
    .join(" · ");
  const qualifying = FACTORS.filter(({ key }) => {
    const component = record.scores[key];
    return component.score != null && component.coverage >= COVERAGE_THRESHOLD;
  }).length;

  return (
    <section
      id="overview"
      aria-labelledby="score-overview-heading"
      className="scroll-mt-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Investment score</p>
          <h2
            id="score-overview-heading"
            className="mt-1 text-[22px] font-semibold tracking-[-0.025em] text-ink"
          >
            What the evidence says
          </h2>
        </div>
        <p className="max-w-md text-left text-[10.5px] leading-relaxed text-muted sm:text-right">
          Descriptive scores, not a rating or price target. Open a factor to
          inspect the underlying evidence.
        </p>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-4 sm:p-5">
          <div className="flex items-end gap-3">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
                Composite
              </p>
              <p
                className={`tabular mt-1 text-[38px] font-semibold leading-none tracking-[-0.04em] ${
                  composite.score == null ? "text-muted" : compositeStyle.text
                }`}
              >
                {composite.score == null
                  ? "Incomplete"
                  : formatScore(composite.score)}
              </p>
            </div>
            <div className="pb-0.5">
              <ScoreStatusChip
                status={compositeStatus}
                label={
                  composite.score == null
                    ? "Incomplete"
                    : composite.classification
                }
              />
            </div>
          </div>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-[10.5px]">
            <div>
              <dt className="text-muted">Factors used</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {composite.factors.length} of 4
              </dd>
            </div>
            <div>
              <dt className="text-muted">Coverage</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink">
                {composite.status === "complete"
                  ? formatPercent(composite.includedCoverage, { digits: 0 })
                  : "N/A"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="px-4 pb-1 pt-3 text-[10.5px] leading-relaxed text-ink-soft sm:px-5">
          {factorsUsed
            ? `Composite uses ${factorsUsed}.`
            : qualifying > 0
              ? `${qualifying} of 4 factors clear the ${formatPercent(
                  COVERAGE_THRESHOLD,
                  { digits: 0 },
                )} coverage minimum; at least two are required.`
              : "No factor clears the coverage minimum."}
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
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 hover:bg-paper-deep/50 sm:px-5">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${included ? style.dot : "bg-line-strong"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[13px] font-semibold text-ink">
                        {label}
                      </span>
                      <span className="text-[10px] text-muted">
                        {formatPercent(component.weight, { digits: 0 })} base
                      </span>
                      {!included && (
                        <span className="rounded border border-line bg-paper-deep px-1.5 py-0.5 text-[9px] font-semibold text-muted">
                          Not in composite
                        </span>
                      )}
                      {component.status === "provisional" && (
                        <span className="text-[9px] font-semibold text-score-weak">
                          Provisional
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className="h-1 w-24 overflow-hidden rounded-full bg-line sm:w-20">
                        <span
                          className={`block h-full rounded-full ${included ? style.bar : "bg-line-strong"}`}
                          style={{
                            width: `${Math.max(0, Math.min(100, component.score ?? 0))}%`,
                          }}
                        />
                      </span>
                      <span
                        className={`hidden text-[10px] font-semibold sm:inline ${style.text}`}
                      >
                        {band}
                      </span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="tabular text-[17px] font-semibold text-ink">
                      {component.score == null
                        ? "N/A"
                        : formatScore(component.score)}
                    </span>
                    <ScoreStatusChip status={status} />
                    <ChevronDown
                      aria-hidden="true"
                      className="size-4 text-muted transition-transform group-open:rotate-180"
                    />
                  </span>
                </summary>
                <div className="border-t border-line px-4 py-3 sm:px-5">
                  <p className="mb-2 text-[10.5px] leading-relaxed text-muted">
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

        {composite.status === "incomplete" && (
          <p className="border-t border-line px-4 py-2.5 text-[10.5px] leading-relaxed text-score-weak sm:px-5">
            {composite.reason ??
              "Fewer than two factors have enough data for a composite. Component scores remain visible."}
          </p>
        )}
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-muted">
        Methodology {composite.methodologyVersion}. Factor bands: 80–100 Very
        High · 65–79 High · 50–64 Average · 35–49 Low · 0–34 Very Low. Composite
        weights renormalise across included factors.{" "}
        <Link
          href="/framework/scores"
          className="font-semibold text-brand hover:text-brand-deep"
        >
          Full methodology →
        </Link>
      </p>
    </section>
  );
}
