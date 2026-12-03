import { formatMultiple, formatPercent } from "@/lib/format-financial";
import type {
  CompanyFinancials,
  ValuationHistoryPoint,
} from "@/lib/company-financials";

type ValuationKey = "pe" | "evEbitda" | "evSales" | "pfcf";

const ROWS: Array<{ key: ValuationKey; label: string }> = [
  { key: "pe", label: "P/E" },
  { key: "evEbitda", label: "EV/EBITDA" },
  { key: "evSales", label: "EV/Sales" },
  { key: "pfcf", label: "P/FCF" },
];

function valid(values: Array<number | null>): number[] {
  return values.filter(
    (value): value is number =>
      typeof value === "number" && Number.isFinite(value) && value > 0,
  );
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

export function ValuationRanges({
  financials,
}: {
  financials: CompanyFinancials;
}) {
  const current: Record<ValuationKey, number | null> = {
    pe: financials.current.pe,
    evEbitda: financials.current.evEbitda,
    evSales: financials.current.evSales,
    pfcf: financials.current.pfcf,
  };
  const history: ValuationHistoryPoint[] = financials.multipleHistory;
  const historyTimes = history
    .map((point) => Date.parse(point.date))
    .filter((time) => Number.isFinite(time));
  const historyYears =
    historyTimes.length > 1
      ? Math.max(
          1,
          Math.round(
            (Math.max(...historyTimes) - Math.min(...historyTimes)) /
              31_557_600_000,
          ),
        )
      : null;
  const historyLabel = historyYears ? `${historyYears}Y` : "available";
  const rows = ROWS.flatMap((row) => {
    const values = valid(history.map((point) => point[row.key]));
    const value = current[row.key];
    if (value == null || values.length < 6) return [];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const center = median(values);
    const spread = max - min;
    return [
      {
        ...row,
        value,
        min,
        max,
        median: center,
        position: spread > 0 ? ((value - min) / spread) * 100 : 50,
        medianPosition:
          center != null && spread > 0 ? ((center - min) / spread) * 100 : 50,
        change: center != null && center > 0 ? value / center - 1 : null,
      },
    ];
  });

  return (
    <section aria-labelledby="valuation-ranges-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">Valuation context</p>
          <h3
            id="valuation-ranges-heading"
            className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-ink"
          >
            Current multiple vs its own history
          </h3>
        </div>
        <p className="max-w-md text-left text-[10px] leading-relaxed text-muted sm:text-right">
          {historyYears
            ? `${historyYears}-year monthly range.`
            : "Monthly range over the available history."}{" "}
          A lower multiple is not automatically cheaper; growth, margins and
          risk matter.
        </p>
      </div>

      {rows.length ? (
        <div className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
          {rows.map((row) => (
            <div key={row.key} className="px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-[11.5px] font-semibold text-ink">
                    {row.label}
                  </span>
                  <span className="tabular text-[14px] font-semibold text-ink">
                    {formatMultiple(row.value)}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-muted">
                  {row.change == null
                    ? "Median unavailable"
                    : `${formatPercent(Math.abs(row.change), { digits: 0 })} ${
                        row.change > 0 ? "above" : "below"
                      } ${historyLabel} median`}
                </span>
              </div>
              <div className="relative mt-2 h-1.5 rounded-full bg-paper-deep">
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-line-strong"
                  style={{ left: `${row.medianPosition}%` }}
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand shadow-sm"
                  style={{
                    left: `${Math.max(0, Math.min(100, row.position))}%`,
                  }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[9px] text-muted">
                <span>{formatMultiple(row.min)} low</span>
                <span>
                  Median{" "}
                  {row.median != null ? formatMultiple(row.median) : "N/A"}
                </span>
                <span>{formatMultiple(row.max)} high</span>
              </div>
            </div>
          ))}
          <p className="px-4 py-2.5 text-[9.5px] leading-relaxed text-muted">
            Current multiples are shown against the same company&apos;s
            available history, not a target price. Historical ranges are
            descriptive and can reflect a different business mix or accounting
            period.
          </p>
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-line bg-paper-deep px-4 py-6 text-center text-[11.5px] text-muted">
          Historical multiple ranges are not available for this company.
        </div>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Forward P/E", financials.current.forwardPe],
          ["P/S", financials.current.ps],
          ["PEG", financials.current.peg],
          ["Dividend yield", financials.current.dividendYield],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-lg border border-line bg-surface px-3 py-2"
          >
            <dt className="text-[9px] uppercase tracking-[0.04em] text-muted">
              {label}
            </dt>
            <dd className="tabular mt-0.5 text-[13px] font-semibold text-ink">
              {label === "Dividend yield"
                ? formatPercent(value as number | null)
                : formatMultiple(value as number | null)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-1.5 text-[9px] leading-relaxed text-muted">
        Current multiples use the latest processed price and reported or TTM
        fundamentals. Forward P/E uses third-party consensus EPS and can change
        when estimates are revised. Missing inputs are shown as N/A rather than
        zero.
      </p>
    </section>
  );
}
