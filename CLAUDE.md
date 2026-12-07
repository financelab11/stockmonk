# Stockmonk — project context

Read this file before changing the project. It is the shared context for coding
agents and contributors. If a change alters structure, data flow, deployment or
conventions, update this file in the same commit.

## What Stockmonk is

Stockmonk is an independent, data-first equity research PWA focused on the US
market. It explains how a business makes money, charts reported financials and
shows attributed third-party consensus. It never publishes buy/sell/hold ratings
or Stockmonk price targets.

Coverage: **3,696 scored US companies**. The 500-name research library keeps its
bespoke ten-section reports; every other score name gets the four-factor score and
the full evidence page, with research coverage marked as coming soon. India and
GCC coverage have been removed from the product, the codebase, the file datasets
and the database. SimFin has been removed completely; SEC EDGAR supplies
fundamentals and Yahoo Finance supplies prices, market data and company profiles.

## Stack

- Next.js 16.4 App Router, React 19, TypeScript strict
- Tailwind CSS 4 with tokens in `app/globals.css`
- Zod schemas in `lib/schemas.ts`
- Serwist PWA, lightweight-charts, Recharts, Fuse.js
- Supabase (`@supabase/supabase-js`, `@supabase/ssr`) for database/auth/realtime
- Vitest unit tests, Playwright e2e, Lighthouse CI
- pnpm

## Commands

```bash
pnpm dev                 # local dev
pnpm build               # content validator + scores + screener + portfolios + Next build
pnpm build:web           # Vercel build; reuses committed score/portfolio artifacts
pnpm start
pnpm typecheck
pnpm lint
pnpm test
pnpm e2e
pnpm lhci
pnpm build:portfolios    # rebuild public/data/portfolios from the 3,696-name screen
pnpm build:portfolio-logos # regenerate the 105 name-relevant SVG logos
pnpm validate:portfolios # weights, universe, ETF, research-link and logo gate
pnpm sync:portfolios     # upsert portfolio tables (database password required)
pnpm sync:supabase       # push file datasets to Supabase (service role required)
pnpm ingest:edgar        # SEC XBRL fundamentals for the research names
pnpm ingest:fundamentals # Yahoo prices, market data and profiles
pnpm refresh             # EDGAR, Yahoo fundamentals, consensus, segments, benchmark
pnpm refresh:prices      # Yahoo closes for the US research names
pnpm refresh:stories     # regenerate data-driven sections for generated stories
pnpm detect:events       # compare filings/earnings/quarters/consensus with stories
pnpm stories:rewrite     # rewrite stories queued by detect:events
pnpm research:packs      # rebuild per-company research packs
pnpm research:apply      # apply curated rewrite batches to the seven data sections
pnpm research:normalize  # normalise analyst-distribution language
pnpm audit:research      # editorial/repetition gate
pnpm audit:freshness     # price/consensus/story freshness gate
pnpm audit:stories       # newest-quarter and explicit-price check
pnpm audit:numbers       # advisory numeric-drift report
```

## Important paths

| Path                                                  | Purpose                                                    |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| `app/`                                                | App Router pages and API routes                            |
| `components/`                                         | Server/client components; design tokens from `globals.css` |
| `lib/data.ts`                                         | US data access (server-only, cached)                       |
| `lib/schemas.ts`                                      | Zod schemas for processed company data                     |
| `lib/portfolios/`                                     | Portfolio contracts, schemas, categories and data loader   |
| `config/portfolio-specs.ts`                           | 105 model-portfolio definitions and strategy rules         |
| `config/portfolio-themes.ts`                          | Curated theme membership from the coverage universe        |
| `public/data/portfolios/`                             | Generated index and one JSON file per model portfolio      |
| `config/universe.ts`                                  | US research universe and ticker aliases                    |
| `data/{processed,consensus,prices,segments,earnings}` | US file datasets                                           |
| `public/data/`                                        | Browser-served JSON, search index and price history        |
| `content/stocks/`                                     | US editorial reports                                       |
| `scripts/`                                            | Ingestion, build, validation and sync scripts              |
| `supabase/migrations/`                                | Database schema and removal migrations                     |
| `utils/supabase/`                                     | Browser/server/middleware clients                          |
| `middleware.ts`                                       | Supabase session refresh                                   |

