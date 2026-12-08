import type {
  DailyBar,
  DailyMetrics,
  DailyStore,
  DailyStrategyResult,
  MonthlyPanel,
  StrategyConfig,
} from "./types";
import { generateStrategyPicks } from "./backtest";
import { nextTradingDay, shiftMonthEnd } from "./dates";

type DailyPoint = {
  date: string;
  open: number | null;
  close: number | null;
  adjClose: number | null;
};

type DailyIndex = Map<string, Map<string, DailyPoint>>;

type ExecutablePosition = {
  ticker: string;
  signalDate: string;
  entryDate: string;
  exitDate: string;
  entryPrice: number;
  exitPrice: number | null;
  score: number;
  marketCap: number;
  closed: boolean;
};

function buildIndex(store: DailyStore): DailyIndex {
  const index: DailyIndex = new Map();
  for (const [ticker, bar] of Object.entries(store.series)) {
    const map = new Map<string, DailyPoint>();
    for (let i = 0; i < bar.dates.length; i += 1) {
      map.set(bar.dates[i], {
        date: bar.dates[i],
        open: bar.open[i],
        close: bar.close[i],
        adjClose: bar.adjClose[i] ?? bar.close[i],
      });
    }
    index.set(ticker, map);
  }
  return index;
}

function tradingCalendar(store: DailyStore): string[] {
  const benchmark = store.benchmarks?.QQQ;
  if (benchmark?.dates.length) return benchmark.dates;
  const dates = new Set<string>();
  for (const bar of Object.values(store.series)) {
    for (const date of bar.dates) dates.add(date);
  }
  return [...dates].sort();
}

function pointFor(
  index: DailyIndex,
  ticker: string,
  date: string,
): DailyPoint | null {
  return index.get(ticker)?.get(date) ?? null;
}

function lastPointOnOrBefore(
  bar: DailyBar | undefined,
  date: string,
): DailyPoint | null {
  if (!bar?.dates.length) return null;
  let low = 0;
  let high = bar.dates.length - 1;
  let answer = -1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (bar.dates[mid] <= date) {
      answer = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  if (answer < 0) return null;
  return {
    date: bar.dates[answer],
    open: bar.open[answer],
    close: bar.close[answer],
    adjClose: bar.adjClose[answer] ?? bar.close[answer],
  };
}

function firstPointOnOrAfter(
  bar: DailyBar | undefined,
  date: string,
): DailyPoint | null {
  if (!bar?.dates.length) return null;
  let low = 0;
  let high = bar.dates.length - 1;
  let answer = -1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (bar.dates[mid] >= date) {
      answer = mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  if (answer < 0) return null;
  return {
    date: bar.dates[answer],
    open: bar.open[answer],
    close: bar.close[answer],
    adjClose: bar.adjClose[answer] ?? bar.close[answer],
  };
}

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
      (values.length - 1),
  );
}

function dailyMetrics(
  points: Array<{ equity: number; strategy: number; exposure: number; positions: number }>,
  turnover: number,
  costDrag: number,
  covered: number,
  total: number,
): DailyMetrics {
  const returns = points.map((point) => point.strategy);
  const final = points.at(-1)?.equity ?? 1;
  const years = points.length / 252;
  const cagr = years > 0 && final > 0 ? final ** (1 / years) - 1 : null;
  const volatility = standardDeviation(returns) * Math.sqrt(252);
  const mean =
    returns.length > 0
      ? returns.reduce((sum, value) => sum + value, 0) / returns.length
      : null;
  const sharpe = mean != null && volatility > 0 ? (mean * 252) / volatility : null;
  const downside = returns.filter((value) => value < 0);
  const downsideDeviation =
    downside.length > 0
      ? Math.sqrt(
          downside.reduce((sum, value) => sum + value ** 2, 0) /
            returns.length,
        ) * Math.sqrt(252)
      : 0;
  const sortino =
    mean != null && downsideDeviation > 0 ? (mean * 252) / downsideDeviation : null;
  let peak = 1;
  let maxDrawdown = 0;
  for (const point of points) {
    peak = Math.max(peak, point.equity);
    maxDrawdown = Math.min(maxDrawdown, point.equity / peak - 1);
  }
  return {
    days: points.length,
    totalReturn: final - 1,
    cagr,
    volatility,
    sharpe,
    sortino,
    maxDrawdown,
    calmar: cagr != null && maxDrawdown < 0 ? cagr / Math.abs(maxDrawdown) : null,
    averageExposure:
      points.length > 0
        ? points.reduce((sum, point) => sum + point.exposure, 0) / points.length
        : null,
    averagePositions:
      points.length > 0
        ? points.reduce((sum, point) => sum + point.positions, 0) / points.length
        : null,
    turnover,
    costDrag,
    excludedPicks: total - covered,
    coveredPicks: covered,
    totalPicks: total,
  };
}

