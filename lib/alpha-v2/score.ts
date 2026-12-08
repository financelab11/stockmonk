import type {
  MonthlyPanel,
  ScoreComponents,
  ScoreConfig,
  StrategyConfig,
} from "./types";
import {
  buildNasdaqProxy,
  hasMarketCapJump,
  hasPriceBreak,
  membershipForYear,
  panelDateIndex,
  panelSeries,
} from "./data";

export const EXACT_SCORE_CONFIG: ScoreConfig = {
  weights: {
    trend: 0.15,
    momentum6: 0.25,
    macd: 0.1,
    rsi: 0.05,
    relativeStrength: 0.2,
    breakout: 0.1,
    lowVolatility: 0.15,
  },
  rsiCap: 80,
  volatilityMonths: 12,
  minHistoryMonths: 30,
  minMarketCap: 500_000_000,
  costBps: 25,
};

export type ScoredCandidate = {
  ticker: string;
  score: number;
  components: ScoreComponents;
  percentiles: {
    trend: number;
    momentum6: number;
    macd: number;
    rsi: number;
    relativeStrength: number;
    breakout: number;
    lowVolatility: number;
  };
  marketCap: number;
  price: number;
  historyMonths: number;
};

type RawCandidate = {
  ticker: string;
  components: ScoreComponents;
  marketCap: number;
  price: number;
  historyMonths: number;
};

const rawCache = new Map<string, RawCandidate[]>();
const scoreCache = new Map<string, ScoredCandidate[]>();

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
    (values.length - 1);
  return Math.sqrt(variance);
}

export function emaSeries(values: number[], period: number): number[] {
  const alpha = 2 / (period + 1);
  const out: number[] = [];
  let current = values[0];
  for (const value of values) {
    current = value * alpha + current * (1 - alpha);
    out.push(current);
  }
  return out;
}

/**
 * Wilder RSI seeded with the first observed change.
 *
 * This is the exact convention used by the workbook: the first gain/loss is
 * the seed, then alpha = 1/period. Seeding with a 14-period SMA gives visibly
 * different values and does not match the published components.
 */
export function wilderRsi(values: number[], period = 14): number {
  if (values.length < 2) return 50;
  const gains: number[] = [];
  const losses: number[] = [];
  for (let index = 1; index < values.length; index += 1) {
    const change = values[index] - values[index - 1];
    gains.push(Math.max(change, 0));
    losses.push(Math.max(-change, 0));
  }
  let averageGain = gains[0];
  let averageLoss = losses[0];
  for (let index = 1; index < gains.length; index += 1) {
    averageGain = (averageGain * (period - 1) + gains[index]) / period;
    averageLoss = (averageLoss * (period - 1) + losses[index]) / period;
  }
  if (averageLoss === 0) return 100;
  return 100 - 100 / (1 + averageGain / averageLoss);
}

function contiguousRun(series: Array<number | null>, index: number): number {
  let start = index;
  while (start > 0 && series[start - 1] != null) start -= 1;
  return index - start + 1;
}

function componentsFor(
  series: { price: Array<number | null>; mcap: Array<number | null> },
  index: number,
  proxy: number[],
  config: ScoreConfig,
): RawCandidate | null {
  const price = series.price[index];
  const marketCap = series.mcap[index];
  if (price == null || price <= 0 || marketCap == null || marketCap <= 0) {
    return null;
  }
  const historyMonths = contiguousRun(series.price, index);
  if (historyMonths < config.minHistoryMonths) return null;
  const start = index - historyMonths + 1;
  const closes = series.price.slice(start, index + 1) as number[];

  const sma10 =
    closes.slice(-10).reduce((sum, value) => sum + value, 0) /
    Math.min(10, closes.length);
  const trend = price / sma10 - 1;

  const momentum6 = price / closes[closes.length - 7] - 1;
  const momentum3 = price / closes[closes.length - 4] - 1;
  const momentum12 = closes.length >= 13 ? price / closes[closes.length - 13] - 1 : 0;

  const ema8 = emaSeries(closes, 8);
  const ema17 = emaSeries(closes, 17);
  const macd = ema8.map((value, i) => value - ema17[i]);
  const signal = emaSeries(macd, 9);
  const macdHistPct = (macd[macd.length - 1] - signal[signal.length - 1]) / price;

  const rsi14 = wilderRsi(closes, 14);

  const returns: number[] = [];
  for (let i = closes.length - config.volatilityMonths; i < closes.length; i += 1) {
    returns.push(closes[i] / closes[i - 1] - 1);
  }
  const volatility12 = standardDeviation(returns) * Math.sqrt(12);

  const proxy6 =
    index >= 6 && proxy[index] > 0 && proxy[index - 6] > 0
      ? proxy[index] / proxy[index - 6] - 1
      : 0;
  const relativeStrength6 = momentum6 - proxy6;

  const high6 = Math.max(...closes.slice(-7));
  const distanceFrom6mHigh = price / high6 - 1;

  return {
    ticker: "",
    components: {
      momentum3,
      momentum6,
      momentum12,
      rsi14,
      macdHistPct,
      trend,
      relativeStrength6,
      distanceFrom6mHigh,
      volatility12,
    },
    marketCap,
    price,
    historyMonths,
  };
}

