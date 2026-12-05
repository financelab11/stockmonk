# Stockmonk product and UX audit

Last updated: 2026-12-05

## Executive summary

Stockmonk already had the hard part: 3,696 scored US companies, 500 full
research reports, 105 rules-based model portfolios, a real screener, company
reports, score evidence and a local-first watchlist.

The presentation had drifted into a warm-paper / forest-ink editorial identity
with a dark sidebar, serif display type and rounded card grids. It read as a
well-designed content site, not an institutional research terminal. The current
pass replaces that visual system with Screw Street's white/black/amber terminal
language while leaving the data engine and routes intact.

## Problems in the previous build

| Area       | Issue                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| Shell      | Dark 248px sidebar plus a marketing-style header; no market context above the fold.       |
| Home       | Hero-led landing page; the heatmap, screen table and research board were not the product. |
| Typography | Newsreader display + Inter UI; numbers and headings did not share a terminal language.    |
| Surfaces   | Rounded cards, soft shadows and repeated three-column grids.                              |
| Colour     | Warm paper and forest green; saffron used as a general accent rather than a signal.       |
| Discover   | Card-like research rows with low scan density and mini progress bars.                     |
| Screener   | Strong table, but rounded controls and a card-style filter panel.                         |
| Company    | A large editorial title and KPI cards before the chart; no single company header pattern. |
| Portfolios | Dark hero, card library and a dark performance panel inside a white page.                 |
| Charts     | Mixed dark/cream chart backgrounds and old series colours.                                |
| Mobile     | Bottom navigation and a mixed set of sheet styles.                                        |

## What changed

- **One shell:** 36px market tape, 68px white header, 80px rail, mobile drawer and
  a white footer on every route.
- **One type system:** self-hosted Instrument Sans for UI and headings,
  JetBrains Mono for tickers, tables and tabular numbers; serif removed.
- **One surface language:** white, 1px hairlines, radius 0, no card shadows.
- **One control language:** square buttons, rectangular segmented controls,
  black active states, orange primary actions.
- **One table language:** uppercase micro-headers, tabular values, tinted change
  cells, sticky screener headers and purpose-built mobile rows.
- **One chart language:** white background, faint grids, green/red direction and
  orange secondary series.
- **Home rebuilt as a market page:** real heatmap, right-side market summary,
  featured research, research board, portfolio table, screener preview, latest
  research, feature links and FAQ.
- **Every route restyled:** Discover, screener, company report, score evidence,
  portfolio index/detail/report, watchlist, methodology, data sources, legal,
  offline, 404 and error states.

## Functional preservation checklist

- [x] All existing routes and deep links retained.
- [x] Scoring engine, weights, bands and methodology unchanged.
- [x] Financial calculations unchanged.
- [x] Portfolio construction, returns and simulated labels unchanged.
- [x] SEC EDGAR / Yahoo Finance data access unchanged.
- [x] Supabase schema and ingestion scripts untouched.
- [x] Search, screener filters, sorting, pagination and export preserved.
- [x] Watchlist and saved portfolios remain local-first.
- [x] PWA manifest, service worker and offline page preserved.
- [x] No placeholder financial data, ratings or price targets introduced.

## Route coverage

See `ROUTE_INVENTORY.md` for the full route map. Every public route was loaded
and checked for console errors, horizontal overflow and a visible H1.
