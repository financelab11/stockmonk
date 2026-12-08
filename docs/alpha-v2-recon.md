# Alpha v2 — Phase 0 recon

Prepared: 2026-12-08  
Scope: read-only reconnaissance. No application code, data pipeline or schema was changed.

The study workbook is present at `reference/Murphy_Nasdaq_Improvement_Study.xlsx`. A `research/`
directory does not exist yet.

## 1. Executive summary

The current `/alpha` product is a fortnightly, 4-factor, ATR-stop recommendation layer. It is
not the strategy described in the Murphy study and cannot be converted into it by changing a
few parameters. The v2 study requires:

- a monthly, 3-pick, 3-month overlapping-tranche portfolio;
- a momentum + low-volatility score;
- a 12-month Nasdaq-proxy regime filter;
- 2016-11 onward price and market-cap history for a broad US universe, including names outside
  the current 500-name research library and names that have since delisted.

The blocking finding is data coverage. The current feed has deep history for only 500 research
names, about two years for the remaining 3,196 scored names, and only a single final bar for the
15 archived companies. Of the 174 unique tickers selected by the study’s improved config, 49
have 10+ years in the current repo, 108 have only the two-year score-input history, one has a
single bar, and 16 are absent entirely.

The existing SimFin key is not sufficient for the study window either. A read-only probe returned
daily data starting **2019-12-09** (7 years), and the API began returning `429 quota exhausted`
after a handful of requests. It does show some post-2019 delisted names (IRBT, FORTY, SPNS), but not the
2016-2019 window and not the pre-2019 delisted universe (AABA returned zero rows).

Therefore Phase 1 cannot meet the stated 2015-12 backfill or the full Gate B 2016-2026 replication
with the currently available data entitlement. This needs a data decision before implementation.

There is a second, separate blocker in the workbook. The `Picks (improved)` sheet is an output
table: 363 rows, 121 signals, 174 tickers, with signal close, entry/exit price, rank, score and
market cap. The workbook does **not** contain the raw cross-section, the score formula, the
baseline picks, the annual membership snapshots, or the constructed Nasdaq proxy series. The exact
score definition is therefore not recoverable from this file alone. Gate A can be attempted for
the improved book because it has entry/exit prices; baseline Gate A cannot be reproduced from the
workbook because no baseline picks are supplied. This is documented in section 3.

The current product guardrail also needs an explicit decision: `CLAUDE.md` says Alpha must not add
a new score or factors, while v2 explicitly requires a momentum/low-volatility score. v2 is a new
strategy version, not a v1 weight change. It should be documented and presented as such.

## 2. Current repository

### 2.1 Routes and UI

Current Alpha routes:

- `/alpha` — `app/alpha/page.tsx`. Dynamic server page. Reads the archive through
  `getAlphaIndex()` in `lib/alpha/data.ts`.
  - Header: latest cycle, eligible/scored names, paper/reconstructed counts, active count.
  - Live cards: entry, current quote, ATR target, ATR stop, risk/reward, factor pills.
  - Performance: closed-trade win rate, 75% “objective”, holding period, average return, profit
    factor, best/worst, portfolio CAGR/Sharpe/drawdown/turnover/exposure, equity chart, monthly
    and quarterly bars, segment tables, distribution.
  - Historical archive: every recommendation, filters, pagination, report links.
  - Method and limitations: 4-factor explanation, PIT note, ATR trade rules, v1 weight validation
    link, disclaimer.
- `/alpha/reports/[ticker]/[recommendationId]` — `app/alpha/reports/[ticker]/[recommendationId]/page.tsx`.
  Reads a gzip immutable report by ID, verifies the ticker, renders seven sections, a factor
  scorecard, valuation block and sources. Report IDs use `alpha-pit-YYYYMMDD-ticker` for the
  corrected v1 archive and `alpha-YYYYMMDD-ticker` for the original archive.
- `/alpha/validation` — `app/alpha/validation/page.tsx`. Shows the v1 weight-profile experiment
  (train/validation/OOS technical weights), not the Murphy study grid, walk-forward or robustness
  evidence.

Client islands are limited to charts, cards and the existing filter controls. Static links use
plain `<a>`. The existing design system is light-theme, token-based, and uses `container-page`,
`card`, `data-table`, `chip`, `btn` classes.

PWA/performance plumbing:

