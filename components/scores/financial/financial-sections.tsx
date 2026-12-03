import type { ChartPoint } from "@/lib/company-identity";
import type {
  BenchmarkReturns,
  CompanyFinancials,
  FinancialAnnualPoint,
} from "@/lib/company-financials";
import type { V2ScoreRecord } from "@/lib/scoring-v2/types";
import {
  formatCompactFinancial,
  formatMetricValue,
  formatMultiple,
  formatPercent,
  formatPercentagePoints,
  formatPrice,
} from "@/lib/format-financial";
import { ChartPanel } from "./chart-panel";
import { CompactDataTable } from "./compact-data-table";
import {
  CashFlowTrendChart,
  GrowthTrendChart,
  LeverageTrendChart,
  MarginTrendChart,
  ProfitTrendChart,
  ReturnTrendChart,
  RevenueTrendChart,
  TechnicalPriceChart,
  ValuationHistoryChart,
} from "./charts";
import {
  CagrStats,
  CurrentSnapshot,
  ForwardGrowth,
  HealthSnapshot,
  ReturnBars,
} from "./summary-blocks";
import { ValuationRanges } from "./valuation-ranges";
import { PeerValuation } from "./peer-valuation";

function SectionHeading({
  id,
  eyebrow,
  title,
  description,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div id={id} className="scroll-mt-4">
      <p className="eyebrow">{eyebrow}</p>
      <h2
        id={`${id}-heading`}
        className="mt-1 text-[24px] font-semibold tracking-[-0.025em] text-ink"
      >
        {title}
      </h2>
      {description && (
        <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-muted">
          {description}
        </p>
      )}
    </div>
  );
}

function financialTable(
  rows: FinancialAnnualPoint[],
  financials: CompanyFinancials,
) {
  return (
    <CompactDataTable
      columns={[
        { label: "Year" },
        { label: "Revenue", align: "right" },
        { label: "Op. profit", align: "right" },
        { label: "Net profit", align: "right" },
        { label: "Diluted EPS", align: "right" },
      ]}
      rows={rows.map((row) => [
        row.label,
        formatCompactFinancial(row.revenue, financials.currency),
        formatCompactFinancial(row.operatingIncome, financials.currency),
        formatCompactFinancial(row.netIncome, financials.currency),
        formatPrice(row.eps, financials.currency),
      ])}
    />
  );
}

function quarterlyTable(
  rows: FinancialAnnualPoint[],
  financials: CompanyFinancials,
) {
  return (
    <CompactDataTable
      columns={[
        { label: "Quarter" },
        { label: "Revenue", align: "right" },
        { label: "Op. profit", align: "right" },
        { label: "Net profit", align: "right" },
        { label: "Diluted EPS", align: "right" },
      ]}
      rows={rows.map((row) => [
        row.label,
        formatCompactFinancial(row.revenue, financials.currency),
        formatCompactFinancial(row.operatingIncome, financials.currency),
        formatCompactFinancial(row.netIncome, financials.currency),
        formatPrice(row.eps, financials.currency),
      ])}
    />
  );
}

function marginTable(rows: FinancialAnnualPoint[], periodHeading = "Year") {
  return (
    <CompactDataTable
      columns={[
        { label: periodHeading },
        { label: "Gross", align: "right" },
        { label: "Operating", align: "right" },
        { label: "EBITDA", align: "right" },
        { label: "Net", align: "right" },
        { label: "ROE", align: "right" },
        { label: "ROA", align: "right" },
        { label: "ROIC", align: "right" },
      ]}
      rows={rows.map((row) => [
        row.label,
        formatPercent(row.grossMargin),
        formatPercent(row.operatingMargin),
        formatPercent(row.ebitdaMargin),
        formatPercent(row.netMargin),
        formatPercent(row.roe),
        formatPercent(row.roa),
        formatPercent(row.roic),
      ])}
    />
  );
}

function cashTable(
  rows: FinancialAnnualPoint[],
  financials: CompanyFinancials,
  periodHeading = "Year",
) {
  return (
    <CompactDataTable
      columns={[
        { label: periodHeading },
        { label: "Operating CF", align: "right" },
        { label: "Free CF", align: "right" },
        { label: "FCF margin", align: "right" },
        { label: "Cash conversion", align: "right" },
      ]}
      rows={rows.map((row) => [
        row.label,
        formatCompactFinancial(row.cfo, financials.currency),
        formatCompactFinancial(row.fcf, financials.currency),
        formatPercent(row.fcfMargin),
        formatPercent(row.cashConversion),
      ])}
    />
  );
}

