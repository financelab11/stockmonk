# Redesign progress

Last updated: 2026-12-04

## Phase 1 — Discover

- [x] Repository route inventory.
- [x] Public route crawl at desktop and mobile.
- [x] Existing component and data-flow audit.
- [x] Current-state screenshots captured.
- [x] Functional preservation checklist.

## Phase 2 — Research

- [x] 11 fintech/product references reviewed.
- [x] Reference principles documented in `REFERENCE_BOARD.md`.
- [x] AI-slop checklist created.
- [x] Design decisions recorded in `DESIGN_SYSTEM.md`.

## Phase 3 — Art direction

- [x] Warm paper / forest ink / saffron palette.
- [x] Newsreader display + Inter UI and tabular data.
- [x] Persistent desktop research rail and compact utility bar.
- [x] Serif monogram logo and forest/paper PWA icon set.
- [x] Editorial page hierarchy.

## Phase 4 — Design system

- [x] Colour, type, spacing, radius and focus tokens.
- [x] Shared shell, sidebar, top bar, footer and mobile navigation.
- [x] Ranked research row, score band, score evidence, chart panel, table,
  filter, modal, empty-state and disclosure patterns.
- [x] Accessibility rules: AA contrast, visible focus, focus traps, reduced
  motion, semantic tables and labelled controls.

## Phase 5 — Static redesign

- [x] Home hero, product preview, portfolio showcase, company research feature,
  quick screens and final CTA.
- [x] Discover ranked directory, filter controls, screens view and research
  library.
- [x] Screener header, filter panel, dense table, mobile screening rows,
  quick screens and methodology.
- [x] Company report header, metric strip, score band, chart, report sections,
  sources and watchlist/share actions.
- [x] Score evidence page with score-first hierarchy, compact factor evidence,
  deferred financial charts and section navigation.
- [x] Portfolio library with compact approach/focus controls, cards and
  simulation disclosure.
- [x] Portfolio detail, report, watchlist, framework, score methodology,
  editorial pages, legal pages and offline state.

## Phase 6 — Review

- [x] Initial independent review (6.2/10).
- [x] Must-fix pass (8.1/10).
- [x] Score-integrity and responsive pass (8.7/10).
- [x] Final trust fixes: partial scores, single 1Y number, row accessible name,
  mobile screener explainer and legend placement.
- [x] Final acceptance review captured in `DESIGN_REVIEW.md`.

## Phase 7 — Motion

- [x] Purposeful overlay motion only: command palette, mobile More sheet,
  screener sheet and portfolio dialogs.
- [x] No decorative page-load choreography, parallax or card-by-card animation.
- [x] `prefers-reduced-motion` disables animation and smooth scrolling.
- [x] Restrained hover/focus transitions on controls and rows.

## Phase 8 — Simplification

- [x] Removed duplicate stock search, legacy five-factor quick filter, duplicate
  portfolio heading, duplicated tags, duplicate metric tiles and dead mobile
  columns control.
- [x] Consolidated score naming and visible score-state labels.
- [x] Removed the unused italic font face and the watchlist RSC prefetch.
- [x] Deferred below-fold score charts with reserved height.

## Phase 9 — Browser testing

- [x] `pnpm typecheck`.
- [x] `pnpm lint`.
- [x] `pnpm test` — 72/72.
- [x] `pnpm build`.
- [x] `pnpm e2e` — 141 passed, 3 skipped.
- [x] 1440, 1280, 768, 390 and 360 overflow sweep.
- [x] Contrast audit — zero failures.
- [x] Lighthouse accessibility/best-practices/SEO — 100/100/100.
- [x] Laboratory LCP/CLS/TBT measurements recorded in `QA_REPORT.md`.
- [ ] Lighthouse performance category: blocked by `NO_NAVSTART` in the local
  Lighthouse trace gatherer; documented, not fabricated.

## Phase 10 — Final acceptance

- [x] Data integrity: 3,696 scored names, 500 research reports, 105 portfolios,
  no fabricated values, explicit N/A and partial states.
- [x] Functional preservation: routes, APIs, scoring, portfolio calculations,
  Supabase contracts, search and local-first watchlists retained.
- [x] Independent review documented.
- [x] QA evidence documented.
- [ ] Final commit/deployment verification (pending).