- `app/sw.ts` uses Serwist with a data cache and default runtime cache.
- `next.config.ts` includes `data/alpha/index.json`, reports and validation JSON in
  `outputFileTracingIncludes`.
- Alpha pages are `dynamic = "force-dynamic"`; visible metrics are read from the generated JSON
  artifact, but there is no test that compares rendered values to the artifact.

Current disclaimers in `components/alpha/alpha-disclaimer.tsx` already cover research-only status,
hypothetical performance, reconstructed history and “not investment advice”. They refer to ATR
targets/stops as trade-management levels; v2 must remove ATR target/stop as the headline and
retain the no-ratings/no-price-target guardrail.

### 2.2 Scoring and v1 trade engine

`lib/scoring-v2/index.ts` runs the live four-factor `scoreCompany`:

- Growth 25%, Quality 35%, Valuation 25%, Technical 15%.
- 70% coverage threshold; at least two included factors; weights renormalised over included
  factors.
- Alpha eligibility adds: quality, valuation and technical must be included; market cap ≥ $250M;
  price ≥ $5; 20-session average dollar volume ≥ $5M; at least 200 price sessions.

`lib/alpha/engine.ts` implements v1:

- Fortnightly signal dates from 2021-12-06.
- Entry at the next session’s open; ATR-scaled target 8-20%, stop 4-12%; 60-day max hold.
- 20 bps round-trip cost; gap fills at open; stop first if target and stop both touch in one day.
- `buildPerformance` uses a net equal-weight overlapping-cohort portfolio with a fixed 20% risk
  budget per cycle, daily marks, but the strategy itself still selects on the 4-factor composite.
- v1 archive: 131 cycles, 655 recommendations, 5 active, 650 closed; 1,310 recommendation files
  and 1,310 report files exist because the original and corrected `pit` archives are both kept.
- Corrected 5Y result: 649 closed, 36.4% win rate, +0.10% average net, profit factor 1.03,
  max drawdown -9.46%, net portfolio +1.76% vs SPY +58.7%, Sharpe 0.10, average exposure 18.7%.
- V1 is poor but honest. Its tight stops and low exposure are exactly what the study was designed
  to improve on; v2 is not a repaint of this result.

No standalone momentum score or low-volatility score exists in the current alpha code. The
technical factor includes trend, relative strength, volume and volatility evidence, but it is not
the study’s momentum composite and cannot be substituted for it without a new documented score.

### 2.3 Price data and provider

Current provider: unofficial Yahoo Finance v8 chart endpoint in `lib/yahoo.ts`.

- `yahooChart()` requests `range=10y` (or 5d/2y depending on call) with
  `includeAdjustedClose=true`.
- `PricePoint` stores `o/h/l/c` (split-adjusted OHLC), `a` (total-return adjusted close),
  `v`, plus optional valuation fields.
- Raw unadjusted OHLC is not stored. `a` is total-return adjusted; `c` is split-adjusted only.
  The v1 Alpha engine deliberately uses `c`, so dividends are excluded.
- `scripts/refresh-us-prices.ts` writes `data/processed/{ticker}/prices.json` for research names
  and `data/score-inputs/{ticker}/prices.json` for score-only names, then generates downsampled
  public range files for charts.
- `scripts/fetch-alpha-benchmarks.ts` writes SPY plus sector ETF closes to
  `data/alpha/inputs/benchmarks.json`. It does not include QQQ or ^NDX.
- `scripts/fetch-alpha-splits.ts` caches Yahoo split events.
- There is no `PriceProvider` interface, no provider abstraction and no production-grade vendor
  contract. Yahoo is the only source.

Measured coverage in the current working tree:

| Store | Tickers | History |
| --- | ---: | --- |
| `data/processed` (research) | 500 research + 14 score-only names with retained processed histories | 2006-11 to 2026-12 for most; 15 archived names have exactly one final bar |
| `data/score-inputs` (score-only) | 3,196 | median 501 sessions, 2024-12-05 to 2026-12-04; 147 names shorter than 250 sessions |
| `data/alpha/inputs/pit` | 500 | point-in-time statements by original filing availability |
| `data/alpha/inputs/financial-availability.json` | 500 | 1.5 MB of period-to-first-filing dates |
| `data/alpha/inputs/splits.json` | 492 | 112 split events |
| `data/alpha/inputs/benchmarks.json` | 12 | SPY + 11 sector ETFs; no QQQ/NDX |

