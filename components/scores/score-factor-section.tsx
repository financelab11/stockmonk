import type { ScoreKey, V2ScoreRecord } from "@/lib/scoring-v2/types";
import {
  factorBand,
  statusFromScore,
  statusStyle,
} from "@/lib/score-presentation";
import { formatPercent, formatScore } from "@/lib/format-financial";
import { ScoreStatusChip } from "./score-status-chip";
import { ScoreEvidenceCard } from "./score-evidence-card";
import { ScoreEvidenceTable } from "./score-evidence-table";

export function ScoreFactorSection({
  record,
  factorKey,
  description,
  asOf,
}: {
  record: V2ScoreRecord;
  factorKey: ScoreKey;
  description: string;
  asOf: string | null;
}) {
  const component = record.scores[factorKey];
  const composite = record.composite;
  const included = composite.factors.includes(factorKey);
  const status = statusFromScore(component.score);
  const style = statusStyle(status);
  const band = factorBand(component.score);
  const coverage = formatPercent(component.coverage, { digits: 0 });

  return (
    <section
      id={factorKey}
      aria-labelledby={`${factorKey}-heading`}
      className="scroll-mt-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={`${factorKey}-heading`}
              className="text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink"
            >
              {component.label}
            </h2>
            <span className="rounded-md border border-line bg-paper-deep px-2 py-0.5 text-[10px] font-semibold text-muted">
              {formatPercent(component.weight, { digits: 0 })} base weight
            </span>
            {included ? (
              <span className="rounded-md border border-brand/20 bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand-deep">
                In composite
              </span>
            ) : (
              <span className="rounded-md border border-line bg-paper-deep px-2 py-0.5 text-[10px] font-semibold text-muted">
                Not in composite
              </span>
            )}
          </div>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">
            {description} {component.summary}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p
            className={`tabular text-[28px] font-semibold leading-none ${style.text}`}
          >
            {component.score == null ? "N/A" : formatScore(component.score)}
          </p>
          <div className="mt-1 flex items-center justify-end gap-2">
            <span className={`text-[11px] font-semibold ${style.text}`}>
              {band}
            </span>
            <ScoreStatusChip status={status} />
          </div>
          <p className="mt-1 text-[10px] text-muted">
            {coverage} input coverage
          </p>
        </div>
      </div>

      <div className="mt-2 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {component.evidence.map((item) => (
          <ScoreEvidenceCard
            key={item.id}
            item={item}
            factorLabel={component.label}
            asOf={asOf}
          />
        ))}
      </div>

      <details className="mt-3 rounded-lg border border-line bg-surface px-3 py-2">
        <summary className="cursor-pointer text-[10.5px] font-semibold text-muted hover:text-ink">
          Compact table view · {component.evidence.length} metrics
        </summary>
        <div className="mt-2 overflow-x-auto">
          <ScoreEvidenceTable evidence={component.evidence} />
        </div>
      </details>

      <p className="mt-2 text-[10px] leading-relaxed text-muted">
        Status follows each metric&apos;s own earned points, so lower-is-better
        and peer-relative inputs are already scored in the correct direction.
        Contribution is shown as points earned out of the metric maximum.
      </p>
    </section>
  );
}
