import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  ExternalLink,
} from "lucide-react";
import { StockLogoStatic } from "@/components/stock-logo-static";
import { WatchlistButton } from "@/components/watchlist/watchlist-button";
import {
  formatDate,
  formatMarketCap,
  formatPercent,
  formatPrice,
} from "@/lib/format-financial";
import type { CompanyIdentity } from "@/lib/company-identity";

function DailyChange({ identity }: { identity: CompanyIdentity }) {
  const positive = identity.change != null && identity.change > 0;
  const negative = identity.change != null && identity.change < 0;
  const Icon = positive ? ArrowUpRight : negative ? ArrowDownRight : null;
  const tone =
    positive && identity.changePct != null
      ? "text-positive"
      : negative && identity.changePct != null
        ? "text-danger"
        : "text-muted";
  const label =
    identity.change == null || identity.changePct == null
      ? "Daily change unavailable"
      : `Daily change ${positive ? "up" : negative ? "down" : "flat"} ${formatPrice(
          Math.abs(identity.change),
          identity.currency,
        )} or ${formatPercent(Math.abs(identity.changePct), { signed: false })}`;

  return (
    <div className={`flex items-center gap-2 ${tone}`} aria-label={label}>
      {Icon && <Icon aria-hidden="true" className="size-4" />}
      <span className="tabular text-[20px] font-semibold leading-none">
        {formatPrice(identity.change, identity.currency, { sign: true })}
      </span>
      <span className="tabular text-[13px] font-medium">
        {formatPercent(identity.changePct, { signed: true })}
      </span>
      <span className="text-[10.5px] font-medium text-muted">today</span>
    </div>
  );
}

export function CompanyIdentityHeader({
  identity,
}: {
  identity: CompanyIdentity;
}) {
  return (
    <header
      aria-labelledby="company-name"
      className="card-flat overflow-hidden"
    >
      <div className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
          <StockLogoStatic
            ticker={identity.ticker}
            size={64}
            initials={identity.initials}
            priority
            className="mt-0.5 rounded-xl"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Score evidence</p>
              {identity.archived && (
                <span className="inline-flex items-center rounded-md border border-line-strong bg-paper-deep px-2 py-0.5 text-[10px] font-semibold text-muted">
                  Archived coverage
                </span>
              )}
            </div>
            <h1
              id="company-name"
              className="mt-1 text-balance text-[24px] font-semibold leading-tight tracking-[-0.035em] text-ink sm:text-[30px]"
            >
              {identity.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
              <span className="tabular font-semibold text-ink">
                {identity.ticker}
              </span>
              <span aria-hidden="true" className="text-line-strong">
                /
              </span>
              <span>Exchange {identity.exchange || "US"}</span>
              <span aria-hidden="true" className="text-line-strong">
                /
              </span>
              <span>{identity.sector || "Sector N/A"}</span>
            </div>
            <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-ink-soft">
              {identity.industry && identity.industry !== "N/A"
                ? identity.industry
                : "Industry classification is not available for this company."}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
          <div className="text-left lg:text-right">
            <p className="stat-label">Last close</p>
            <p className="tabular mt-0.5 text-[32px] font-semibold leading-none tracking-[-0.03em] text-ink">
              {formatPrice(identity.price, identity.currency)}
            </p>
            <DailyChange identity={identity} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <WatchlistButton ticker={identity.ticker} className="text-[11px]" />
            {identity.isResearch && (
              <Link
                href={`/stocks/${identity.ticker}`}
                className="btn btn-ghost text-[11px]"
              >
                Research report
                <ExternalLink aria-hidden="true" className="size-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 border-t border-line bg-paper-deep/55 sm:grid-cols-4">
        <div className="border-r border-line px-4 py-3">
          <dt className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
            Market cap
          </dt>
          <dd className="tabular mt-0.5 text-[14px] font-semibold text-ink">
            {formatMarketCap(identity.marketCap, identity.currency)}
          </dd>
        </div>
        <div className="px-4 py-3 sm:border-r sm:border-line">
          <dt className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
            Previous close
          </dt>
          <dd className="tabular mt-0.5 text-[14px] font-semibold text-ink">
            {formatPrice(identity.prevClose, identity.currency)}
          </dd>
        </div>
        <div className="border-r border-line px-4 py-3">
          <dt className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
            Currency
          </dt>
          <dd className="mt-0.5 text-[14px] font-semibold text-ink">
            {identity.currency}
          </dd>
        </div>
        <div className="px-4 py-3">
          <dt className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
            Market data
          </dt>
          <dd className="mt-0.5 text-[11px] font-medium leading-snug text-ink-soft">
            {identity.asOf ? formatDate(identity.asOf) : "Date unavailable"}
          </dd>
        </div>
      </dl>

      <p className="flex items-start gap-1.5 border-t border-line px-4 py-2.5 text-[10.5px] leading-relaxed text-muted">
        <Clock3 aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
        <span>
          Market data may be delayed. Prices are the latest available daily
          close, not an intraday quote.
        </span>
      </p>
    </header>
  );
}