The 15 archived names (ALTR, CFLT, CYBR, JNPR, NEWR, HOLX, MASI, AZEK, CTRA, DFS, HOUS, CWAN, EA,
CRNX, ACLX) each have one bar at the last traded date. That is enough to show the last close, not
enough to compute a return series or a technical score.

Current price refresh does not validate gaps, negative/zero prices, split jumps or stale tickers
before merging. It checks only whether the latest daily close changed. The weekly job rebuilds a
longer history; the daily job merges five sessions.

### 2.4 Fundamentals and point-in-time market cap

Current SEC ingestion is strong but not yet sufficient for the v2 requirement:

- `data/alpha/inputs/pit/{TICKER}.json` reconstructs statements by the period’s original
  availability date.
- `scripts/ingest-edgar.ts` extracts XBRL tags including
  `WeightedAverageNumberOfDilutedSharesOutstanding` and
  `EntityCommonStockSharesOutstanding`.
- The current v1 `sharesAtDate()` in `lib/alpha/engine.ts` does **not** use those share tags.
  It derives implied shares as `net income / diluted EPS`, then applies splits after the report
  date. It falls back to zero rather than current shares.
- Current live market cap comes from Yahoo’s current quote/market cap in the daily price refresh.
- SEC `submissions` includes `acceptanceDateTime`, but `lib/edgar.ts` currently exposes only
  `filingDate`. PIT statements and market cap are keyed to filing date, not filing/acceptance
  timestamp.
- Missing shares are not imputed. That part aligns with the v2 requirement, but the share source
  is not yet the reported diluted-share fact and is not keyed to acceptance time.

V2 needs a point-in-time market-cap table: signal-date price × reported diluted shares from a
filing whose acceptance time is ≤ signal close, split-adjusted to the signal basis. The current
code does not build that table.

### 2.5 Storage and database

The site’s source of truth is committed JSON, not Supabase:

- `data/alpha/index.json` — cycles, recommendation summaries, performance curves.
- `data/alpha/manifest.json` — version, counts, weights, content hash.
- `data/alpha/recommendations/{id}.json` — full immutable recommendation snapshots.
- `data/alpha/reports/{id}.json.gz` — immutable gzip reports.
- `data/alpha/audit-log.json` — append-only generation/closure events.
- `data/alpha/validation/` — v1 weight validation and the preserved original baseline.

Supabase is a mirror for querying and reporting:

- 12 Alpha tables: cycles, recommendations, factor snapshots, price history, fundamental snapshots,
  technical snapshots, reports, report sections, trade executions, performance metrics, data
  sources, audit logs.
- `alpha_reports` has an immutability trigger; recommendation snapshots are insert-only in
  practice, while exit fields are mutable.
- `alpha_price_history` stores only entry/exit rows, not full daily bars.
- `scripts/sync-alpha.ts` upserts in stages and reports insert-only. Migrations live in
  `supabase/migrations/202612070001_alpha.sql` and `202612080001_alpha_pit_weights.sql`.
- No strategy-version, tranche, regime, v2-score or daily-bar tables exist.

The v2 artifact needs a new versioned namespace. V1 reports must stay readable and immutable.
Report IDs can keep the existing route shape with a new tag (for example
`alpha-v2-YYYYMMDD-ticker`); the route itself does not change, but `lib/alpha/data.ts` currently
accepts only `alpha-` or `alpha-pit-` and will need a v2 branch.

### 2.6 Scheduled jobs

There is no Vercel Cron configuration; `vercel.json` only sets the build command. Scheduling is
GitHub Actions:

- `daily-refresh.yml`: runs at 07:00 UTC and every two hours from 08:00-23:00 UTC, with a guard
  that starts work only after 03:00 America/New_York and only once per New York day. It calls
  `refresh:prices --daily` (last five sessions), then consensus, segments, benchmark, earnings,
  scores, evidence, KPIs, screener, portfolios, runtime and SEO. It commits generated data.
- `weekly-sec-refresh.yml`: Saturday attempts after noon New York; rebuilds SEC statements.
- `alpha-refresh.yml`: Sunday 11:00/13:00 UTC. Runs the fortnightly v1 archive build and optionally
  publishes to Supabase. It is weekly with an idempotent 14-day schedule, not a month-end job.

V2 needs a dedicated month-end signal job and a daily 22:30 UTC price job (or a documented
equivalent). The current daily job is an early-morning New York job, not an after-close job.

### 2.7 Tests and validation

Current Alpha tests:

- 18 unit tests in `tests/unit/alpha.test.ts`: stop/target fills, holding limits, ATR bounds,
  outcome classification, eligibility, weight profiles, cohort accounting, archive integrity,
  next-open price, split fields, validation artifact presence.
- 8 E2E tests in `tests/e2e/alpha.spec.ts`: header/live cards, performance ranges, archive filters,
  immutable historical report, paper report, mobile overflow, validation page, navigation.

Gaps for v2:

- No study-mode portfolio reproduction test.
- No baseline study reproduction test.
- No daily-resolution drawdown/Sharpe test against a known ledger.
- No truncation/look-ahead test.
- No metric-to-artifact equality test (E2E checks labels, not values).
- No provider contract test.
- No job-level idempotency/validation test.

## 3. Study workbook recon

`reference/Murphy_Nasdaq_Improvement_Study.xlsx` is 104 KB with 8 sheets:

| Sheet | Rows | Columns | Contents |
| --- | ---: | ---: | --- |
| Summary | 38 | 6 | Headline and train/validation/OOS metrics |
| Grid (126 configs) | 130 | 14 | Pre-declared grid ranked on train+validation |
| Main Effects | 25 | 8 | Average effect of each lever |
| Walk-Forward | 10 | 7 | Annual re-selection results |
| Monthly Returns | 124 | 17 | Monthly net returns, equity, drawdown, regime flag |
| Sensitivity | 37 | 4 | Neighbourhood/plateau test |
| Picks (improved) | 367 | 12 | 363 selected picks plus headers |
| Bias & Method Audit | 13 | 2 | Known biases and audit results |

Key study facts verified from the workbook:

- Full window: Dec-2016 to Nov-2026, 119 months.
- Improved full-period: CAGR 27.5%, Sharpe 1.01, max DD -32.3%.
- Baseline: CAGR 22.7%, Sharpe 0.82, max DD -57.6%.
- Nasdaq proxy: CAGR 17.5%, Sharpe 0.94, max DD -34.0%.
- OOS Dec-24 to Nov-26: improved 29.7% CAGR / 0.84 Sharpe / -32.3% DD; baseline 32.5% / 0.87 /
  -41.0%.
- Walk-forward Jan-21 to Nov-26: 19.2% / 0.74 / -38.2%; baseline 17.0% / 0.64 / -57.6%.
- Regime OFF in 16 of 119 months. OOS never triggered the regime.
- Sensitivity: 12m lookback is a local spike; 6m, 9m, 10m, 11m, 13m, 15m and 18m are all worse.
- Low-vol weight 0.05 collapses CAGR to 3.1%.
- 5+ picks and skip-held both reduce returns.
- $1B floor is a capacity/liquidity filter, not an alpha source.

`Picks (improved)` detail:

- 363 rows = 121 signal dates × 3 picks.
- Signal dates: 2016-11-30 through 2026-11-30.
- 174 unique tickers; top repeats FTAI 11, ENLT 10, ERIE 9, SFM 8, NOVT/FTNT/FRPT 7.
- Current coverage of those 174: 49 with 10+ years, 108 with roughly two years, one with a single
  bar (MASI), and 16 absent.
- Scores range 82.16 to 96.91.
- Market caps range $1.02B to $1.35T.
- Regime labels: 315 ON, 48 OFF (16 months of the book in cash).
- Entry is the next month-end close; exit/mark is 3 month-ends later; gross return is
  `exit / entry - 1`.
- Picks are a broad US list, not the current 500 research names: examples include LOGI, TTEK,
  COHR, SYBT, BANF, IRBT, JD, CAMT, TSEM, OMAB and other small/foreign/ADR names.

### 3.1 What is reproducible from the workbook

- Gate A for the improved book is feasible from the Picks sheet: use its signal dates, entry/exit
  prices, tranche schedule and regime flag, apply 0.25% one-way costs, and reproduce the
  “Improved” column of Monthly Returns. The monthly returns are static values, so this can be an
  exact accounting test.
- Baseline Gate A is not possible from the workbook alone. The workbook contains baseline monthly
  returns but no baseline picks or baseline entry/exit ledger. The Bias & Method Audit says the
  original engine reproduced 118/121 baseline signals with the raw file, but that raw file is not
  included.
- Full Gate B is not possible until the price/market-cap/constituent panel is available. The
  workbook contains outputs only.

### 3.2 Score reverse-engineering

