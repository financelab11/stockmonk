import { ArrowRight, ArrowUpRight } from "lucide-react";
import { StockLogoStatic } from "@/components/stock-logo-static";
import { formatCurrency, formatSignedPercent } from "@/lib/format";
import type { HomeStats } from "@/lib/homepage-types";
import type { TapeQuote } from "@/lib/market-tape";

export function HomeHero({
  stats,
  companies,
}: {
  stats: HomeStats;
  companies: TapeQuote[];
}) {
  return (
    <section className="container-page pt-6 sm:pt-9 lg:pt-12">
      <div className="grid overflow-hidden border border-line bg-surface lg:grid-cols-[1.06fr_0.94fr]">
        <div className="flex flex-col justify-center px-5 py-10 sm:px-8 sm:py-12 lg:px-12 lg:py-16 xl:px-16">
          <h1 className="display max-w-[15ch] text-[44px] leading-[0.98] tracking-[-0.045em] text-ink sm:text-[56px] lg:text-[64px] xl:text-[70px]">
            Research beyond the headlines.
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-muted sm:text-[17px]">
            Explore in-depth company research, financial statement analysis,
            fundamental scores and systematic investment strategies — all in one
            place.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <a href="/discover" className="btn btn-primary px-5">
              Explore research
              <ArrowRight aria-hidden="true" className="size-4" />
            </a>
            <a href="/portfolio" className="btn btn-ghost px-5">
              Explore portfolios
            </a>
          </div>

          <dl className="mt-10 grid max-w-xl grid-cols-3 border-t border-line pt-5">
            {[
              ["Research reports", stats.reports.toLocaleString("en-US")],
              ["US companies", stats.companies.toLocaleString("en-US")],
              ["Model portfolios", stats.portfolios.toLocaleString("en-US")],
            ].map(([label, value], index) => (
              <div
                key={label}
                className={index > 0 ? "border-l border-line pl-4" : ""}
              >
                <dd className="tabular text-[22px] font-semibold leading-none tracking-[-0.03em] text-ink sm:text-[26px]">
                  {value}
                </dd>
                <dt className="mt-1.5 text-[12.5px] text-faint">{label}</dt>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col border-t border-line bg-paper-deep p-5 sm:p-7 lg:border-l lg:border-t-0 lg:p-8">
          <div className="relative flex flex-1 items-center justify-center pb-5">
            <img
              src="/brand/hero-monk.webp"
              alt="Stockmonk"
              width={720}
              height={720}
              loading="eager"
              fetchPriority="high"
              className="h-auto w-full max-w-[250px] sm:max-w-[300px] lg:max-w-[330px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {companies.map((company) => {
              const up = company.change != null && company.change >= 0;
              return (
                <a
                  key={company.ticker}
                  href={`/screener?q=${encodeURIComponent(company.ticker)}`}
                  className="group border border-line bg-surface p-2.5 transition-colors hover:bg-paper-deep"
                >
                  <div className="flex items-center gap-2">
                    <StockLogoStatic
                      ticker={company.ticker}
                      size={28}
                      priority
                    />
                    <span className="text-[13.5px] font-semibold text-ink">
                      {company.ticker}
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="ml-auto size-3 text-faint group-hover:text-ink"
                    />
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="tabular text-[12.5px] text-muted">
                      {formatCurrency(company.price)}
                    </span>
                    <span
                      className={`tabular text-[12px] font-semibold ${
                        company.change == null
                          ? "text-muted"
                          : up
                            ? "text-positive"
                            : "text-danger"
                      }`}
                    >
                      {formatSignedPercent(company.change)}
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