function healthTable(
  rows: FinancialAnnualPoint[],
  financials: CompanyFinancials,
  periodHeading = "Year",
) {
  return (
    <CompactDataTable
      columns={[
        { label: periodHeading },
        { label: "Debt / equity", align: "right" },
        { label: "Debt / assets", align: "right" },
        { label: "Interest cover", align: "right" },
        { label: "Net debt", align: "right" },
      ]}
      rows={rows.map((row) => [
        row.label,
        formatMultiple(row.debtToEquity),
        formatPercent(row.debtToAssets),
        formatMultiple(row.interestCover),
        formatCompactFinancial(row.netDebt, financials.currency),
      ])}
    />
  );
}

function QuarterlyPerformance({
  financials,
}: {
  financials: CompanyFinancials;
}) {
  const quarterly = financials.quarterly;
  return (
    <div className="mt-4 space-y-6">
      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[14px] font-semibold text-ink">
            Recent quarterly performance
          </h3>
          <p className="text-[11px] text-muted">{quarterly.length} quarters</p>
        </div>
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
          Quarterly filings are shown. Annual statements are not yet available
          for this listing.
        </p>
        <div className="mt-3">
          <CurrentSnapshot financials={financials} />
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <ChartPanel
          title="Revenue by quarter"
          table={quarterlyTable(quarterly, financials)}
        >
          <RevenueTrendChart
            data={quarterly}
            currency={financials.currency}
            showGrowth={false}
          />
        </ChartPanel>
        <ChartPanel
          title="Profit by quarter"
          table={quarterlyTable(quarterly, financials)}
        >
          <ProfitTrendChart
            data={quarterly}
            currency={financials.currency}
            showEpsGrowth={false}
          />
        </ChartPanel>
        <ChartPanel
          title="Margin structure"
          table={marginTable(quarterly, "Quarter")}
        >
          <MarginTrendChart data={quarterly} />
        </ChartPanel>
        <ChartPanel
          title="Cash generation"
          table={cashTable(quarterly, financials, "Quarter")}
        >
          <CashFlowTrendChart data={quarterly} currency={financials.currency} />
        </ChartPanel>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ChartPanel
          title="Leverage trend"
          table={healthTable(quarterly, financials, "Quarter")}
        >
          <LeverageTrendChart data={quarterly} />
        </ChartPanel>
        <HealthSnapshot financials={financials} />
      </div>
    </div>
  );
}

export function FinancialPerformanceSection({
  financials,
}: {
  financials: CompanyFinancials;
}) {
  const annual = financials.annual;
  const quarterly = financials.quarterly;

  return (
    <section aria-labelledby="financials-heading">
      <SectionHeading
        id="financials"
        eyebrow="Financial performance"
        title="The business behind the score"
      />

      {annual.length >= 2 ? (
        <div className="mt-4 space-y-6">
          <div>
            <h3 className="text-[14px] font-semibold text-ink">
              Revenue and earnings
            </h3>
            <div className="mt-2 grid gap-3 lg:grid-cols-2">
              <ChartPanel
                title="Revenue and growth"
                table={financialTable(annual, financials)}
              >
                <RevenueTrendChart
                  data={annual}
                  currency={financials.currency}
                />
              </ChartPanel>
              <ChartPanel
                title="Profit and EPS growth"
                table={financialTable(annual, financials)}
              >
                <ProfitTrendChart
                  data={annual}
                  currency={financials.currency}
                />
              </ChartPanel>
            </div>
          </div>

          <div>
            <h3 className="text-[14px] font-semibold text-ink">
              Profitability and returns
            </h3>
            <div className="mt-2 grid gap-3 lg:grid-cols-2">
              <ChartPanel title="Margin structure" table={marginTable(annual)}>
                <MarginTrendChart data={annual} />
              </ChartPanel>
              <ChartPanel title="Return on capital" table={marginTable(annual)}>
                <ReturnTrendChart data={annual} />
              </ChartPanel>
            </div>
          </div>

          <div>
            <h3 className="text-[14px] font-semibold text-ink">Cash flow</h3>
            <div className="mt-2">
              <ChartPanel
                title="Cash generation"
                table={cashTable(annual, financials)}
              >
                <CashFlowTrendChart
                  data={annual}
                  currency={financials.currency}
                />
              </ChartPanel>
            </div>
          </div>

          <div>
            <h3 className="text-[14px] font-semibold text-ink">
              Financial health
            </h3>
            <div className="mt-2 grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <ChartPanel
                title="Leverage trend"
                table={healthTable(annual, financials)}
              >
                <LeverageTrendChart data={annual} />
              </ChartPanel>
              <HealthSnapshot financials={financials} />
            </div>
          </div>
        </div>
      ) : quarterly.length >= 2 ? (
        <QuarterlyPerformance financials={financials} />
      ) : (
        <div className="mt-3 rounded-xl border border-line bg-surface p-4">
          <CurrentSnapshot financials={financials} />
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            {annual.length === 1
              ? "Only one reported fiscal year is available for this listing, so a trend is not shown."
              : "Neither annual nor quarterly statements are available for this listing in the current dataset."}{" "}
            The score evidence and market data remain available above; no
            financial values have been estimated.
          </p>
        </div>
      )}
    </section>
  );
}

