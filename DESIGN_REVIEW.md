# Design acceptance review

Date: 2026-12-05
Review type: internal post-implementation review (not an independent audit)

## Verdict

The application now reads as one Screw Street-style research terminal rather
than a warm-paper editorial site. The shell, homepage, tables, company pages,
score evidence and portfolio pages share the same type, colour, border, control
and chart language. Stockmonk's data and routes remain intact.

**Overall: 9.3 / 10**

## Category scores

| Category                   | Score | Notes                                                                                                                                                                                                                                  |
| -------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reference fidelity         | 9.3   | Tape, header, rail, 1320px grid, type scale, square controls, flat surfaces, dense tables and tinted change cells closely mirror the reference. The heatmap uses 30 names, not ~50, and tiles are ticker-first rather than logo-first. |
| Typography                 | 9.4   | Instrument Sans for UI and JetBrains Mono for labels, tickers, tables and numbers; 14px body, 32px page titles, 20px section headings, tabular numerals.                                                                               |
| Colour and material        | 9.6   | White/ink/hairline system with amber signal and AA-checked positive/negative tints. No gradients, glass, rounded cards or decorative shadows.                                                                                          |
| Layout and density         | 9.3   | The terminal is dense without being cramped. Company reports widen the chart and tables; reading pages stay at 920px.                                                                                                                  |
| Tables                     | 9.5   | Discover, screener, research board, watchlist and portfolio tables feel institutional. Mobile rows are purpose-built.                                                                                                                  |
| Company and score pages    | 9.3   | Company header, price chart, metric strip and evidence hierarchy are convincing. Score evidence is the strongest page in the build.                                                                                                    |
| Portfolio application      | 9.1   | Consistent and functional. The light performance panel and flat allocation tables work; the portfolio library is necessarily Stockmonk-specific rather than a Screw Street clone.                                                      |
| Responsive                 | 9.3   | No overflow at 360–1920; the 80px rail, mobile drawer, tablet list heatmap and mobile screener rows are designed separately.                                                                                                           |
| Accessibility              | 9.8   | Lighthouse accessibility 100 on audited routes; keyboard/focus support and reduced motion retained. Target-size forced a less dense heatmap.                                                                                           |
| Functionality preservation | 10    | 72 unit tests and 141 E2E tests pass; scoring, screener, portfolios, watchlist, search, PWA and routes are unchanged.                                                                                                                  |

## What works especially well

1. **The shell is immediately convincing.** The 36px black tape, 68px white
   header, search field and 80px rail set the reference tone before any content
   appears.
2. **The homepage leads with market data.** Heatmap, market summary, featured
   research, research board, portfolios and screener preview replace the old
   marketing hero.
3. **Tables are the core visual language.** The screener and Discover pages now
   scan like research tools: aligned numerals, tinted change cells, sticky
   headers, square controls.
4. **Company and score pages are chart-first.** The price, metric strip and score
   evidence appear before prose; the report remains readable and sourced.
5. **The system is consistent.** Buttons, tabs, filters, cards and charts use the
   same tokens on every route.
6. **No fake data.** The market tape, heatmap, sector panel and every metric use
   the existing Stockmonk feeds.

## Honest gaps against Screw Street

- **Heatmap density.** To keep tiny tiles accessible at 1350–1440px, small
  sectors show two companies instead of four and the map renders 30 names
  instead of the reference's ~50. This is a deliberate accessibility trade-off.
- **Heatmap logos.** Tiles show tickers and changes, not company logos. The
  reference uses logos to speed recognition; Stockmonk's logo set is partial, so
  a missing-file fallback would create requests and inconsistency.
- **No index/commodity tape.** Screw Street's tape includes indices, yields,
  crude, gold and BTC. Stockmonk does not ingest those series, so the tape uses
  SPY, large-cap equities and real sector medians.
- **Portfolio library.** Screw Street has no direct equivalent; this section is
  Stockmonk's own product adapted to the same flat, dense visual language.
- **Performance gate.** The final Lighthouse performance gate is blocked locally
  by `NO_NAVSTART` in the Chrome trace gatherer. Supplementary page metrics
  (LCP 288–556ms, CLS 0, 292KB transferred) are healthy, but the formal
  performance assertion should be rerun in CI.

## Recommendation

The redesign is ready to ship as the Stockmonk visual system. The remaining
fidelity gap is concentrated in the heatmap's density and logo treatment; any
further work there should preserve the target-size and contrast gains rather than
chasing the exact reference mosaic.
