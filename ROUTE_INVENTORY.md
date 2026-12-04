# Stockmonk route inventory

Audited from the repository and production build on 2026-12-05.

| Route | Purpose | Auth | Primary content | Screw Street pass |
|---|---|---|---|---|
| `/` | Market home | Public | Heatmap, market summary, featured research, research board, portfolios, screener preview, latest research, FAQ | Rebuilt as a terminal market page |
| `/discover` | Company discovery | Public | Directory / Screens / By sector, search, filters, ranked rows | Square filter bar, segmented tabs, dense research rows |
| `/discover/all-stocks` | Research library | Public | 500-name library grouped by sector | Compact sector headings and ranked rows |
| `/screener` | Quantitative screening | Public | 3,696-name four-factor screener, filter panel, dense table, export | Street Grid-style header, filter panel and tinted return cells |
| `/portfolio` | Model portfolio library | Public | 105 strategies, search, approach/focus/sort, cards | White header, flat cards, segmented filters |
| `/portfolio/[slug]` | Portfolio detail | Public | Overview, performance, holdings, reviews | Metric strip, light performance panel, flat tables |
| `/portfolio/[slug]?tab=constituents` | Holdings | Public | Allocation, market-cap mix, holdings table | Flat allocation panels and dense table |
| `/portfolio/[slug]/report` | Portfolio report | Public | Long-form report with constituent notes | Reading layout, source links, white surfaces |
| `/stocks/[ticker]` | Company research report | Public | Identity, quote, chart, metric strip, ten-section report | Company header, metric strip, chart-first hierarchy |
| `/stocks/[ticker]/scores` | Score evidence | Public | Score overview, price chart, financial, growth, valuation, technical, insights | Score-first terminal layout, square evidence controls |
| `/watchlist` | Saved companies and portfolios | Local-first | Saved lists, empty state, storage details | Dense saved-company cards and flat empty state |
| `/framework` | Research methodology | Public | Process, formulas, data sources, quality chart | Editorial reading layout with restrained charts |
| `/framework/scores` | Score methodology | Public | Factor definitions, weights, formula, bands | Same centered reading column and flat tables |
| `/about` | Company information | Public | Product and editorial principles | Shared editorial page |
| `/data-sources` | Source attribution | Public | SEC, Yahoo, refresh process, caveats | Shared editorial page and dense source table |
| `/editorial-guidelines` | Editorial rules | Public | What is published and what is refused | Shared editorial page |
| `/privacy` | Privacy | Public | Local storage and privacy notes | Shared editorial page |
| `/terms` | Terms | Public | Terms of use | Shared editorial page |
| `/offline` | PWA offline fallback | Public | Offline state and links | White card, install prompt |
| `/stocks/NOPE` | Not found | Public | 404 state | Shared header/footer |
| `/portfolio/not-a-real-portfolio` | Not found | Public | Portfolio 404 | Shared header/footer |
| `/api/*` | Data and health endpoints | Public | Screener export, counts, health | Unchanged |
| Legacy India/GCC routes | Redirects | Public | 301/308 redirects | Unchanged |