The exact score is not recoverable from this workbook. The Picks sheet stores only the selected
top three names per signal, not the full cross-section, and there are no formulas or raw factor
columns.

Observed evidence that constrains the formula:

- Scores are exact rationals with denominators that grow over time: 441, 448, 888, 906, 936, 974,
  1006, 1128, 1548, 1826, 1904, 1934, etc.
- Those denominators look like cross-sectional ranks/percentiles (N-1 or lcm of two component
  universes), not arbitrary z-scores.
- A plausible structure is a 0–100 percentile blend with roughly 85% momentum and 15% low
  volatility, which is consistent with the stated “15% weight on a low-volatility component”.
- This is not proof. The lookbacks, winsorisation, missing-data rules, universe size, component
  definitions and exact rank convention cannot be identified from three selected names per month.

The correct test is a candidate formula evaluated on the full signal-date cross-section. A
candidate is admissible only if it reproduces the observed rank ordering and score values (or a
documented tolerance). If it does not, the exact study score must be declared unreproduced rather
than invented. The workbook’s score denominators should be used as a diagnostic, not as a
substitute for the missing cross-section.

## 4. Data gap analysis

The study requires 2016-11 to 2026-11 for a broad universe. Current coverage:

| Population | Current coverage | Consequence |
| --- | --- | --- |
| 500 research names | 2006-11 onward for active names; 15 archived names have one final bar | Enough for a large-cap v1-style archive, not the study universe |
| 3,196 score-only names | 2024-12 onward, median 501 bars | Cannot backtest 2016-2023 |
| 174 study picks | 49 with 10+ years; 108 with ~2 years; 1 with one bar; 16 absent | Cannot reproduce the study’s 2016-2026 book |
| QQQ / ^NDX | Not in `benchmarks.json` | Cannot compute the study’s Nasdaq proxy or QQQ comparison |
| Delisted names | No usable history; 15 archived names have one bar | Survivorship bias remains |
| Annual membership | Not stored; current universe is a point-in-time-blind list | Cannot construct the study’s annual universe |

The absent study tickers are a mix of genuinely delisted/renamed companies and names outside the
current coverage list: AABA, COOP, CSGS, DVAX, ENLT, ESLT, FORTY, FOXA, FWONK, IMOS, IRBT, LOGI,
LPRO, MGIC, OMAB, SPNS. Note that FOXA and LOGI are not necessarily delisted; they are simply not in
the current 500/3,196 files. That distinction matters: absence from the repo is not proof of
delisting, and the v2 universe needs its own security master.

Current SimFin probe (read-only, using the existing env key; key not printed):

- `LOGI`: 1,753 rows, 2019-12-09 to 2026-11-30.
- `IRBT`: 1,720 rows, 2019-12-09 to 2026-11-30.
- `FORTY`: 1,753 rows, 2019-12-09 to 2026-11-30.
- `SPNS`: 1,515 rows, 2019-12-09 to 2025-12-17.
- `AABA`: 0 rows (pre-coverage delisting).
- After the first few tickers the API returned `429 You have exhausted your API Request Quota`
  (some later requests succeeded, so the quota appears very small or burst-limited).

SimFin columns returned: Date, Dividend Paid, Common Shares Outstanding, Last Closing Price,
Adjusted Closing Price, Highest Price, Lowest Price, Opening Price, Trading Volume. That is the
right shape for v2 (split-adjusted OHLC plus adjusted close plus shares), but the current
entitlement is only seven years and the request quota is too small for a 3,696-name backfill.

## 5. Provider decision

### 5.1 Required interface

The v2 code should depend on a provider interface, not Yahoo directly:

```ts
export type DailyBar = {
  date: string;
  open: number;        // split-adjusted
  high: number;        // split-adjusted
  low: number;         // split-adjusted
  close: number;       // split-adjusted, raw price basis
  adjustedClose: number; // split + dividend adjusted
  rawOpen: number;     // unadjusted
  rawClose: number;    // unadjusted
  volume: number;
  splitFactor: number; // cumulative factor to current basis
  dividend: number | null;
};

export type Security = {
  ticker: string;
  name: string;
  exchange: string;
  currency: string;
  active: boolean;
  firstTradeDate: string | null;
  lastTradeDate: string | null;
  cik: string | null;
};

export interface PriceProvider {
  readonly id: string;
  getDailyBars(ticker: string, from: string, to: string): Promise<DailyBar[]>;
  getUniverse(asOf: string): Promise<Security[]>;
}
```

