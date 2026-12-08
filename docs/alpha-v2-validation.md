# Alpha v2 — exact reproduction and daily validation

Status: **research complete for the monthly ledger; executable daily overlay is partial.**  
Date: 2026-12-08  
Production: **unchanged.** `/alpha` still serves v1; no v2 recommendation has been published.

This document supersedes the "score not recoverable" and candidate-score sections of
`docs/alpha-v2-recon.md`. The exact methodology is in
`reference/Murphy_Nasdaq_Backtest.xlsx`, principally `Executive Summary` and
`Monthly Recommendations`.

## 1. What was recovered

The baseline workbook contains the exact score components, weights, picks, entry/exit prices,
trade log and monthly portfolio returns. The study is:

- Universe: Jan-1 Nasdaq membership snapshot for the signal year.
- Market cap: greater than USD 500m at the signal month-end (baseline); USD 1B for the cap
  variants.
- History: at least 30 contiguous month-end prices.
- Data quality: no flagged price-basis break in the prior 30 months; no flagged market-cap jump
  at the signal or the prior month.
- Score: percentile-rank weighted composite of seven components:

| Component | Weight | Definition |
| --- | ---: | --- |
| Trend | 15% | price / 10-month SMA - 1 |
| Momentum | 25% | 6-month total return |
| MACD | 10% | MACD(8,17,9) histogram as % of price |
| RSI | 5% | RSI(14), capped at 80 before ranking |
| Relative strength | 20% | 6-month return minus 6-month Nasdaq proxy return |
| Breakout | 10% | price / 6-month high - 1 |
| Low volatility | 15% | 12-month annualised standard deviation of monthly returns |

- Ranks: average rank for ties, zero-based, percentile = `100 * (N - rank) / N`.
- Hard filters in the published description: price > 10-month SMA and RSI(14) > 45. All 242
  published picks pass both. The score itself is ranked over the wider eligible universe, which
  is why the eligible-universe counts match the published score denominators (for example 588 at
  Dec-2016).
- Construction: 3-month hold, overlapping monthly cohorts, 2 new picks per month (baseline) or 3
  (improved), equal weight across all active positions, maximum 6 (baseline) or 9 (improved).
- Execution: signal at month-end close `t`; buy at close `t+1`; sell at close `t+4`.
- Costs: 0.25% one-way.

### 1.1 Indicator conventions verified against the workbook

- RSI is Wilder with `alpha = 1/14`, seeded with the **first observed change**, not a 14-period
  SMA. The SMA seed produces visible errors; the first-change seed reproduces the published RSI
  to machine precision.
- MACD is EMA(8) - EMA(17), signal EMA(9), histogram divided by price. EMAs are seeded with the
  first close. This reproduces long-history names to machine precision. Names with 30-34 months
  of history can differ by up to 9e-4 because the original engine's seed/warm-up is not in the
  workbook; this did not change any top-two pick.
- Volatility is the sample standard deviation of the last 12 monthly returns, multiplied by
  `sqrt(12)`.
- Relative strength uses the cap-weighted Jan-1 membership proxy. The proxy is the only component
  with a visible residual (up to 0.0046) because the workbook does not publish its exact proxy
  series. It is common to all stocks in a month and therefore does not change the relative-strength
  rank.

### 1.2 Two cost conventions in the workbook

The workbook uses two slightly different cost conventions:

- **Trade Log:** `net = (exit / entry) * (1 - c) / (1 + c) - 1`. This reproduces all 237 published
  trade net returns to 4e-15.
- **Monthly portfolio engine:** the first active month carries both costs as
  `(1 + gross) * (1 - c)^2 - 1`; later months are gross. This reproduces January 2017 exactly:
  `0.03926182742532713`.

The difference between the two is about 6.7e-6 on a three-month trade. They are not
interchangeable; both are documented because the workbook uses both.

## 2. Gate A — baseline reproduction

The baseline `Monthly Recommendations` ledger is the primary test. Re-selecting the top two names
with the recovered score gives:

| Check | Result |
| --- | --- |
| Months with **both** picks identical | **119 / 121** |
| Months with one pick identical | 2 / 121 |
| Months with neither | 0 / 121 |
| Component values | trend, momentum, RSI, breakout, volatility to ~1e-15; MACD max 9e-4 on short-history names; relative strength max 4.6e-3 (proxy) |

The two near-ties are:

- **2020-02-29:** generated `FRPT, KNSL`; published `FRPT, PEGA`. The score gap between KNSL and
  PEGA is 0.0034.
- **2024-01-31:** generated `FTAI, IGIC`; published `FTAI, ROAD`. The score gap between IGIC and
  ROAD is 0.0096.

These are genuine near-ties, not a different formula: both names satisfy every hard filter and are
separated by less than one percentile-rank step in the composite.