## Routes

- `/` - research-led homepage: hero, latest research, daily featured company, model portfolios
- `/markets` - market heatmap, index and sector moves, today's research board
- `/discover` - Deep-dive Research library with search, sector filters, sorting and 500 reports
- `/discover/all-stocks` - company directory grouped by sector
- `/screener` - full US screener
- `/portfolio` - model-portfolio discovery, search, filters and sorting
- `/portfolio/[slug]` - overview/constituents tabs via `?tab=overview|constituents`
- `/portfolio/[slug]/report` - long-form portfolio research report
- `/stocks/[ticker]` - US report, 10 sections
- `/stocks/[ticker]/scores` - per-company score evidence
- `/watchlist`, `/about`, `/framework`, `/framework/scores`, `/data-sources`, legal pages
- `/api/data/screener-export` — CSV of the filtered US screener
- `/api/data/screener-count` — live count for the filter UI
- Legacy `/india/*`, `/gcc/*` and `/tools/growth-ranker/*` URLs permanently
  redirect to `/discover` or `/screener`; the pages no longer exist.

## Copy and number conventions

- Position the product as independent equity research. Lead with understanding
  the business, never with stock picks.
- Percentile labels always go through `formatOrdinal` (`72nd`, `51st`, `93rd`);
  never concatenate `th`. Ordinals are baked into `factorChips` detail strings,
  so after changing chip copy run `pnpm chips:rebuild && pnpm build:data &&
pnpm build:screener`.
- Currency is USD everywhere: `$4.5B`, `$303B`. The India crore/lakh formatting
  has been removed.
- A segment chart is only a "revenue mix" when more than one segment is
  disclosed. A single consolidated line renders as "Reported revenue" with a
  note that no split is disclosed.
- Show the price date next to "Last close". The footer says "Market prices as
  of" and refers to market data only, not filing periods.
- Discover is now the Deep-dive Research library: all 500 reports, searchable by
  company, ticker or title, with sector filters, newest/name/score/sector sorts
  and two-column editorial rows. The company directory keeps the sector-grouped
  G/Q/V/T table at `/discover/all-stocks`.
- Markets lives at `/markets`: the cap-weighted sector heatmap, ETF and sector
  moves, and today's research board. The homepage no longer carries those
  sections.
- Navigation: a 36px continuously scrolling market tape and 72px header sit
  above inline primary links (Markets, Research, Screener, Portfolios, More).
  Below 1024px a 64px bottom bar carries Home, Research, Screener, Portfolios and
  More; Markets and reference links live in the More sheet. Header search is a
  US-only command palette (`/` or Cmd/Ctrl+K).

## Design system

- `app/globals.css` is the single source of colour and type tokens: white paper
  `#FFFFFF`, quiet band `#F7F7F7`, ink `#0B0B0B`, muted `#666666`, faint
  `#6F6F6F`, lines `#E6E6E6`/`#D9D9D9`, amber signal `#F09819` and accent ink
  `#A05C00`. Positive `#1D652F`, danger `#B32630` and score bands are semantic.
- Surfaces are flat: 1px borders, radius 0 and no meaningful shadow. Financial
  numbers use tabular figures; chart series use the light palette in
  `components/charts/chart-theme.ts`.
- Instrument Sans is the only family, self-hosted from `app/fonts/`. It is used
  for headings, UI, tickers and tabular numbers; nothing is set below 12px.

## Research content

- `lib/institutional-story.ts` builds the 500 company reports from SEC XBRL
  statements, the Yahoo Finance market/consensus snapshot, Stockmonk scores,
  segment disclosures and company-specific editorial notes. It is the only
  narrative generator; do not add another template layer.
