import type {
  BacktestMetrics,
  BaselineLedger,
  LedgerReproduction,
  MonthlyPanel,
  MonthlyReturnPoint,
  StrategyConfig,
  StrategyPick,
  StrategyResult,
  StudyLedger,
} from "./types";
import { buildNasdaqProxy, panelDateIndex, panelSeries } from "./data";
import { shiftMonthEnd } from "./dates";
import { scoreUniverse } from "./score";

export type StrategyDraft = Omit<StrategyConfig, "id"> & { id?: string };

type EnginePosition = {
  signalDate: string;
  ticker: string;
  entryIndex: number;
  exitIndex: number;
  entryPrice: number | null;
  exitPrice: number | null;
  score: number;
  marketCap: number;
  price: number;
};

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
      (values.length - 1),
  );
}

function metricsFor(monthly: MonthlyReturnPoint[]): BacktestMetrics {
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
  const downside = returns.filter((value) => value < 0);
  const downsideDeviation =
    downside.length > 0
      ? Math.sqrt(
          downside.reduce((sum, value) => sum + value ** 2, 0) /
            returns.length,
        ) * Math.sqrt(12)
      : 0;
  const sortino =
    mean != null && downsideDeviation > 0 ? (mean * 12) / downsideDeviation : null;
  let peak = 1;
  let maxDrawdown = 0;
  let equity = 1;
  for (const value of returns) {
    equity *= 1 + value;
    peak = Math.max(peak, equity);
    maxDrawdown = Math.min(maxDrawdown, equity / peak - 1);
  }
  const averageExposure = monthly.length
    ? monthly.reduce((sum, point) => sum + point.exposure, 0) / monthly.length
    : null;
  const averagePositions = monthly.length
    ? monthly.reduce((sum, point) => sum + point.positions, 0) / monthly.length
    : null;
  const turnover = monthly.length
    ? monthly.reduce((sum, point) => sum + point.turnover, 0) / years
    : null;
  const costDrag = monthly.length
    ? monthly.reduce((sum, point) => sum + point.costDrag, 0) / years
    : null;
  return {
    months: monthly.length,
    totalReturn: compounded - 1,
    cagr,
    volatility,
    sharpe,
    sortino,
    maxDrawdown,
    calmar: cagr != null && maxDrawdown < 0 ? cagr / Math.abs(maxDrawdown) : null,
    positiveMonths: returns.filter((value) => value > 0).length,
    negativeMonths: returns.filter((value) => value < 0).length,
    averageMonthlyReturn: mean,
    averageExposure,
    averagePositions,
    turnover,
    costDrag,
  };
}

function monthPrice(
  panel: MonthlyPanel,
  ticker: string,
  index: number,
): number | null {
  const series = panelSeries(panel).get(ticker);
  if (!series) return null;
  const value = series.price[index];
  return typeof value === "number" ? value : null;
}

function positionGross(
  panel: MonthlyPanel,
  position: EnginePosition,
  index: number,
): number {
  if (index === position.entryIndex + 1) {
    const entry = position.entryPrice ?? monthPrice(panel, position.ticker, position.entryIndex);
    const current = monthPrice(panel, position.ticker, index);
    if (entry == null || current == null || entry <= 0) return 0;
    return current / entry - 1;
  }
  const previous = monthPrice(panel, position.ticker, index - 1);
  const current =
    index === position.exitIndex
      ? position.exitPrice ?? monthPrice(panel, position.ticker, index)
      : monthPrice(panel, position.ticker, index);
  if (previous == null || current == null || previous <= 0) return 0;
  return current / previous - 1;
}

function activePositions(
  positions: EnginePosition[],
  index: number,
): EnginePosition[] {
  return positions.filter(
    (position) => index > position.entryIndex && index <= position.exitIndex,
  );
}

function simulate(
  panel: MonthlyPanel,
  positions: EnginePosition[],
  config: StrategyConfig,
  startIndex: number,
  endIndex: number,
  regimeByDate?: Map<string, boolean>,
): MonthlyReturnPoint[] {
  const cost = config.costBps / 10_000;
  const proxy = buildNasdaqProxy(panel);
  const monthly: MonthlyReturnPoint[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    const date = panel.dates[index];
    const regimeOn = regimeByDate ? regimeByDate.get(date) !== false : true;
    const active = regimeOn ? activePositions(positions, index) : [];
    let grossTotal = 0;
    let netTotal = 0;
    let entering = 0;
    let exiting = 0;
    for (const position of active) {
      const gross = positionGross(panel, position, index);
      const first = index === position.entryIndex + 1;
      const closed = position.exitIndex <= endIndex;
      const net = first
        ? (1 + gross) * (1 - cost) ** (closed ? 2 : 1) - 1
        : gross;
      grossTotal += gross;
      netTotal += net;
      if (first) entering += 1;
      if (index === position.exitIndex) exiting += 1;
    }
    const count = active.length;
    const strategy = count > 0 ? netTotal / count : 0;
    const rawGross = count > 0 ? grossTotal / count : 0;
    const benchmark =
      index > 0 && proxy[index] > 0 && proxy[index - 1] > 0
        ? proxy[index] / proxy[index - 1] - 1
        : null;
    monthly.push({
      date,
      strategy,
      benchmark,
      exposure: count > 0 ? 1 : 0,
      regimeOn,
      positions: count,
      turnover:
        count > 0 ? (entering + exiting) / (2 * count) : 0,
      costDrag: rawGross - strategy,
    });
  }
  return monthly;
}