`getUniverse(asOf)` can only be honest if the provider supplies listing dates and delisted names.
A current quote endpoint cannot implement it. This interface is specified here, not implemented,
because Phase 0 is recon-only and the provider choice is unresolved.

### 5.2 Recommendation

**SimFin+ bulk, 10-year or 20-year entitlement**, is the best fit because:

- A SimFin key already exists in `.env.local` and `.env.example`.
- The price endpoint already returns split-adjusted OHLC, adjusted close, volume and common shares
  outstanding in one dataset.
- Bulk CSV avoids the per-request quota that the probe exhausted.
- The provider has some delisted coverage after its start date.

But the current key/plan is **not sufficient**: it starts 2019-12-09 and has a very small request
quota. The study starts 2016-11. Before Phase 1, one of these must happen:

1. Upgrade SimFin to at least 10 years of bulk history and a workable quota; or
2. Provide a Polygon/EODHD key with 2016+ history and delisted coverage; or
3. Explicitly narrow the v2 evidence window to 2020-2026 and accept that Gate B cannot reproduce
   the study’s 2016-2019 train period.

I recommend option 1 if the licence permits internal research and derived public artifacts. If it
does not, Polygon or EODHD is the fallback; Alpaca is not suitable because its history and
delisted coverage are insufficient. Yahoo/Stooq/yfinance remain non-production fallbacks only.

A separate licence review is required before publishing raw provider rows. The safer pattern is to
publish only derived portfolio/signal metrics and compact derived price artifacts, with attribution
and a data-licence note.

### 5.3 Delisted tickers and survivorship

Current production: **no delisted daily history**. The 15 archived names have only a final bar.
The current universe is the current 500 plus the current 3,196 score list, not a historical
membership file.

SimFin: partial delisted coverage after 2019-12-09 (IRBT, FORTY, SPNS observed). Pre-2019
delistings are not covered by the current entitlement (AABA returned zero rows).

Conclusion: v2 cannot claim a survivorship-bias-free study on the current data. Keep the
disclosure, add a TODO for a point-in-time constituent source (CRSP, Norgate, Sharadar or an
equivalent licensed membership file), and do not use current-membership results as if they were a
full historical universe.

## 6. Proposed v2 architecture (not built)

### 6.1 Research store

Use SQLite for research, not committed JSON, because the daily panel is large and needs indexed
queries. Node 24 already exposes `node:sqlite` (`DatabaseSync`), so no new native dependency is
required. Store the research database under `data/research/alpha-v2.sqlite` (gitignored).

Minimum tables:

```text
securities(ticker, name, exchange, currency, active, first_date, last_date, cik, source)
bars(ticker, date, open, high, low, close, adjusted_close, raw_open, raw_close,
     volume, split_factor, dividend, source, ingested_at)
corporate_actions(ticker, date, kind, ratio, cash, source)
market_cap(ticker, date, price, diluted_shares, market_cap,
           filing_date, acceptance_datetime, source)
membership(snapshot_date, ticker, source, eligible)
signals(signal_date, ticker, rank, score, components_json, regime, eligible)
tranches(signal_date, ticker, tranche_id, entry_date, entry_price, planned_exit, exit_date, exit_price)
runs(run_id, git_sha, data_as_of, config_json, created_at)
metrics(run_id, period, metric, value)
```

### 6.2 Engine

`lib/alpha/backtest` (or `research/alpha`) should own:

- monthly signal generation only at month-end close;
- daily mark-to-market;
- overlapping three-month tranches, 1/3 of equity each;
- regime state inherited from signal close, applied to the following month;
- study mode (next month-end close) and executable mode (next session open);
- configurable one-way cost (default 25 bps) and 0/10/25/50/100 sensitivity;
- daily Sharpe/Sortino, Calmar, worst day/month, time under water, true daily drawdown;
- cycle-level and tranche-level exposure, turnover and cost drag;
- a versioned run artifact with `gitSha`, `dataAsOf`, config and trial count.

### 6.3 Artifacts and UI

Generate compact JSON under `data/alpha-v2/` for the page:

- `index.json` — latest regime, picks, open tranches, next signal, evidence-tier metrics.
- `performance.json` — study/executable curves, drawdowns, monthly/yearly heatmap, regime bands.
- `validation.json` — grid, walk-forward, plateau, deflated Sharpe, bootstrap, truncation tests.
- `picks/{signal}/{ticker}.json` or gzip reports — immutable v2 snapshots.
- `manifest.json` — data-as-of, git SHA, strategy version, config, source.