### 2.1 Monthly portfolio returns

Using the published picks and the exact accounting:

| Test | Baseline | Improved |
| --- | ---: | ---: |
| Months compared | 119 | 119 |
| Exact within 1e-6 | 1 | 13 |
| Within 0.1 percentage point | 110 | 110 |
| Mean absolute error | 0.000369 | 0.000386 |
| Maximum absolute error | 0.00198 | 0.00250 |

The first two months are now explicitly accounted for. January 2017 is exact
(`0.039261827425327` engine and workbook). February 2017 is -0.4811% engine versus -0.4008%
workbook, a difference of 0.000803; the earlier 1/9 fixed-tranche error is gone and the residual is
one-cent price precision on the two-stock cohort. The residual is **not** a relaxed tolerance
chosen to pass. The workbook's monthly closes are rounded to cents; the engine's interior monthly
marks were evidently computed from prices with more precision, which the workbook does not
publish. A one-cent rounding on a USD 12 stock is already about 0.08%; the observed residuals are
of that order. The Trade Log, which uses the published
entry/exit prices and the ratio cost convention, reproduces exactly. The monthly engine's first
month is exact. The baseline headline is 22.47% CAGR / 0.813 Sharpe / -57.58% max DD versus the
workbook's 22.56% / 0.812 / -57.58%.

The improved monthly replay has three additional difference months where the workbook reports
exactly -0.25% on a regime transition (Feb-2019, Sep-2019, May-2023). Those are the entry cost of
the first cohort after a cash period; the generic replay charges costs in the first active month
instead. The baseline has no regime, so this does not affect the primary Gate A.

### 2.2 What is not claimed

- No 1e-6 pass on monthly returns is claimed. The exact 1e-6 count is reported (1/119 baseline,
  13/119 improved) and the cent-price precision gate is reported separately.
- The two near-tie months mean the pick reproduction is 119/121, not 121/121.
- The monthly panel is annual membership, not monthly point-in-time membership. This is the
  workbook's limitation and is inherited.

## 3. Daily data

### 3.1 Sources and coverage

Daily bars were fetched for every baseline and improved pick, plus `IGIC` (the extra generated
name in the 2024-01 near-tie), from Yahoo Finance and SimFin. The store contains 193 tickers:

- 174 with full history (about 2,000+ bars),
- 17 partial (recent IPO or post-2019 SimFin coverage),
- 2 with no usable history: **AABA** and **COOP**.

Per-pick coverage of the holding window in the **published ledgers**:

| Ledger | Covered | Total | Gaps |
| --- | ---: | ---: | --- |
| Baseline | 237 | 242 | IRBT 2017, MODV 2018, COOP 2025 (3) |
| Improved | 354 | 363 | AABA 2017 (2), IRBT 2017 (2), SPNS Oct-2019, COOP 2025 (4) |

The executable engine generates its own picks. Its covered counts are 235/242 (baseline) and
304/315 (improved, fewer signals because the regime filter skips new cohorts); the small
difference from the published ledger is the live 2026 signals whose entry is after the backtest
end and the two near-tie substitutions. The exact excluded list is in
`data/alpha-v2/daily-backtest.json`. No missing daily bar was filled from a monthly mark,
interpolated or synthesised. AABA (Altaba) and COOP (Mr. Cooper) are no longer available from
either provider; early IRBT and one SPNS window are not covered by the current SimFin
entitlement.

### 3.2 Point-in-time and survivorship

- Selection uses the monthly panel's annual Jan-1 membership and point-in-time market cap.
- The daily store covers **selected names only**; it does not recreate the full daily universe.
  Daily survivorship for the full universe is therefore not solved.
- The panel includes delisted identifiers (742 with a delisting suffix), and the selection universe
  includes them while listed.
- The daily engine excludes uncovered picks and reports the coverage; it does not substitute a
  survivor or a different ticker.

## 4. Executable daily engine

The daily engine is deliberately separate from the monthly study engine:

- Signal at month-end close `t`.
- Buy the **first trading day's open** strictly after `t`.
- Sell the first open after the three-month holding window (month-end + 3 months).
- Mark daily at adjusted close.
- Equal weight across active positions at each entry/exit event.
- 0.25% one-way cost on every traded notional. Cost drag in the table is annualised cost divided
  by average daily equity.
- Regime: new-entry filter. When the 12-month proxy is negative at the signal, no new cohort is
  opened; existing cohorts are held to their scheduled exit. This is a conservative executable
  rule, not the study's full cash overlay.

Results, 2016-12 to 2026-11, covered subset:

