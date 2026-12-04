import { BrandMark } from "@/components/brand-mark";
import { getLatestDataDate } from "@/lib/data-date";
import { formatDate } from "@/lib/format";
import { SidebarNav } from "./sidebar-nav";

export function AppSidebar() {
  const asOf = getLatestDataDate();

  return (
    <aside className="app-sidebar sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col bg-brand-deep text-white lg:flex">
      <div className="px-5 pt-6">
        <a href="/" className="flex items-center gap-2.5">
          <BrandMark size={34} />
          <span className="font-serif text-[25px] font-medium leading-none tracking-[-0.03em] text-white">
            Stockmonk
          </span>
        </a>
        <p className="mt-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/60">
          Investment intelligence
        </p>
      </div>

      <div className="mt-8 flex min-h-0 flex-1 flex-col">
        <SidebarNav />
      </div>

      <div className="mx-3 mb-4 rounded-md border border-white/10 bg-white/[0.04] p-3">
        <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/60">
          Market data
        </p>
        <p className="tabular mt-1 text-[12px] font-medium text-white/85">
          {asOf ? formatDate(asOf) : "Latest available session"}
        </p>
        <a
          href="/data-sources"
          className="mt-2 inline-block text-[10.5px] font-semibold text-accent hover:text-white"
        >
          Sources and freshness
        </a>
      </div>
    </aside>
  );
}
