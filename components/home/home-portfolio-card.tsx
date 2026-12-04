import { PortfolioBookmarkButton } from "@/components/portfolios/portfolio-bookmark";
import { PortfolioLogo } from "@/components/portfolios/portfolio-logo";
import { formatSignedPercent } from "@/lib/format";
import type { PortfolioSummary } from "@/lib/portfolios/types";

export function HomePortfolioCard({
  portfolio,
}: {
  portfolio: PortfolioSummary;
}) {
  const tone =
    portfolio.return1y == null
      ? "text-steel"
      : portfolio.return1y >= 0
        ? "text-positive"
        : "text-danger";

  return (
    <article className="home-card home-card-hover group relative h-full">
      <div className="absolute right-4 top-4 z-10">
        <PortfolioBookmarkButton
          slug={portfolio.slug}
          name={portfolio.name}
          compact
        />
      </div>
      <a
        href={`/portfolio/${portfolio.slug}`}
        className="flex h-full flex-col p-5"
      >
        <div className="flex items-center gap-3 pr-9">
          <PortfolioLogo
            slug={portfolio.slug}
            category={portfolio.primaryCategory}
            size={36}
          />
          <h3 className="text-[15px] font-semibold leading-tight tracking-[-0.01em] text-graphite group-hover:text-brand-deep">
            {portfolio.name}
          </h3>
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-2">
          <div>
            <dt className="text-[10px] text-steel">1Y return</dt>
            <dd className={`tabular mt-1 text-[15px] font-semibold ${tone}`}>
              {formatSignedPercent(portfolio.return1y)}
            </dd>
            <dd className="text-[9.5px] text-steel">simulated</dd>
          </div>
          <div>
            <dt className="text-[10px] text-steel">Holdings</dt>
            <dd className="tabular mt-1 text-[15px] font-semibold text-graphite">
              {portfolio.holdingsCount}
            </dd>
            <dd className="text-[9px] text-steel">companies</dd>
          </div>
          <div>
            <dt className="text-[10px] text-steel">Volatility</dt>
            <dd className="mt-1 text-[12px] font-semibold text-graphite">
              {portfolio.volatility}
            </dd>
            <dd className="text-[9px] text-steel">annualised</dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-hairline pt-3 text-[10px] text-steel">
          <span>{portfolio.primaryCategory}</span>
          <span aria-hidden="true">/</span>
          <span>{portfolio.benchmark.name}</span>
          <span aria-hidden="true">/</span>
          <span>{portfolio.rebalanceFrequency}</span>
        </div>
      </a>
    </article>
  );
}
