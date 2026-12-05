import { BrandMark } from "@/components/brand-mark";
import { GlobalSearch } from "@/components/search/global-search";
import { SiteNav } from "./site-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface">
      <div className="flex h-16 items-center gap-3 px-4 md:h-[72px] md:gap-5 md:px-6 xl:px-8">
        <a href="/" className="flex shrink-0 items-center gap-2.5">
          <BrandMark size={30} />
          <span className="flex flex-col leading-none">
            <span className="text-[18px] font-semibold tracking-[-0.03em] text-ink sm:text-[19px]">
              Stockmonk
            </span>
            <span className="mt-1 hidden text-[13px] font-medium text-faint sm:block">
              Equity research
            </span>
          </span>
        </a>

        <SiteNav />

        <div className="ml-auto flex min-w-0 items-center justify-end gap-2">
          <GlobalSearch />
        </div>
      </div>
    </header>
  );
}