| Config | CAGR | Sharpe | Sortino | Max DD | Avg exposure | Turnover | Cost drag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline 2 picks, $500m | 20.09% | 0.70 | 0.99 | -67.34% | 100% | 4.37x | 2.27%/yr |
| + $1B cap only | 20.05% | 0.71 | 1.00 | -57.41% | 100% | 4.35x | 2.27%/yr |
| + 12m regime only | 23.98% | 0.79 | 1.13 | -54.22% | 90.8% | 4.17x | 2.17%/yr |
| Improved 3 picks, $1B, regime | 20.06% | 0.74 | 1.05 | -40.09% | 90.8% | 4.17x | 2.17%/yr |
| QQQ reference | 19.89% | 0.90 | 1.29 | -35.12% | 100% | — | — |

The key finding is the drawdown gap. Every config's **daily** maximum drawdown is worse than its
month-end drawdown:

| Config | Month-end max DD | Daily max DD |
| --- | ---: | ---: |
| Baseline | -57.58% | -67.34% |
| Cap-only | -52.65% | -57.41% |
| Regime-only | -49.14% | -54.22% |
| Improved | -32.15% | -40.09% |

The workbook's -32.3% improved drawdown is a month-end mark. It is **not** a daily drawdown and
must not be presented as one. On daily marks the improved config breaches the -35% drawdown
hurdle, and its Sharpe is 0.74.

## 5. Phase 3 — strategy selection

### 5.1 Four configs, identical accounting

Study-mode monthly (the workbook's own columns, exact):

| Config | CAGR | Sharpe | Max DD | Hurdle Sharpe > 1 | Hurdle DD > -35% |
| --- | ---: | ---: | ---: | :---: | :---: |
| Baseline | 22.74% | 0.819 | -57.58% | No | No |
| Cap-only | 22.35% | 0.806 | -52.48% | No | No |
| Regime-only | 28.76% | 1.008 | -40.98% | Yes (barely) | No |
| Improved | 27.51% | 1.013 | -32.28% | Yes (barely) | Yes |
| Nasdaq proxy | 17.48% | 0.943 | -33.95% | No | Yes |

Generated monthly reproduction:

| Config | CAGR | Sharpe | Max DD |
| --- | ---: | ---: | ---: |
| Baseline | 22.47% | 0.813 | -57.58% |
| Cap-only | 22.05% | 0.799 | -52.65% |
| Regime-only | 25.79% | 0.921 | -49.14% |
| Improved | 26.48% | 0.977 | -32.15% |

Executable daily (covered subset):

| Config | CAGR | Sharpe | Max DD | Hurdle Sharpe > 1 | Hurdle DD > -35% |
| --- | ---: | ---: | ---: | :---: | :---: |
| Baseline | 20.09% | 0.70 | -67.34% | No | No |
| Cap-only | 20.05% | 0.71 | -57.41% | No | No |
| Regime-only | 23.98% | 0.79 | -54.22% | No | No |
| Improved | 20.06% | 0.74 | -40.09% | No | No |

### 5.2 Train / validation / out-of-sample

Study-mode, from the workbook's own monthly columns:

| Config | Train CAGR / Sharpe / DD | Validation | OOS |
| --- | --- | --- | --- |
| Baseline | 15.01% / 0.655 / -46.50% | 37.82% / 1.235 / -27.89% | 32.53% / 0.869 / -40.98% |
| Cap-only | 11.51% / 0.539 / -44.43% | 41.88% / 1.390 / -22.22% | 38.85% / 0.970 / -39.35% |
| Regime-only | 19.93% / 0.849 / -33.99% | 54.36% / 1.786 / -21.74% | 32.53% / 0.869 / -40.98% |
| Improved | 18.80% / 0.824 / -26.68% | 54.52% / 2.034 / -13.02% | 29.72% / 0.844 / -32.28% |

Generated monthly improved OOS: 29.50% / 0.840 / -32.15%.  
Daily executable improved OOS: 23.77% / 0.733 / -37.48%.

The study's own expanding walk-forward (parameters re-selected each January from past data only,
Jan-2021 to Nov-2026) is much weaker than the in-sample headline: baseline 19.24% CAGR / 0.743
Sharpe / -38.18% DD; cap-only 17.05% / 0.637 / -57.58%; regime-only 12.13% / 0.682 / -33.95%.
That is the unbiased view and it does not clear the hurdles.

### 5.3 Decision

**No config is promoted.** The existing v1 `/alpha` remains in production.

- On month-end data, only the improved config clears both initial hurdles, and only barely
  (Sharpe 1.013, DD -32.28%). The study itself calls this an in-sample upper bound.
- On executable daily data, **no config clears both hurdles**. The improved config has the best
  drawdown control (-40.09%) but a Sharpe of 0.74; the regime-only config has the best Sharpe
  (0.79) but a -54.22% drawdown.