export function generateStrategyPicks(
  panel: MonthlyPanel,
  config: StrategyConfig,
): { positions: EnginePosition[]; bySignal: Map<string, StrategyPick[]> } {
  const indexByDate = panelDateIndex(panel);
  const startIndex = indexByDate.get(config.startDate);
  const endIndex = indexByDate.get(config.endDate);
  if (startIndex == null || endIndex == null) {
    throw new Error("strategy start/end must be panel month-end dates");
  }
  const proxy = buildNasdaqProxy(panel);
  const positions: EnginePosition[] = [];
  const bySignal = new Map<string, StrategyPick[]>();
  for (let index = startIndex; index <= endIndex; index += 1) {
    const signalDate = panel.dates[index];
    const regimeOn =
      config.regime === "none"
        ? true
        : index >= 12 && proxy[index] > proxy[index - 12];
    if (!regimeOn) {
      bySignal.set(signalDate, []);
      continue;
    }
    const ranked = scoreUniverse(panel, signalDate, config.minMarketCap);
    const selected = ranked.slice(0, config.picks);
    const picks: StrategyPick[] = [];
    for (const row of selected) {
      const entryIndex = index + 1;
      const exitIndex = entryIndex + 3;
      const entryPrice =
        entryIndex < panel.dates.length
          ? monthPrice(panel, row.ticker, entryIndex)
          : null;
      const exitPrice =
        exitIndex < panel.dates.length
          ? monthPrice(panel, row.ticker, exitIndex)
          : null;
      const entryDate =
        entryIndex < panel.dates.length
          ? panel.dates[entryIndex]
          : shiftMonthEnd(signalDate, 1);
      const exitDate =
        exitIndex < panel.dates.length
          ? panel.dates[exitIndex]
          : shiftMonthEnd(signalDate, 4);
      positions.push({
        signalDate,
        ticker: row.ticker,
        entryIndex,
        exitIndex,
        entryPrice,
        exitPrice,
        score: row.score,
        marketCap: row.marketCap,
        price: row.price,
      });
      picks.push({
        signalDate,
        ticker: row.ticker,
        score: row.score,
        marketCap: row.marketCap,
        price: row.price,
        entryDate,
        entryPrice: entryPrice ?? 0,
        exitDate,
        exitPrice,
        grossReturn:
          entryPrice != null && exitPrice != null && entryPrice > 0
            ? exitPrice / entryPrice - 1
            : null,
      });
    }
    bySignal.set(signalDate, picks);
  }
  return { positions, bySignal };
}

export function runStrategy(
  panel: MonthlyPanel,
  input: StrategyDraft,
): StrategyResult {
  const config: StrategyConfig = {
    id: input.id ?? "strategy",
    picks: input.picks,
    minMarketCap: input.minMarketCap,
    regime: input.regime,
    costBps: input.costBps,
    entryMode: input.entryMode,
    startDate: input.startDate,
    endDate: input.endDate,
    pickSource: input.pickSource,
  };
  if (config.entryMode === "executable") {
    throw new Error(
      "executable mode needs daily bars; pass daily data to the daily engine",
    );
  }
  const indexByDate = panelDateIndex(panel);
  const startIndex = indexByDate.get(config.startDate);
  const endIndex = indexByDate.get(config.endDate);
  if (startIndex == null || endIndex == null) {
    throw new Error("strategy start/end must be panel month-end dates");
  }
  let positions: EnginePosition[] = [];
  let bySignal: Map<string, StrategyPick[]> = new Map();
  if (config.pickSource === "generated") {
    const generated = generateStrategyPicks(panel, config);
    positions = generated.positions;
    bySignal = generated.bySignal;
  }
  const monthly = simulate(
    panel,
    positions,
    config,
    startIndex + 2,
    endIndex,
  );
  const lastSignal = [...bySignal.keys()].sort().at(-1) ?? null;
  const lastPicks = lastSignal ? bySignal.get(lastSignal) ?? [] : [];
  let lastRegimeOn = false;
  if (lastSignal) {
    if (config.regime === "none") {
      lastRegimeOn = true;
    } else {
      const index = indexByDate.get(lastSignal)!;
      const proxy = buildNasdaqProxy(panel);
      lastRegimeOn = index >= 12 && proxy[index] > proxy[index - 12];
    }
  }
  return {
    config,
    metrics: metricsFor(monthly),
    monthly,
    picks: [...bySignal.values()].flat(),
    latest: {
      signalDate: lastSignal,
      regimeOn: lastRegimeOn,
      picks: lastPicks.map((pick) => ({
        ticker: pick.ticker,
        score: pick.score,
        marketCap: pick.marketCap,
        price: pick.price,
      })),
    },
  };
}

