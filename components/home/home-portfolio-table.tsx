import { formatCurrency, formatSignedPercent } from "@/lib/format";
import type { PortfolioSummary } from "@/lib/portfolios/types";

const GRID = "md:grid-cols-[minmax(0,2fr)_110px_60px_66px_60px_60px_74px]";

function tone(value: number | null | undefined): string {
  if (value == null) return "text-muted";
  return value >= 0 ? "text-positive" : "text-danger";
}

export function HomePortfolioTable({
  portfolios,
}: {
  portfolios: PortfolioSummary[];
}) {
  const rows = portfolios.slice(0, 8);

  return (
    <div className="border border-line">
      <div
        className={`hidden items-center gap-x-3 border-b border-line bg-surface px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-faint md:grid ${GRID}`}
      >
        <span>Strategy</span>
        <span>Focus</span>
        <span className="text-right">1M</span>
        <span className="text-right">1Y</span>
        <span className="text-right">Holdings</span>
        <span className="text-right">Volatility</span>
        <span className="text-right">Min. capital</span>
      </div>

      {rows.map((portfolio) => (
        <a
          key={portfolio.slug}
          href={`/portfolio/${portfolio.slug}`}
          className={`group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-b border-line px-2.5 py-2.5 last:border-b-0 hover:bg-paper-deep md:py-2 ${GRID}`}
        >
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-semibold text-ink group-hover:underline">
              {portfolio.name}
            </span>
            <span className="mt-0.5 block truncate text-[10.5px] text-faint md:hidden">
              {portfolio.primaryCategory} · {portfolio.holdingsCount} holdings ·{" "}
              {portfolio.minimumInvestment
                ? formatCurrency(portfolio.minimumInvestment, 0)
                : "—"}
            </span>
            <span className="mt-0.5 hidden truncate text-[10.5px] text-faint md:block">
              {portfolio.tags.slice(0, 3).join(" · ")}
            </span>
          </span>
          <span className="hidden text-[11px] text-muted md:block">
            {portfolio.primaryCategory}
          </span>
          <span
            className={`tabular hidden text-right text-[11.5px] md:block ${tone(portfolio.return1m)}`}
          >
            {formatSignedPercent(portfolio.return1m)}
          </span>
          <span
            className={`tabular shrink-0 text-right text-[12px] font-semibold ${tone(portfolio.return1y)}`}
          >
            {formatSignedPercent(portfolio.return1y)}
            <span className="mt-0.5 block text-[10.5px] font-normal text-faint md:hidden">
              1Y simulated
            </span>
          </span>
          <span className="tabular hidden text-right text-[11.5px] text-ink-soft md:block">
            {portfolio.holdingsCount}
          </span>
          <span className="hidden text-right text-[11px] text-ink-soft md:block">
            {portfolio.volatility}
          </span>
          <span className="tabular hidden text-right text-[11.5px] text-ink-soft md:block">
            {formatCurrency(portfolio.minimumInvestment, 0)}
          </span>
        </a>
      ))}
    </div>
  );
}
