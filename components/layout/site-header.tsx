import { BrandMark } from "@/components/brand-mark";
import { GlobalSearch } from "@/components/search/global-search";
import { MobileNav } from "./mobile-nav";
import { WatchlistNavLink } from "./watchlist-nav-link";
import { WorkspaceLabel } from "./workspace-label";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper/95">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <a href="/" className="flex shrink-0 items-center gap-2.5 lg:hidden">
          <BrandMark size={32} />
          <span className="font-serif text-[23px] font-medium leading-none tracking-[-0.03em] text-graphite">
            Stockmonk
          </span>
        </a>

        <WorkspaceLabel />

        <div className="ml-auto flex items-center gap-2">
          <GlobalSearch />
          <WatchlistNavLink />
        </div>
      </div>

      <MobileNav />
    </header>
  );
}
