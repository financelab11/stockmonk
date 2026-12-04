import { BrandMark } from "@/components/brand-mark";
import { GlobalSearch } from "@/components/search/global-search";
import { getLatestDataDate } from "@/lib/data-date";
import { MobileMenu } from "./mobile-menu";
import { WatchlistNavLink } from "./watchlist-nav-link";

export function SiteHeader() {
  const asOf = getLatestDataDate();

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface">
      <div className="flex h-14 items-center gap-2 px-3 md:h-[68px] md:gap-4 md:px-4 lg:px-5">
        <div className="lg:hidden">
          <MobileMenu asOf={asOf} />
        </div>

        <a href="/" className="flex shrink-0 items-center gap-2">
          <BrandMark size={27} />
          <span className="flex flex-col leading-none">
            <span className="text-[13.5px] font-semibold tracking-[-0.03em] text-ink sm:text-[14.5px]">
              STOCKMONK
            </span>
            <span className="mt-1 hidden text-[8px] font-medium uppercase tracking-[0.16em] text-faint sm:block">
              Equity research
            </span>
          </span>
        </a>

        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1.5 md:ml-4 md:max-w-[640px] md:justify-start md:gap-2">
          <GlobalSearch />
          <WatchlistNavLink />
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <a
            href="/discover"
            className="inline-flex h-10 items-center justify-center border border-line-strong bg-surface px-3 text-[11.5px] font-semibold text-ink transition-colors hover:bg-paper-deep"
          >
            Discover
          </a>
          <a
            href="/screener"
            className="inline-flex h-10 items-center justify-center border border-coral bg-coral px-3.5 text-[11.5px] font-semibold text-[#0b0b0b] transition-colors hover:border-coral-deep hover:bg-coral-deep"
          >
            Open screener
          </a>
        </div>
      </div>
    </header>
  );
}
