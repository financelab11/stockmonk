import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, LockKeyhole } from "lucide-react";
import { AlphaTechnicalChart } from "@/components/alpha/alpha-charts";
import { JsonLd } from "@/components/seo/json-ld";
import { StockLogoStatic } from "@/components/stock-logo-static";
import { AlphaDisclaimer } from "@/components/alpha/alpha-disclaimer";
import { getAlphaReport } from "@/lib/alpha/data";
import type { AlphaReport, AlphaReportSection } from "@/lib/alpha/types";
import { formatCurrency, formatDate, formatMultiple, formatPercent } from "@/lib/format";
import { breadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ ticker: string; recommendationId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ticker, recommendationId } = await params;
  const report = getAlphaReport(ticker, recommendationId);
  if (!report) return { title: "Alpha report" };
  const archiveLabel =
    report.track === "paper"
      ? "PAPER RECOMMENDATION"
      : "RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY PUBLISHED";
  return {
    title: `${report.name} (${report.ticker}) · Alpha report`,
    description: `${archiveLabel}. Recommendation ${formatDate(
      report.dataAsOf,
    )}. Built from StockMonk's existing four-factor score with a point-in-time snapshot.`,
    alternates: {
      canonical: `/alpha/reports/${report.ticker}/${report.id}`,
    },
    robots: { index: true, follow: true },
  };
}

const SECTION_LABELS: Record<string, string> = {
  overview: "Investment overview",
  fundamentals: "Company fundamentals",
  "business-quality": "Business quality",
  technical: "Technical analysis",
  thesis: "Investment thesis",
  "valuation-targets": "Valuation and price targets",
  sources: "Historical data sources",
};

function MetricGrid({ section }: { section: AlphaReportSection }) {
  if (!section.metrics?.length) return null;
  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {section.metrics.map((metric) => (
        <div key={metric.label} className="border border-line bg-surface px-3 py-2.5">
          <p className="text-[11px] font-medium text-faint">{metric.label}</p>
          <p className="tabular mt-1 text-[15px] font-semibold leading-snug text-ink">
            {metric.value}
          </p>
          {metric.detail && <p className="mt-1 text-[11.5px] text-muted">{metric.detail}</p>}
        </div>
      ))}
    </div>
  );
}

