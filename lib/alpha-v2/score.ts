import type { MonthlyPanel, ScoreConfig } from "./types";
import {
  panelCompaniesByTicker,
  panelDateIndex,
  membershipForYear,
  seriesValue,
} from "./data";

export const DEFAULT_SCORE_CONFIG: ScoreConfig = {
  momentumMonths: [3, 6, 12],
  volatilityMonths: 12,
  lowVolWeight: 0.15,
  minMomentumHistory: 13,
};

export type ScoredCandidate = {
  ticker: string;
  score: number;
  components: {
    momentum: Record<string, number>;
    momentumPercentiles: Record<string, number>;
    volatility: number;
    lowVolPercentile: number;
  };
  marketCap: number;
  price: number;
};

function percentileRanks(
  values: number[],
  higherIsBetter: boolean,
): number[] {
  const order = values
    .map((value, index) => ({ value, index }))
    .sort((a, b) =>
      higherIsBetter ? b.value - a.value : a.value - b.value,
    );
  const out = new Array<number>(values.length);
  const denominator = Math.max(1, values.length - 1);
  order.forEach((item, rank) => {
    out[item.index] = (100 * (values.length - 1 - rank)) / denominator;
  });
  return out;
}

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
    (values.length - 1);
  return Math.sqrt(variance);
}

/**
 * Transparent v2 candidate score.
 *
 * The study sheet only gives selected names and scores, not the formula. This
 * implementation states the assumption explicitly: equal-weight percentile
 * ranks of total return over the configured monthly lookbacks, plus a low
 * volatility percentile, with the configured low-vol weight. It is a candidate
 * to be tested against the study's Picks ledger, not a claim of exact recovery.
 */
export function scoreUniverse(
  panel: MonthlyPanel,
  signalDate: string,
  config: ScoreConfig = DEFAULT_SCORE_CONFIG,
  minMarketCap = 1_000_000_000,
): ScoredCandidate[] {
  const index = panelDateIndex(panel).get(signalDate);
  if (index == null) return [];
  const year = Number(signalDate.slice(0, 4));
  const members = membershipForYear(panel, year);
  const companies = panelCompaniesByTicker(panel);
  const required = Math.max(
    config.minMomentumHistory,
    config.volatilityMonths + 1,
    ...config.momentumMonths,
  );
  if (index < required) return [];

  const rows: Array<{
    ticker: string;
    momentum: Record<string, number>;
    volatility: number;
    marketCap: number;
    price: number;
  }> = [];

  for (const ticker of members) {
    const list = companies.get(ticker);
    if (!list?.length) continue;
    const price = seriesValue(list, index, "price");
    const marketCap = seriesValue(list, index, "mcap");
    if (price == null || price <= 0 || marketCap == null) continue;
    if (marketCap < minMarketCap) continue;

    const momentum: Record<string, number> = {};
    let complete = true;
    for (const months of config.momentumMonths) {
      const past = seriesValue(list, index - months, "price");
      if (past == null || past <= 0) {
        complete = false;
        break;
      }
      momentum[String(months)] = price / past - 1;
    }
    if (!complete) continue;

    const returns: number[] = [];
    for (let offset = config.volatilityMonths; offset > 0; offset -= 1) {
      const current = seriesValue(list, index - offset + 1, "price");
      const previous = seriesValue(list, index - offset, "price");
      if (current == null || previous == null || previous <= 0) {
        complete = false;
        break;
      }
      returns.push(current / previous - 1);
    }
    if (!complete || returns.length < config.volatilityMonths - 1) continue;
    rows.push({
      ticker,
      momentum,
      volatility: standardDeviation(returns),
      marketCap,
      price,
    });
  }

  if (rows.length < 3) return [];

  const momentumPercentiles: Record<string, number[]> = {};
  for (const months of config.momentumMonths) {
    momentumPercentiles[String(months)] = percentileRanks(
      rows.map((row) => row.momentum[String(months)]),
      true,
    );
  }
  const lowVolPercentiles = percentileRanks(
    rows.map((row) => row.volatility),
    false,
  );

  return rows
    .map((row, rowIndex) => {
      const momentumScores = config.momentumMonths.map(
        (months) => momentumPercentiles[String(months)][rowIndex],
      );
      const momentumAverage =
        momentumScores.reduce((sum, value) => sum + value, 0) /
        momentumScores.length;
      const score =
        (1 - config.lowVolWeight) * momentumAverage +
        config.lowVolWeight * lowVolPercentiles[rowIndex];
      return {
        ticker: row.ticker,
        score,
        components: {
          momentum: row.momentum,
          momentumPercentiles: Object.fromEntries(
            config.momentumMonths.map((months) => [
              String(months),
              momentumPercentiles[String(months)][rowIndex],
            ]),
          ),
          volatility: row.volatility,
          lowVolPercentile: lowVolPercentiles[rowIndex],
        },
        marketCap: row.marketCap,
        price: row.price,
      };
    })
    .sort((a, b) => b.score - a.score || a.ticker.localeCompare(b.ticker));
}
