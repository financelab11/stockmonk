# QA report

Last updated: 2026-12-05

## Scope

Full Screw Street visual transformation of Stockmonk: shell, homepage,
Discover, screener, company report, score evidence, portfolios, watchlist,
methodology, data sources, editorial/legal pages, offline, 404, loading and
error states.

All checks were run against the repository after the final code changes.

## Test results

| Check | Result |
|---|---|
| `pnpm typecheck` | Pass |
| `pnpm lint` | Pass, no warnings |
| `pnpm test` | 72 / 72 passed |
| `pnpm e2e` | 144 tests: 141 passed, 3 skipped (platform-specific) |
| `pnpm validate:content` | 500 / 500 stories pass |
| `pnpm validate:portfolios` | 105 / 105 portfolios pass |
| `pnpm build:web` | Pass; 230 static pages generated |
| `pnpm build:tape` | 7 real quotes written to `public/data/market-tape.json` |
| Vercel production | Deployment `c7cb1da98` completed; production serves the new terminal UI |
| Console errors on route smoke tests | None |
| Hydration mismatches | None in final production build |
| Horizontal overflow | None at 360, 768, 1024, 1280 and 1920 |
| Failed network requests | None on audited routes |

Skipped tests are the intentional mobile-only checks when running the desktop
project (mobile drawer, mobile jump menu, mobile screener rows). The mobile
project runs them.

## Accessibility and SEO

Production home, Lighthouse 13.6 desktop, 2 runs locally and 1 run against
`https://stockmonk.vercel.app/`:

| Category | Run 1 | Run 2 |
|---|---|---|
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |

The deployed production URL returned accessibility 100, best practices 100 and
SEO 100 in a separate audit. All seven production routes checked (home,
Discover, screener, portfolio, company, score evidence, watchlist) returned
HTTP 200 with no console errors and no horizontal overflow.

A dedicated accessibility pass on the key routes (desktop) also returned 1.00:
home, Discover, screener, portfolio, company report, score evidence, watchlist
and framework. Issues found and fixed during the pass:

- Heatmap sector-cap text and tile change text contrast.
- Heatmap tiny-target slivers; small sectors now use fewer, larger tiles.
- Header logo `aria-label` did not include the visible wordmark.
- Rail links "Method" / "Data" did not include their accessible names.
- Invalid `<p>` inside a `<dl>` KPI group on the company report.
- Low-opacity daily-change value on the score page.

## Performance

The full LHCI performance gate could not be completed on this Windows machine:
Lighthouse 13.6 repeatedly fails trace processing with `NO_NAVSTART`
(`TraceElements`) after navigation. This is a local trace-gatherer failure, not
an application error. Accessibility, best-practices and SEO collection do not
require the trace and completed normally.

Supplementary home measurements with a real Chromium page load at 1350×940:

| Run | LCP | CLS | TTFB | Requests | Transfer | JS |
|---|---|---|---|---|---|---|
| 1 | 556 ms | 0.0000 | 20 ms | 28 | 292 KB | 172 KB |
| 2 | 292 ms | 0.0000 | 8 ms | 28 | 292 KB | 172 KB |
| 3 | 288 ms | 0.0000 | 8 ms | 28 | 292 KB | 172 KB |

Earlier desktop LHCI home runs, before the final small-sector tile reduction,
reported 0.91 and 1.00 performance. The final gate should be rerun in CI on a
Linux runner where the trace gatherer is stable.

## Visual verification

Captured at 1440px, 1920px and 390px for:

- Home / heatmap / market panel
- Discover directory
- Screener / Street Grid
- Portfolio library
- Portfolio detail and constituents
- Portfolio report
- Company report (top and scrolled sections)
- Score evidence
- Watchlist empty and saved states
- Framework and score methodology
- Data sources and editorial pages
- Mobile drawer and search palette

Checked: font loading, 36px tape, 68px header, 80px rail, 1320px content width,
flat surfaces, hairline rules, table alignment, change-cell tinting, chart
colours, focus outlines, reduced motion and responsive stacking.

## Known limitations

- Screw Street's index, commodity, crypto and ETF quotes are not in Stockmonk's
  ingestion, so the tape and market panel use SPY, large-cap quotes and real
  sector medians only.
- The desktop heatmap shows 30 companies instead of the reference's ~50 to keep
  every tile a usable target at 1350–1440px. All 11 sectors remain represented.
- Lighthouse performance gate: blocked by `NO_NAVSTART` as described above.
- Service-worker precache warnings for the 3.7MB screener snapshot, 7.1MB score
  snapshot and 6.5MB runtime archive are pre-existing deployment-size limits;
  those files are intentionally excluded from precache.
- The first production push failed on Vercel because the root layout's tape
  imported the full screener/price loaders, which traced ~13,800 files into
  every page function. The fix reads a 7-quote build-generated snapshot
  (`public/data/market-tape.json`); the `/about` trace fell from 13,844 files
  to 195 while `/discover` and `/screener` keep only the data they actually use.
  The follow-up deployment completed successfully.
