# StockMonk Alpha

Alpha is a short-horizon recommendation and simulation layer built **exclusively**
on StockMonk's existing four-factor score. It does not define a new score, new
factors, new weights or a separate ranking model.

## Product contract

- Recommendation frequency: every 14 calendar days, moved to the next trading
  session when the scheduled date is not a session.
- Horizon: up to 60 calendar days (2 weeks to 2 months).
- Universe: the 500-name research library, including archived names while they
  still had a live price series.
- Tracks:
  - `reconstructed`: historical point-in-time simulation, never originally
    published. Label: **RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY
    PUBLISHED**.
  - `paper`: forward-generated cycles. They are simulations, not actual published
    track records, and are excluded from reconstructed success-rate and drawdown
    calculations until positions close.

## Scoring

Alpha calls the existing `scoreCompany` implementation in
`lib/scoring-v2/index.ts`.

- Growth: 25%
- Quality: 35%
- Valuation: 25%
- Technical: 15%

The composite uses the existing 70% coverage threshold, minimum two factors and
renormalisation over included factors. Alpha applies two eligibility guards on
top of the score: the quality, valuation and technical factors must be included,
and the name must pass liquidity/data filters (price ≥ $5, 20-session dollar
volume ≥ $5M, market cap ≥ $250M, at least 200 price sessions). Growth is optional
because point-in-time consensus estimates are not archived before the current
provider history. The growth score is still stored and displayed; when its
coverage is below 70% the existing methodology excludes it from the composite.

Ranking is the composite score descending, then ticker ascending for a
deterministic tie-break. No fundamental score, technical score or Alpha-specific
factor is added.

## Point-in-time data

- Financial rows are filtered by the date each period first became public. The
  availability date comes from the earliest SEC filing that reported the period
  (`data/alpha/inputs/financial-availability.json`).
- Prices use split-adjusted daily OHLC up to the recommendation date only.
  Trade entry, target, stop and exit simulation use the split-adjusted close
  (`c`), not the dividend-adjusted series, so returns are price returns and
  dividends are excluded.
- Split events (`data/alpha/inputs/splits.json`) adjust reported diluted shares
  to the current split-adjusted price basis. Historical market cap is
  split-adjusted close × split-adjusted diluted shares.
- Benchmark and sector ETF closes use the full daily series in
  `data/alpha/inputs/benchmarks.json`, not the downsampled public chart files.
- Segment disclosures are included only when their `asOf` date is on or before
  the recommendation date.
- No current analyst target, current multiple, current filing or post-date news is
  used in a historical report.

Known limitation: processed statement values are the latest XBRL facts; the
availability date is the original filing date. Later restatements can therefore
change the value used while keeping the original availability date. The universe
is the current 500-name research coverage plus archived names, not a complete
historical index membership file, so residual selection bias remains.

## Trade rules

- Entry: recommendation-date close.
- ATR: 14-session true range average at entry.
- Target: `max(8%, min(20%, 2.5 × ATR%))` above entry.
- Stop: `max(4%, min(12%, 1.25 × ATR%))` below entry.
- Maximum holding: 60 calendar days.
- Execution: daily OHLC. Gap through a level fills at the open; if target and stop
  are both touched in one candle the stop is assumed first.
- Costs: 20 bps round trip. Returns are price returns; dividends are excluded.
- `WIN` = net return above +0.5%; `LOSS` = below −0.5%; otherwise `BREAKEVEN`.

Targets and stops are trade-management outputs, not scoring inputs.

## Performance

The dashboard reports actual reconstructed results. The 75% success rate is an
objective, not a guarantee and not a tuning target. Metrics are computed from
closed recommendations only:

- success rate = wins / closed
- average win, average loss, profit factor, expectancy
- average and median holding period
- maximum drawdown of an equal-weight active basket
- monthly/quarterly strategy and SPY returns
- benchmark-relative return over each recommendation's holding period

Individual recommendation returns and the equal-weight basket are reported
separately. Active positions are marked to market but excluded from win rate.

Current observed reconstructed result (data through 2026-12-04): 649 closed
recommendations, 36.1% success rate, -0.02% average net return per
recommendation and -31.95% maximum drawdown over five years. The 75% objective is
not met. The result is reported as calculated; no parameter or historical record
was changed to reach the target.

## Commands

```bash
pnpm alpha:splits         # refresh split-event cache (rarely needed)
pnpm alpha:benchmarks     # refresh full daily SPY/sector ETF cache
pnpm alpha:availability   # rebuild original period availability from raw SEC facts
pnpm alpha:build          # rebuild the five-year archive and reports
pnpm alpha:build --dry    # validate without writing
pnpm alpha:performance    # recompute performance without touching snapshots
pnpm alpha:migrate        # apply the Alpha SQL migration
pnpm alpha:sync           # upsert Alpha data into Supabase
```

The build is resumable. Existing recommendation files keep their original entry,
target, stop, factor snapshots and report. A rerun only updates the mutable exit
fields of active recommendations and appends new cycles when the 14-day schedule
is due. Report files are gzip-compressed write-once JSON under
`data/alpha/reports/`. The database trigger rejects report content mutation.

## Data layout

```text
data/alpha/
  inputs/
    splits.json
    benchmarks.json
    financial-availability.json
    filings.json
  index.json              summary, cycle list and performance curves
  manifest.json           version and content hash
  audit-log.json          append-only generation/closure events
  recommendations/        full immutable recommendation records
  reports/                gzip immutable report snapshots
```

## Database

The Alpha migration creates twelve tables:

`alpha_recommendation_cycles`, `alpha_recommendations`,
`alpha_factor_snapshots`, `alpha_price_history`,
`alpha_fundamental_snapshots`, `alpha_technical_snapshots`, `alpha_reports`,
`alpha_report_sections`, `alpha_trade_executions`,
`alpha_performance_metrics`, `alpha_data_sources`, `alpha_audit_logs`.

Public read policies are enabled for published recommendation/report data.
`alpha_audit_logs` is service-role only. `alpha_reports` has an immutability
trigger that rejects every update and delete: a correction must be published as a
new report record and recorded in the audit log.

## Validation

The archive is a walk-forward reconstruction: every cycle is scored with only the
statements and prices that were public by that date. No scoring parameter was
fitted to the five-year result, so the whole period is out of sample with respect
to the model. The dashboard and archive also expose performance by year, sector
and market-cap band, plus monthly and quarterly returns, so bull, bear, sideways
and high-volatility periods can be inspected without changing the model.

Report interpretation is generated deterministically from the verified snapshot.
No external language model is allowed to add facts, estimates, prices or targets
to a report. The report generator is therefore marked `aiAssisted: false`; every
material assertion maps to a stored input or source in the report.

## UI routes

- `/alpha` — header, performance dashboard, live cards, five-year archive,
  filters, methodology and limitations.
- `/alpha/reports/[ticker]/[recommendation-id]` — immutable Alpha report. This is
  separate from `/stocks/[ticker]` Discover research.

## Compliance

Alpha is research, not personalised investment advice. It does not publish
buy/sell/hold ratings or Stockmonk price targets; the target and stop are
ATR-derived trade-management levels. Historical and simulated performance is
hypothetical. Returns can differ because of execution, costs, liquidity, taxes
and corporate actions. AI-assisted or model-generated interpretation is limited
to the verified data in the report. Review applicable securities regulations for
the intended operating jurisdiction before enabling public distribution.
