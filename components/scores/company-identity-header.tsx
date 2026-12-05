import { ArrowDownRight, ArrowUpRight, Clock3 } from "lucide-react";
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
    identity.changePct == null
      ? "Daily change unavailable"
      : `Daily change ${positive ? "up" : negative ? "down" : "flat"} ${formatPercent(
          Math.abs(identity.changePct),
        )}`;

  return (
    <div
      className={`flex items-center gap-1 px-1.5 py-1 ${tone} ${positive ? "bg-positive-soft" : negative ? "bg-danger-soft" : ""}`}
      aria-label={label}
    >
      {Icon && <Icon aria-hidden="true" className="size-3.5" />}
      <span className="tabular text-[12px] font-semibold">
        {formatPercent(identity.changePct, { signed: true })}
      </span>
      <span className="tabular text-[11px] font-medium">
        {formatPrice(identity.change, identity.currency, { sign: true })}
      </span>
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
      className="border-b border-line pb-4"
    >
      <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <StockLogoStatic
            ticker={identity.ticker}
            size={54}
            initials={identity.initials}
            priority
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                id="company-name"
                className="text-balance text-[27px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[32px]"
              >
                {identity.name}
              </h1>
              {identity.archived && (
                <span className="border border-line bg-paper-deep px-2 py-0.5 text-[11px] font-medium text-muted">
                  Archived
                </span>
              )}
            </div>
            <p className="mt-1 text-[11.5px] text-muted">
              <span className="tabular font-semibold text-ink-soft">
                {identity.ticker}
              </span>
              <span aria-hidden="true" className="mx-1.5">
                /
              </span>
              {identity.exchange || "US"}
              <span aria-hidden="true" className="mx-1.5">
                /
              </span>
              {identity.sector || "Sector unavailable"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <div className="flex items-baseline gap-2.5">
            <p className="tabular text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink">
              {formatPrice(identity.price, identity.currency)}
            </p>
            <DailyChange identity={identity} />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
            <span>
              Market cap{" "}
              <span className="tabular font-semibold text-ink-soft">
                {formatMarketCap(identity.marketCap, identity.currency)}
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock3 aria-hidden="true" className="size-3" />
              {identity.asOf ? formatDate(identity.asOf) : "Date unavailable"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <WatchlistButton
              ticker={identity.ticker}
              className="text-[12.5px]"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
