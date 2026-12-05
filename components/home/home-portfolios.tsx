import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PortfolioLogo } from "@/components/portfolios/portfolio-logo";
import { VolatilityBadge } from "@/components/portfolios/volatility-badge";
import { formatSignedPercent } from "@/lib/format";
import type { PortfolioSummary } from "@/lib/portfolios/types";

function tone(value: number | null): string {
  if (value == null) return "text-muted";
  return value >= 0 ? "text-positive" : "text-danger";
}

export function HomePortfolioGrid({
  portfolios,
}: {
  portfolios: PortfolioSummary[];
}) {
  return (
    <div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {portfolios.slice(0, 6).map((portfolio) => {
          const meta = [
            portfolio.primaryCategory,
            ...portfolio.tags.filter(
              (tag) =>
                tag !== portfolio.primaryCategory &&
                tag !== portfolio.strategyType,
            ),
          ]
            .slice(0, 3)
            .join(" · ");

          return (
            <a
              key={portfolio.slug}
              href={`/portfolio/${portfolio.slug}`}
              className="card group flex h-full flex-col p-4 transition-colors hover:border-line-strong sm:p-5"
            >
              <div className="flex items-start gap-3">
                <PortfolioLogo
                  slug={portfolio.slug}
                  category={portfolio.primaryCategory}
                  size={46}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-faint">{meta}</p>
                  <h3 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-[1.2] tracking-[-0.015em] text-ink group-hover:underline">
                    {portfolio.name}
                  </h3>
                </div>
                <ArrowUpRight
                  aria-hidden="true"
                  className="mt-1 size-4 shrink-0 text-faint group-hover:text-ink"
                />
              </div>

              <p className="mt-3 line-clamp-3 min-h-[63px] text-[14px] leading-[1.55] text-muted">
                {portfolio.description}
              </p>

              <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3">
                <div>
                  <p className="text-[12px] text-faint">
                    1Y return · simulated
                  </p>
                  <p
                    className={`tabular mt-1 text-[19px] font-semibold leading-none ${tone(portfolio.return1y)}`}
                  >
                    {formatSignedPercent(portfolio.return1y)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[12px] text-faint">Volatility</p>
                  <div className="mt-1.5">
                    <VolatilityBadge level={portfolio.volatility} />
                  </div>
                </div>
              </div>
            </a>
          );
        })}
      </div>

      <div className="mt-6 flex justify-center">
        <a
          href="https://stockmonk.vercel.app/portfolio"
          className="btn btn-primary px-5"
        >
          Explore all model portfolios
          <ArrowRight aria-hidden="true" className="size-4" />
        </a>
      </div>
    </div>
  );
}
