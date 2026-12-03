import {
  formatCompactFinancial,
  formatMultiple,
  formatPercent,
  formatScore,
} from "@/lib/format-financial";
import type { CompanyFinancials } from "@/lib/company-financials";

export function ReturnBars({
  returns,
  benchmark,
}: {
  returns: Array<{ label: string; value: number | null }>;
  benchmark?: Record<string, number | null>;
}) {
  const finite = returns
    .map((item) => item.value)
    .filter(
      (value): value is number => value != null && Number.isFinite(value),
    );
  const benchmarkValues = Object.values(benchmark ?? {}).filter(
    (value): value is number => value != null && Number.isFinite(value),
  );
  const max = Math.max(
    0.01,
    ...finite.map((value) => Math.abs(value)),
    ...benchmarkValues.map((value) => Math.abs(value)),
  );

  return (
    <div className="space-y-2">
      {returns.map((item) => {
        const value = item.value;
        const width = value == null ? 0 : (Math.abs(value) / max) * 100;
        const positive = value != null && value >= 0;
        const benchmarkValue = benchmark?.[item.label];
        const benchmarkLeft =
          benchmarkValue == null
            ? null
            : Math.max(
                0,
                Math.min(100, (Math.abs(benchmarkValue) / max) * 100),
              );
        return (
          <div key={item.label} className="flex items-center gap-3">
            <span className="w-8 text-[10px] text-muted">{item.label}</span>
            <div className="relative h-1.5 flex-1 rounded-full bg-paper-deep">
              <div
                className={`h-full rounded-full ${
                  value == null
                    ? "bg-line-strong"
                    : positive
                      ? "bg-positive"
                      : "bg-danger"
                }`}
                style={{ width: `${Math.max(0, Math.min(100, width))}%` }}
              />
              {benchmarkLeft != null && (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-soft"
                  style={{ left: `${benchmarkLeft}%` }}
                />
              )}
              {benchmarkValue != null && (
                <span className="sr-only">
                  S&amp;P 500 {formatPercent(benchmarkValue, { signed: true })}
                </span>
              )}
            </div>
            <span
              className={`tabular w-16 text-right text-[11px] font-semibold ${
                value == null
                  ? "text-muted"
                  : positive
                    ? "text-positive"
                    : "text-danger"
              }`}
            >
              {formatPercent(value, { signed: true })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function CagrStats({ financials }: { financials: CompanyFinancials }) {
  const items = [
    ["Revenue CAGR 3Y", financials.cagr.revenue3y],
    ["Revenue CAGR 5Y", financials.cagr.revenue5y],
    ["EPS CAGR 3Y", financials.cagr.eps3y],
    ["FCF CAGR 3Y", financials.cagr.fcf3y],
  ] as const;
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="rounded-lg border border-line bg-surface px-3 py-2"
        >
          <dt className="text-[9px] uppercase tracking-[0.04em] text-muted">
            {label}
          </dt>
          <dd className="tabular mt-0.5 text-[14px] font-semibold text-ink">
            {formatPercent(value, { signed: true })}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ForwardGrowth({
  financials,
}: {
  financials: CompanyFinancials;
}) {
  const rows = [
    ["Revenue growth", financials.forward.revenueGrowth],
    ["EPS growth", financials.forward.epsGrowth],
  ] as const;
  const available = rows.some(([, value]) => value != null);
  return (
    <div className="rounded-xl border border-line bg-paper-deep/60 px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.05em] text-muted">
          Forward consensus
        </p>
        <span className="text-[9.5px] text-muted">
          {financials.forward.period ?? "Estimate"}
          {financials.forward.endDate
            ? ` · ${financials.forward.endDate.slice(0, 10)}`
            : ""}
        </span>
      </div>
      {available ? (
        <div className="mt-2 grid grid-cols-2 gap-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <p className="text-[9.5px] text-muted">{label}</p>
              <p className="tabular mt-0.5 text-[15px] font-semibold text-ink">
                {formatPercent(value, { signed: true })}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
          Consensus estimates are not available for this company.
        </p>
      )}
      <p className="mt-2 text-[9px] leading-relaxed text-muted">
        Third-party analyst estimates. Not reported results and not a Stockmonk
        forecast.
      </p>
    </div>
  );
}

function healthTone(
  kind: "leverage" | "debtAssets" | "coverage",
  value: number | null,
): string {
  if (value == null) return "text-muted";
  if (kind === "leverage") {
    if (value > 3) return "text-score-poor";
    if (value > 1.5) return "text-score-weak";
    return "text-score-good";
  }
  if (kind === "debtAssets") {
    if (value > 0.6) return "text-score-poor";
    if (value > 0.4) return "text-score-weak";
    return "text-score-good";
  }
  if (value < 1) return "text-score-poor";
  if (value < 2) return "text-score-weak";
  return "text-score-good";
}

export function HealthSnapshot({
  financials,
}: {
  financials: CompanyFinancials;
}) {
  const latest = financials.annual.at(-1) ?? financials.quarterly.at(-1);
  const current = financials.current;
  const rows = [
    {
      label: "Debt / equity",
      value: latest?.debtToEquity ?? null,
      format: (value: number | null) => formatMultiple(value),
      tone: healthTone("leverage", latest?.debtToEquity ?? null),
      hint: "Latest reported period",
    },
    {
      label: "Debt / assets",
      value: latest?.debtToAssets ?? null,
      format: (value: number | null) => formatPercent(value),
      tone: healthTone("debtAssets", latest?.debtToAssets ?? null),
      hint: "Latest reported period",
    },
    {
      label: "Interest cover",
      value: current.interestCover,
      format: (value: number | null) => formatMultiple(value),
      tone: healthTone("coverage", current.interestCover),
      hint: "TTM operating income / interest",
    },
    {
      label: "Net debt",
      value: current.netDebt,
      format: (value: number | null) =>
        formatCompactFinancial(value, financials.currency),
      tone:
        current.netDebt == null
          ? "text-muted"
          : current.netDebt < 0
            ? "text-score-good"
            : "text-muted",
      hint: "Negative means net cash",
    },
    {
      label: "Current ratio",
      value: current.currentRatio,
      format: (value: number | null) => formatMultiple(value),
      tone: "text-muted",
      hint: "Not in current dataset",
    },
    {
      label: "Quick ratio",
      value: current.quickRatio,
      format: (value: number | null) => formatMultiple(value),
      tone: "text-muted",
      hint: "Not in current dataset",
    },
  ];

  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-4 py-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.05em] text-muted">
          Balance-sheet snapshot
        </p>
        <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">
          Reported leverage and liquidity metrics. Colour is paired with the
          numeric value.
        </p>
      </div>
      <dl className="divide-y divide-line">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-3 px-4 py-2"
          >
            <dt className="min-w-0">
              <span className="block text-[10.5px] text-ink-soft">
                {row.label}
              </span>
              <span className="block text-[8.5px] leading-snug text-muted">
                {row.hint}
              </span>
            </dt>
            <dd
              className={`tabular shrink-0 text-[12px] font-semibold ${row.tone}`}
            >
              {row.format(row.value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function CurrentSnapshot({
  financials,
}: {
  financials: CompanyFinancials;
}) {
  const current = financials.current;
  const items = [
    ["Operating margin", current.operatingMargin, "percent"],
    ["FCF margin", current.fcfMargin, "percent"],
    ["ROIC", current.roic, "percent"],
    ["P/E", current.pe, "multiple"],
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([label, value, kind]) => (
        <div
          key={label}
          className="rounded-lg border border-line bg-surface px-3 py-2"
        >
          <p className="text-[9px] uppercase tracking-[0.04em] text-muted">
            {label}
          </p>
          <p className="tabular mt-0.5 text-[13px] font-semibold text-ink">
            {kind === "percent" ? formatPercent(value) : formatMultiple(value)}
          </p>
        </div>
      ))}
    </div>
  );
}

export function ScorePill({ value }: { value: number | null }) {
  return (
    <span className="tabular text-[13px] font-semibold text-ink">
      {formatScore(value)}
    </span>
  );
}