/** Build the score inputs for every eligible member at a signal date. */
export function rawUniverse(panel: MonthlyPanel, signalDate: string): RawCandidate[] {
  const cacheKey = `${panel.version}|${signalDate}`;
  const cached = rawCache.get(cacheKey);
  if (cached) return cached;
  const index = panelDateIndex(panel).get(signalDate);
  if (index == null) return [];
  const year = Number(signalDate.slice(0, 4));
  const members = membershipForYear(panel, year);
  const series = panelSeries(panel);
  const proxy = buildNasdaqProxy(panel);
  const out: RawCandidate[] = [];
  for (const ticker of members) {
    const values = series.get(ticker);
    if (!values) continue;
    if (hasPriceBreak(panel, ticker, index)) continue;
    if (
      hasMarketCapJump(panel, ticker, index) ||
      hasMarketCapJump(panel, ticker, index - 1)
    ) {
      continue;
    }
    const candidate = componentsFor(values, index, proxy, EXACT_SCORE_CONFIG);
    if (!candidate) continue;
    out.push({ ...candidate, ticker });
  }
  rawCache.set(cacheKey, out);
  return out;
}

/** Average rank, zero-based. Ties share the midpoint of their positions. */
function averageRanks(values: number[], higherIsBetter: boolean): number[] {
  const order = values
    .map((value, index) => ({ value, index }))
    .sort((a, b) =>
      higherIsBetter ? b.value - a.value : a.value - b.value,
    );
  const ranks = new Array<number>(values.length).fill(0);
  let position = 0;
  while (position < order.length) {
    let end = position;
    while (
      end + 1 < order.length &&
      order[end + 1].value === order[position].value
    ) {
      end += 1;
    }
    const average = (position + end) / 2;
    for (let i = position; i <= end; i += 1) {
      ranks[order[i].index] = average;
    }
    position = end + 1;
  }
  return ranks;
}

/**
 * Exact Alpha v2 score.
 *
 * Percentile-rank weights: trend 15% (price/SMA10), momentum 25% (6m), MACD
 * 10% (8,17,9 histogram as % of price), RSI 5% (14, capped at 80), relative
 * strength 20% (6m vs Nasdaq proxy), breakout 10% (distance from 6m high),
 * low volatility 15% (12m annualised).
 *
 * Ranks are computed over the eligible universe after the cap filter, with
 * average ranks for ties and percentile = 100 * (N - rank) / N.
 */
export function scoreUniverse(
  panel: MonthlyPanel,
  signalDate: string,
  minMarketCap = EXACT_SCORE_CONFIG.minMarketCap,
): ScoredCandidate[] {
  const cacheKey = `${panel.version}|${signalDate}|${minMarketCap}`;
  const cached = scoreCache.get(cacheKey);
  if (cached) return cached;

  const candidates = rawUniverse(panel, signalDate).filter(
    (candidate) => candidate.marketCap > minMarketCap,
  );
  const count = candidates.length;
  if (count === 0) return [];

  const ranks = {
    trend: averageRanks(candidates.map((row) => row.components.trend), true),
    momentum6: averageRanks(candidates.map((row) => row.components.momentum6), true),
    macd: averageRanks(candidates.map((row) => row.components.macdHistPct), true),
    rsi: averageRanks(
      candidates.map((row) => Math.min(row.components.rsi14, EXACT_SCORE_CONFIG.rsiCap)),
      true,
    ),
    relativeStrength: averageRanks(
      candidates.map((row) => row.components.relativeStrength6),
      true,
    ),
    breakout: averageRanks(
      candidates.map((row) => row.components.distanceFrom6mHigh),
      true,
    ),
    lowVolatility: averageRanks(
      candidates.map((row) => row.components.volatility12),
      false,
    ),
  };

  const weights = EXACT_SCORE_CONFIG.weights;
  const scored = candidates.map((candidate, index) => {
    const percentile = (rank: number) => (100 * (count - rank)) / count;
    const percentiles = {
      trend: percentile(ranks.trend[index]),
      momentum6: percentile(ranks.momentum6[index]),
      macd: percentile(ranks.macd[index]),
      rsi: percentile(ranks.rsi[index]),
      relativeStrength: percentile(ranks.relativeStrength[index]),
      breakout: percentile(ranks.breakout[index]),
      lowVolatility: percentile(ranks.lowVolatility[index]),
    };
    const score =
      weights.trend * percentiles.trend +
      weights.momentum6 * percentiles.momentum6 +
      weights.macd * percentiles.macd +
      weights.rsi * percentiles.rsi +
      weights.relativeStrength * percentiles.relativeStrength +
      weights.breakout * percentiles.breakout +
      weights.lowVolatility * percentiles.lowVolatility;
    return {
      ticker: candidate.ticker,
      score,
      components: candidate.components,
      percentiles,
      marketCap: candidate.marketCap,
      price: candidate.price,
      historyMonths: candidate.historyMonths,
    };
  });

  scored.sort((a, b) => b.score - a.score || a.ticker.localeCompare(b.ticker));
  scoreCache.set(cacheKey, scored);
  return scored;
}

export function configFor(
  id: string,
  overrides: Partial<StrategyConfig>,
): StrategyConfig {
  return {
    id,
    picks: 2,
    minMarketCap: EXACT_SCORE_CONFIG.minMarketCap,
    regime: "none",
    costBps: 25,
    entryMode: "study",
    startDate: "2016-11-30",
    endDate: "2026-11-30",
    pickSource: "generated",
    ...overrides,
  };
}
