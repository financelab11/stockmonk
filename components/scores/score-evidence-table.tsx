import type { ScoreEvidence } from "@/lib/scoring-v2/types";
import {
  formatDate,
  formatMetricValue,
  formatPoints,
} from "@/lib/format-financial";
import { statusFromContribution } from "@/lib/score-presentation";
import { ScoreStatusChip } from "./score-status-chip";

export function ScoreEvidenceTable({
  evidence,
  asOf,
}: {
  evidence: ScoreEvidence[];
  asOf?: string | null;
}) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[12.5px] sm:min-w-[600px]">
          <caption className="sr-only">
            Compact metric evidence, including value, status, contribution and
            reporting period.
          </caption>
          <thead className="bg-paper-deep text-[11.5px] uppercase tracking-[0.05em] text-muted">
            <tr>
              <th scope="col" className="px-2.5 py-2.5 font-semibold">
                Metric
              </th>
              <th
                scope="col"
                className="px-2.5 py-2.5 text-right font-semibold"
              >
                Value
              </th>
              <th scope="col" className="px-2.5 py-2.5 font-semibold">
                Status
              </th>
              <th
                scope="col"
                className="hidden px-2.5 py-2.5 text-right font-semibold sm:table-cell"
              >
                Contribution
              </th>
              <th
                scope="col"
                className="hidden px-2.5 py-2.5 font-semibold sm:table-cell"
              >
                Period
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {evidence.map((item) => {
              const status = item.available
                ? statusFromContribution(item.points, item.maxPoints)
                : "Unavailable";
              return (
                <tr
                  key={item.id}
                  className={item.available ? "" : "bg-paper-deep/45"}
                >
                  <th
                    scope="row"
                    className="px-2.5 py-2.5 text-left font-medium text-ink"
                  >
                    {item.label}
                  </th>
                  <td className="tabular px-2.5 py-2.5 text-right font-semibold text-ink">
                    {formatMetricValue(item.value, item.unit)}
                  </td>
                  <td className="px-2.5 py-2.5">
                    <ScoreStatusChip status={status} />
                  </td>
                  <td className="tabular hidden px-2.5 py-2.5 text-right text-ink-soft sm:table-cell">
                    {item.available
                      ? `${formatPoints(item.points, item.maxPoints)} pts`
                      : "N/A"}
                  </td>
                  <td className="hidden px-2.5 py-2.5 text-muted sm:table-cell">
                    {item.period ?? "Latest period"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <details className="mt-2 rounded-md border border-line bg-paper-deep/40 px-2.5 py-2.5">
        <summary className="cursor-pointer text-[12px] font-semibold text-muted hover:text-ink">
          Methodology and sources for these metrics
        </summary>
        <ul className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-2 text-[11.5px] leading-relaxed text-muted">
          {evidence.map((item) => (
            <li key={item.id}>
              <span className="font-semibold text-ink-soft">{item.label}:</span>{" "}
              {item.formula} Source: {item.source}. Period:{" "}
              {item.period ?? "latest reported period"}.
              {!item.available && item.reason ? ` ${item.reason}` : ""}
            </li>
          ))}
        </ul>
        <p className="mt-2 border-t border-line pt-1.5 text-[11.5px] text-muted">
          Data as of {asOf ? formatDate(asOf) : "the latest available period"}.
          N/A inputs are excluded from the denominator rather than scored as
          zero.
        </p>
      </details>
    </div>
  );
}
