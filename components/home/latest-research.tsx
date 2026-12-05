import { ArrowUpRight } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { HomeResearchItem } from "@/lib/homepage-types";

export function LatestResearch({ items }: { items: HomeResearchItem[] }) {
  return (
    <div className="grid border-t border-line md:grid-cols-2">
      {items.map((item, index) => (
        <a
          key={item.ticker}
          href={item.href}
          className={`group flex gap-3 py-3.5 pr-4 ${
            index % 2 === 0 ? "md:border-r md:border-line" : ""
          } ${index < items.length - 2 ? "border-b border-line" : ""}`}
        >
          <span className="tabular w-5 shrink-0 pt-0.5 text-[11px] text-faint">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-2">
              <span className="text-[11px] font-semibold text-ink">
                {item.ticker}
              </span>
              <span className="truncate text-[10.5px] uppercase tracking-[0.05em] text-faint">
                {item.sector}
              </span>
            </span>
            <span className="mt-1 block text-[13px] font-semibold leading-snug text-ink group-hover:underline">
              {item.title}
            </span>
            <span className="mt-1 line-clamp-2 block text-[11.5px] leading-relaxed text-muted">
              {item.dek}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block text-[10.5px] text-faint">
              {formatDate(item.updated)}
            </span>
            <span className="tabular mt-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-ink">
              {item.score == null ? "—" : Math.round(item.score)}
              <ArrowUpRight
                aria-hidden="true"
                className="size-3 text-faint group-hover:text-ink"
              />
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}