- Out-of-sample, the improved config's Sharpe is 0.844 and its daily drawdown is -37.48%; both
  fail the research hurdles.
- The cap-only filter improves liquidity/capacity and cuts drawdown modestly, but does not improve
  returns or Sharpe. It is not an alpha improvement.

If a research candidate must be named, it is the **3-pick / $1B / 12m-regime improved config**:
it has the best month-end and daily drawdown control and the best generated monthly Sharpe
(0.977). It is a research candidate only, not a production recommendation.

## 6. No-look-ahead and data-leakage checks

- Signals use only prices, market caps, membership and flags at or before the signal month-end.
- Entry is strictly after the signal: month-end close `t+1` in study mode, first open after `t` in
  executable mode.
- A truncation test recomputes the score on a panel cut at 2020-06-30 and gets the same top three
  names as the full panel.
- The workbook's own truncation audit reports identical picks at Jun-2019, Dec-2021 and Jun-2024
  cuts.
- No future delisting information is used: delisted names remain eligible while their data exists;
  a missing entry/exit is cash, not a substitute pick.
- The daily engine excludes uncovered windows and reports them; it does not backfill from later
  data.

## 7. Assumptions and limitations

1. **Annual membership, not monthly point-in-time.** Each month uses its calendar year's Jan-1
   snapshot. Mid-year joiners are missed; mid-year leavers remain eligible until their price data
   ends.
2. **Proxy, not the real index.** The benchmark and relative-strength/regime inputs use a
   cap-weighted price index of Jan-1 members. It is not the Nasdaq Composite. QQQ in the daily
   artifact is a liquid external reference, not an exact replication.
3. **Cent-rounded monthly prices.** Exact 1e-6 monthly reproduction is not possible without the
   original unrounded panel. The 0.1pp precision gate is derived from that data limit, not chosen
   to make the test pass.
4. **Costs.** 0.25% one-way. No market impact, borrow, capacity or slippage model. The daily engine
   charges costs on all rebalancing turnover; the study's monthly engine charges both costs in the
   first month of each cohort.
5. **Daily coverage.** The daily store covers selected names, not the full universe. AABA, COOP,
   early IRBT and one SPNS window are missing. The daily results are a covered-subset overlay
   (235/242 baseline, 304/315 improved), not a full 174/174 replication.
6. **Regime implementation.** The study's improved monthly returns use a full cash overlay; the
   generated monthly and daily results use a look-ahead-safe new-entry filter. This is why the
   generated regime-only drawdown (-49.14%) is worse than the study's (-40.98%), while the
   improved config, which also changes selection, is close.
7. **Selection bias.** The study screened 560 variants and then 126 configs on the same 119
   months. The workbook's own walk-forward is the best available correction and is weak. The
   improved headline is an in-sample upper bound.

## 8. Artifacts and commands

| Artifact | Contents |
| --- | --- |
| `data/alpha-v2/inputs/panel.json.gz` | 3,917 companies, 200 month-end dates, annual memberships, flags |
| `data/alpha-v2/inputs/baseline.json.gz` | 242 baseline picks, 237 trades, 119 monthly returns, annual, live picks |
| `data/alpha-v2/inputs/study.json.gz` | 363 improved picks, 119 monthly returns, study summary |
| `data/alpha-v2/inputs/daily.json.gz` | 193 daily tickers, coverage, QQQ/NDX benchmarks, biases |
| `data/alpha-v2/backtest.json` | Exact methodology, score/trade/Gate A results, four study-mode configs, periods, hurdles |
| `data/alpha-v2/daily-backtest.json` | Next-open executable results, daily drawdown, turnover, costs, exposure, coverage |

Commands:

```bash
pnpm alpha:v2:panel      # rebuild monthly panel + flags
pnpm alpha:v2:study      # rebuild improved study ledger
pnpm alpha:v2:baseline   # rebuild baseline ledger
pnpm alpha:v2:daily      # fetch/refresh daily bars (Yahoo + SimFin)
pnpm alpha:v2:backtest   # score/trade/Gate A + monthly configs
pnpm alpha:v2:daily:backtest  # next-open daily configs
```

## 9. Open items

1. Provide unrounded monthly prices or the original score engine if a 1e-6 monthly Gate A is
   required. The current exact count is 1/119 baseline and 13/119 improved.
2. Provide daily history for AABA (2017), COOP (2025), early IRBT (2016-2017), MODV (2018) and the
   Oct-2019 SPNS window. SimFin's current entitlement starts 2019-12-09; Yahoo has removed the
   delisted series.
3. Decide whether v2 should be published as a new research strategy with the improved config, or
   kept as a research artifact. The current evidence does not clear the daily risk hurdles.
4. If v2 is published, keep v1 available and label the daily results as a covered subset until the
   missing names are supplied.
