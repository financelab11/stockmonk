import { Plus } from "lucide-react";

const QUESTIONS = [
  {
    question: "Where do the numbers come from?",
    answer:
      "Financial statements are parsed from SEC EDGAR XBRL filings. Prices, market capitalisation and company profiles come from Yahoo Finance. Every report shows its sources, and the data-sources page lists freshness and known gaps.",
    href: "/data-sources",
    linkLabel: "Data sources",
  },
  {
    question: "What is the Stockmonk Score?",
    answer:
      "A descriptive four-factor score built from Growth (25%), Quality (35%), Valuation (25%) and Technical (15%) evidence. Raw parameters are winsorised and converted to percentiles within a coverage group, then weighted. Weights renormalise when a factor lacks coverage.",
    href: "/framework/scores",
    linkLabel: "Score methodology",
  },
  {
    question: "Is a high score a buy recommendation?",
    answer:
      "No. Stockmonk does not publish buy, sell or hold ratings and does not set price targets. A score describes the evidence in the model; it is not a forecast, a rating or personal advice.",
    href: "/editorial-guidelines",
    linkLabel: "Editorial guidelines",
  },
  {
    question: "How are model portfolios built?",
    answer:
      "Each portfolio applies explicit factor, size, sector and quality rules to the scored US universe. Performance is a current-constituent simulation at target weights, price-only and before fees. Rebalancing proposals are candidates, never automatic trades.",
    href: "/portfolio",
    linkLabel: "Model portfolios",
  },
  {
    question: "How fresh is the market data?",
    answer:
      "The latest ingested session date appears in the market tape, the screener header and the footer. Filings are used as reported; we do not fill missing fields with estimates. A dash or n/a means the field was not available.",
    href: "/data-sources",
    linkLabel: "Freshness and coverage",
  },
  {
    question: "Does Stockmonk work offline?",
    answer:
      "Stockmonk is an installable PWA. Pages you have visited can be reopened offline, while live prices and uncached research need a connection. Saved watchlists and portfolios stay in this browser.",
    href: "/offline",
    linkLabel: "Offline behaviour",
  },
] as const;

export function HomeFaq() {
  return (
    <div className="grid gap-x-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div>
        <h2 className="text-[21px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          Questions, answered plainly
        </h2>
        <p className="mt-2 max-w-[240px] text-[13.5px] leading-relaxed text-muted">
          The rules behind the scores, the data and the portfolios. No ratings,
          no price targets, no tips.
        </p>
        <a
          href="/framework"
          className="mt-3 inline-flex text-[13px] font-semibold text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink"
        >
          Read the full framework
        </a>
      </div>

      <div className="mt-4 border-t border-line lg:mt-0">
        {QUESTIONS.map((item) => (
          <details key={item.question} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {item.question}
              <Plus
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted transition-transform duration-150 group-open:rotate-45"
              />
            </summary>
            <div className="pb-3 pr-6">
              <p className="text-[13.5px] leading-relaxed text-muted">
                {item.answer}
              </p>
              <a
                href={item.href}
                className="mt-1.5 inline-flex text-[12.5px] font-semibold text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink"
              >
                {item.linkLabel}
              </a>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
