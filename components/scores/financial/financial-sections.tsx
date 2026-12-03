import type { ChartPoint } from "@/lib/company-identity";
import type {
  BenchmarkReturns,
  CompanyFinancials,
  FinancialAnnualPoint,
} from "@/lib/company-financials";
import type { V2ScoreRecord } from "@/lib/scoring-v2/types";
import {
  formatCompactFinancial,
  formatDate,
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
  description: string;
}) {
  return (
    <div id={id} className="scroll-mt-4">
      <p className="eyebrow">{eyebrow}</p>
      <h2
        id={`${id}-heading`}
        className="mt-1 text-[22px] font-semibold tracking-[-0.025em] text-ink"
      >
        {title}
      </h2>
      <p className="mt-1 max-w-3xl text-[11.5px] leading-relaxed text-muted">
        {description}
      </p>
    </div>
  );
}

function DataProvenance({ financials }: { financials: CompanyFinancials }) {
  if (!financials.sources.length && !financials.updatedAt) return null;
  return (
    <p className="mt-3 text-[9.5px] leading-relaxed text-muted">
      {financials.sources.length > 0 && (
        <>
          Data sources:{" "}
          {financials.sources.map((source, index) => (
            <span key={source.name}>
              {index > 0 && " · "}
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-ink-soft underline decoration-line underline-offset-2 hover:text-ink"
              >
                {source.name}
              </a>
              {source.date ? ` (${formatDate(source.date)})` : ""}
            </span>
          ))}
          .{" "}
        </>
      )}
      {financials.updatedAt
        ? `Dataset updated ${formatDate(financials.updatedAt)}. `
        : ""}
      {financials.annual.length > 0 || financials.quarterly.length > 0
        ? "Reported values are shown as filed; chart comparisons use the reported period series."
        : "No reported statements are present for this listing."}
    </p>
  );
}