V1 remains at its current files and report URLs. The `/alpha` page moves to v2; a clearly labelled
“Strategy v1 (retired)” section or `/alpha/v1` route keeps the old archive and disclosures
read-only. Do not overwrite v1 snapshots.

### 6.4 Jobs and immutability

- Daily after-close job at 22:30 UTC (or 22:30 America/New_York with a UTC schedule adjusted for
  DST): fetch new bars, validate, upsert idempotently, log failures.
- Month-end signal job after the final close: compute regime, ranks, top 3, write immutable
  snapshots, then update the site artifact. If the job fails, never publish a partial book.
- Backfill job for 2015-12 onward once the provider is available.
- Each run writes its own manifest and run ID; reruns are idempotent but never silently mutate a
  published snapshot.
- A “trial ledger” records every config tested so the deflated Sharpe can count all trials.

## 7. Validation gates and blockers

### Gate A — study reproduction

- Improved: feasible from `Picks (improved)` entry/exit ledger. Must reproduce Monthly Returns
  “Improved” within 1e-6 per month.
- Baseline: **blocked** by missing baseline picks. The workbook has baseline monthly returns but
  no baseline trade ledger.
- Exact score: **blocked** by missing raw cross-section. Candidate formula testing requires the
  panel described in section 5.

### Gate B — own-data replication

- **Blocked** by 2016-2019 history, broad-universe coverage, delisted names, QQQ/NDX proxy and
  point-in-time market cap. It can be run on a shorter window only after an explicit scope
  decision; it cannot be presented as the study’s 2016-2026 Gate B.

### Other blockers

- V2 introduces a momentum/low-vol score. The current product contract explicitly says no new
  Alpha Score. This needs an explicit product decision and doc update; it should not be smuggled in
  as a v1 weight change.
- V2 report IDs need a new version tag. The route can stay the same, but the current regex accepts
  only `alpha-(pit-)?...`.
- The current v1 data and DB schema have no tranche/regime/strategy-version fields. New storage is
  required.
- The current daily job is not at 22:30 UTC; it refreshes prices and other datasets in the early
  New York morning. A dedicated after-close price job is needed.
- The workbook lacks baseline picks, raw cross-sections, membership and proxy series. The study’s
  audit already flags survivorship, annual membership, constructed proxy and no intramonth risk;
  v2 must not claim to fix those with data it does not have.

## 8. Decisions required before Phase 1

1. **Price provider**: upgrade SimFin to at least 10 years of bulk history and a workable quota,
   supply a Polygon/EODHD key, or explicitly narrow the study window to 2020-2026.
2. **Study panel**: provide the original raw price/market-cap/constituent file and baseline picks
   if exact score and baseline Gate A matter; otherwise accept a documented “improved-only,
   best-effort score” reproduction.
3. **Product contract**: approve v2 as a new strategy with a momentum/low-vol score, or require v2
   to stay on the 4-factor composite. The study’s ablation only makes sense if v2 is allowed to use
   the study score.
4. **V1 handling**: keep v1 at `/alpha/v1` (or a retired-archive subsection) and serve v2 at
   `/alpha`; confirm.
5. **Research store**: approve SQLite + compact JSON artifacts + Supabase mirror, and the
   versioned `alpha-v2-` ID namespace.
6. **Licensing**: confirm that the provider licence permits derived public artifacts and the
   attribution/disclaimer wording.

Until items 1 and 2 are resolved, a full faithful v2 build would either fabricate coverage or
silently change the study. I will not do either.

## 9. Phase 1 plan once unblocked

1. Add `PriceProvider` and the chosen adapter, with a contract test for known delisted names.
2. Create the SQLite schema and `alpha-v2:backfill` from 2015-12.
3. Validate bars: monotonic dates, positive OHLC, no duplicate dates, split-jump review, stale
   ticker report, universe membership.
4. Build point-in-time market cap from signal price × reported diluted shares using the filing
   acceptance timestamp; mark missing as ineligible.
5. Add 60-day median dollar-volume filter (default $5M) and $1B cap floor.
6. Add the after-close incremental job and an idempotent upsert log.
7. Only then start the backtest engine and Gate A.

No code has been changed in Phase 0. The next action is a provider/study-panel decision, not a
build.