export function GrowthAnalysisSection({
  financials,
}: {
  financials: CompanyFinancials;
}) {
  const annual = financials.annual;
  const latest = annual.at(-1);
  const positiveYears = annual.filter(
    (row) => row.revenueGrowth != null && row.revenueGrowth > 0,
  ).length;
  const yearsWithGrowth = annual.filter(
    (row) => row.revenueGrowth != null,
  ).length;
  return (
    <section aria-labelledby="growth-heading">
      <SectionHeading
        id="growth"
        eyebrow="Growth analysis"
        title="Is the business growing?"
      />
      <div className="mt-3">
        {annual.length >= 2 ? (
          <CagrStats financials={financials} />
        ) : (
          <p className="rounded-lg border border-line bg-paper-deep/50 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
            A comparable annual growth history is not yet available for this
            listing.
          </p>
        )}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ChartPanel
          title="Reported growth"
          table={
            <CompactDataTable
              columns={[
                { label: "Year" },
                { label: "Revenue", align: "right" },
                { label: "EBITDA", align: "right" },
                { label: "EPS", align: "right" },
                { label: "FCF", align: "right" },
              ]}
              rows={annual.map((row) => [
                row.label,
                formatPercent(row.revenueGrowth, { signed: true }),
                formatPercent(row.ebitdaGrowth, { signed: true }),
                formatPercent(row.epsGrowth, { signed: true }),
                formatPercent(row.fcfGrowth, { signed: true }),
              ])}
            />
          }
        >
          <GrowthTrendChart data={annual} />
        </ChartPanel>
        <div className="space-y-3">
          <ForwardGrowth financials={financials} />
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
              Growth quality
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
              {yearsWithGrowth
                ? `Revenue grew in ${positiveYears} of ${yearsWithGrowth} comparable years. ${
                    latest?.revenueGrowth != null
                      ? `The latest reported year was ${formatPercent(
                          latest.revenueGrowth,
                          { signed: true },
                        )}.`
                      : "The latest year does not have a comparable growth rate."
                  }`
                : "A comparable growth history is not available."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ValuationSection({
  financials,
  record,
}: {
  financials: CompanyFinancials;
  record: V2ScoreRecord;
}) {
  return (
    <section aria-labelledby="valuation-heading">
      <SectionHeading
        id="valuation"
        eyebrow="Valuation analysis"
        title="What is the market paying?"
      />
      <div className="mt-3">
        <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">
          Valuation history
        </h3>
        <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <ValuationRanges financials={financials} />
          <div className="space-y-4">
            <ChartPanel
              title="Multiple history"
              table={
                <CompactDataTable
                  columns={[
                    { label: "Month" },
                    { label: "P/E", align: "right" },
                    { label: "EV/EBITDA", align: "right" },
                    { label: "EV/Sales", align: "right" },
                    { label: "P/FCF", align: "right" },
                  ]}
                  rows={financials.multipleHistory
                    .slice(-12)
                    .map((row) => [
                      row.date.slice(0, 7),
                      formatMultiple(row.pe),
                      formatMultiple(row.evEbitda),
                      formatMultiple(row.evSales),
                      formatMultiple(row.pfcf),
                    ])}
                />
              }
            >
              <ValuationHistoryChart
                data={financials.multipleHistory}
                current={{
                  pe: financials.current.pe,
                  evEbitda: financials.current.evEbitda,
                  evSales: financials.current.evSales,
                  pfcf: financials.current.pfcf,
                }}
              />
            </ChartPanel>
            <PeerValuation record={record} />
          </div>
        </div>
      </div>
    </section>
  );
}

function TechnicalSnapshot({ record }: { record: V2ScoreRecord }) {
  const evidence = new Map(
    record.scores.technical.evidence.map((item) => [item.id, item]),
  );
  const ids = [
    ["rsi", "RSI (14D)"],
    ["price-vs-50dma", "Price vs 50D average"],
    ["price-vs-200dma", "Price vs 200D average"],
    ["50-vs-200", "50D vs 200D average"],
    ["relative-volume", "Relative volume"],
    ["dollar-volume", "Average dollar volume"],
  ] as const;
  const rows = ids.flatMap(([id, label]) => {
    const item = evidence.get(id);
    if (!item) return [];
    return [
      {
        label,
        value: formatMetricValue(item.value, item.unit),
        positive:
          item.value === "Yes" ||
          (id === "rsi" && typeof item.value === "number" && item.value >= 50),
        negative:
          item.value === "No" ||
          (id === "rsi" && typeof item.value === "number" && item.value < 30),
      },
    ];
  });
  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-4 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
          Technical snapshot
        </p>
      </div>
      <dl className="divide-y divide-line">
        {rows.length ? (
          rows.map((row) => (
            <div
              key={row.label}
              className="flex items-baseline justify-between gap-3 px-4 py-2"
            >
              <dt className="text-[11.5px] text-ink-soft">{row.label}</dt>
              <dd
                className={`tabular text-[12.5px] font-semibold ${
                  row.positive
                    ? "text-score-good"
                    : row.negative
                      ? "text-score-poor"
                      : "text-ink"
                }`}
              >
                {row.value}
              </dd>
            </div>
          ))
        ) : (
          <p className="px-4 py-4 text-[12px] text-muted">
            Technical indicators are not available for this company.
          </p>
        )}
      </dl>
    </div>
  );
}

export function MomentumSection({
  financials,
  history,
  record,
  benchmark,
}: {
  financials: CompanyFinancials;
  history: ChartPoint[];
  record: V2ScoreRecord;
  benchmark: BenchmarkReturns;
}) {
  const relative1y =
    financials.current.return1y != null && benchmark.return1y != null
      ? (financials.current.return1y - benchmark.return1y) * 100
      : null;
  return (
    <section aria-labelledby="momentum-heading">
      <SectionHeading
        id="momentum"
        eyebrow="Momentum and technical evidence"
        title="Is momentum improving?"
      />
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <ChartPanel title="Price and moving averages">
          <TechnicalPriceChart points={history} />
        </ChartPanel>
        <div className="space-y-3">
          <div className="rounded-xl border border-line bg-surface">
            <div className="border-b border-line px-4 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.05em] text-muted">
                Price returns
              </p>
            </div>
            <div className="px-4 py-3">
              <ReturnBars
                returns={[
                  { label: "1M", value: financials.current.return1m },
                  { label: "3M", value: financials.current.return3m },
                  { label: "6M", value: financials.current.return6m },
                  { label: "1Y", value: financials.current.return1y },
                ]}
                benchmark={{
                  "1M": benchmark.return1m,
                  "3M": benchmark.return3m,
                  "6M": benchmark.return6m,
                  "1Y": benchmark.return1y,
                }}
              />
              <p className="mt-3 border-t border-line pt-2 text-[9.5px] leading-relaxed text-muted">
                Bar: company return. Marker: S&amp;P 500 over a comparable
                window.
                {relative1y != null && (
                  <>
                    {" "}
                    1Y relative:{" "}
                    <span className="tabular font-semibold text-ink-soft">
                      {formatPercentagePoints(relative1y)}
                    </span>
                    .
                  </>
                )}
              </p>
            </div>
          </div>
          <TechnicalSnapshot record={record} />
        </div>
      </div>
    </section>
  );
}
