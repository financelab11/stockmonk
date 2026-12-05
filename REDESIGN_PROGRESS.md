# Redesign progress

Last updated: 2026-12-05

Direction: **Screw Street institutional research terminal** — white paper, ink,
hairline rules, amber signal, Instrument Sans and JetBrains Mono, and dense
financial data.

## Phase 1 — Reference research

- [x] Screw Street home, company, Street Grid, movers, sectors and market mood
      inspected at 1440px, 1920px and 390px.
- [x] Computed typography, colours, dimensions, borders and control heights
      extracted.
- [x] Reference captures and CSS notes reviewed before implementation.
- [x] Reference traits mapped to real Stockmonk data in `REFERENCE_BOARD.md`.

## Phase 2 — Stockmonk audit

- [x] Every public route, layout and shared component inventoried in
      `ROUTE_INVENTORY.md`.
- [x] Existing search, screener, watchlist, portfolio, chart, PWA and data flows
      mapped.
- [x] Old paper/forest visual layer identified and replaced rather than
      overlaid.

## Phase 3 — Design system

- [x] Instrument Sans and JetBrains Mono self-hosted and wired into
      `app/fonts.ts` and the root
      layout.
- [x] Screw Street colour, type, spacing, border and motion tokens in
      `app/globals.css`.
- [x] Radius zero across the system; flat white panels; 1px hairlines.
- [x] Shared buttons, inputs, segmented controls, chips, tables, stat strips,
      rail links, focus states and chart themes.
- [x] Brand mark, PWA icons and OG image regenerated in the new black/orange
      identity.

## Phase 4 — Core application

- [x] 36px market tape with real quotes.
- [x] 68px header, search, watchlist and actions.
- [x] 80px desktop rail and focus-trapped mobile drawer.
- [x] Home rebuilt around the real market heatmap, market summary and research
      data.
- [x] Discover, all-stocks and screener converted to square filter bars,
      segmented views and dense tables.
- [x] Company report and score evidence converted to company headers, metric
      strips, chart-first hierarchy and evidence tables.
- [x] Portfolio index, detail, constituent and report pages restyled.
- [x] Watchlist, methodology, data sources, editorial and legal pages restyled.
- [x] Offline, 404, error and loading states restyled.
- [x] Search palette, filters, dialogs, tabs and tables restyled.
- [x] Old unused shell and homepage components removed.

## Phase 5 — Responsive

- [x] Desktop 1440px and 1920px layouts verified.
- [x] Tablet 768px and 1024px layouts verified.
- [x] Mobile 360px and 390px layouts verified.
- [x] No horizontal overflow on 16 routes across five widths.
- [x] Mobile drawer replaces the old bottom navigation.
- [x] Mobile screener and discover rows designed separately from the desktop
      tables.
- [x] Charts, tables and metric strips resize without page overflow.

## Phase 6 — QA and refinement

- [x] Typecheck and lint clean.
- [x] Unit tests pass.
- [x] Build succeeds.
- [x] Playwright functional suite passes (final run recorded in `QA_REPORT.md`).
- [x] Console errors, failed requests and hydration mismatches checked.
- [x] Contrast pairs checked; positive/negative/faint text tokens adjusted to AA.
- [x] Reduced-motion support retained.
- [x] Visual comparisons repeated at 1440px, 1920px and 390px.
- [x] Vercel production deployment completed and production routes audited.
- [x] Root-layout data tracing reduced so Vercel Hobby function limits are met.

## Phase 7 - Legibility, type pairing, motion and brand

- [x] Re-audited the reference font stack: Instrument Sans for UI, JetBrains
      Mono for labels, tickers, tables and numbers. JetBrains Mono is now
      self-hosted in `app/fonts/`.
- [x] Raised the type scale across the app; body is 14px and no interface text
      is below 10.5px (the phone mock illustration is the only exception).
- [x] Restored the pre-redesign StockMonk mark in the header, footer, menu and
      install prompt, and regenerated the PWA icons and OG image from the
      original brand asset.
- [x] Added a restrained interaction layer: table row hover, card and link
      feedback, dropdown/tooltip entrances, expandable text, and 320ms
      ease-out chart animations. All of it collapses under
      `prefers-reduced-motion`.
- [x] Verified no horizontal overflow at 1440px and 390px on the main routes.

## Known limits

- Screw Street's index, commodity, crypto and ETF quotes are not ingested by
  Stockmonk, so the tape and market panel use only real Stockmonk series.
- No account, Street AI, alerts or paid tier were added; those features do not
  exist in the product.
- Lighthouse performance collection depends on the local Chrome trace gatherer;
  accessibility/best-practices/SEO are the meaningful local gates.
