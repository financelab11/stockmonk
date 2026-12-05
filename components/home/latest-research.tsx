import { ArrowUpRight } from "lucide-react";
import { StockLogoStatic } from "@/components/stock-logo-static";
import { formatDate } from "@/lib/format";
import type { HomeResearchItem } from "@/lib/homepage-types";

export function LatestResearch({ items }: { items: HomeResearchItem[] }) {
  return (
    <div className="grid border-t border-line md:grid-cols-2">
      {items.map((item, index) => (
        <a
          key={item.ticker}
          href={item.href}
          className={`group grid grid-cols-[22px_minmax(0,1fr)] gap-x-3 border-b border-line py-5 transition-colors hover:bg-paper-deep/60 md:px-5 ${
            index % 2 === 0 ? "md:border-r" : ""
          }`}
        >
          <span className="tabular pt-1 text-[12.5px] text-faint">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0">
            <span className="flex items-start justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2.5">
                <StockLogoStatic
                  ticker={item.ticker}
                  size={34}
                  priority={index < 4}
                />
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-semibold text-ink">
                    {item.ticker}
                  </span>
                  <span className="mt-0.5 block truncate text-[12.5px] text-faint">
                    {item.sector}
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-[12.5px] text-faint">
                <time dateTime={item.updated ?? undefined}>
                  {item.updated ? formatDate(item.updated) : "Undated"}
                </time>
                <span className="tabular flex min-w-7 items-center justify-end gap-0.5 font-semibold text-ink">
                  {item.score == null ? "—" : Math.round(item.score)}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-3 text-faint group-hover:text-ink"
                  />
                </span>
              </span>
            </span>

            <span className="mt-3 block text-[17.5px] font-semibold leading-[1.32] tracking-[-0.01em] text-ink group-hover:underline">
              {item.title}
            </span>
            <span className="mt-1.5 line-clamp-2 block text-[14px] leading-relaxed text-muted">
              {item.dek}
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}
