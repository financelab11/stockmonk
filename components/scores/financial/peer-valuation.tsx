import type { V2ScoreRecord } from "@/lib/scoring-v2/types";
import { formatScore } from "@/lib/format-financial";

const PEER_IDS = [
  ["Peer forward P/E", "peer-forward-pe"],
  ["Peer P/E", "peer-pe"],
  ["Peer EV/EBITDA", "peer-ev-ebitda"],
  ["Peer EV/Sales", "peer-ev-sales"],
  ["Peer P/FCF", "peer-pfcf"],
] as const;

export function PeerValuation({ record }: { record: V2ScoreRecord }) {
  const evidence = new Map(
    record.scores.valuation.evidence.map((item) => [item.id, item]),
  );
  const rows = PEER_IDS.flatMap(([label, id]) => {
    const item = evidence.get(id);
    if (!item?.available || item.value == null) return [];
    const value = Number(item.value);
    if (!Number.isFinite(value)) return [];
    return [{ label, value, id }];
  });

  if (!rows.length) {
    return (
      <div className="rounded-xl border border-line bg-paper-deep px-4 py-6 text-center text-[12.5px] text-muted">
        Peer-relative valuation scores are not available for this company.
      </div>
    );
  }

  return (
    <section aria-labelledby="peer-valuation-heading">
      <h3
        id="peer-valuation-heading"
        className="text-[20px] font-semibold tracking-[-0.02em] text-ink"
      >
        Relative to comparable companies
      </h3>
      <div className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
        {rows.map((row) => (
          <div key={row.id} className="flex items-center gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1 text-[12px] text-ink-soft">
              {row.label}
            </span>
            <div
              className="h-1.5 w-24 overflow-hidden rounded-full bg-paper-deep"
              role="progressbar"
              aria-label={`${row.label} relative score`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(row.value)}
            >
              <div
                className="h-full rounded-full bg-brand-bright"
                style={{ width: `${Math.max(0, Math.min(100, row.value))}%` }}
              />
            </div>
            <span className="tabular w-14 text-right text-[12px] font-semibold text-ink">
              {formatScore(row.value)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
