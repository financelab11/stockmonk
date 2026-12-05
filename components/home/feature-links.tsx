import { ArrowUpRight } from "lucide-react";

const LINKS = [
  {
    title: "Stock screener",
    description: "Filter 3,696 US stocks by fundamental and technical fields.",
    href: "/screener",
  },
  {
    title: "Discover companies",
    description:
      "The 500-name research library, sourced statement by statement.",
    href: "/discover",
  },
  {
    title: "Model portfolios",
    description: "Rules-based strategies with visible holdings and reviews.",
    href: "/portfolio",
  },
  {
    title: "Watchlist",
    description: "Save companies and portfolios locally, no account required.",
    href: "/watchlist",
  },
  {
    title: "Score methodology",
    description:
      "How Growth, Quality, Valuation and Technical scores are built.",
    href: "/framework/scores",
  },
  {
    title: "Research framework",
    description: "The questions every Stockmonk report has to answer.",
    href: "/framework",
  },
  {
    title: "Data sources",
    description: "SEC EDGAR filings, market data, freshness and known limits.",
    href: "/data-sources",
  },
  {
    title: "Editorial rules",
    description: "What we publish, what we refuse to publish and why.",
    href: "/editorial-guidelines",
  },
] as const;

export function FeatureLinks() {
  return (
    <div className="grid grid-cols-2 border-l border-t border-line lg:grid-cols-4">
      {LINKS.map((link, index) => (
        <a
          key={link.href}
          href={link.href}
          className="group flex min-h-[104px] flex-col border-b border-r border-line p-3.5 transition-colors hover:bg-paper-deep"
        >
          <span className="tabular text-[10.5px] text-faint">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="mt-2 flex items-start justify-between gap-2">
            <span className="text-[12.5px] font-semibold leading-tight text-ink">
              {link.title}
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="mt-0.5 size-3 shrink-0 text-faint group-hover:text-ink"
            />
          </span>
          <span className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">
            {link.description}
          </span>
        </a>
      ))}
    </div>
  );
}
