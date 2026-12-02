import type { ScoreEvidence } from "@/lib/scoring-v2/types";
import { formatMetricValue, formatPoints } from "@/lib/format-financial";
import { statusFromContribution } from "@/lib/score-presentation";
import { ScoreStatusChip } from "./score-status-chip";

export function ScoreEvidenceTable({
  evidence,
}: {
  evidence: ScoreEvidence[];
}) {
  return (
    <table className="w-full min-w-[600px] border-collapse text-left text-[11px]">
      <caption className="sr-only">
        Compact metric evidence, including value, status, contribution and
        reporting period.
      </caption>
      <thead className="bg-paper-deep text-[9.5px] uppercase tracking-[0.05em] text-muted">
        <tr>
          <th scope="col" className="px-2.5 py-2 font-semibold">
            Metric
          </th>
          <th scope="col" className="px-2.5 py-2 text-right font-semibold">
            Value
          </th>
          <th scope="col" className="px-2.5 py-2 font-semibold">
            Status
          </th>
          <th scope="col" className="px-2.5 py-2 text-right font-semibold">
            Contribution
          </th>
          <th scope="col" className="px-2.5 py-2 font-semibold">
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
                className="px-2.5 py-2 text-left font-medium text-ink"
              >
                {item.label}
              </th>
              <td className="tabular px-2.5 py-2 text-right font-semibold text-ink">
                {formatMetricValue(item.value, item.unit)}
              </td>
              <td className="px-2.5 py-2">
                <ScoreStatusChip status={status} />
              </td>
              <td className="tabular px-2.5 py-2 text-right text-ink-soft">
                {item.available
                  ? `${formatPoints(item.points, item.maxPoints)} pts`
                  : "N/A"}
              </td>
              <td className="px-2.5 py-2 text-muted">
                {item.period ?? "Latest period"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
