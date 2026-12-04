import { BrandMark } from "@/components/brand-mark";
import { getLatestDataDate } from "@/lib/data-date";
import { DISCLAIMER, FOOTER_COLUMNS, SITE } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export function SiteFooter() {
  const asOf = getLatestDataDate();

  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="container-page pb-8 pt-9">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[1.5fr_repeat(3,0.7fr)_0.9fr]">
          <div>
            <a href="/" className="flex items-center gap-2.5 text-ink">
              <BrandMark size={32} />
              <span className="flex flex-col leading-none">
                <span className="text-[15px] font-semibold tracking-[-0.03em]">
                  STOCKMONK
                </span>
                <span className="mt-1 text-[8px] font-medium uppercase tracking-[0.16em] text-faint">
                  US equity research
                </span>
              </span>
            </a>
            <p className="mt-3 max-w-xs text-[11.5px] leading-relaxed text-muted">
              Company research built from SEC filings and financial statements,
              with the sources shown next to the numbers.
            </p>
            <p className="mt-3 text-[10px] text-faint">
              Installable PWA <span aria-hidden="true">·</span> visited pages
              work offline
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="terminal-label">{column.title}</p>
              <ul className="mt-2.5 space-y-1.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-[11.5px] text-ink-soft transition-colors hover:text-ink hover:underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <p className="terminal-label">Data desk</p>
            <dl className="mt-2.5 space-y-2 text-[11px]">
              <div>
                <dt className="text-faint">Market data</dt>
                <dd className="tabular mt-0.5 font-medium text-ink">
                  {asOf ? formatDate(asOf) : "Latest session"}
                </dd>
              </div>
              <div>
                <dt className="text-faint">Fundamentals</dt>
                <dd className="mt-0.5 font-medium text-ink">SEC EDGAR XBRL</dd>
              </div>
              <div>
                <dt className="text-faint">Scores</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  Descriptive, not advice
                </dd>
              </div>
            </dl>
            <a
              href="/data-sources"
              className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] font-semibold text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink"
            >
              Sources and freshness
            </a>
          </div>
        </div>

        <div className="mt-8 grid gap-2 border-t border-line pt-4 md:grid-cols-[120px_1fr]">
          <p className="terminal-label pt-0.5">Important</p>
          <div>
            <p className="max-w-4xl text-[10px] leading-relaxed text-muted">
              {DISCLAIMER}
            </p>
            <p className="mt-1 max-w-4xl text-[10px] leading-relaxed text-faint">
              Market data is delayed and may not reflect the current price.
              Nothing on this site is a solicitation or an offer to buy or sell
              any security.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-1.5 border-t border-line pt-4 text-[10px] text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE.legalName}. Built for education.
          </p>
          <p className="flex flex-wrap items-center gap-x-2">
            <a href="/privacy" className="hover:text-ink">
              Privacy
            </a>
            <span aria-hidden="true">·</span>
            <a href="/terms" className="hover:text-ink">
              Terms
            </a>
            <span aria-hidden="true">·</span>
            <span>
              Prices as of {asOf ? formatDate(asOf) : "the latest ingestion"}
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