/**
 * Executable daily engine.
 *
 * Selection is unchanged from the monthly study: the exact score, cap filter
 * and regime filter at the signal month-end. Execution is deliberately
 * different: buy the first trading day's open after the signal, sell the first
 * open after the three-month holding window, mark daily at adjusted close and
 * charge 0.25% one-way on every traded notional. This is a next-open overlay,
 * not a reinterpretation of month-end marks as daily execution.
 */
export function runDailyStrategy(
  panel: MonthlyPanel,
  store: DailyStore,
  config: StrategyConfig,
  benchmarkId = "QQQ",
): DailyStrategyResult {
  if (config.entryMode !== "executable") {
    throw new Error("runDailyStrategy requires entryMode=executable");
  }
  const generated = generateStrategyPicks(panel, config);
  const calendar = tradingCalendar(store);
  const index = buildIndex(store);
  const cost = config.costBps / 10_000;
  const endDate = config.endDate;
  const startDate = config.startDate;

  const positions: ExecutablePosition[] = [];
  const excluded: DailyStrategyResult["excluded"] = [];
  for (const pick of generated.positions) {
    const ticker = pick.ticker;
    const bar = store.series[ticker];
    const entry = nextTradingDay(calendar, pick.signalDate);
    if (!entry) {
      excluded.push({
        signalDate: pick.signalDate,
        ticker,
        entryDate: "",
        exitDate: "",
        reason: "no trading day in the calendar",
      });
      continue;
    }
    if (entry > endDate) {
      excluded.push({
        signalDate: pick.signalDate,
        ticker,
        entryDate: entry,
        exitDate: "",
        reason: "entry is after the backtest end",
      });
      continue;
    }
    const exitBoundary = shiftMonthEnd(pick.signalDate, 3);
    const exit = nextTradingDay(calendar, exitBoundary);
    const openPosition = exit == null || exit > endDate;
    const effectiveExit = openPosition ? calendar[calendar.length - 1] : exit;
    const entryPoint = firstPointOnOrAfter(bar, entry);
    const exitPoint = lastPointOnOrBefore(bar, effectiveExit);
    if (!entryPoint || entryPoint.adjClose == null || !exitPoint) {
      excluded.push({
        signalDate: pick.signalDate,
        ticker,
        entryDate: entry,
        exitDate: effectiveExit,
        reason: "daily series does not cover the holding window",
      });
      continue;
    }
    if (exitPoint.date <= entryPoint.date) {
      excluded.push({
        signalDate: pick.signalDate,
        ticker,
        entryDate: entryPoint.date,
        exitDate: exitPoint.date,
        reason: "exit is not after entry",
      });
      continue;
    }
    const entryOpen = entryPoint.open ?? entryPoint.adjClose ?? entryPoint.close;
    const exitOpen = exitPoint.open ?? exitPoint.adjClose ?? exitPoint.close;
    if (entryOpen == null || entryOpen <= 0) {
      excluded.push({
        signalDate: pick.signalDate,
        ticker,
        entryDate: entry,
        exitDate: effectiveExit,
        reason: "missing entry open",
      });
      continue;
    }
    positions.push({
      ticker,
      signalDate: pick.signalDate,
      entryDate: entryPoint.date,
      exitDate: exitPoint.date,
      entryPrice: entryOpen,
      exitPrice: exitOpen,
      score: pick.score,
      marketCap: pick.marketCap,
      closed: !openPosition,
    });
  }

  const events = new Map<
    string,
    { entries: ExecutablePosition[]; exits: ExecutablePosition[] }
  >();
  for (const position of positions) {
    const entryEvent = events.get(position.entryDate) ?? { entries: [], exits: [] };
    entryEvent.entries.push(position);
    events.set(position.entryDate, entryEvent);
    if (position.closed) {
      const exitEvent = events.get(position.exitDate) ?? { entries: [], exits: [] };
      exitEvent.exits.push(position);
      events.set(position.exitDate, exitEvent);
    }
  }

  const firstEvent = [...events.keys()].sort()[0] ?? startDate;
  const startIndex = calendar.findIndex((date) => date >= firstEvent);
  const endIndex = calendar.findIndex((date) => date > endDate);
  const lastIndex = endIndex === -1 ? calendar.length - 1 : endIndex - 1;
  if (startIndex === -1 || lastIndex < startIndex) {
    throw new Error("daily calendar does not cover the requested window");
  }

  const benchmarkBar = store.benchmarks?.[benchmarkId];
  const benchmarkMap = new Map<string, number>();
  if (benchmarkBar) {
    for (let i = 0; i < benchmarkBar.dates.length; i += 1) {
      const value = benchmarkBar.adjClose[i] ?? benchmarkBar.close[i];
      if (value != null) benchmarkMap.set(benchmarkBar.dates[i], value);
    }
  }

  let cash = 1;
  const holdings = new Map<
    string,
    { position: ExecutablePosition; shares: number; lastPrice: number }
  >();
  const daily: DailyStrategyResult["daily"] = [];
  let previousEquity = 1;
  let peak = 1;
  let totalTurnover = 0;
  let totalCost = 0;
  let previousBenchmark: number | null = null;

  for (let indexDate = startIndex; indexDate <= lastIndex; indexDate += 1) {
    const date = calendar[indexDate];
    const event = events.get(date);
    let eventTurnover = 0;
    let eventCost = 0;
    if (event) {
      const exiting = new Set(event.exits.map((position) => position.ticker + position.signalDate));
      const entering = event.entries;
      // Mark the book at the open before rebalancing.
      let equityAtOpen = cash;
      for (const holding of holdings.values()) {
        const point = pointFor(index, holding.position.ticker, date);
        const price = point?.open ?? holding.lastPrice;
        equityAtOpen += holding.shares * price;
      }
      const active = [
        ...[...holdings.values()].filter(
          (holding) => !exiting.has(holding.position.ticker + holding.position.signalDate),
        ),
        ...entering.map((position) => ({
          position,
          shares: 0,
          lastPrice: position.entryPrice,
        })),
      ];
      const targetWeight = active.length > 0 ? 1 / active.length : 0;
      let traded = 0;
      let costForEvent = 0;

      // Sell/trim existing positions, including exits.
      for (const holding of [...holdings.values()]) {
        const point = pointFor(index, holding.position.ticker, date);
        const price = point?.open ?? holding.lastPrice;
        const isExit = exiting.has(holding.position.ticker + holding.position.signalDate);
        const target = isExit ? 0 : equityAtOpen * targetWeight;
        const current = holding.shares * price;
        const trade = target - current;
        if (price > 0) {
          holding.shares += trade / price;
          cash -= trade;
          traded += Math.abs(trade);
          costForEvent += Math.abs(trade) * cost;
        }
        if (isExit) holdings.delete(holding.position.ticker + holding.position.signalDate);
      }

      // Buy new positions at the open.
      for (const position of entering) {
        const point = pointFor(index, position.ticker, date);
        const price = point?.open ?? position.entryPrice;
        if (price <= 0) continue;
        const target = equityAtOpen * targetWeight;
        const shares = target / price;
        holdings.set(position.ticker + position.signalDate, {
          position,
          shares,
          lastPrice: price,
        });
        cash -= target;
        traded += Math.abs(target);
        costForEvent += Math.abs(target) * cost;
      }

      cash -= costForEvent;
      totalCost += costForEvent;
      eventCost = costForEvent;
      if (equityAtOpen > 0) {
        eventTurnover = traded / equityAtOpen / 2;
        totalTurnover += eventTurnover;
      }
    }

    // Mark the book at the close.
    let invested = 0;
    for (const holding of holdings.values()) {
      const point = pointFor(index, holding.position.ticker, date);
      const price = point?.adjClose ?? point?.close ?? holding.lastPrice;
      if (price != null) holding.lastPrice = price;
      invested += holding.shares * holding.lastPrice;
    }
    const equity = cash + invested;
    peak = Math.max(peak, equity);
    const strategy = previousEquity > 0 ? equity / previousEquity - 1 : 0;
    const benchmarkValue = benchmarkMap.get(date) ?? null;
    const benchmarkReturn =
      benchmarkValue != null && previousBenchmark != null && previousBenchmark > 0
        ? benchmarkValue / previousBenchmark - 1
        : null;
    if (benchmarkValue != null) previousBenchmark = benchmarkValue;
    daily.push({
      date,
      equity,
      strategy,
      benchmark: benchmarkReturn,
      drawdown: equity / peak - 1,
      exposure: equity > 0 ? Math.min(1, Math.max(0, invested / equity)) : 0,
      positions: holdings.size,
      turnover: eventTurnover,
      cost: eventCost,
    });
    previousEquity = equity;
  }

  const years = daily.length / 252;
  const averageEquity =
    daily.length > 0
      ? daily.reduce((sum, point) => sum + point.equity, 0) / daily.length
      : 1;
  const metrics = dailyMetrics(
    daily,
    years > 0 ? totalTurnover / years : 0,
    years > 0 && averageEquity > 0 ? totalCost / years / averageEquity : 0,
    positions.length,
    generated.positions.length,
  );

  let benchmarkMetrics: DailyStrategyResult["benchmark"] = null;
  if (benchmarkBar) {
    const points: Array<{ equity: number; strategy: number; exposure: number; positions: number }> = [];
    let equity = 1;
    let previous: number | null = null;
    for (const point of daily) {
      const value = benchmarkMap.get(point.date) ?? null;
      const change = value != null && previous != null && previous > 0 ? value / previous - 1 : 0;
      if (value != null) previous = value;
      equity *= 1 + change;
      points.push({ equity, strategy: change, exposure: 1, positions: 1 });
    }
    benchmarkMetrics = {
      id: benchmarkId,
      metrics: dailyMetrics(points, 0, 0, 0, 0),
    };
  }

  return {
    id: config.id,
    metrics,
    benchmark: benchmarkMetrics,
    daily,
    excluded,
  };
}

export { dailyMetrics, tradingCalendar, buildIndex };
