# Stockmonk QA report

Last updated: 2026-12-04

## Verification summary

| Check                     | Result                                                              |
| ------------------------- | ------------------------------------------------------------------- |
| `pnpm typecheck`          | Pass                                                                |
| `pnpm lint`               | Pass                                                                |
| `pnpm test`               | 72/72 pass                                                          |
| `pnpm build`              | Pass                                                                |
| `pnpm e2e`                | 141 passed, 3 skipped                                               |
| `pnpm validate:content`   | Pass (runs in build)                                                |
| Contrast audit            | 0 failures across 10 routes × 2 widths                              |
| Overflow sweep            | 0 overflow across 7 routes × 5 viewports                            |
| Lighthouse accessibility  | 100 / 100 on `/` and `/discover`                                    |
| Lighthouse best practices | 100 / 100                                                           |
| Lighthouse SEO            | 100 / 100                                                           |
| Lighthouse performance    | Category unavailable in this environment (see below)                |
| Independent review        | 8.7/10 final acceptance (below the 9.2 bar); see `DESIGN_REVIEW.md` |

The E2E suite covers desktop and mobile Chromium at the configured Playwright projects. The 3 skipped tests are viewport-specific skips in the suite, not failures.

## Routes checked

`/`, `/discover`, `/discover/all-stocks`, `/screener`, `/portfolio`,
`/portfolio/ai-infrastructure-leaders`, `/portfolio/ai-infrastructure-leaders/report`,
`/stocks/NVDA`, `/stocks/NVDA/scores`, `/watchlist`, `/framework`,
`/framework/scores`, `/about`, `/data-sources`, `/editorial-guidelines`,
`/privacy`, `/terms`, `/offline`.

The public app has no authenticated browser routes. Supabase remains server-side
and was not exercised through a user login; no authenticated journey is claimed.

## Viewport sweep

Tested at 1440×900, 1280×800, 768×1024, 390×844 and 360×800:

- Home
- Discover
- Screener
- Company report
- Portfolio library
- Score evidence
- Watchlist

Results: no horizontal page overflow, no console errors, no failed page loads.
The score page and screener intentionally scroll internally for tables and charts.

## Interaction checks

- Global search opens with `/` or `Ctrl/Cmd+K`, lists pages and companies,
  supports arrow keys and Enter, traps Tab focus, closes on Escape, and restores
  focus.
- Discover search, sector, sort and additional filters compose and preserve
  each other; the 1Y sort and sector-grouped score sort are covered by tests.
- Screener quick screens, factor views, range filters, pagination, export link
  and mobile filter/quick-screen sheet work; the sheet traps focus and closes on
  Escape.
- Company watchlist toggles persist across reloads; watchlist clear-all works.
- Portfolio search, approach/focus filters, volatility filter, sorting and
  bookmarks work; filter and sort dialogs close on Escape and trap focus.
- Mobile “More” sheet traps focus and closes on Escape.
- All primary CTAs resolve to real routes; no placeholder CTA remains.

## Contrast audit

A computed-style audit walked visible text nodes on:

`/`, `/discover`, `/discover/all-stocks`, `/screener`, `/stocks/NVDA`,
`/stocks/NVDA/scores`, `/portfolio`, `/portfolio/ai-infrastructure-leaders`,
`/watchlist`, `/framework`.

At 1440 and 390, all audited text met its WCAG AA threshold (4.5:1 for normal
text, 3:1 for large text). Key fixes were:

- Muted and faint text darkened; accent text uses `#8a5b14` where saffron on
  paper would fail.
- Score status colours retain AA contrast on their soft backgrounds.
- Sidebar and footer focus rings use a light gold outline on dark surfaces.
- Chart legends use the axis colour instead of the series colour.
- Legal and simulated-return qualifiers are at least 10–10.5px on dark surfaces.

## Lighthouse

Home and Discover were audited with Lighthouse 13.6.0:

| Route       | Accessibility | Best practices | SEO |
| ----------- | ------------: | -------------: | --: |
| `/`         |           100 |            100 | 100 |
| `/discover` |           100 |            100 | 100 |

Performance could not be collected on this Windows host. Every run, including
`/offline`, failed inside Lighthouse's `TraceElements` gatherer with
`NO_NAVSTART` (no navigation-start trace event). That is an environment/tooling
failure, not a route failure; the same pages load normally in Chromium and
Playwright. The performance category is therefore reported as unavailable rather
than as a fabricated score.

## Laboratory performance (Playwright + CDP)

Local production build. Mobile runs use 4× CPU throttling and a 1.6 Mbps /
750 kbps / 150 ms network profile; desktop runs are unthrottled.

| Route                 | Mobile LCP | Mobile CLS | Mobile TBT | Desktop LCP | Desktop CLS | Desktop TBT |   Transfer |
| --------------------- | ---------: | ---------: | ---------: | ----------: | ----------: | ----------: | ---------: |
| `/`                   |      1.80s |          0 |      990ms |       0.32s |           0 |        25ms | 363–482 KB |
| `/discover`           |      1.90s |          0 |      939ms |       0.42s |           0 |        28ms | 393–484 KB |
| `/screener`           |      2.23s |          0 |     1037ms |       0.43s |           0 |        36ms | 385–501 KB |
| `/stocks/NVDA`        |      1.76s |          0 |     1463ms |       0.39s |           0 |        24ms | 451–516 KB |
| `/portfolio`          |      1.96s |          0 |     1359ms |       0.39s |           0 |        31ms | 368–436 KB |
| `/stocks/NVDA/scores` | 2.40–3.31s |          0 | 773–1163ms |       0.38s |           0 |        35ms | 541–606 KB |

Improvements that materially reduced weight and blocking time:

- Removed the 144 KB italic font face; the single pull-quote uses synthetic
  italic. Font payload is now the variable Inter and Newsreader faces only.
- Disabled Next.js prefetch for `/watchlist`. The watchlist route serialises the
  full local-first universe; prefetching it fetched ~3 MB on every desktop page.
- Deferred the financial evidence charts below the fold with reserved height;
  the score page desktop TBT fell from 356 ms to 35 ms and mobile TBT from
  ~4.3 s to ~1.2 s.
- Removed duplicate metric tiles and the hidden desktop table from mobile
  rendering; the mobile list is its own component.

Mobile TBT remains above Lighthouse's ideal 200 ms at 4× CPU. The app is a
React 19/Next 16 product with a persistent interactive shell, search, charts and
filters; further reduction would require moving more of the shell to
server-rendered static navigation or splitting the score page into on-demand
chart routes. That is a larger architectural change than the redesign scope.

## Data-integrity checks

- 3,696 scored US companies, 500 research reports and 105 model portfolios are
  read from the existing processed data and public data layers.
- No financial values were estimated or fabricated.
- Missing values render as N/A, never zero; partial scores show how many factors
  met coverage, strike excluded factors and state that weights are renormalised.
- The Stockmonk Score uses Growth 25%, Quality 35%, Valuation 25% and Technical
  15%, renormalised over factors with sufficient coverage. The screener’s
  Momentum and Low-volatility tabs are explicitly labelled as screening lenses,
  not additional factors in the score.
- Portfolio returns remain simulated current-constituent returns; the detail
  header and library footnote show the price date and “not live” status.
- No buy/sell/hold ratings, Stockmonk price targets or invented consensus were
  introduced.

## Known limitations

- Lighthouse performance trace is blocked by `NO_NAVSTART` on this host.
- Mobile TBT is above 200 ms under 4× CPU throttle; see the laboratory table.
- No authenticated user journey exists in the public repository, so none was
  browser-tested.
- The production `/api/health/data` freshness endpoint may report 503 when the
  scheduled daily refresh is stale; this is a data-operation issue and was not
  altered by the redesign.
