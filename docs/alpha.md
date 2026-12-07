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

- Baseline: growth 25%, quality 35%, valuation 25%, technical 15%.
- The weights are configurable through `lib/alpha/weights.ts` and
  `ALPHA_WEIGHTS` (a profile id or four percentages). The production profile and
  the weights used for every recommendation are stored on the cycle,
  recommendation, index, manifest and report.
- Nine alternative profiles move the technical weight from 30% to 70% in 5%
  increments, with the remaining weight allocated across growth, quality and
  valuation. They exist only for validation; they are not a new score.

The composite uses the existing 70% coverage threshold, minimum two factors and
renormalisation over included factors. Alpha applies two eligibility guards on
top of the score: the quality, valuation and technical factors must be included,
and the name must pass liquidity/data filters (price ≥ $5, 20-session dollar
volume ≥ $5M, market cap ≥ $250M, at least 200 price sessions). Growth is optional
because point-in-time consensus estimates are not archived before the current
provider history. The growth score is still stored and displayed; when its
coverage is below 70% the existing methodology excludes it from the composite.
The effective included-factor weights are disclosed on every report.

Ranking is the composite score descending, then ticker ascending for a
deterministic tie-break. No fundamental score, technical score or Alpha-specific
factor is added.

## Point-in-time data

- Financial rows are reconstructed per period from XBRL facts that were filed on
  or before the period's original availability date
  (`data/alpha/inputs/pit/{TICKER}.json`). A later restatement cannot change the
  value used in an earlier recommendation.
- The availability date comes from the earliest eligible filing that reported the
  period (`data/alpha/inputs/financial-availability.json`), with documented CIK
  history for predecessor entities.
- Prices use split-adjusted daily OHLC up to the recommendation date only.
  Trade entry, target, stop and exit simulation use the split-adjusted series,
  not the dividend-adjusted series, so returns are price returns and dividends
  are excluded.
- Entry is the next trading session's opening price after the signal. Target,
  stop and exit checks use that executable entry date, not the signal close.
- Split events (`data/alpha/inputs/splits.json`) adjust reported diluted shares
  to the current split-adjusted price basis. Historical market cap is
  split-adjusted close × split-adjusted diluted shares.
- Split-affected recommendations store both the split-adjusted entry/target/stop
  and the original traded prices. The UI labels the adjusted series.
- Benchmark and sector ETF closes use the full daily series in
  `data/alpha/inputs/benchmarks.json`, not the downsampled public chart files.
- Technical indicators use every trading session up to the signal date, not the
  downsampled chart series.
- Segment disclosures are included only when both their `asOf` date and source
  date are on or before the recommendation date.
- No current analyst target, current multiple, current filing or post-date news is
  used in a historical report.

Known limitations:

- Seventeen non-USD reporters are excluded from the historical archive because
  point-in-time FX conversion is not reconstructed. The live score still covers
  them.
- Delisted price history is not available from the current feed. The historical
  universe is the current 500-name research coverage plus archived names with a
  usable price series, so residual survivorship and selection bias remain.
- Point-in-time consensus history is short. The growth factor is excluded from
  most historical composites by the 70% coverage rule; the archive reports the
  effective weights rather than fabricating estimates.

## Trade rules

- Entry: next trading session's open after the recommendation date.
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
objective, not a guarantee and not a tuning target. Per-trade metrics are
computed from closed recommendations only:

- success rate = wins / closed
- average win, average loss, profit factor, expectancy
- average and median holding period
- benchmark-relative return over each recommendation's holding period

Portfolio metrics use a net equal-weight overlapping-cohort portfolio. Each
cycle receives a fixed 20% risk budget of current equity, split equally across
its picks; with five picks that is 4% per position. The budget is not re-levered
when trades exit, so average invested exposure is reported alongside returns.
Positions are held to their recorded exit and marked at the daily close. Entry
and exit costs are charged at 10 bps per side. The curve is not a
daily-rebalanced index:

- portfolio return, CAGR and annualised volatility
- Sharpe ratio from daily net returns with a 0% cash rate
- maximum drawdown on daily marks
- annualised two-way turnover and cost drag
- average invested exposure
- monthly/quarterly strategy and SPY returns

Active positions are marked to market and included in the portfolio curve but
excluded from win rate and expectancy.

The original archive and the corrected archive are separate. The corrected
baseline is rebuilt from point-in-time statements and next-open entries before
any weight is selected. Validation results are stored in
`data/alpha/validation/weights.json` and shown at `/alpha/validation`.

Corrected baseline with data through 2026-12-04:

| Range | Closed | Win rate | Avg net | Profit factor | Portfolio | Max drawdown |
| --- | --- | --- | --- | --- | --- | --- |
| 1Y | 131 | 27.5% | -1.31% | 0.64 | -6.65% | -8.60% |
| 3Y | 392 | 37.2% | +0.18% | 1.06 | +1.74% | -9.46% |
| 5Y | 649 | 36.4% | +0.10% | 1.03 | +1.76% | -9.46% |

