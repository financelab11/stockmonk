import type { ScoreKey, V2ScoreRecord } from "@/lib/scoring-v2/types";
import { COVERAGE_THRESHOLD } from "@/lib/scoring-v2/util";
import {
  factorBand,
  statusFromScore,
  statusStyle,
} from "@/lib/score-presentation";
import { formatPercent, formatScore } from "@/lib/format-financial";
import { ScoreStatusChip } from "./score-status-chip";

const FACTOR_ORDER: Array<{
  key: ScoreKey;
  description: string;
}> = [
  {
    key: "growth",
    description: "Revenue, EPS, forward estimates and reinvestment.",
  },
  {
    key: "quality",
    description: "Returns, margins, cash conversion and balance sheet.",
  },
  {
    key: "valuation",
    description: "Own-history and peer-relative multiples and yields.",
  },
  {
    key: "technical",
    description: "Trend, relative strength, volume and entry risk.",
  },
];

function FactorCard({
  record,
  factorKey,
  description,
}: {
  record: V2ScoreRecord;
  factorKey: ScoreKey;
  description: string;
}) {
  const component = record.scores[factorKey];
  const composite = record.composite;
  const included = composite.factors.includes(factorKey);
  const status = statusFromScore(component.score);
  const style = statusStyle(status);
  const band = factorBand(component.score);
  const score = component.score;
  const coverage = formatPercent(component.coverage, { digits: 0 });
  const includedWeight = composite.factors.reduce(
    (sum, key) => sum + composite.components[key].weight,
    0,
  );
  const renormalised =
    included && includedWeight > 0 ? component.weight / includedWeight : null;
  const inclusionLabel = included
    ? `Included · ${formatPercent(renormalised ?? component.weight, {
        digits: 0,
      })} of composite`
    : component.status === "provisional"
      ? `Provisional · ${coverage} coverage · not used`
      : `Not in composite · ${coverage} coverage`;

  return (
    <article
      className={`rounded-xl border p-3.5 ${
        included ? "border-line bg-surface" : "border-line bg-paper-deep/55"
      }`}
      aria-label={`${component.label} factor score`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-ink">
            {component.label}
          </h3>
          <p className="mt-0.5 text-[10px] leading-snug text-muted">
            Base weight {formatPercent(component.weight, { digits: 0 })}
          </p>
        </div>
        <span
          className={`tabular shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
            included ? "bg-brand-soft text-brand-deep" : "bg-surface text-muted"
          }`}
        >
          {included ? "In composite" : "Excluded"}
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p
            className={`tabular text-[28px] font-semibold leading-none ${style.text}`}
          >
            {score == null ? "N/A" : formatScore(score)}
          </p>
          <p className={`mt-1 text-[11px] font-semibold ${style.text}`}>
            {band}
          </p>
        </div>
        <ScoreStatusChip status={status} />
      </div>

      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-label={`${component.label} score`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score ?? undefined}
        aria-valuetext={`${score == null ? "unavailable" : `${Math.round(score)} out of 100`}, ${band}`}
      >
        <div
          className={`h-full rounded-full transition-[width] ${
            included ? style.bar : "bg-line-strong"
          }`}
          style={{ width: `${Math.max(0, Math.min(100, score ?? 0))}%` }}
        />
      </div>

      <p
        className={`mt-2 text-[10px] leading-relaxed ${
          included ? "text-muted" : "text-faint"
        }`}
      >
        {inclusionLabel}
      </p>
      <p className="mt-1 text-[10.5px] leading-relaxed text-ink-soft">
        {description}
      </p>
    </article>
  );
}

export function FactorScoreGrid({ record }: { record: V2ScoreRecord }) {
  const composite = record.composite;
  const compositeStatus = statusFromScore(composite.score);
  const compositeStyle = statusStyle(compositeStatus);
  const factorsUsed = composite.factors
    .map((key) => record.scores[key].label)
    .join(" · ");
  const qualifiedCount = FACTOR_ORDER.filter(({ key }) => {
    const component = record.scores[key];
    return component.score != null && component.coverage >= COVERAGE_THRESHOLD;
  }).length;

  return (
    <section aria-labelledby="composite-score-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Composite score</p>
          <h2
            id="composite-score-heading"
            className="mt-1 text-[22px] font-semibold tracking-[-0.025em] text-ink"
          >
            Four-factor research score
          </h2>
        </div>
        <p className="max-w-md text-right text-[10.5px] leading-relaxed text-muted">
          Scores describe the evidence, not a rating or a price target. Colour
          is paired with a text label in every case.
        </p>
      </div>

      <div className="mt-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-end gap-3">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
                {composite.status === "complete"
                  ? "Composite"
                  : "Composite status"}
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
              <p className="mt-1 text-[10px] text-muted">
                {composite.score == null
                  ? "Minimum two factors required"
                  : `${composite.factors.length} of 4 factors`}
              </p>
            </div>
          </div>
          <dl className="flex flex-wrap gap-x-6 gap-y-2">
            <div>
              <dt className="text-[9.5px] uppercase tracking-[0.05em] text-muted">
                Factors used
              </dt>
              <dd className="mt-0.5 text-[12px] font-semibold text-ink">
                {composite.factors.length} of 4
              </dd>
            </div>
            <div>
              <dt className="text-[9.5px] uppercase tracking-[0.05em] text-muted">
                Included coverage
              </dt>
              <dd className="tabular mt-0.5 text-[12px] font-semibold text-ink">
                {composite.status === "complete"
                  ? formatPercent(composite.includedCoverage, { digits: 0 })
                  : "N/A"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3 border-t border-line pt-2.5">
          <div className="min-w-0">
            <p className="text-[10.5px] leading-relaxed text-ink-soft">
              {factorsUsed ||
                (qualifiedCount > 0
                  ? `${qualifiedCount} of 4 factors clear the ${Math.round(
                      COVERAGE_THRESHOLD * 100,
                    )}% coverage minimum; at least two are required.`
                  : `No factor clears the ${Math.round(
                      COVERAGE_THRESHOLD * 100,
                    )}% coverage minimum.`)}
            </p>
            {composite.status === "incomplete" && (
              <p className="mt-1.5 max-w-2xl rounded-md border border-score-weak/25 bg-score-weak-soft px-2.5 py-2 text-[10.5px] leading-relaxed text-score-weak">
                {composite.reason ??
                  "Fewer than two factors have enough data for a composite. Component scores remain visible."}
              </p>
            )}
          </div>
          <details className="shrink-0">
            <summary className="cursor-pointer text-[10px] font-semibold text-muted hover:text-ink">
              Calculation method
            </summary>
            <p className="mt-1.5 max-w-sm text-[10px] leading-relaxed text-muted">
              {composite.formula}
            </p>
            <p className="mt-1 text-[10px] text-faint">
              Methodology {composite.methodologyVersion}. Factor coverage below
              70% is provisional; at least two factors are required.
            </p>
          </details>
        </div>
      </div>

      <div className="mt-2 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        {FACTOR_ORDER.map((factor) => (
          <FactorCard
            key={factor.key}
            record={record}
            factorKey={factor.key}
            description={factor.description}
          />
        ))}
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-muted">
        Factor bands: 80–100 Very High · 65–79 High · 50–64 Average · 35–49 Low
        · 0–34 Very Low. Composite weights renormalise across the factors
        included in the score.
      </p>
    </section>
  );
}
