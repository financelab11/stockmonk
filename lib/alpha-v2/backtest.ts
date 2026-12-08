import type {
  BacktestMetrics,
  MonthlyPanel,
  MonthlyReturnPoint,
  ScoreConfig,
  StrategyConfig,
  StrategyResult,
} from "./types";
import {
  membershipForYear,
  panelCompaniesByTicker,
  panelDateIndex,
  seriesValue,
} from "./data";
import { DEFAULT_SCORE_CONFIG, scoreUniverse } from "./score";

export type StrategyDraft = Omit<StrategyConfig, "id"> & { id?: string };

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
      (values.length - 1),
  );
}

export function buildNasdaqProxy(panel: MonthlyPanel): Array<number | null> {
  const companies = panelCompaniesByTicker(panel);
  const levels: number[] = [100];
  for (let index = 1; index < panel.dates.length; index += 1) {
    const date = panel.dates[index];
    const members = membershipForYear(panel, Number(date.slice(0, 4)));
    let weightedReturn = 0;
    let totalWeight = 0;
    for (const ticker of members) {
      const list = companies.get(ticker);
      if (!list?.length) continue;
      const previous = seriesValue(list, index - 1, "price");
      const current = seriesValue(list, index, "price");
      const previousCap = seriesValue(list, index - 1, "mcap");
      if (previous == null || current == null || previous <= 0 || previousCap == null) {
        continue;
      }
      weightedReturn += previousCap * (current / previous - 1);
      totalWeight += previousCap;
    }
    const monthlyReturn = totalWeight > 0 ? weightedReturn / totalWeight : 0;
    levels.push(levels[index - 1] * (1 + monthlyReturn));
  }
  return levels;
}

function metrics(
  monthly: MonthlyReturnPoint[],
  costDrag: number,
  turnover: number,
): BacktestMetrics {
  const returns = monthly.map((point) => point.strategy);
  const compounded = returns.reduce((value, item) => value * (1 + item), 1);
  const years = monthly.length / 12;
  const cagr = years > 0 && compounded > 0 ? compounded ** (1 / years) - 1 : null;
  const volatility = standardDeviation(returns) * Math.sqrt(12);
  const mean = returns.length
    ? returns.reduce((sum, value) => sum + value, 0) / returns.length
    : null;
  const sharpe =
    mean != null && volatility > 0 ? (mean * 12) / volatility : null;
  let peak = 1;
  let maxDrawdown = 0;
  let equity = 1;
  for (const value of returns) {
    equity *= 1 + value;
    peak = Math.max(peak, equity);
    maxDrawdown = Math.min(maxDrawdown, equity / peak - 1);
  }
  return {
    months: monthly.length,
    totalReturn: compounded - 1,
    cagr,
    volatility,
    sharpe,
    maxDrawdown,
    calmar: cagr != null && maxDrawdown < 0 ? cagr / Math.abs(maxDrawdown) : null,
    positiveMonths: returns.filter((value) => value > 0).length,
    negativeMonths: returns.filter((value) => value < 0).length,
    averageMonthlyReturn: mean,
    averageExposure:
      monthly.length > 0
        ? monthly.reduce((sum, point) => sum + point.exposure, 0) /
          monthly.length
        : null,
    turnover,
    costDrag,
  };
}

/**
 * Monthly study-mode engine.
 *
 * The panel has no daily OHLCV, so this engine intentionally supports study
 * mode only. `executable` is rejected rather than silently using a monthly
 * close as an opening price.
 */
