import type { Metadata } from "next";
import {
  WatchlistView,
  type WatchlistItem,
} from "@/components/watchlist/watchlist-view";
import { SavedPortfolios } from "@/components/portfolios/saved-portfolios";
import { Disclaimer } from "@/components/ui/disclaimer";
import { JsonLd } from "@/components/seo/json-ld";
import { getPrices, getUniverse } from "@/lib/data";
import { getPortfolioIndex } from "@/lib/portfolios/data";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Watchlist",
  description:
    "Your local-first Stockmonk watchlist and saved portfolios. Stored in your browser, available offline, and never sent to a server.",
  alternates: { canonical: "/watchlist" },
};

export default function WatchlistPage() {
  const universe = getUniverse();
  const priceMap = new Map(
    universe.map((entry) => [entry.ticker, getPrices(entry.ticker, "1Y")]),
  );
  const items: WatchlistItem[] = universe.map((entry) => ({
    entry,
    prices: priceMap.get(entry.ticker),
  }));
  const portfolios = getPortfolioIndex().portfolios;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Watchlist", path: "/watchlist" },
        ])}
      />

      <header className="container-page pt-4 pb-4 sm:pt-5">
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-[13px] text-muted sm:flex"
        >
          <a href="/" className="hover:text-ink">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink">Watchlist</span>
        </nav>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2 sm:mt-2">
          <div>
            <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px]">
              Watchlist
            </h1>
            <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-muted">
              Saved companies and model portfolios, stored in this browser. No
              account, no sync, available offline.
            </p>
          </div>
          <a
            href="/discover/all-stocks"
            className="inline-flex h-8 items-center border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink hover:bg-paper-deep"
          >
            Company directory
          </a>
        </div>
      </header>

      <div className="container-page space-y-7 py-3">
        <SavedPortfolios portfolios={portfolios} />
        <section
          aria-labelledby="watchlist-companies-heading"
          className="border-t border-line pt-6"
        >
          <h2
            id="watchlist-companies-heading"
            className="text-[21px] font-semibold tracking-[-0.02em] text-ink"
          >
            Saved companies
          </h2>
          <div className="mt-3">
            <WatchlistView items={items} />
          </div>
        </section>
        <Disclaimer variant="boxed" />
        <details className="group border-t border-line pt-4">
          <summary className="cursor-pointer list-none text-[13.5px] font-semibold text-muted hover:text-ink">
            Storage details
          </summary>
          <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
            Stock tickers and portfolio slugs are saved under separate,
            versioned keys in{" "}
            <code className="bg-paper-deep px-1 py-0.5 font-mono text-[12.5px]">
              localStorage
            </code>
            . Clearing browser data removes both lists. There is no account and
            no sync, which is why they also work offline.
          </p>
        </details>
      </div>
    </>
  );
}