Over five years the cohort portfolio CAGR was 0.35%, Sharpe 0.10, annual
turnover 5.2x, cost drag 1.04% and average exposure 18.7%; SPY returned 58.7%
over the same window. The per-trade edge is close to zero and the strategy is in
cash most of the time, so the portfolio materially underperforms the benchmark.
For comparison, the original pre-correction archive reported 36.1% success,
-0.02% average net and -31.95% drawdown; its equity chart was not reconcilable
with the trade ledger, which is why the corrected baseline is the reference.
The 75% objective remains unmet and is not used for tuning.

## Commands

```bash
pnpm alpha:splits         # refresh split-event cache (rarely needed)
pnpm alpha:benchmarks     # refresh full daily SPY/sector ETF cache
pnpm alpha:availability   # rebuild original period availability from raw SEC facts
pnpm alpha:pit            # rebuild point-in-time statement rows
pnpm alpha:build          # rebuild the five-year archive and reports
pnpm alpha:build --dry    # validate without writing
pnpm alpha:performance    # recompute performance without touching snapshots
pnpm alpha:validate       # walk-forward weight validation from the candidate cache
pnpm alpha:migrate        # apply Alpha SQL migrations
pnpm alpha:sync           # upsert Alpha data into Supabase
```

Generate the validation candidate cache without writing the archive:

```bash
ALPHA_CANDIDATE_CACHE=1 pnpm alpha:build --dry
pnpm alpha:validate
```

The cache is `data/alpha/inputs/candidates/` and is not committed. Factor scores
are computed once; the validator re-ranks the same candidates under each profile.

The build is resumable. Existing recommendation files keep their original entry,
target, stop, factor snapshots and report. A rerun only updates the mutable exit
fields of active recommendations and appends new cycles when the 14-day schedule
is due. Report files are gzip-compressed write-once JSON under
`data/alpha/reports/`. The database trigger rejects report content mutation.

The corrected point-in-time archive uses `pit`-prefixed cycle and
recommendation IDs (`alpha-pit-YYYYMMDD-TICKER`). The previously published
archive keeps its original IDs, so the corrected records are inserted alongside
it instead of mutating immutable reports. The original performance snapshot is
preserved in `data/alpha/validation/original-baseline.json`.

## Data layout

```text
data/alpha/
  inputs/
    splits.json
    benchmarks.json
    financial-availability.json
    filings.json
    pit/{TICKER}.json     point-in-time statement rows
    candidates/           validation cache, regenerated and not committed
  validation/
    original-baseline.json  preserved pre-correction archive metrics
    weights.json            train/validation/OOS comparison
  index.json              summary, cycle list and performance curves
  manifest.json           version, weights and content hash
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

Migration `202612080001_alpha_pit_weights.sql` adds `weight_profile`, `weights`,
`raw_entry_price`, `raw_target_price`, `raw_stop_loss`, `raw_exit_price` and
`cumulative_split_factor` to the cycle/recommendation archive.

## Validation

Every cycle is scored with only the statements, prices and technical sessions
that were public by that date. Weight validation is separate from the archive:

- Train: first three years.
- Validation: the following twelve months.
- Out of sample: the final twelve months, evaluated once for the selected
  profile and the baseline only.
- Rolling walk-forward: four six-month windows from December 2024. At each
  window the profile is chosen using only completed data available before the
  window opens.

Candidates are scored once. The validator re-ranks the same factor scores under
each profile, so the comparison does not leak weight-specific rescoring. The
selection rule is positive expectancy and profit factor above 1 in both train
and validation, at least 30 closed trades, highest validation expectancy, and a
positive 5th percentile of the cycle-bootstrap improvement over baseline. A
profile must also pass the one-time OOS gate.

Result with data through 2026-12-04:

- Baseline retained. Validation expectancy was -0.39%; the best alternative
  (technical 50%) was +0.25% with a profit factor of 1.09. Its bootstrap 5th
  percentile versus baseline was -0.83%, so the improvement is inside the
  cycle-level noise band and was rejected as overfit.
- One-time OOS for the baseline: 130 closed trades, 26.9% success rate, -1.38%
  net expectancy, profit factor 0.63, cohort portfolio -7.21%, maximum drawdown
  -8.88%.
- Walk-forward aggregate: 258 closed trades, 34.5% success rate, -0.23% net
  expectancy, profit factor 0.93, cohort portfolio -2.58%, maximum drawdown
  -7.06%.
- The corrected archive therefore keeps the existing 25/35/25/15 weights. No
  alternative weight is presented as superior.

The dashboard and archive expose performance by year, sector and market-cap
band, plus monthly and quarterly returns, so different regimes can be inspected
without changing the model. Report interpretation is generated deterministically
from the verified snapshot. No external language model is allowed to add facts,
estimates, prices or targets to a report. The report generator is therefore
marked `aiAssisted: false`; every
material assertion maps to a stored input or source in the report.

## UI routes

- `/alpha` — header, performance dashboard, live cards, five-year archive,
  filters, methodology and limitations.
- `/alpha/validation` — chronological weight comparison, one-time OOS result and
  walk-forward windows.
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