function ledgerPositionsFromBaseline(
  panel: MonthlyPanel,
  baseline: BaselineLedger,
): EnginePosition[] {
  const indexByDate = panelDateIndex(panel);
  const positions: EnginePosition[] = [];
  for (const pick of baseline.picks) {
    const entryIndex = indexByDate.get(pick.entryDate);
    if (entryIndex == null) continue;
    const exitIndex = indexByDate.get(pick.exitDate) ?? panel.dates.length - 1;
    positions.push({
      signalDate: pick.signalDate,
      ticker: pick.ticker,
      entryIndex,
      exitIndex,
      entryPrice: pick.entryPrice,
      exitPrice: pick.exitPrice,
      score: pick.score,
      marketCap: pick.marketCap ?? 0,
      price: pick.close,
    });
  }
  return positions;
}

function ledgerPositionsFromImproved(
  panel: MonthlyPanel,
  study: StudyLedger,
): EnginePosition[] {
  const indexByDate = panelDateIndex(panel);
  const positions: EnginePosition[] = [];
  for (const pick of study.picks) {
    const entryIndex = indexByDate.get(pick.entryDate);
    if (entryIndex == null) continue;
    const exitIndex = indexByDate.get(pick.entryDate) != null
      ? entryIndex + 3
      : panel.dates.length - 1;
    positions.push({
      signalDate: pick.signalDate,
      ticker: pick.ticker,
      entryIndex,
      exitIndex,
      entryPrice: pick.entryPrice,
      exitPrice: pick.exitPrice,
      score: pick.score,
      marketCap: pick.marketCap,
      price: pick.close,
    });
  }
  return positions;
}

function reproduction(
  panel: MonthlyPanel,
  positions: EnginePosition[],
  config: StrategyConfig,
  studyByDate: Map<string, number | null>,
  regimeByDate: Map<string, boolean> | undefined,
  tolerance: number,
): LedgerReproduction {
  const indexByDate = panelDateIndex(panel);
  const startIndex = indexByDate.get(config.startDate);
  const endIndex = indexByDate.get(config.endDate);
  if (startIndex == null || endIndex == null) {
    throw new Error("ledger start/end must be panel month-end dates");
  }
  const monthly = simulate(
    panel,
    positions,
    config,
    startIndex + 2,
    endIndex,
    regimeByDate,
  );
  const mismatches: LedgerReproduction["mismatches"] = [];
  let maxAbsoluteError = 0;
  let sumAbsoluteError = 0;
  let comparedMonths = 0;
  let withinTolerance = 0;
  const rows: LedgerReproduction["monthly"] = [];
  for (const point of monthly) {
    const study = studyByDate.get(point.date) ?? null;
    rows.push({ date: point.date, engine: point.strategy, study });
    if (study == null) continue;
    const difference = point.strategy - study;
    const absolute = Math.abs(difference);
    maxAbsoluteError = Math.max(maxAbsoluteError, absolute);
    sumAbsoluteError += absolute;
    comparedMonths += 1;
    if (absolute <= tolerance) withinTolerance += 1;
    else {
      mismatches.push({
        date: point.date,
        engine: point.strategy,
        study,
        difference,
      });
    }
  }
  return {
    source: config.id,
    months: monthly.length,
    comparedMonths,
    maxAbsoluteError: comparedMonths ? maxAbsoluteError : null,
    meanAbsoluteError: comparedMonths ? sumAbsoluteError / comparedMonths : null,
    withinTolerance,
    tolerance,
    mismatches,
    monthly: rows,
  };
}

export function replayBaseline(
  panel: MonthlyPanel,
  baseline: BaselineLedger,
  tolerance = 0.001,
): LedgerReproduction {
  const config: StrategyConfig = {
    id: "baseline-ledger",
    picks: 2,
    minMarketCap: 500_000_000,
    regime: "none",
    costBps: Math.round((baseline.assumptions.oneWayCost ?? 0.0025) * 10_000),
    entryMode: "study",
    startDate: "2016-11-30",
    endDate: "2026-11-30",
    pickSource: "baseline",
  };
  const studyByDate = new Map(
    baseline.monthly.map((month) => [month.date, month.strategy]),
  );
  return reproduction(
    panel,
    ledgerPositionsFromBaseline(panel, baseline),
    config,
    studyByDate,
    undefined,
    tolerance,
  );
}

export function replayImproved(
  panel: MonthlyPanel,
  study: StudyLedger,
  tolerance = 0.001,
): LedgerReproduction {
  const config: StrategyConfig = {
    id: "improved-ledger",
    picks: 3,
    minMarketCap: 1_000_000_000,
    regime: "tsmom12_cash",
    costBps: 25,
    entryMode: "study",
    startDate: "2016-11-30",
    endDate: "2026-11-30",
    pickSource: "improved",
  };
  const studyByDate = new Map(
    study.monthly.map((month) => [month.date, month.improved]),
  );
  const regimeByDate = new Map(
    study.monthly.map((month) => [month.date, month.regimeOn]),
  );
  return reproduction(
    panel,
    ledgerPositionsFromImproved(panel, study),
    config,
    studyByDate,
    regimeByDate,
    tolerance,
  );
}

export { metricsFor };