function financialTable(
  rows: FinancialAnnualPoint[],
  financials: CompanyFinancials,
) {
  return (
    <CompactDataTable
      caption={`Reported fiscal years · ${financials.currency}`}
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
      caption={`Reported quarters · ${financials.currency}`}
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
  const latest = quarterly.at(-1);
  return (
    <div className="mt-4 space-y-6">
      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-ink">
            Recent quarterly performance
          </h3>
          <p className="text-[10px] text-muted">
            {quarterly.length} reported quarters · {financials.currency}
          </p>
        </div>
        <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
          Annual statements are not yet available for this listing. The charts
          and tables below use the quarterly filings that have been reported; no
          annual figures have been estimated.
        </p>
        <div className="mt-3">
          <CurrentSnapshot financials={financials} />
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <ChartPanel
          title="Revenue by quarter"
          subtitle="Reported quarterly revenue."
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
          subtitle="Operating and net profit from the quarterly filings."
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
          subtitle="Gross, operating, EBITDA and net margins by quarter."
          table={marginTable(quarterly, "Quarter")}
        >
          <MarginTrendChart data={quarterly} />
        </ChartPanel>
        <ChartPanel
          title="Cash generation"
          subtitle="Operating and free cash flow, with the FCF margin."
          table={cashTable(quarterly, financials, "Quarter")}
          note={
            latest?.cashConversion != null
              ? `Latest FCF / operating cash flow: ${formatPercent(
                  latest.cashConversion,
                )} in ${latest.label}.`
              : undefined
          }
        >
          <CashFlowTrendChart data={quarterly} currency={financials.currency} />
        </ChartPanel>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ChartPanel
          title="Leverage trend"
          subtitle="Debt / equity and debt / assets by quarter."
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
  const latest = annual.at(-1);

  return (
    <section aria-labelledby="financials-heading">
      <SectionHeading
        id="financials"
        eyebrow="Financial performance"
        title="The business behind the score"
        description="Reported fiscal-year and quarterly trends. Hover or tap any chart for exact values; open “View data” for the underlying table."
      />

      {annual.length >= 2 ? (
        <div className="mt-4 space-y-6">
          <div>
            <h3 className="text-[13px] font-semibold text-ink">
              Revenue and earnings
            </h3>
            <p className="mt-0.5 text-[10px] text-muted">
              Reported fiscal years · {financials.currency}
            </p>
            <div className="mt-2 grid gap-3 lg:grid-cols-2">
              <ChartPanel
                title="Revenue and growth"
                subtitle="Bars are reported revenue; the line is year-over-year growth."
                table={financialTable(annual, financials)}
              >
                <RevenueTrendChart
                  data={annual}
                  currency={financials.currency}
                />
              </ChartPanel>
              <ChartPanel
                title="Profit and EPS growth"
                subtitle="Operating and net profit are reported; the line is diluted EPS growth."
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
            <h3 className="text-[13px] font-semibold text-ink">
              Profitability and returns
            </h3>
            <p className="mt-0.5 text-[10px] text-muted">
              Margin and return trends over the reported years.
            </p>
            <div className="mt-2 grid gap-3 lg:grid-cols-2">
              <ChartPanel
                title="Margin structure"
                subtitle="Gross, operating, EBITDA and net margins."
                table={marginTable(annual)}
              >
                <MarginTrendChart data={annual} />
              </ChartPanel>
              <ChartPanel
                title="Return on capital"
                subtitle="ROE, ROA and ROIC are calculated from the reported statements."
                table={marginTable(annual)}
              >
                <ReturnTrendChart data={annual} />
              </ChartPanel>
            </div>
          </div>

          <div>
            <h3 className="text-[13px] font-semibold text-ink">Cash flow</h3>
            <p className="mt-0.5 text-[10px] text-muted">
              Operating and free cash flow, with the FCF margin.
            </p>
            <div className="mt-2">
              <ChartPanel
                title="Cash generation"
                subtitle="Bars are operating and free cash flow; the line is FCF margin."
                table={cashTable(annual, financials)}
                note={
                  latest?.cashConversion != null
                    ? `Latest FCF / operating cash flow: ${formatPercent(
                        latest.cashConversion,
                      )} in ${latest.label}.`
                    : undefined
                }
              >
                <CashFlowTrendChart
                  data={annual}
                  currency={financials.currency}
                />
              </ChartPanel>
            </div>
          </div>

          <div>
            <h3 className="text-[13px] font-semibold text-ink">
              Financial health
            </h3>
            <p className="mt-0.5 text-[10px] text-muted">
              Leverage, coverage and liquidity. Current and quick ratios are
              shown only where the dataset reports them.
            </p>
            <div className="mt-2 grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <ChartPanel
                title="Leverage trend"
                subtitle="Debt / equity and debt / assets over the reported years."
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
      <DataProvenance financials={financials} />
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
        description="Reported growth is separated from forward consensus estimates. Growth rates are withheld when the prior-year base is zero or negative."
      />
      <div className="mt-3">
        {annual.length >= 2 ? (
          <>
            <CagrStats financials={financials} />
            <p className="mt-1.5 text-[9.5px] leading-relaxed text-muted">
              CAGR uses the first and last reported fiscal year in each window.
              Growth is withheld when either endpoint is zero or negative,
              because a percentage change from a non-positive base is not
              meaningful.
            </p>
          </>
        ) : (
          <p className="rounded-lg border border-line bg-paper-deep/50 px-3 py-2.5 text-[10.5px] leading-relaxed text-muted">
            A comparable annual growth history is not yet available for this
            listing.
            {financials.quarterly.length >= 2
              ? " Recent quarterly figures are shown under Financial performance."
              : " Forward consensus is shown below where the provider covers the name."}
          </p>
        )}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ChartPanel
          title="Reported growth"
          subtitle="Year-over-year revenue, diluted EPS and free-cash-flow growth; EBITDA growth is in the data table."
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
          note={
            yearsWithGrowth
              ? `Revenue grew in ${positiveYears} of ${yearsWithGrowth} comparable reported years.`
              : undefined
          }
        >
          <GrowthTrendChart data={annual} />
        </ChartPanel>
        <div className="space-y-3">
          <ForwardGrowth financials={financials} />
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.05em] text-muted">
              Growth quality
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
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
            <p className="mt-2 text-[9.5px] leading-relaxed text-muted">
              Reported history and consensus estimates are different evidence
              sets. The forward figures are third-party estimates and can
              change.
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
        description="Current multiples are shown against the company's own history and peer-relative evidence. A lower multiple is not automatically a better investment."
      />
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <ValuationRanges financials={financials} />
        <div className="space-y-4">
          <ChartPanel
            title="Multiple history"
            subtitle="Monthly multiples over the available history. The dashed line marks the current value."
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
        <p className="text-[10px] font-semibold uppercase tracking-[0.05em] text-muted">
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
              <dt className="text-[10.5px] text-ink-soft">{row.label}</dt>
              <dd
                className={`tabular text-[11px] font-semibold ${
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
          <p className="px-4 py-4 text-[10.5px] text-muted">
            Technical indicators are not available for this company.
          </p>
        )}
      </dl>
      <p className="border-t border-line px-4 py-2 text-[9px] leading-relaxed text-muted">
        RSI above 50 is shown as positive momentum; below 30 is shown as
        oversold. Moving-average direction is descriptive, not a recommendation.
      </p>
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
        description="Price returns, moving-average structure, RSI and volume. These describe recent market behaviour, not a forecast."
      />
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <ChartPanel
          title="Price and moving averages"
          subtitle="Daily close with 50-day and 200-day simple moving averages."
        >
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