export function runMonthlyStrategy(
  panel: MonthlyPanel,
  input: StrategyDraft,
  scoreConfig: ScoreConfig = DEFAULT_SCORE_CONFIG,
): StrategyResult {
  const config: StrategyConfig = {
    id: input.id ?? "strategy",
    picks: input.picks,
    minMarketCap: input.minMarketCap,
    regime: input.regime,
    skipHeld: input.skipHeld,
    costBps: input.costBps,
    entryMode: input.entryMode,
    startDate: input.startDate,
    endDate: input.endDate,
  };
  if (config.entryMode === "executable") {
    throw new Error(
      "executable mode needs daily bars; the monthly panel is study mode only",
    );
  }
  const indexByDate = panelDateIndex(panel);
  const companies = panelCompaniesByTicker(panel);
  const proxy = buildNasdaqProxy(panel);
  const cost = config.costBps / 10_000;
  const requestedStart = indexByDate.get(config.startDate);
  const requestedEnd = indexByDate.get(config.endDate);
  if (requestedStart == null || requestedEnd == null) {
    throw new Error("strategy start/end must be panel month-end dates");
  }
  const startIndex = Math.max(scoreConfig.minMomentumHistory, 12, requestedStart);
  const endIndex = Math.min(requestedEnd, panel.dates.length - 1);
  const signals = panel.dates.slice(startIndex, endIndex + 1);
  const picksBySignal = new Map<
    string,
    Array<{ ticker: string; price: number; score: number; marketCap: number }>
  >();
  const regimeBySignal = new Map<string, boolean>();
  for (const signal of signals) {
    const index = indexByDate.get(signal);
    if (index == null || index < startIndex) continue;
    const regimeOn =
      config.regime === "none"
        ? true
        : index >= 12 &&
          proxy[index] != null &&
          proxy[index - 12] != null &&
          proxy[index]! > proxy[index - 12]!;
    regimeBySignal.set(signal, regimeOn);
    if (!regimeOn) continue;
    const ranked = scoreUniverse(
      panel,
      signal,
      scoreConfig,
      config.minMarketCap,
    );
    if (!ranked.length) continue;
    picksBySignal.set(
      signal,
      ranked.slice(0, config.picks).map((row) => ({
        ticker: row.ticker,
        price: row.price,
        score: row.score,
        marketCap: row.marketCap,
      })),
    );
  }

  // Each signal gets one third of the book. A pick gets one third of the
  // tranche, so a full three-tranche book has nine equal names.
  const monthly: MonthlyReturnPoint[] = [];
  let turnoverNumerator = 0;
  let costTotal = 0;
  let peakEquity = 1;
  let equity = 1;
  for (let index = startIndex + 1; index <= endIndex; index += 1) {
    const date = panel.dates[index];
    const monthReturn = new Map<string, number>();
    let weight = 0;
    let traded = 0;
    for (const signal of signals) {
      const signalIndex = indexByDate.get(signal);
      if (signalIndex == null) continue;
      const entryIndex = signalIndex + 1;
      const exitIndex = entryIndex + 3;
      if (index < entryIndex || index > exitIndex) continue;
      const picks = picksBySignal.get(signal) ?? [];
      if (!picks.length) continue;
      if (index === entryIndex) traded += picks.length / 9;
      if (index === exitIndex) traded += picks.length / 9;
      for (const pick of picks) {
        const list = companies.get(pick.ticker);
        if (!list?.length) continue;
        const previous =
          index === entryIndex
            ? pick.price
            : seriesValue(list, index - 1, "price");
        const current = seriesValue(list, index, "price");
        if (previous == null || current == null || previous <= 0) continue;
        let value = current / previous - 1;
        if (index === entryIndex) {
          value -= cost;
          costTotal += cost / 9;
        }
        if (index === exitIndex) {
          value -= cost;
          costTotal += cost / 9;
        }
        monthReturn.set(
          pick.ticker,
          (monthReturn.get(pick.ticker) ?? 0) + value / 9,
        );
        weight += 1 / 9;
      }
    }

    // A regime-off signal applies to the following month. The study says the
    // whole book goes to cash for that month; do not carry positions through.
    const previousDate = panel.dates[index - 1];
    const previousRegime = regimeBySignal.get(previousDate);
    const cashMonth = config.regime !== "none" && previousRegime === false;
    const strategy = cashMonth
      ? 0
      : [...monthReturn.values()].reduce((sum, value) => sum + value, 0);
    const benchmark =
      proxy[index] != null && proxy[index - 1] != null
        ? proxy[index]! / proxy[index - 1]! - 1
        : null;
    turnoverNumerator += cashMonth ? 0 : traded;
    if (!cashMonth) {
      equity *= 1 + strategy;
      peakEquity = Math.max(peakEquity, equity);
    }
    monthly.push({
      date,
      strategy,
      benchmark,
      exposure: cashMonth ? 0 : Math.min(1, weight),
      regimeOn: !cashMonth,
    });
  }

  const years = monthly.length / 12;
  const turnover = years > 0 ? turnoverNumerator / years : 0;
  const latestSignal = [...picksBySignal.keys()].sort().at(-1) ?? null;
  const latestPicks = latestSignal ? picksBySignal.get(latestSignal) ?? [] : [];
  return {
    config,
    metrics: metrics(monthly, costTotal / Math.max(1, monthly.length / 12), turnover),
    monthly,
    latest: {
      signalDate: latestSignal,
      regimeOn: latestSignal ? regimeBySignal.get(latestSignal) ?? false : false,
      picks: latestPicks,
    },
  };
}