- Every report has ten sections: Executive summary, Business model and revenue
  economics, Industry and competitive positioning, Three thesis pillars,
  Financial performance and earnings quality, Cash flow and balance sheet,
  Valuation and market expectations, Technical positioning, Risks and thesis
  breakers, and Investment conclusion.
- Three thesis pillars are explicit and each carries evidence. Score evidence
  is rendered inside Growth (financial performance), Quality (cash flow),
  Valuation and Technical sections through `FactorEvidencePanel`; do not append
  a score appendix.
- The research version and backup live in `data/research/manifest.json` and
  `data/research/backups/`. Rebuild with `pnpm research:rebuild --dry`, then
  `pnpm research:rebuild --write`; audit with `pnpm research:audit`; restore
  with `pnpm research:restore --version=<version> --write`.
- The engine refuses to write duplicate titles, cross-company duplicate
  sentences, unresolved values, structural gaps or rating language. The audit
  must stay at zero duplicates and zero issues before deployment.
- StockMonk never publishes ratings or its own price targets. Consensus is
  third-party, dated and attributed; historical results and consensus estimates
  are labelled separately.

## Mobile PWA install prompt

- `components/pwa/mobile-install-prompt.tsx` is mounted once in the root layout.
  It only renders on phone user agents (iPhone/iPod or Android at 820px or less)
  and never inside standalone mode or after installation.
- On Chromium Android it uses the captured `beforeinstallprompt` event. On iOS
  and other browsers it shows browser-specific, numbered install instructions.
  In-app browsers prompt the user to reopen the page in Safari or Chrome and
  offer a copy-link fallback.
- The prompt appears 1.5 seconds after load and every 60 seconds until the user
  installs or chooses “Don’t show again”. “Not now” dismisses it for the current
  cycle only. State is stored under `stockmonk:pwa-install-dismissed:v2` and
  `stockmonk:pwa-installed:v1`.

## Homepage

- `app/page.tsx` is a server-rendered product surface. It reads the existing
  screener rows, score dataset, research bundles and portfolio index through
  `lib/homepage-data.ts`; it does not maintain a separate universe.
- The page is deliberately limited to the hero, latest research, one featured
  company, model-portfolio cards and a link to Markets. Market heatmap, Markets
  today, Today's board and the screener preview live on `/markets` or
  `/screener`.
- `getFeaturedResearch()` selects one company per UTC day from the research
  universe with a stable ticker order and a date hash. It does not change on
  refresh; the page revalidates hourly.
- `lib/home-portfolio-filters.ts` remains shared by the portfolio page and its
  showcase; homepage portfolio cards use `getFeaturedPortfolios()`.
- `lib/events.ts` emits provider-agnostic analytics events to `dataLayer`, a
  `stockmonk:analytics` DOM event and an optional
  `NEXT_PUBLIC_ANALYTICS_ENDPOINT` beacon. No personal data is collected.
- The watchlist and saved portfolios remain local-first. `lib/recently-viewed.ts`
  powers research continuity on company pages.
- Authenticated personalisation, email digests and signup events are deferred
  until the app has an auth UI and email provider.

## Refreshing the datasets

```bash
FORCE_REFRESH=1 pnpm refresh      # EDGAR, Yahoo fundamentals, consensus, segments, benchmark
pnpm refresh:prices               # full Yahoo history for all scored names
pnpm refresh:prices --daily       # fast incremental last-five-session price refresh
pnpm build:data && pnpm build:scores && pnpm build:screener && pnpm build:portfolios
pnpm validate:portfolios
pnpm audit:freshness              # fails if the US price snapshot is older than 5 days
```