function Table({
  table,
}: {
  table: NonNullable<AlphaReportSection["table"]>;
}) {
  return (
    <div className="mt-4 overflow-x-auto border border-line">
      <table className="data-table min-w-[760px]">
        <caption className="sr-only">{table.caption ?? "Financial table"}</caption>
        <thead>
          <tr>
            {table.columns.map((column, index) => (
              <th key={column} scope="col" className={index === 0 ? "" : "text-right"}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={`${row[0]}-${rowIndex}`}>
              {row.map((cell, index) => (
                <td
                  key={`${index}-${String(cell)}`}
                  className={index === 0 ? "font-medium text-ink" : "tabular text-right text-ink-soft"}
                >
                  {cell ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FactorScorecard({ report }: { report: AlphaReport }) {
  return (
    <aside className="mt-5 border border-line">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line bg-paper-deep px-4 py-2.5">
        <div>
          <p className="text-[12.5px] font-semibold text-ink">Existing four-factor scorecard</p>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Profile {report.snapshot.composite.weightProfile ?? "baseline"} ·
            methodology {report.snapshot.composite.formula}
          </p>
        </div>
        <div className="text-right">
          <p className="tabular text-[23px] font-semibold leading-none text-ink">
            {report.snapshot.composite.score?.toFixed(1) ?? "N/A"}
          </p>
          <p className="mt-0.5 text-[11px] text-faint">
            {report.snapshot.composite.classification} ·{" "}
            {Math.round(report.snapshot.composite.coverage * 100)}% coverage
          </p>
        </div>
      </div>
      <div className="divide-y divide-line">
        {report.snapshot.factorSnapshots.map((factor) => {
          const available = factor.evidence.filter((item) => item.available);
          return (
            <details key={factor.key} className="group px-4 py-2.5" open={factor.key === "quality"}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-ink">{factor.label}</span>
                  {!factor.included && (
                    <span className="border border-line px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-faint">
                      excluded
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                  <span className="text-faint">{Math.round(factor.coverage * 100)}% coverage</span>
                  <span className="tabular text-[15px] font-semibold text-ink">
                    {factor.score?.toFixed(1) ?? "—"}
                  </span>
                  <span className="text-faint">weight {Math.round(factor.weight * 100)}%</span>
                </div>
              </summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line">
                      <th className="py-1.5 pr-3 text-[11px] font-semibold text-faint">Input</th>
                      <th className="py-1.5 pr-3 text-[11px] font-semibold text-faint">Value</th>
                      <th className="py-1.5 text-right text-[11px] font-semibold text-faint">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {available.slice(0, 6).map((item) => (
                      <tr key={item.id} className="border-b border-line last:border-0">
                        <td className="py-1.5 pr-3 text-[12px] text-ink-soft">{item.label}</td>
                        <td className="py-1.5 pr-3 text-[12px] text-ink">
                          {item.value == null ? "—" : `${item.value}${item.unit === "%" ? "%" : item.unit ? ` ${item.unit}` : ""}`}
                        </td>
                        <td className="tabular py-1.5 text-right text-[12px] text-muted">
                          {item.points ?? "—"} / {item.maxPoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          );
        })}
      </div>
      <p className="border-t border-line px-4 py-2 text-[11px] leading-relaxed text-faint">
        Scores are descriptive, not ratings. The Alpha composite is the existing
        weighted score, renormalised over factors that meet the existing coverage
        threshold.
      </p>
    </aside>
  );
}

function SectionBody({
  section,
  report,
}: {
  section: AlphaReportSection;
  report: AlphaReport;
}) {
  if (section.key === "technical") {
    return (
      <>
        {section.paragraphs.map((paragraph) => (
          <p key={paragraph} className="prose-editorial mt-3 text-[15.5px] leading-relaxed text-ink-soft">
            {paragraph}
          </p>
        ))}
        <div className="mt-4">
          <AlphaTechnicalChart technical={report.snapshot.technical} />
        </div>
        <MetricGrid section={section} />
      </>
    );
  }
  if (section.key === "sources") {
    return (
      <>
        {section.paragraphs.map((paragraph) => (
          <p key={paragraph} className="prose-editorial mt-3 text-[15px] leading-relaxed text-ink-soft">
            {paragraph}
          </p>
        ))}
        <div className="mt-4 border border-line">
          {report.sources.map((source, index) => (
            <div
              key={`${source.url}-${index}`}
              className="border-b border-line px-4 py-3 last:border-b-0"
            >
              <a
                href={source.url}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink hover:text-coral-deep"
              >
                {source.name}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
              <p className="mt-1 text-[11.5px] text-muted">
                {source.publisher} · {source.date ? formatDate(source.date) : "undated"} ·
                retrieved {formatDate(source.retrievedAt)}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-faint">{source.note}</p>
            </div>
          ))}
        </div>
      </>
    );
  }
  return (
    <>
      {section.paragraphs.map((paragraph) => (
        <p key={paragraph} className="prose-editorial mt-3 text-[15.5px] leading-relaxed text-ink-soft">
          {paragraph}
        </p>
      ))}
      {section.table && <Table table={section.table} />}
      {section.metrics && <MetricGrid section={section} />}
      {section.bullets && (
        <div className={`mt-4 grid gap-2.5 ${section.key === "thesis" ? "md:grid-cols-2" : ""}`}>
          {section.bullets.map((bullet) => (
            <div key={bullet.title} className="border border-line bg-surface px-3.5 py-3">
              <p className="text-[12.5px] font-semibold text-ink">{bullet.title}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{bullet.detail}</p>
            </div>
          ))}
        </div>
      )}
      {section.key === "fundamentals" && report.snapshot.quarterly.length > 0 && (
        <details className="mt-4 border border-line">
          <summary className="cursor-pointer px-3.5 py-2.5 text-[12.5px] font-semibold text-muted hover:text-ink">
            Quarterly statements available at the recommendation date
          </summary>
          <div className="overflow-x-auto border-t border-line">
            <table className="data-table min-w-[680px]">
              <thead>
                <tr>
                  <th>Period</th>
                  <th className="text-right">Revenue</th>
                  <th className="text-right">Net income</th>
                  <th className="text-right">EPS</th>
                  <th className="text-right">FCF</th>
                  <th className="text-right">Published</th>
                </tr>
              </thead>
              <tbody>
                {report.snapshot.quarterly.map((row) => (
                  <tr key={`${row.label}-${row.periodEnd}`}>
                    <td className="font-medium text-ink">{row.label}</td>
                    <td className="tabular text-right">{formatCurrency(row.revenue, 0)}</td>
                    <td className="tabular text-right">{formatCurrency(row.netIncome, 0)}</td>
                    <td className="tabular text-right">{formatCurrency(row.epsDiluted, 2)}</td>
                    <td className="tabular text-right">{formatCurrency(row.freeCashFlow, 0)}</td>
                    <td className="tabular text-right text-muted">{formatDate(row.published)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </>
  );
}

export default async function AlphaReportPage({ params }: Props) {
  const { ticker, recommendationId } = await params;
  const report = getAlphaReport(ticker, recommendationId);
  if (!report) notFound();
  const sections = report.sections.filter((section) => SECTION_LABELS[section.key]);
  const displayLabel =
    report.track === "paper"
      ? "PAPER RECOMMENDATION"
      : "RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY PUBLISHED";
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alpha", path: "/alpha" },
          {
            name: `${report.name} Alpha report`,
            path: `/alpha/reports/${report.ticker}/${report.id}`,
          },
        ])}
      />
      <header className="border-b border-line bg-paper-deep">
        <div className="container-page py-7 lg:py-9">
          <a href="/alpha" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted hover:text-ink">
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Back to Alpha
          </a>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <StockLogoStatic ticker={report.ticker} size={46} initials={report.ticker.slice(0, 2)} />
              <div className="min-w-0">
                <h1 className="text-[30px] font-semibold leading-[1.05] tracking-[-0.035em] text-ink sm:text-[38px]">
                  {report.name}
                </h1>
                <p className="mt-1 text-[13px] font-semibold text-muted">
                  {report.ticker} · Alpha Report
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`${report.track === "paper" ? "chip chip-info" : "chip chip-caution"} max-w-full whitespace-normal`}>
                {displayLabel}
              </span>
              <span className="chip chip-info">
                Data as of {formatDate(report.dataAsOf)}
              </span>
            </div>
          </div>
          <div className="mt-4 flex items-start gap-2 border border-line bg-surface px-3.5 py-2.5">
            <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-coral-deep" />
            <p className="text-[12.5px] leading-relaxed text-muted">
              <span className="font-semibold text-ink">
                Alpha Report | Historical Snapshot | Data as of {formatDate(report.dataAsOf)}.
              </span>{" "}
              This report is immutable. It contains only information published on or
              before the recommendation date. It is not updated when prices, estimates
              or filings change.
            </p>
          </div>
        </div>
      </header>

      <div className="container-page py-7 lg:py-10">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-10">
          <aside>
            <nav aria-label="Report sections" className="sticky top-24 hidden lg:block">
              <p className="text-[12.5px] font-semibold text-faint">In this report</p>
              <ol className="mt-2 border-l border-line">
                {sections.map((section, index) => (
                  <li key={section.key}>
                    <a
                      href={`#${section.key}`}
                      className="-ml-px flex gap-2 border-l-2 border-transparent py-1.5 pl-3 text-[13px] leading-snug text-muted hover:border-coral hover:text-ink"
                    >
                      <span className="tabular text-[11.5px] text-faint">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {SECTION_LABELS[section.key]}
                    </a>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
                Recommendation ID
                <br />
                <span className="break-all text-[10.5px]">{report.id}</span>
              </p>
            </nav>
            <nav
              aria-label="Report sections"
              className="screw-scroll -mx-1 flex gap-1 overflow-x-auto lg:hidden"
            >
              {sections.map((section, index) => (
                <a
                  key={section.key}
                  href={`#${section.key}`}
                  className="shrink-0 border border-line bg-surface px-2 py-1 text-[11.5px] font-semibold text-muted"
                >
                  {String(index + 1).padStart(2, "0")} {SECTION_LABELS[section.key]}
                </a>
              ))}
            </nav>
          </aside>

          <article className="min-w-0">
            {sections.map((section, index) => (
              <section
                key={section.key}
                id={section.key}
                className="scroll-mt-28 border-b border-line pb-7 pt-6 first:pt-0 last:border-b-0"
              >
                <div className="flex items-baseline gap-3">
                  <span className="section-number">{String(index + 1).padStart(2, "0")}</span>
                  <h2 className="text-[22px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
                    {SECTION_LABELS[section.key]}
                  </h2>
                </div>
                <SectionBody section={section} report={report} />
                {section.key === "overview" && <FactorScorecard report={report} />}
                {section.key === "fundamentals" && (
                  <div className="mt-5 border border-line bg-surface px-4 py-3">
                    <p className="text-[12.5px] font-semibold text-ink">Point-in-time valuation</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[12.5px] sm:grid-cols-4">
                      <span className="text-muted">
                        P/E{" "}
                        <span className="tabular font-semibold text-ink">
                          {formatMultiple(report.snapshot.valuation.pe)}
                        </span>
                      </span>
                      <span className="text-muted">
                        EV/EBITDA{" "}
                        <span className="tabular font-semibold text-ink">
                          {formatMultiple(report.snapshot.valuation.evEbitda)}
                        </span>
                      </span>
                      <span className="text-muted">
                        EV/Sales{" "}
                        <span className="tabular font-semibold text-ink">
                          {formatMultiple(report.snapshot.valuation.evSales)}
                        </span>
                      </span>
                      <span className="text-muted">
                        FCF yield{" "}
                        <span className="tabular font-semibold text-ink">
                          {formatPercent(report.snapshot.valuation.fcfYield)}
                        </span>
                      </span>
                    </div>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
                      Computed from the split-adjusted close and the last statements
                      published by the recommendation date. No current multiple is used.
                    </p>
                  </div>
                )}
              </section>
            ))}
            <div className="mt-7">
              <AlphaDisclaimer compact />
            </div>
            <div className="mt-4 text-[12px] leading-relaxed text-faint">
              <p>{report.disclaimer}</p>
              <p className="mt-2">
                Report version {report.reportVersion} · generator {report.generator} ·
                content hash{" "}
                <span className="break-all">{report.contentHash.slice(0, 24)}</span>
              </p>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
