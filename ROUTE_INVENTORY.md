# Stockmonk route inventory

Audited from the repository and the public production deployment on 2026-12-03.

| Route | Purpose | Auth | Primary content | Status |
|---|---|---|---|---|
| `/` | Product entry and discovery | Public | Hero research preview, model portfolios, featured research, quick screens, final CTA | Redesigned shell and editorial hierarchy |
| `/discover` | Company discovery | Public | Directory/Screens/By sector views, search, filters, ranked research rows | Redesigned; defaults to Stockmonk Score |
| `/discover/all-stocks` | Research library | Public | 500-name library grouped by sector, ranked within each sector | Redesigned to ranked rows; clear 500 vs 3,696 distinction |
| `/screener` | Quantitative screening | Public | 3,696-name four-factor screener, lenses, filter panel, dense table, mobile rows | Header, mobile rows, partial-score states and search refined |
| `/portfolio` | Model portfolio library | Public | 105 strategies, approach/focus controls, search, cards, simulation disclosure | Compact toolbar and full visual pass |
| `/portfolio/[slug]` | Portfolio detail | Public | Holdings, performance, benchmark, construction, reviews | Metric strip, chart and disclosures refined |
| `/portfolio/[slug]/report` | Portfolio report | Public | Long-form portfolio report | Shared shell and tokens |
| `/stocks/[ticker]` | Company research report | Public | Identity, quote, score, price chart, ten-section report, sources | Header, metrics strip, score band and chart placement refined |
| `/stocks/[ticker]/scores` | Score evidence | Public | Score overview, factor evidence, price chart, financials, growth, valuation, technical, insights | Flagship score-first hierarchy restored; partial scores explained |
| `/watchlist` | Saved companies and portfolios | Local-first | Saved lists, empty state | Shared shell and tokens |
| `/framework` | Research methodology | Public | Process, formulas, data sources | Shared shell and typography |
| `/framework/scores` | Score methodology | Public | Factor definitions, weights, bands | Shared shell and typography |
| `/about` | Company information | Public | Product and editorial principles | Shared shell and typography |
| `/data-sources` | Source attribution | Public | SEC, Yahoo, refresh process | Shared shell and typography |
| `/editorial-guidelines` | Editorial policy | Public | Research standards | Shared shell and typography |
| `/privacy` | Privacy policy | Public | Legal | Shared shell and typography |
| `/terms` | Terms | Public | Legal | Shared shell and typography |
| `/offline` | PWA fallback | Public | Offline state | Shared shell |
| `/api/data/[action]` | Data API | Public | Existing data endpoint | Unchanged |
| `/api/health/data` | Data freshness health | Public | Freshness manifest | Unchanged |

## Navigation

- Desktop: persistent research sidebar (Discover, Screener, Portfolios, Watchlist) plus Stockmonk links and market-data status.
- Mobile: compact top bar plus bottom navigation (Discover, Portfolio, Screener, More).
- Global search: `/` or `Ctrl/Cmd+K` opens a command palette for pages and companies, with keyboard navigation and focus trapping.
- Deep links preserved: all existing routes and query parameters remain valid.

## Authenticated journeys

The public application is local-first. Supabase is used for server-side data sync and portfolio data; there are no user-facing authenticated routes in the repository. No authenticated browser journey was claimed or tested.