GitHub Actions cron is UTC and starts scheduled runs late under load, so the
daily workflow tries 07:00–22:00 UTC and starts the first attempt after 03:00
America/New_York when `data/state/daily-refresh.json` is not from today. The
marker is written only after the manifest and narratives are validated and
committed, so a stale manifest or a failed build cannot suppress the next
attempt. The weekly SEC workflow uses the same date-guard pattern over
16:00–19:00 UTC on Saturday and records `data/weekly-sec-refresh.json` only
after the rebuild succeeds. Isolated Yahoo/OTC ticker failures are recorded in
the metadata and tolerated; only a systemic failure (no records or more than 5%
failures) fails the daily job.

The daily price pass fetches five sessions per name with bounded concurrency and
skips unchanged files; the weekly job rebuilds full histories. Consensus uses
three workers with a 300 ms delay so the 3,700-name refresh finishes inside the
maintenance window. `/api/health/data` fails when the completion marker is more
than 36 hours old, which catches a missed daily run before prices age out.

For workstation or catch-up runs, consensus supports `CONSENSUS_SKIP_FRESH=1`
(resume names already stored with today's date), `CONSENSUS_YAHOO_ONLY_SCORE=1`
(skip the Nasdaq cross-check outside the research universe) and
`CONSENSUS_META_ONLY=1` (rebuild `_meta.json` from the stored files).
`INGEST_TICKERS` and `EDGAR_TICKERS` partition fundamentals and SEC rebuilds
into parallel chunks; run `pnpm chips:rebuild` after a partitioned fundamentals
pass so percentile chips cover the whole universe. Never hand-edit a partitioned
subset into `public/data` — rebuild through the normal scripts.

`SKIP_PRICES=1` skips the price upsert when syncing Supabase. Known source gaps:
PSTG and ACLX have no current Yahoo history (delisted) and CRNX last traded
2026-08-31; those dates are last-traded, not failed refreshes. SPOT, MNDY, NBIS
and CAMT file Form 20-F and therefore report annually, so their pages use annual
periods.

## Alpha

Alpha (`/alpha`) is the short-horizon recommendation layer. It reuses
`scoreCompany` from `lib/scoring-v2` exactly: baseline growth 25%, quality 35%,
valuation 25%, technical 15%, the existing 70% coverage rule and minimum two
factors. Do not add an Alpha Score, extra factors or a separate ranking model.
Weights are configurable only through `lib/alpha/weights.ts` / `ALPHA_WEIGHTS`,
and the active profile is stored on every record.

- Cycles are every 14 days, moved to the next trading session.
- Historical data is point-in-time: per-period XBRL facts are cut off at their
  original filing availability (`data/alpha/inputs/pit/`), technical inputs use
  every daily session, prices stop at the recommendation date and reports are
  write-once. Entry is the next session's open.
- Only the quality, valuation and technical factors must be included for Alpha
  eligibility. Growth is stored and displayed but may be excluded by the existing
  coverage rule when point-in-time consensus is unavailable.
- Tracks are separate: `reconstructed` historical simulations and `paper` current
  recommendations. Reconstructed reports carry the
  **RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY PUBLISHED** label.
- Corrected records use `alpha-pit-` IDs so the previously published archive and
  its immutable reports remain untouched.
- Reports live at `/alpha/reports/[ticker]/[recommendation-id]` and are separate
  from Discover reports at `/stocks/[ticker]`. Weight validation lives at
  `/alpha/validation`.
- Rebuild with `pnpm alpha:build`; validate weights with `pnpm alpha:validate`
  (after `ALPHA_CANDIDATE_CACHE=1 pnpm alpha:build --dry`); migrate with
  `pnpm alpha:migrate`; sync with `pnpm alpha:sync`; recompute performance with
  `pnpm alpha:performance`. Detail and limitations are in `docs/alpha.md`.

## Screening data

- `public/data/screener.json` and `public/data/screener-factors.json` hold the
  full 3,696-name score universe. The 500 research names remain the only names
  with a full ten-section report; every other row links straight to score
  evidence with "Research coverage coming soon".
- `config/score-universe.json` is the generated list of 3,196 additional names.
  Swap it from a CSV with `SCORE_UNIVERSE_FILE=... pnpm build:universe`; never
  hand-edit the generated file.
- `pnpm build:screener` rebuilds both files from `data/processed` (research) and
  `data/score-inputs` (score-only). The build warns rather than failing when a
  name has no processed data yet.
- Every row shares the same SEC fundamentals and Yahoo price snapshot. See
  "Supabase" for the database counts.

## V2 scores

- `lib/scoring-v2/` contains the deterministic four-factor engine: Growth 25%,
  Quality 35%, Valuation 25%, Technical 15%.
- `pnpm build:scores` writes `public/data/v2/scores.json` and one evidence file
  per company under `public/data/v2/companies/` for all 3,696 score names, then
  attaches the summary to `public/data/stocks.json` for the 500 research names.
- `pnpm build:kpis` writes the sector/theme KPI module under
  `public/data/v2/kpis/`; unavailable KPIs are marked N/A with a reason.
- `pnpm sync:v2` upserts the normalized `research_scores`,
  `research_evidence`, `company_kpis` and `research_articles` tables when a
  direct database password is configured.
- Every component has a coverage ratio. Below 70% it is `provisional`. The
  composite uses every component that has a score and at least 70% coverage,
  requires at least two such components, and renormalises the 25/35/25/15
  weights across them. Fewer than two qualifying components is shown as
  `Incomplete` rather than a synthetic total. N/A inputs are excluded from the
  denominator, never scored as zero. Archived companies are always incomplete.
  The public pages show the factors used and the incomplete state, but not
  numeric coverage percentages or per-metric source labels.
- Technical scores use SPY and sector ETFs. `pnpm ingest:benchmark` refreshes
  SPY, QQQ, IWM, DIA plus XLK, XLC, XLY, XLP, XLV, XLF, XLI, XLE, XLU, XLB and
  XLRE. Portfolio comparisons use the same benchmark files.
- The methodology is documented at `/framework/scores`; the article scorecard links
  to it. Scores are descriptive, not ratings or recommendations.
- The score evidence page (`/stocks/{ticker}/scores`) is a shared template for all
  covered names. It renders existing score evidence only: `lib/format-financial.ts`
  owns number formatting, `lib/score-presentation.ts` maps earned points to status,
  and `components/scores/*` owns the identity header, price chart, score overview,
  financial visualizations, progressive evidence tables and sticky section
  navigation. `lib/company-evidence.ts` resolves server data from `data/processed`
  first, then the committed `public/data/evidence/company-{ticker}.json.gz` bundle, then
  local `data/score-inputs`; the evidence bundle is generated by
  `pnpm build:evidence` from committed SEC statements, Yahoo prices and consensus
  for score-only names. `lib/company-financials.ts` derives chart-ready annual and
  quarterly series from the reported statements, and `lib/investment-insights.ts`
  builds rule-based observations from those series. The frontend never recalculates
  scores or points.
- Every company article follows the 10-section structure: investment snapshot,
  business model, industry and competition, growth drivers, financial performance,
  cash flow and balance sheet, valuation, expectations and catalysts, risks and
  thesis breakers, and investment conclusion. The scorecard appears in the
  snapshot and links to the per-company evidence audit at
  `/stocks/{ticker}/scores`.
- `pnpm build:scores` must run after `pnpm build:data` and before
  `pnpm build:screener` so the score fields reach the universe and the screener.

## Portfolio module

- `config/portfolio-specs.ts` defines 105 distinct strategies: 10 quantitative,
  15 thematic, 15 sector, 10 fundamental, 10 technical, 10 single-factor, 10
  multi-factor, 5 growth, 5 value, 5 quality/dividend, 5 defensive and 5
  small/mid-cap. Names, slugs, theses, factor weights, filters and benchmarks
  are explicit; do not generate superficial variants from the same holdings.
- `pnpm build:portfolios` ranks the existing 3,696-name screener rows with the
  existing V2 Growth/Quality/Valuation/Technical scores, applies strategy
  filters, selects and caps weights, verifies 100% totals, and writes
  `public/data/portfolios/index.json` plus one file per strategy.
- Thematic and narrow sector strategies use `config/portfolio-themes.ts`
  membership or precise industry labels. Never fill a theme with unrelated
  sector names. Every constituent must exist in the screener universe; ETFs,
  mutual funds and invented tickers are rejected by `pnpm validate:portfolios`.
- The 500 research-covered names link to `/stocks/{ticker}`; other names link
  to `/stocks/{ticker}/scores`. Missing research is shown, not hidden or
  duplicated.
- Performance is a clearly labelled **current-constituent simulation** from
  actual Yahoo price history, price-only and before fees. It is not a live
  track record. Rebalance events are only recorded events; review proposals are
  rules-based, dated, explainable and explicitly "proposed - not executed".
  Chart data is stored at full daily resolution and validated against the same
  benchmark-period return metrics, so the chart endpoint and KPI cannot drift.
  Construction and scheduled-review dates are always the first of the month.
- Portfolio bookmarks are local-first under `stockmonk:portfolios:v1` and appear
  in `/watchlist`. `202611270001_portfolios.sql` defines the relational
  persistence shape; no server sync is required for the current UI.
- Regenerate after changing the screener, scores, benchmark history or any
  portfolio spec: run `pnpm build:portfolios`, `pnpm build:portfolio-logos`
  and `pnpm validate:portfolios`. `build:web` consumes committed portfolio
  artifacts and does not need `data/score-inputs` on Vercel.
- `scripts/apply-portfolio-migration` is applied via Supabase;
  `pnpm sync:portfolios` upserts categories, portfolios, methodology,
  constituents, simulated performance, reports, review proposals and score
  snapshots.
  Bookmarks stay owner-only and local-first in the web UI until auth-backed
  bookmarks are enabled.

## Research report freshness

- Every story carries `narrativeUpdatedAt` and a generated entry in
  `data/story-freshness.json` with the latest price, quarter, 10-K/10-Q, 8-K,
  consensus and segment dates.
- `pnpm detect:events` compares those sources with the story metadata and the
  previous `data/state/pipeline-state.json`. A new quarter, filing, earnings
  release, material consensus revision or segment change marks the story
  `rewrite-pending`; a stale price marks it `data-stale`; a reviewed source gap
  is labelled `source-gap`.
- `pnpm audit:stories --strict` fails on any queued, stale or undated story.
  `pnpm audit:freshness --strict` also fails when the price or consensus source
  is too old. `pnpm audit:numbers` is an advisory report of prose numbers that
  look stale or cannot be traced to the current pack.
- `pnpm refresh:stories` regenerates the data-driven sections for stories that
  are still marked `generated` or `auto-curated`. Stories marked `curated` or
  `handwritten` are skipped so bespoke analysis is not overwritten.
- `pnpm stories:rewrite` rewrites the queued stories. With
  `REWRITE_PROVIDER=openai` and `REWRITE_API_KEY` (or `OPENAI_API_KEY`) it
  produces a full ten-section rewrite and validates every number against the
  research pack. Without a provider it uses the deterministic generator for the
  seven data sections and keeps the bespoke business-model, risk and bottom-line
  sections, marking the result `auto-curated`.
- `pnpm audit:research` is the editorial gate: it checks the seven data-driven
  sections for cross-company sentence reuse, banned boilerplate, rating labels,
  short paragraphs and missing sections. Stories marked `auto-curated` are
  exempt from the cross-company sentence-reuse check because their data sections
  are machine-refreshed; they still face every other editorial check.
- The daily workflow runs the incremental price pass, `detect:events`,
  `stories:rewrite`, a second `detect:events`, strict freshness/story audits,
  content validation and an early commit of the manifest and narratives. It then
  syncs Supabase and commits generated artifacts. The rewrite provider is
  optional; the deterministic fallback keeps data sections current without an
  LLM key.
- Curated reports are refreshed with `pnpm research:packs` and
  `pnpm research:apply` when a material new filing changes the analysis. The
  pack builder is `scripts/build-research-packs.ts` and now includes the latest
  8-K earnings release; rewrites live under `data/raw/rewrites`.
- Never hand-edit a generated section to a specific number; change the data or
  the generator instead.
- Report section 10 is "Key takeaways and what to monitor" (not "the bottom
  line for learners").

## Product rules (non-negotiable)

1. No buy, sell or hold ratings. No Stockmonk price targets.
2. Consensus is third-party, attributed and dated. Never present it as our own.
3. Every quantitative claim in an editorial report must trace to a processed
   field or a cited filing.
4. Prefer server components and static content; client islands only for state.
5. Add a Zod schema before adding a data field.
6. Use design tokens/component classes; avoid ad-hoc colours.
7. Verify before shipping: typecheck, lint, test, build, e2e.

## Data pipeline

- US: SEC EDGAR XBRL fundamentals + Yahoo Finance prices/market data, processed
  JSON, screener data, hand-written stories. `data/raw/` is local ingestion input
  and is gitignored.
- `pnpm ingest:edgar` writes `data/processed/{ticker}/sec.json` for research
  names and `data/score-inputs/{ticker}/sec.json` for score-only names. It
  handles 10-K/10-Q filers, 20-F/IFRS filers (converted to USD with Yahoo FX),
  bank and insurer tag variants, and a predecessor-CIK merge for
  holding-company reorganisations such as XOM. The weekly job uses SEC's bulk
  companyfacts archive (`pnpm fetch:companyfacts`) so it does not make 3,000
  individual API requests.
- `pnpm ingest:fundamentals` combines `sec.json` with Yahoo prices, market cap,
  share count and profile, then writes `data.json` and `prices.json` to the
  research or score-only directory. Public price ranges are written only for
  the 500 chart pages; the score/screener artifacts are rebuilt separately.
- `pnpm refresh:prices --daily` merges the last five Yahoo sessions into each
  processed file, recomputes price-dependent metrics and rewrites public range
  files. It ignores today's partial bar until the 16:00 America/New_York close,
  so an intraday quote is never stored as a daily close.
- Score-only `data.json` and `prices.json` are rebuilt daily and tracked so the
  screener and score history stay reproducible. `sec.json` is versioned because
  it only changes when a filing lands.
- The daily workflow opens at 03:00 America/New_York and refreshes prices,
  consensus, scores and screener data. It is split into a data job and a
  narrative/sync job so neither exceeds GitHub's 6-hour runner limit. A separate
  Saturday job refreshes the SEC statements from the bulk archive; its download
  step creates `data/raw`, fetches the CIK map and removes the archive after
  extraction.
- No India, GCC, forward-ranker or SimFin pipelines remain. The `data/india`,
  `data/gcc`, `data/growth-ranker`, `public/data/india`, `public/data/gcc`,
  `public/logos/india`, `content/india-stocks` and `content/gcc-stories`
  directories were deleted, along with their scripts and workflows.

## Supabase

Project URL and publishable key are in `.env.local` / Vercel env. The service-role
key is server-only and must never be exposed with `NEXT_PUBLIC_`.

Schema lives in `supabase/migrations/202611170001_initial_schema.sql`, with
`202611230001_remove_india_gcc.sql` deleting the India/GCC companies, stories,
aliases and coverage groups, dropping the India-only `forward_estimates` table
and `forward_growth_ranking` view, and restricting `companies.market` to `US`.
`202611230002_remove_simfin.sql` removes any remaining SimFin keys from company
metadata, story sources, freshness rows and ingestion logs.

Tables:

- companies, aliases, coverage groups
- prices_daily, financial_periods, financial_metrics, segments, fx_rates
- consensus_estimates, consensus_targets
- stories
- profiles, watchlists, watchlist_items
- company_snapshots, ingestion_runs, data_freshness, story_freshness
- research_scores, research_evidence, company_kpis, research_articles

Realtime is enabled for snapshots, news, freshness, consensus targets and
watchlists. `pg_cron` refreshes `company_snapshots` at 03:30 UTC and
`data_freshness` at 03:45 UTC as a safety net; `pnpm sync:supabase` also calls
both refresh functions after every successful data sync.

The app can run from files without Supabase. Supabase is the shared/realtime
store and the base for auth/watchlists. `pnpm sync:supabase` performs idempotent
upserts and logs an `ingestion_runs` row.

Client helpers:

- `utils/supabase/client.ts` — browser
- `utils/supabase/server.ts` — server components/route handlers
- `utils/supabase/middleware.ts` — session refresh
- `lib/supabase/admin.ts` — service-role admin (server only)

## Deployment

- GitHub: `financelab11/stockmonk`, remote `origin`, single branch `main`
  (repository default).
- Vercel: project `stockmonk` under team `financelabin-5299`, production domain
  **https://stockmonk.vercel.app**.
- Build `pnpm build`, install `pnpm install`, Node 24.x, framework preset
  Next.js.
- **Hobby plan function budget.** A deployment may contain at most 12 bundled
  serverless functions. Keep the dynamic route count low and never add a
  blanket `outputFileTracingIncludes` rule: a `"/*": ["./data/**/*.json"]`
  entry pulls thousands of files into every function, which makes Vercel count
  the output as way over the budget and fails the deploy with
  `exceeded_serverless_functions_per_deployment` even though `next build`
  succeeds. Import datasets through literal paths (or a directory-scoped
  read) so Next's own tracing stays small.
- The root layout must stay lightweight. The market tape reads the small,
  build-generated `public/data/market-tape.json` via `lib/market-tape.ts`
  (`pnpm build:tape`). Never import `lib/data` or `lib/screener-data` from the
  root layout: those loaders have dynamic price/data directories and will be
  traced into every serverless function.
- Vercel env (production, preview, development): `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`. Server-side
  jobs additionally need `SUPABASE_SERVICE_ROLE_KEY` (or
  `SUPABASE_DB_PASSWORD` when using `pnpm sync:supabase:direct`). No vendor
  fundamentals key is required.

## Current deployment state

- Everything is committed and pushed to `origin/main`.
- The Screw Street terminal redesign is live at `https://stockmonk.vercel.app`
  (deployment `c7cb1da98`), with accessibility/best-practices/SEO 100 on the
  production home page.
- Supabase schema is applied to project `fqzfmvnmmiisvtgnsyqa` (Tokyo pooler,
  `aws-0-ap-northeast-1.pooler.supabase.com:6543`).
- Migrations `202611230001_remove_india_gcc.sql` and
  `202611230002_remove_simfin.sql` have been applied. The `companies` table
  contains the 500 US research names; no SimFin provenance remains.
- All 500 reports are marked `curated`. `pnpm audit:research` passes with zero
  cross-company duplicate sentences and zero banned boilerplate.
- `pnpm sync:supabase:direct` refreshes the US data with `SUPABASE_DB_PASSWORD`;
  `pnpm sync:supabase` does the same over PostgREST with
  `SUPABASE_SERVICE_ROLE_KEY`.
- GitHub-linked auto-deploy is active: every push to `main` builds a production
  deployment on Vercel. Pushing is automated by `.githooks/post-commit`.

## Change protocol

Every change should:

1. update this file if architecture, routes, data flow, schema or conventions change;
2. run the relevant verification;
3. be committed to GitHub with a descriptive message.

The intent is that a new agent can read `CLAUDE.md`, `README.md` and the latest
commit and start without re-reading the whole repository.

<!-- AUTO_CONTEXT_START -->

_Context snapshot 2026-11-26: 3,696 scored US names (500 with full research
reports), 6 database migration(s)._
<!-- AUTO_CONTEXT_END -->
