import type { Metadata } from "next";
import { ShieldCheck, Sparkles } from "lucide-react";
import { AlphaDistributionChart, AlphaEquityChart, AlphaPeriodChart } from "@/components/alpha/alpha-charts";
import { HistoricalRecommendationCard, LiveRecommendationCard } from "@/components/alpha/alpha-cards";
import { JsonLd } from "@/components/seo/json-ld";
import { AlphaDisclaimer } from "@/components/alpha/alpha-disclaimer";
import { getAlphaIndex, getCurrentQuote } from "@/lib/alpha/data";
import type {
  AlphaPerformanceRange,
  AlphaRecommendationSummary,
} from "@/lib/alpha/types";
import { formatDate, formatMultiple, formatPercent, formatSignedPercent } from "@/lib/format";
import { breadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Alpha",
  description:
    "AI-assisted short-term stock opportunities built exclusively on StockMonk's existing 4-factor score. Fortnightly recommendations, transparent trade plans and a five-year reconstructed archive.",
  alternates: { canonical: "/alpha" },
  openGraph: {
    title: "Alpha · Stockmonk",
    description:
      "Fortnightly, data-backed stock opportunities from the existing StockMonk 4-factor engine.",
    url: "/alpha",
  },
};

const PAGE_SIZE = 20;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function num(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function capBand(value: number | null): "mega" | "large" | "mid" | "small" | "unknown" {
  if (value == null) return "unknown";
  if (value >= 200_000_000_000) return "mega";
  if (value >= 10_000_000_000) return "large";
  if (value >= 2_000_000_000) return "mid";
  return "small";
}

const CAP_LABELS: Record<ReturnType<typeof capBand>, string> = {
  mega: "Mega · $200B+",
  large: "Large · $10–200B",
  mid: "Mid · $2–10B",
  small: "Small · under $2B",
  unknown: "Unknown",
};

function segmentRows(
  recommendations: AlphaRecommendationSummary[],
  key: (rec: AlphaRecommendationSummary) => string,
) {
  const groups = new Map<
    string,
    { closed: number; wins: number; total: number }
  >();
  for (const rec of recommendations) {
    const label = key(rec);
    const current = groups.get(label) ?? { closed: 0, wins: 0, total: 0 };
    current.closed += 1;
    current.total += rec.netReturn ?? 0;
    if ((rec.netReturn ?? 0) > 0.005) current.wins += 1;
    groups.set(label, current);
  }
  return [...groups.entries()].map(([label, value]) => ({
    label,
    closed: value.closed,
    wins: value.wins,
    successRate: value.closed ? value.wins / value.closed : null,
    averageReturn: value.closed ? value.total / value.closed : null,
  }));
}

function SegmentTable({
  title,
  rows,
}: {
  title: string;
  rows: ReturnType<typeof segmentRows>;
}) {
  return (
    <div className="min-w-0">
      <p className="border-b border-line bg-paper-deep px-3 py-2 text-[12px] font-semibold text-ink">
        {title}
      </p>
      <table className="data-table">
        <thead>
          <tr>
            <th>Segment</th>
            <th className="text-right">Closed</th>
            <th className="text-right">Win rate</th>
            <th className="text-right">Avg net</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <td className="text-[12px] font-medium text-ink">{row.label}</td>
              <td className="tabular text-right text-[12px]">{row.closed}</td>
              <td className="tabular text-right text-[12px]">
                {formatPercent(row.successRate)}
              </td>
              <td
                className={`tabular text-right text-[12px] ${
                  (row.averageReturn ?? 0) >= 0 ? "text-positive" : "text-danger"
                }`}
              >
                {formatSignedPercent(row.averageReturn)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function metricValue(
  value: number | null,
  kind: "percent" | "days" | "multiple" | "number" = "percent",
): string {
  if (value == null) return "—";
  if (kind === "days") return `${value.toFixed(1)}d`;
  if (kind === "multiple") return formatMultiple(value);
  if (kind === "number") return value.toFixed(2);
  return formatPercent(value);
}

function signed(value: number | null): string {
  return value == null ? "—" : formatSignedPercent(value);
}

function pageHref(
  base: URLSearchParams,
  page: number,
): string {
  const params = new URLSearchParams(base);
  params.set("page", String(page));
  return `/alpha?${params.toString()}`;
}

function Metric({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: string;
}) {
  return (
    <div className="border border-line bg-surface px-3.5 py-3">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-faint">
        {label}
      </p>
      <p className={`tabular mt-1.5 text-[23px] font-semibold leading-none ${tone ?? "text-ink"}`}>
        {value}
      </p>
      {detail && <p className="mt-1.5 text-[12px] leading-snug text-muted">{detail}</p>}
    </div>
  );
}

export default async function AlphaPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const index = getAlphaIndex();
  if (!index) {
    return (
      <div className="container-page py-16">
        <p className="text-[14px] text-muted">Alpha data is not available yet.</p>
      </div>
    );
  }
  const range: AlphaPerformanceRange =
    one(params.range) === "1Y"
      ? "1Y"
      : one(params.range) === "3Y"
        ? "3Y"
        : "5Y";
  const performance = index.performance.ranges[range];
  const live = index.recommendations
    .filter((rec) => rec.status === "active")
    .sort((a, b) => b.recommendationDate.localeCompare(a.recommendationDate));
  const closed = index.recommendations.filter((rec) => rec.status === "closed");
  const from = one(params.from);
  const to = one(params.to);
  const outcome = one(params.outcome);
  const sector = one(params.sector);
  const cap = one(params.cap);
  const returnMin = num(one(params.returnMin));
  const returnMax = num(one(params.returnMax));
  const sectors = [...new Set(closed.map((rec) => rec.sector))].sort();
  const filtered = closed
    .filter((rec) => {
      if (from && rec.recommendationDate < from) return false;
      if (to && rec.recommendationDate > to) return false;
      if (outcome && rec.outcome !== outcome) return false;
      if (sector && rec.sector !== sector) return false;
      if (cap && capBand(rec.marketCap) !== cap) return false;
      const net = rec.netReturn == null ? null : rec.netReturn * 100;
      if (returnMin != null && (net == null || net < returnMin)) return false;
      if (returnMax != null && (net == null || net > returnMax)) return false;
      return true;
    })
    .sort((a, b) => b.recommendationDate.localeCompare(a.recommendationDate));
  const pageParam = Number(one(params.page) || "1");
  const page = Number.isFinite(pageParam) ? Math.max(1, pageParam) : 1;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const rows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const query = new URLSearchParams();
  if (range !== "5Y") query.set("range", range);
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  if (outcome) query.set("outcome", outcome);
  if (sector) query.set("sector", sector);
  if (cap) query.set("cap", cap);
  if (returnMin != null) query.set("returnMin", String(returnMin));
  if (returnMax != null) query.set("returnMax", String(returnMax));
  const latestCycle = index.cycles.find(
    (cycle) => cycle.recommendationDate === index.latestCycleDate,
  );
  const targetGap =
    performance.successRate == null ? null : performance.successRate - 0.75;
  const segmentByYear = segmentRows(closed, (rec) =>
    rec.recommendationDate.slice(0, 4),
  ).sort((a, b) => a.label.localeCompare(b.label));
  const segmentBySector = segmentRows(closed, (rec) => rec.sector)
    .filter((row) => row.closed >= 5)
    .sort((a, b) => b.closed - a.closed)
    .slice(0, 8);
  const capOrder = Object.values(CAP_LABELS);
  const segmentByCap = segmentRows(
    closed,
    (rec) => CAP_LABELS[capBand(rec.marketCap)],
  ).sort(
    (a, b) => capOrder.indexOf(a.label) - capOrder.indexOf(b.label),
  );

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alpha", path: "/alpha" },
        ])}
      />
      <header className="border-b border-line bg-paper-deep">
        <div className="container-page py-9 lg:py-12">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:items-end">
            <div>
              <p className="inline-flex items-center gap-2 border border-line bg-surface px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink">
                <Sparkles aria-hidden="true" className="size-3.5 text-coral-deep" />
                StockMonk Alpha
              </p>
              <h1 className="mt-4 text-[44px] font-semibold leading-[0.96] tracking-[-0.045em] text-ink sm:text-[58px]">
                Alpha
              </h1>
              <p className="mt-3 max-w-2xl text-[19px] font-medium leading-snug text-ink-soft sm:text-[21px]">
                AI-powered short-term stock opportunities
              </p>
              <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-muted">
                Research-backed stock recommendations for active investors. Every
                selection is an output of StockMonk&apos;s existing four-factor
                score — no new model, no separate Alpha Score.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted">
                <span>
                  <span className="font-semibold text-ink">Frequency</span> · every
                  2 weeks
                </span>
                <span>
                  <span className="font-semibold text-ink">Horizon</span> · 2 weeks to
                  2 months
                </span>
                <span>
                  <span className="font-semibold text-ink">Latest cycle</span> ·{" "}
                  {formatDate(index.latestCycleDate)}
                </span>
              </div>
            </div>
            <div className="border border-line bg-surface p-4">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                Latest cycle
              </p>
              <p className="tabular mt-1 text-[30px] font-semibold leading-none text-ink">
                {latestCycle?.picks ?? 0}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                recommendations from {latestCycle?.eligible ?? 0} eligible names
                across {latestCycle?.scored ?? 0} scored companies.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[12px] text-muted">
                <span>
                  <span className="block font-semibold text-ink">
                    {index.tracks.paper}
                  </span>
                  paper
                </span>
                <span>
                  <span className="block font-semibold text-ink">
                    {index.tracks.reconstructed}
                  </span>
                  reconstructed
                </span>
                <span>
                  <span className="block font-semibold text-ink">
                    {index.recommendations.filter((rec) => rec.status === "active").length}
                  </span>
                  active now
                </span>
                <span>
                  <span className="block font-semibold text-ink">{index.cycles.length}</span>
                  cycles
                </span>
              </div>
              <p className="mt-3 border-t border-line pt-2 text-[11.5px] leading-relaxed text-faint">
                Reconstructed and paper records are kept separate. The 5-year
                archive is a simulation, not a published track record. Actual live
                tracking starts with the first cycle generated after launch.
              </p>
            </div>
          </div>
        </div>
      </header>

      <nav
        aria-label="Alpha sections"
        className="sticky top-16 z-30 border-b border-line bg-surface/95 backdrop-blur md:top-[72px]"
      >
        <div className="container-page flex gap-1 overflow-x-auto py-2">
          {[
            ["#live", "Live recommendations"],
            ["#performance", "Performance"],
            ["#historical", "5-year archive"],
            ["#method", "Method & limits"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="shrink-0 border border-transparent px-2.5 py-1.5 text-[12.5px] font-semibold text-muted hover:border-line hover:text-ink"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>

      <div className="container-page py-9 lg:py-12">
        <section id="live" className="scroll-mt-32">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink">
                Open now
              </p>
              <h2 className="mt-1 text-[29px] font-semibold leading-none tracking-[-0.03em] text-ink">
                Live recommendations
              </h2>
              <p className="mt-2 text-[13.5px] text-muted">
                Positions without an exit trigger. Current prices are marked from the
                latest market data; entry, target, stop and factor scores never change.
              </p>
            </div>
            <span className="chip chip-positive">{live.length} active</span>
          </div>
          <div className="mt-4 grid gap-4">
            {live.length ? (
              live.map((rec) => (
                <LiveRecommendationCard key={rec.id} rec={rec} quote={getCurrentQuote(rec.ticker)} />
              ))
            ) : (
              <div className="card p-6 text-[14px] text-muted">
                No open recommendations. The next cycle is scheduled after the next
                fortnightly review.
              </div>
            )}
          </div>
        </section>

        <section id="performance" className="mt-12 scroll-mt-32">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                Reconstructed simulation
              </p>
              <h2 className="mt-1 text-[29px] font-semibold leading-none tracking-[-0.03em] text-ink">
                Performance
              </h2>
              <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-muted">
                Closed reconstructed recommendations only. The 75% success objective
                is a target, not a guarantee; the observed result is reported without
                adjustment.
              </p>
            </div>
            <div className="flex border border-line bg-surface">
              {(["1Y", "3Y", "5Y"] as AlphaPerformanceRange[]).map((item) => (
                <a
                  key={item}
                  href={item === "5Y" ? "/alpha#performance" : `/alpha?range=${item}#performance`}
                  aria-current={range === item ? "page" : undefined}
                  className={`border-r border-line px-3 py-1.5 text-[12.5px] font-semibold last:border-r-0 ${
                    range === item ? "bg-ink text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  {item}
                </a>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Metric
              label="Total recommendations"
              value={String(performance.total)}
              detail={`${performance.closed} closed · ${performance.active} active`}
            />
            <Metric
              label="Closed recommendations"
              value={String(performance.closed)}
              detail={`${performance.active} active excluded from win rate`}
            />
            <Metric
              label="Winning recommendations"
              value={String(performance.winning)}
              detail={`${performance.losing} losing · ${performance.breakeven} breakeven`}
            />
            <Metric
              label="Success rate"
              value={metricValue(performance.successRate)}
              detail={
                targetGap == null
                  ? "No closed sample"
                  : `${targetGap >= 0 ? "+" : ""}${(targetGap * 100).toFixed(1)}pp vs 75% objective`
              }
              tone={performance.successRate != null && performance.successRate >= 0.5 ? "text-positive" : "text-ink"}
            />
            <Metric
              label="Average holding period"
              value={metricValue(performance.averageHoldingDays, "days")}
              detail={`Median ${metricValue(performance.medianHoldingDays, "days")}`}
            />
            <Metric label="Average return / recommendation" value={signed(performance.averageReturn)} />
            <Metric
              label="Average gross return"
              value={signed(performance.averageGrossReturn)}
              detail="Price return before 20 bps round-trip costs"
            />
            <Metric label="Average winning return" value={signed(performance.averageWinningReturn)} tone="text-positive" />
            <Metric label="Average losing return" value={signed(performance.averageLosingReturn)} tone="text-danger" />
            <Metric label="Profit factor" value={metricValue(performance.profitFactor, "multiple")} />
            <Metric
              label="Best recommendation"
              value={performance.best ? signed(performance.best.return) : "—"}
              detail={performance.best ? `${performance.best.ticker} · ${performance.best.name}` : undefined}
              tone="text-positive"
            />
            <Metric
              label="Worst recommendation"
              value={performance.worst ? signed(performance.worst.return) : "—"}
              detail={performance.worst ? `${performance.worst.ticker} · ${performance.worst.name}` : undefined}
              tone="text-danger"
            />
            <Metric
              label="Net portfolio return"
              value={signed(performance.portfolioReturn)}
              detail={`SPY over selected range ${signed(performance.benchmarkReturn)}`}
            />
            <Metric
              label="Net portfolio CAGR"
              value={signed(performance.cagr)}
              detail="Overlapping-cohort portfolio, after costs"
            />
            <Metric
              label="Sharpe ratio"
              value={metricValue(performance.sharpe, "number")}
              detail="Annualised daily net returns, 0% cash rate"
            />
            <Metric
              label="Maximum drawdown"
              value={metricValue(performance.maxDrawdown)}
              detail="Daily marks on the net cohort portfolio"
              tone="text-danger"
            />
            <Metric
              label="Annual turnover"
              value={metricValue(performance.turnover, "multiple")}
              detail={`Net cost drag ${metricValue(performance.costDrag)}`}
            />
            <Metric
              label="Average exposure"
              value={metricValue(performance.averageExposure)}
              detail="Invested share of cohort equity"
            />
            <Metric
              label="Benchmark comparison"
              value={signed(performance.averageExcessReturn)}
              detail={`SPY over selected range ${signed(performance.benchmarkReturn)}`}
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
            <AlphaEquityChart curve={performance.equityCurve} range={range} />
            <div className="grid gap-4">
              <div className="card p-4">
                <p className="text-[12.5px] font-semibold text-ink">Reconstructed track</p>
                <div className="mt-2 grid grid-cols-2 gap-3 text-[12.5px] text-muted">
                  <span>
                    <span className="block tabular text-[20px] font-semibold text-ink">
                      {performance.closed}
                    </span>
                    closed trades
                  </span>
                  <span>
                    <span className="block tabular text-[20px] font-semibold text-ink">
                      {signed(performance.expectancy)}
                    </span>
                    expectancy / trade
                  </span>
                  <span>
                    <span className="block tabular text-[20px] font-semibold text-ink">
                      {signed(performance.averageBenchmarkReturn)}
                    </span>
                    avg SPY over holding
                  </span>
                  <span>
                    <span className="block tabular text-[20px] font-semibold text-ink">
                      {signed(performance.averageExcessReturn)}
                    </span>
                    avg excess return
                  </span>
                </div>
                <p className="mt-3 border-t border-line pt-2 text-[11.5px] leading-relaxed text-faint">
                  Net equal-weight overlapping-cohort portfolio: each cycle
                  receives at most 20% of equity, entries are next-session opens,
                  and all figures include 20 bps round-trip costs. Dividends are
                  excluded.
                </p>
              </div>
              <div className="card p-4">
                <p className="text-[12.5px] font-semibold text-ink">Paper track</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {index.performance.paper.active} active paper recommendations from{" "}
                  {index.performance.paper.recommendations} generated. Paper positions
                  are a forward simulation and are excluded from the reconstructed
                  success rate until they close.
                </p>
                <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
                  {index.performance.paper.note}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <AlphaPeriodChart points={performance.monthly} period="monthly" />
            <AlphaPeriodChart points={performance.quarterly} period="quarterly" />
          </div>

          <div className="card mt-4 overflow-hidden">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-4 py-3">
              <div>
                <p className="text-[14px] font-semibold text-ink">
                  Closed performance by segment
                </p>
                <p className="mt-0.5 text-[12px] text-muted">
                  Five-year reconstructed archive. Win rate and average net return
                  after costs.
                </p>
              </div>
              <span className="text-[11.5px] text-faint">
                Active positions excluded
              </span>
            </div>
            <div className="grid gap-0 divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
              <SegmentTable title="By entry year" rows={segmentByYear} />
              <SegmentTable title="By sector (5+ trades)" rows={segmentBySector} />
              <SegmentTable title="By market capitalisation" rows={segmentByCap} />
            </div>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <AlphaDistributionChart distribution={performance.distribution} />
            <div className="card p-4">
              <p className="text-[14px] font-semibold text-ink">Winning versus losing</p>
              <div className="mt-4 flex h-8 w-full overflow-hidden border border-line">
                <div
                  className="bg-positive"
                  style={{ width: `${performance.closed ? (performance.winning / performance.closed) * 100 : 0}%` }}
                />
                <div
                  className="bg-danger"
                  style={{ width: `${performance.closed ? (performance.losing / performance.closed) * 100 : 0}%` }}
                />
                <div className="bg-line-strong flex-1" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-[12.5px]">
                <span className="text-positive">{performance.winning} wins</span>
                <span className="text-danger">{performance.losing} losses</span>
                <span className="text-muted">{performance.breakeven} breakeven</span>
              </div>
              <p className="mt-4 border-t border-line pt-3 text-[12px] leading-relaxed text-muted">
                A win is a positive net return after costs; a loss is negative. The
                breakeven band is ±0.5%. Active positions are excluded.
              </p>
            </div>
          </div>
        </section>

        <section id="historical" className="mt-12 scroll-mt-32">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                December 2021 — December 2026
              </p>
              <h2 className="mt-1 text-[29px] font-semibold leading-none tracking-[-0.03em] text-ink">
                Historical recommendations
              </h2>
              <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-muted">
                Every cycle is a point-in-time simulation. Reconstructed cycles
                were not originally published; paper cycles are forward tests.
                Original entry, target, stop and factor scores are frozen in the
                report.
              </p>
            </div>
            <span className="chip chip-caution max-w-full whitespace-normal">
              Reconstructed historical simulation – not originally published
            </span>
          </div>

          <form method="get" className="mt-4 border border-line bg-surface p-3.5">
            {range !== "5Y" && <input type="hidden" name="range" value={range} />}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
              <label className="text-[11.5px] font-medium text-muted">
                From
                <input
                  type="date"
                  name="from"
                  defaultValue={from}
                  className="mt-1 w-full border border-line bg-surface px-2 py-1.5 text-[12.5px] text-ink"
                />
              </label>
              <label className="text-[11.5px] font-medium text-muted">
                To
                <input
                  type="date"
                  name="to"
                  defaultValue={to}
                  className="mt-1 w-full border border-line bg-surface px-2 py-1.5 text-[12.5px] text-ink"
                />
              </label>
              <label className="text-[11.5px] font-medium text-muted">
                Outcome
                <select
                  name="outcome"
                  defaultValue={outcome}
                  className="mt-1 w-full border border-line bg-surface px-2 py-1.5 text-[12.5px] text-ink"
                >
                  <option value="">All outcomes</option>
                  <option value="WIN">Win</option>
                  <option value="LOSS">Loss</option>
                  <option value="BREAKEVEN">Breakeven</option>
                </select>
              </label>
              <label className="text-[11.5px] font-medium text-muted">
                Sector
                <select
                  name="sector"
                  defaultValue={sector}
                  className="mt-1 w-full border border-line bg-surface px-2 py-1.5 text-[12.5px] text-ink"
                >
                  <option value="">All sectors</option>
                  {sectors.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[11.5px] font-medium text-muted">
                Market cap
                <select
                  name="cap"
                  defaultValue={cap}
                  className="mt-1 w-full border border-line bg-surface px-2 py-1.5 text-[12.5px] text-ink"
                >
                  <option value="">All caps</option>
                  <option value="mega">Mega · $200B+</option>
                  <option value="large">Large · $10B–$200B</option>
                  <option value="mid">Mid · $2B–$10B</option>
                  <option value="small">Small · under $2B</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11.5px] font-medium text-muted">
                  Min return %
                  <input
                    type="number"
                    step="1"
                    name="returnMin"
                    defaultValue={returnMin ?? ""}
                    className="mt-1 w-full border border-line bg-surface px-2 py-1.5 text-[12.5px] text-ink"
                  />
                </label>
                <label className="text-[11.5px] font-medium text-muted">
                  Max return %
                  <input
                    type="number"
                    step="1"
                    name="returnMax"
                    defaultValue={returnMax ?? ""}
                    className="mt-1 w-full border border-line bg-surface px-2 py-1.5 text-[12.5px] text-ink"
                  />
                </label>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <p className="text-[12px] text-muted">
                {filtered.length} closed recommendations match · page {currentPage} of{" "}
                {pages}
              </p>
              <div className="flex gap-2">
                <a href="/alpha#historical" className="btn btn-quiet">
                  Clear
                </a>
                <button type="submit" className="btn btn-primary">
                  Apply filters
                </button>
              </div>
            </div>
          </form>

          <div className="mt-4 grid gap-3">
            {rows.length ? (
              rows.map((rec) => <HistoricalRecommendationCard key={rec.id} rec={rec} />)
            ) : (
              <div className="card p-6 text-[14px] text-muted">
                No closed recommendations match these filters.
              </div>
            )}
          </div>

          {pages > 1 && (
            <nav aria-label="Alpha pagination" className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[13px]">
              <a
                href={currentPage > 1 ? pageHref(query, currentPage - 1) : undefined}
                aria-disabled={currentPage <= 1}
                className={`btn btn-quiet ${currentPage <= 1 ? "pointer-events-none opacity-40" : ""}`}
              >
                Previous
              </a>
              <span className="text-muted">
                {currentPage} / {pages}
              </span>
              <a
                href={currentPage < pages ? pageHref(query, currentPage + 1) : undefined}
                aria-disabled={currentPage >= pages}
                className={`btn btn-quiet ${currentPage >= pages ? "pointer-events-none opacity-40" : ""}`}
              >
                Next
              </a>
            </nav>
          )}
        </section>

        <section id="method" className="mt-12 scroll-mt-32 border-t border-line pt-8">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
            Transparency
          </p>
          <h2 className="mt-1 text-[29px] font-semibold leading-none tracking-[-0.03em] text-ink">
            How Alpha works
          </h2>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            <div className="card p-4">
              <p className="text-[13px] font-semibold text-ink">The score is unchanged</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Alpha uses the existing growth ({Math.round(
                  index.weights.growth * 100,
                )}
                %), quality ({Math.round(index.weights.quality * 100)}%),
                valuation ({Math.round(index.weights.valuation * 100)}%) and
                technical ({Math.round(index.weights.technical * 100)}%)
                factors, the 70% coverage rule and the existing
                composite. It ranks eligible names by that composite only.
                Walk-forward validation retained these weights; the comparison
                is published separately.
              </p>
            </div>
            <div className="card p-4">
              <p className="text-[13px] font-semibold text-ink">Point-in-time data</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Statements are filtered by the date each period first became public.
                Prices and technical indicators use only sessions up to the
                recommendation date. Reports are immutable snapshots.
              </p>
            </div>
            <div className="card p-4">
              <p className="text-[13px] font-semibold text-ink">Transparent trade rules</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Entry at the next session&apos;s opening price. Target and stop are
                ATR-scaled (8–20% up, 4–12% down), maximum holding 60 days, 20 bps
                round-trip cost, stop assumed first when both levels are touched in
                one candle.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-line bg-surface px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-ink">
                Weight validation
              </p>
              <p className="mt-0.5 text-[12px] text-muted">
                The production profile is {index.weightProfile ?? "baseline"}. Chronological
                train, validation, walk-forward and one-time OOS results are
                published separately.
              </p>
            </div>
            <a
              href="/alpha/validation"
              className="btn btn-quiet shrink-0"
            >
              View validation
            </a>
          </div>
          <div className="mt-4 border border-line bg-paper-deep p-4">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <ShieldCheck aria-hidden="true" className="size-4 text-coral-deep" />
              Known limitations
            </p>
            <ul className="mt-2 grid gap-1.5 text-[12.5px] leading-relaxed text-muted lg:grid-cols-2">
              <li>
                The historical universe is the current 500-name research coverage plus
                the archived names with price history. Delisted price history is not
                available from the current feed, so this is not a survivorship-bias-free
                historical membership file.
              </li>
              <li>
                Point-in-time consensus estimates are not archived before the current
                provider history. The growth factor is excluded from most historical
                composites by the existing 70% coverage rule, and the effective
                weights are disclosed on every report.
              </li>
              <li>
                Seventeen non-USD reporters are excluded from the historical archive
                because point-in-time FX conversion is not reconstructed. The live
                score still covers them.
              </li>
              <li>
                Market capitalisation uses reported diluted shares with split
                adjustments; issuance and buyback drift is not fully reconstructed.
                Split-affected trades show the adjusted series and the original traded
                price.
              </li>
              <li>
                Returns are price returns, exclude dividends and assume fills at the
                stated prices. Slippage, liquidity and taxes can differ.
              </li>
            </ul>
          </div>
          <div className="mt-4">
            <AlphaDisclaimer />
          </div>
        </section>

        <div className="mt-8 border-t border-line pt-4 text-[12px] text-faint">
          <p>
            Alpha is research, not investment advice. Reconstructed performance is
            hypothetical and is not a record of recommendations actually published in
            the past. See the{" "}
            <a href="/framework/scores" className="font-semibold text-ink underline">
              four-factor methodology
            </a>{" "}
            and{" "}
            <a href="/data-sources" className="font-semibold text-ink underline">
              data sources
            </a>
            .
          </p>
        </div>
      </div>
    </>
  );
}
