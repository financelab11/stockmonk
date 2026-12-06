# Stockmonk reference board

Last updated: 2026-12-05

## Primary reference

**Screw Street — https://screwstreet.com/**

The live site was inspected in Chromium at 1440px, 1920px and 390px. Pages
audited:

- `/` (market heatmap, Stock of the Day, Today's Board, Screen the Market)
- `/stock/NVDA` (company header, price chart, metric strip, section tabs)
- `/street-grid` (filter panel, screen table, dense controls)
- `/movers` (change cells, sortable table, period tabs)
- `/sectors` and `/market-mood` (market-summary layouts)
- mobile captures of the home, company and movers pages

Evidence collected: screenshots in the local audit folder, computed styles for
the body, headers, navigation, tables, buttons and tape, and the `:root` CSS
custom properties from the production stylesheet. The reference's final CSS
resolves `--font-mono` to Instrument Sans; Stockmonk mirrors that stack.

## What the reference does

| Reference trait                                                    | Stockmonk adaptation                                                    |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Instrument Sans throughout, 15px body                              | One self-hosted family, tabular figures for numbers, nothing below 12px |
| Market tape at 36px on `#0b0b0b`                                   | Real Stockmonk quotes (SPY + large caps), no invented indices           |
| 72px white header with a rectangular search field                  | Same rhythm; Stockmonk wordmark and search palette                      |
| Primary links inline in the header, secondary links in a More menu | Markets, Research, Screener, Portfolios, More                           |
| 64px mobile bottom bar                                             | Home, Research, Screener, Portfolios, More sheet                        |
| 1440px content width                                               | Same max width; 20px mobile and 32px desktop gutters                    |
| Page title 32/600, section title 22/600                            | Shared page-header rules and section headings                           |
| Flat white cards, 1px `#e6e6e6`, radius 0                          | `card`, `terminal-panel`, square controls                               |
| Orange primary action, black secondary                             | Orange "Open screener"; black active segmented items                    |
| Dense sortable tables with tinted change cells                     | Screener, research board, portfolio tables                              |
| Market heatmap: area = cap, colour = return                        | Real top-cap companies from the Stockmonk universe                      |
| Right-side market summary panel                                    | Four real ETFs + sector medians, not fake indices                       |
| Company page: price, chart, metric strip, tabs                     | Same hierarchy, with StockMonk's report title and evidence              |
| Street Grid filter panel with histogram ranges                     | Existing screener sidebar, restyled                                     |
| Quiet hover states, short transitions                              | 120–180ms colour/border transitions, reduced-motion support             |
| Continuous exchange-style ticker tape                              | 20 real US stocks and ETFs, seamless CSS loop, pause on hover           |
| Dated research index                                               | Deep-dive Research library, 500 reports, two editorial columns          |
| Market heatmap and session briefing                                | Dedicated `/markets` page with logos, hover detail and today's board    |
| Compact featured-company research card                             | One deterministic daily company, sparkline, four metrics and score      |

## What was deliberately not copied

- Screw Street's index, commodity, crypto and ETF quote set. Stockmonk does not
  ingest those series, so the tape and right panel use real Stockmonk data.
- Street AI, sign-up, alerts, premium billing and account features. Stockmonk
  has no equivalent backend and does not fabricate one.
- Screw Street's saved-screen account flow. Stockmonk keeps its local-first
  watchlist and existing screener URLs.
- Their logo, copy, data or proprietary scoring. Only the visual language,
  dimensions and component behaviour were adapted.

## Design conclusions

1. **The terminal is the identity.** White paper, black ink, amber signal and
   hairlines; no warm-paper editorial theme, serif or dark sidebar.
2. **Density is a feature.** Tables and metric strips carry the product; cards
   are reserved for genuinely grouped content.
3. **Numbers need alignment and air.** Tabular numerals, right alignment, 1px
   row rules and tinted change cells.
4. **The homepage is a market page, not a landing page.** Heatmap and research
   data lead; the marketing copy lives in one restrained CTA band.
5. **One component language.** The same buttons, tabs, chips, tables and charts
   appear on Discover, Screener, company, score, portfolio and editorial pages.
6. **Research is the product.** The research library, daily featured report and
   latest-research list carry the homepage; dashboards live on Markets and the
   screener instead of competing with the editorial surface.
7. **No fabricated market data.** The Stockmonk universe is the source for every
   quote, sector median and heatmap tile.
8. **Research is evidence-led, not a template.** The playbook's macro-to-micro
   sequencing, three-pillar thesis, chart-per-claim and risk taxonomy are
   adapted without its ratings or price targets: Stockmonk stays descriptive
   and attributes all consensus.
