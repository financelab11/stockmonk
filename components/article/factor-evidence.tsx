import { ArrowUpRight } from "lucide-react";
import type { ScoreEvidence, V2ScoreRecord } from "@/lib/scoring-v2/types";
import type { ScoreKey } from "@/lib/scoring-v2/types";
import { formatPercent } from "@/lib/format";

const FACTOR_LABEL: Record<ScoreKey, string> = {
  growth: "Growth evidence",
  quality: "Quality evidence",
  valuation: "Valuation evidence",
  technical: "Technical evidence",
};

const SCORE_ANCHOR: Record<ScoreKey, string> = {
  growth: "growth",
  quality: "financial-performance",
  valuation: "valuation",
  technical: "momentum",
};

function scoreTone(score: number | null): string {
  if (score == null) return "text-muted";
  if (score >= 65) return "text-positive";
  if (score >= 35) return "text-ink";
  return "text-danger";
}

function valueLabel(evidence: ScoreEvidence): string {
  if (!evidence.available || evidence.value == null) return "N/A";
  if (typeof evidence.value === "string") return evidence.value;
  if (evidence.unit === "%") return formatPercent(evidence.value, 1, true);
  if (evidence.unit === "x") return `${evidence.value.toFixed(1)}x`;
  if (evidence.unit) return `${evidence.value} ${evidence.unit}`;
  return String(evidence.value);
}

export function FactorEvidencePanel({
  record,
  factor,
  context,
}: {
  record: V2ScoreRecord | null;
  factor: ScoreKey;
  context: string;
}) {
  if (!record) return null;
  const component = record.scores[factor];
  const evidence = component.evidence
    .filter((item) => item.available)
    .sort((a, b) => b.maxPoints - a.maxPoints)
    .slice(0, 6);
  if (!evidence.length) return null;

  return (
    <aside
      aria-label={FACTOR_LABEL[factor]}
      className="mt-5 border border-line bg-surface"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <p className="text-[12.5px] font-semibold text-faint">
            {FACTOR_LABEL[factor]}
          </p>
          <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-muted">
            {component.summary}
          </p>
        </div>
        <div className="text-right">
          <p
            className={`tabular text-[30px] font-semibold leading-none ${scoreTone(component.score)}`}
          >
            {component.score == null ? "N/A" : Math.round(component.score)}
          </p>
          <p className="mt-1 text-[12px] text-faint">
            {Math.round(component.coverage * 100)}% coverage
          </p>
        </div>
      </div>
      <div className="px-4 py-2">
        <table className="w-full border-collapse">
          <caption className="sr-only">
            {FACTOR_LABEL[factor]} used in this section
          </caption>
          <thead>
            <tr className="border-b border-line">
              {["Input", "Period", "Value", "Points"].map((label, index) => (
                <th
                  key={label}
                  scope="col"
                  className={`py-2 text-[12px] font-semibold text-faint ${
                    index === 0 ? "text-left" : "text-right"
                  }`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {evidence.map((item) => (
              <tr
                key={item.id}
                className="border-b border-line last:border-b-0"
              >
                <td className="py-2 pr-3 text-[13px] text-ink-soft">
                  {item.label}
                </td>
                <td className="py-2 text-right text-[12.5px] text-faint">
                  {item.period ?? "—"}
                </td>
                <td className="tabular py-2 text-right text-[13.5px] font-semibold text-ink">
                  {valueLabel(item)}
                </td>
                <td className="tabular py-2 text-right text-[12.5px] text-muted">
                  {item.points == null ? "—" : item.points.toFixed(1)} /{" "}
                  {item.maxPoints}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-line py-2 text-[12px] leading-relaxed text-faint">
          {context}. Scores are descriptive, not investment recommendations.
        </p>
      </div>
      <a
        href={`/stocks/${record.ticker}/scores#${SCORE_ANCHOR[factor]}`}
        className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[13px] font-semibold text-ink hover:bg-paper-deep"
      >
        Full score evidence
        <ArrowUpRight aria-hidden="true" className="size-3.5 text-faint" />
      </a>
    </aside>
  );
}
