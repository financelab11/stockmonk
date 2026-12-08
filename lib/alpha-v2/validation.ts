import type {
  BaselineLedger,
  BaselinePick,
  MonthlyPanel,
  ScoreReproduction,
  TradeValidation,
} from "./types";
import { scoreUniverse, type ScoredCandidate } from "./score";

function componentErrors(published: BaselinePick, generated: ScoredCandidate): number[] {
  return [
    Math.abs(published.components.trend - generated.components.trend),
    Math.abs(published.components.momentum6 - generated.components.momentum6),
    Math.abs(published.components.macdHistPct - generated.components.macdHistPct),
    Math.abs(published.components.rsi14 - generated.components.rsi14),
    Math.abs(
      published.components.relativeStrength6 - generated.components.relativeStrength6,
    ),
    Math.abs(
      published.components.distanceFrom6mHigh - generated.components.distanceFrom6mHigh,
    ),
    Math.abs(published.components.volatility12 - generated.components.volatility12),
  ];
}

/**
 * Re-select the top two names at every published signal using the recovered
 * score and compare with the workbook's Monthly Recommendations ledger.
 *
 * This is a selection reproduction test, not a portfolio-accounting test.
 */
export function reproduceBaselineScore(
  panel: MonthlyPanel,
  baseline: BaselineLedger,
  minMarketCap = 500_000_000,
): ScoreReproduction {
  const bySignal = new Map<string, BaselinePick[]>();
  for (const pick of baseline.picks) {
    const list = bySignal.get(pick.signalDate) ?? [];
    list.push(pick);
    bySignal.set(pick.signalDate, list);
  }
  const matches: ScoreReproduction["matches"] = [];
  let exactMonths = 0;
  let onePickMonths = 0;
  let zeroPickMonths = 0;
  let nearTieMonths = 0;
  let componentMaxError = 0;
  let componentCompared = 0;
  for (const [signalDate, published] of [...bySignal.entries()].sort()) {
    const scored = scoreUniverse(panel, signalDate, minMarketCap);
    const generated = scored.slice(0, published.length);
    const expectedTickers = new Set(published.map((pick) => pick.ticker));
    const generatedTickers = new Set(generated.map((pick) => pick.ticker));
    let overlap = 0;
    for (const ticker of expectedTickers) {
      if (generatedTickers.has(ticker)) overlap += 1;
    }
    const exact = overlap === published.length;
    if (exact) exactMonths += 1;
    else if (overlap === 1) onePickMonths += 1;
    else zeroPickMonths += 1;
    const scoreGap =
      generated.length >= 2
        ? generated[0].score - generated[generated.length - 1].score
        : 0;
    if (!exact && scoreGap < 0.05) nearTieMonths += 1;
    matches.push({
      signalDate,
      expected: [...expectedTickers].sort(),
      generated: [...generatedTickers].sort(),
      exact,
      overlap,
      scoreGap,
    });
    for (const pick of published) {
      const candidate = scored.find((row) => row.ticker === pick.ticker);
      if (!candidate) continue;
      for (const error of componentErrors(pick, candidate)) {
        componentMaxError = Math.max(componentMaxError, error);
        componentCompared += 1;
      }
    }
  }
  return {
    months: bySignal.size,
    exactMonths,
    onePickMonths,
    zeroPickMonths,
    nearTieMonths,
    componentMaxError,
    componentCompared,
    matches,
  };
}

/**
 * Verify the workbook's Trade Log net return convention.
 *
 * The Trade Log applies the one-way cost to both legs of the price ratio:
 *   net = (exit / entry) * (1 - cost) / (1 + cost) - 1
 * The monthly portfolio engine uses (1 - cost)^2 instead. The two conventions
 * differ by about 6.7e-6 on a 3-month trade; both are documented.
 */
export function validateBaselineTrades(
  baseline: BaselineLedger,
  costBps = 25,
): TradeValidation {
  const cost = costBps / 10_000;
  const errors: number[] = [];
  for (const trade of baseline.trades) {
    if (trade.entryPrice == null || trade.exitPrice == null || trade.netReturn == null) {
      continue;
    }
    if (trade.entryPrice <= 0) continue;
    const expected =
      (trade.exitPrice / trade.entryPrice) * ((1 - cost) / (1 + cost)) - 1;
    errors.push(Math.abs(expected - trade.netReturn));
  }
  return {
    trades: baseline.trades.length,
    compared: errors.length,
    maxAbsoluteError: errors.length ? Math.max(...errors) : 0,
    meanAbsoluteError: errors.length
      ? errors.reduce((sum, value) => sum + value, 0) / errors.length
      : 0,
    withinOneNano: errors.filter((value) => value <= 1e-9).length,
  };
}
