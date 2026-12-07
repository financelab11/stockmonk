import type { PricePoint } from "@/lib/schemas";
import type {
  AlphaPerformance,
  AlphaPerformanceDataset,
  AlphaPerformanceRange,
  AlphaRecommendation,
} from "./types";

function closeByDate(points: PricePoint[]): Map<string, number> {
  return new Map(points.map((point) => [point.d, point.c]));
}

function drawdown(curve: Array<{ strategy: number }>): number {
  let peak = -Infinity;
  let max = 0;
  for (const point of curve) {
    peak = Math.max(peak, point.strategy);
    if (peak > 0) max = Math.min(max, point.strategy / peak - 1);
  }
  return max;
}

export type AlphaCohortTrade = {
  id: string;
  cycleId: string;
  ticker: string;
  entryDate: string;
  entryPrice: number;
  exitDate: string | null;
  exitPrice: number | null;
};

type CohortCurve = {
  curve: Array<{ date: string; strategy: number; benchmark: number }>;
  entryNotional: number;
  exitNotional: number;
  costs: number;
  exposureSum: number;
  days: number;
};

/**
 * Equal-weight overlapping cohort portfolio.
 *
 * Each cycle receives at most 20% of current equity, split equally across its
 * picks. Positions are held to their recorded exit and are marked at the daily
 * close. Entry and exit costs are charged at 10 bps per side. This is a
 * trade-ledger portfolio, not a daily-rebalanced index.
 */
function cohortCurve(
  recommendations: AlphaCohortTrade[],
  prices: Map<string, PricePoint[]>,
  benchmark: Map<string, number>,
  dates: string[],
  costBps = 20,
): CohortCurve {
  const cost = costBps / 2 / 10_000;
  const closeMaps = new Map<string, Map<string, number>>();
  for (const rec of recommendations) {
    if (!closeMaps.has(rec.ticker)) {
      closeMaps.set(rec.ticker, closeByDate(prices.get(rec.ticker) ?? []));
    }
  }
  const pending = [...recommendations].sort((a, b) =>
    a.entryDate.localeCompare(b.entryDate),
  );
  let nextEntry = 0;
  let cash = 100;
  let strategy = 100;
  const positions = new Map<
    string,
    { rec: AlphaCohortTrade; units: number; lastClose: number }
  >();
  let benchmarkValue = 100;
  let benchmarkStart: number | null = null;
  let entryNotional = 0;
  let exitNotional = 0;
  let costs = 0;
  let exposureSum = 0;
  const curve: Array<{ date: string; strategy: number; benchmark: number }> = [];
  for (const date of dates) {
    const positionsValue = [...positions.values()].reduce(
      (sum, position) => sum + position.units * position.lastClose,
      0,
    );
    const equityAtOpen = cash + positionsValue;
    const todays: AlphaCohortTrade[] = [];
    while (
      nextEntry < pending.length &&
      pending[nextEntry].entryDate <= date
    ) {
      todays.push(pending[nextEntry]);
      nextEntry += 1;
    }
    if (todays.length) {
      const budget = Math.min(cash, 0.2 * equityAtOpen);
      if (budget > 0) {
        const allocation = budget / todays.length;
        for (const rec of todays) {
          if (!(rec.entryPrice > 0)) continue;
          const units = allocation / (1 + cost) / rec.entryPrice;
          cash -= allocation;
          entryNotional += allocation;
          costs += allocation - units * rec.entryPrice;
          positions.set(rec.id, {
            rec,
            units,
            lastClose: rec.entryPrice,
          });
        }
      }
    }
    for (const [id, position] of positions) {
      const { rec } = position;
      if (
        rec.exitDate != null &&
        rec.exitDate <= date &&
        rec.exitPrice != null
      ) {
        const proceeds = position.units * rec.exitPrice * (1 - cost);
        cash += proceeds;
        exitNotional += position.units * rec.exitPrice;
        costs += position.units * rec.exitPrice * cost;
        positions.delete(id);
      }
    }
    for (const [id, position] of positions) {
      const close = closeMaps.get(position.rec.ticker)?.get(date);
      if (close != null && close > 0) position.lastClose = close;
      if (!Number.isFinite(position.lastClose)) positions.delete(id);
    }
    const invested = [...positions.values()].reduce(
      (sum, position) => sum + position.units * position.lastClose,
      0,
    );
    strategy = cash + invested;
    exposureSum += strategy > 0 ? invested / strategy : 0;
    const spy = benchmark.get(date);
    if (spy != null && benchmarkStart == null) benchmarkStart = spy;
    if (spy != null && benchmarkStart != null && benchmarkStart > 0) {
      benchmarkValue = (100 * spy) / benchmarkStart;
    }
    curve.push({ date, strategy, benchmark: benchmarkValue });
  }
  return {
    curve,
    entryNotional,
    exitNotional,
    costs,
    exposureSum,
    days: dates.length,
  };
}

function annualizedSharpe(
  curve: Array<{ strategy: number }>,
): { sharpe: number | null; volatility: number | null } {
  const returns: number[] = [];
  for (let index = 1; index < curve.length; index += 1) {
    const previous = curve[index - 1].strategy;
    const current = curve[index].strategy;
    if (previous > 0 && current > 0) returns.push(current / previous - 1);
  }
  if (returns.length < 20) return { sharpe: null, volatility: null };
  const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
  const variance =
    returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
    (returns.length - 1);
  const dailyVol = Math.sqrt(variance);
  if (!Number.isFinite(dailyVol) || dailyVol === 0) {
    return { sharpe: null, volatility: null };
  }
  return {
    sharpe: (mean / dailyVol) * Math.sqrt(252),
    volatility: dailyVol * Math.sqrt(252),
  };
}

export type AlphaPortfolioMetrics = {
  equityCurve: Array<{ date: string; strategy: number; benchmark: number }>;
  monthly: Array<{ period: string; strategy: number; benchmark: number }>;
  quarterly: Array<{ period: string; strategy: number; benchmark: number }>;
  benchmarkReturn: number | null;
  portfolioReturn: number | null;
  maxDrawdown: number | null;
  cagr: number | null;
  sharpe: number | null;
  volatility: number | null;
  turnover: number | null;
  costDrag: number | null;
  averageExposure: number | null;
};

/**
 * Evaluates a trade ledger as an overlapping-cohort portfolio and returns the
 * net curve plus risk metrics. Shared by the archive and weight validation so
 * both use the same accounting.
 */
export function alphaPortfolio(args: {
  trades: AlphaCohortTrade[];
  prices: Map<string, PricePoint[]>;
  benchmark: PricePoint[];
  start: string;
  dataDate: string;
  costBps?: number;
}): AlphaPortfolioMetrics {
  const benchmarkByDate = closeByDate(args.benchmark);
  const dates = args.benchmark
    .map((point) => point.d)
    .filter((date) => date >= args.start && date <= args.dataDate);
  const cohortTrades = args.trades.filter(
    (trade) =>
      trade.entryDate >= args.start && trade.entryDate <= args.dataDate,
  );
  const cohort = cohortCurve(
    cohortTrades,
    args.prices,
    benchmarkByDate,
    dates,
    args.costBps,
  );
  const curve = cohort.curve;
  const benchmarkReturn = curve.length
    ? curve[curve.length - 1].benchmark / 100 - 1
    : null;
  const portfolioReturn = curve.length
    ? curve[curve.length - 1].strategy / 100 - 1
    : null;
  const spanDays =
    curve.length > 1
      ? (new Date(`${curve[curve.length - 1].date}T00:00:00Z`).getTime() -
          new Date(`${curve[0].date}T00:00:00Z`).getTime()) /
        86_400_000
      : 0;
  const years = spanDays / 365;
  const cagr =
    portfolioReturn != null && portfolioReturn > -1 && years > 0
      ? (1 + portfolioReturn) ** (1 / years) - 1
      : null;
  const { sharpe, volatility } = annualizedSharpe(curve);
  const averageEquity =
    curve.length > 0
      ? curve.reduce((sum, point) => sum + point.strategy, 0) / curve.length
      : 0;
  const turnover =
    averageEquity > 0 && years > 0
      ? (cohort.entryNotional + cohort.exitNotional) /
        2 /
        averageEquity /
        years
      : null;
  const costDrag =
    averageEquity > 0 && years > 0
      ? cohort.costs / averageEquity / years
      : null;
  return {
    equityCurve: curve.filter(
      (_, index) => index % 5 === 0 || index === curve.length - 1,
    ),
    monthly: groupReturns(curve, "month"),
    quarterly: groupReturns(curve, "quarter"),
    benchmarkReturn,
    portfolioReturn,
    maxDrawdown: curve.length ? drawdown(curve) : null,
    cagr,
    sharpe,
    volatility,
    turnover,
    costDrag,
    averageExposure: cohort.days > 0 ? cohort.exposureSum / cohort.days : null,
  };
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function groupReturns(
  curve: Array<{ date: string; strategy: number; benchmark: number }>,
  key: "month" | "quarter",
): Array<{ period: string; strategy: number; benchmark: number }> {
  const groups = new Map<
    string,
    { strategyStart: number; strategyEnd: number; benchStart: number; benchEnd: number }
  >();
  for (const point of curve) {
    const [year, month] = point.date.split("-");
    const period =
      key === "month"
        ? `${year}-${month}`
        : `${year}-Q${Math.floor((Number(month) - 1) / 3) + 1}`;
    const existing = groups.get(period);
    if (existing) {
      existing.strategyEnd = point.strategy;
      existing.benchEnd = point.benchmark;
    } else {
      groups.set(period, {
        strategyStart: point.strategy,
        strategyEnd: point.strategy,
        benchStart: point.benchmark,
        benchEnd: point.benchmark,
      });
    }
  }
  return [...groups.entries()].map(([period, values]) => ({
    period,
    strategy:
      values.strategyStart > 0 ? values.strategyEnd / values.strategyStart - 1 : 0,
    benchmark:
      values.benchStart > 0 ? values.benchEnd / values.benchStart - 1 : 0,
  }));
}

const DISTRIBUTION_BUCKETS = [
  { label: "< -20%", min: -Infinity, max: -0.2 },
  { label: "-20% to -10%", min: -0.2, max: -0.1 },
  { label: "-10% to -5%", min: -0.1, max: -0.05 },
  { label: "-5% to 0%", min: -0.05, max: 0 },
  { label: "0% to 5%", min: 0, max: 0.05 },
  { label: "5% to 10%", min: 0.05, max: 0.1 },
  { label: "10% to 20%", min: 0.1, max: 0.2 },
  { label: "> 20%", min: 0.2, max: Infinity },
];

export function buildPerformance(args: {
  recommendations: AlphaRecommendation[];
  prices: Map<string, PricePoint[]>;
  benchmark: PricePoint[];
  dataDate: string;
  generatedAt: string;
  methodologyVersion: string;
  backtestVersion: string;
}): AlphaPerformanceDataset {
  const reconstructed = args.recommendations.filter(
    (rec) => rec.track === "reconstructed",
  );
  const paper = args.recommendations.filter((rec) => rec.track === "paper");
  const benchmarkByDate = closeByDate(args.benchmark);
  const ranges: AlphaPerformanceRange[] = ["1Y", "3Y", "5Y"];
  const result = {} as Record<AlphaPerformanceRange, AlphaPerformance>;
  for (const range of ranges) {
    const days = range === "1Y" ? 365 : range === "3Y" ? 1095 : 1825;
    const start = new Date(
      new Date(`${args.dataDate}T00:00:00Z`).getTime() - days * 86_400_000,
    )
      .toISOString()
      .slice(0, 10);
    const closed = reconstructed.filter(
      (rec) =>
        rec.status === "closed" &&
        rec.exitDate != null &&
        rec.exitDate >= start &&
        rec.netReturn != null,
    );
    const active = reconstructed.filter(
      (rec) => rec.status === "active",
    );
    const wins = closed.filter((rec) => (rec.netReturn ?? 0) > 0.005);
    const losses = closed.filter((rec) => (rec.netReturn ?? 0) < -0.005);
    const breakeven = closed.filter(
      (rec) => Math.abs(rec.netReturn ?? 0) <= 0.005,
    );
    const net = closed.map((rec) => rec.netReturn ?? 0);
    const gross = closed
      .map((rec) => rec.grossReturn)
      .filter((value): value is number => value != null);
    const grossProfit = wins.reduce((sum, rec) => sum + (rec.netReturn ?? 0), 0);
    const grossLoss = Math.abs(
      losses.reduce((sum, rec) => sum + (rec.netReturn ?? 0), 0),
    );
    const averageWin = wins.length
      ? grossProfit / wins.length
      : null;
    const averageLoss = losses.length ? -grossLoss / losses.length : null;
    const successRate = closed.length ? wins.length / closed.length : null;
    const portfolio = alphaPortfolio({
      trades: reconstructed,
      prices: args.prices,
      benchmark: args.benchmark,
      start,
      dataDate: args.dataDate,
    });
    const benchmarkByRec = closed.map((rec) => {
      const entry = benchmarkByDate.get(rec.entryDate) ?? null;
      const exit = rec.exitDate
        ? (benchmarkByDate.get(rec.exitDate) ?? null)
        : null;
      return entry != null && exit != null ? exit / entry - 1 : null;
    });
    const benchmarkValues = benchmarkByRec.filter(
      (value): value is number => value != null,
    );
    const averageBenchmarkReturn = benchmarkValues.length
      ? benchmarkValues.reduce((sum, value) => sum + value, 0) /
        benchmarkValues.length
      : null;
    const averageExcess =
      averageBenchmarkReturn != null && net.length
        ? net.reduce((sum, value) => sum + value, 0) / net.length -
          averageBenchmarkReturn
        : null;
    const sorted = [...closed].sort(
      (a, b) => (b.netReturn ?? 0) - (a.netReturn ?? 0),
    );
    const best = sorted[0] ?? null;
    const worst = sorted[sorted.length - 1] ?? null;
    result[range] = {
      total: closed.length + active.length,
      closed: closed.length,
      active: active.length,
      winning: wins.length,
      losing: losses.length,
      breakeven: breakeven.length,
      successRate,
      averageHoldingDays: closed.length
        ? closed.reduce((sum, rec) => sum + (rec.holdingDays ?? 0), 0) /
          closed.length
        : null,
      medianHoldingDays: median(
        closed.map((rec) => rec.holdingDays ?? 0).filter((value) => value > 0),
      ),
      averageReturn: net.length
        ? net.reduce((sum, value) => sum + value, 0) / net.length
        : null,
      averageGrossReturn: gross.length
        ? gross.reduce((sum, value) => sum + value, 0) / gross.length
        : null,
      averageWinningReturn: averageWin,
      averageLosingReturn: averageLoss,
      best: best
        ? {
            id: best.id,
            ticker: best.ticker,
            name: best.name,
            return: best.netReturn ?? 0,
          }
        : null,
      worst: worst
        ? {
            id: worst.id,
            ticker: worst.ticker,
            name: worst.name,
            return: worst.netReturn ?? 0,
          }
        : null,
      profitFactor:
        grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? null : null,
      expectancy: net.length
        ? net.reduce((sum, value) => sum + value, 0) / net.length
        : null,
      maxDrawdown: portfolio.maxDrawdown,
      portfolioReturn: portfolio.portfolioReturn,
      cagr: portfolio.cagr,
      sharpe: portfolio.sharpe,
      volatility: portfolio.volatility,
      turnover: portfolio.turnover,
      costDrag: portfolio.costDrag,
      averageExposure: portfolio.averageExposure,
      benchmarkReturn: portfolio.benchmarkReturn,
      averageBenchmarkReturn,
      averageExcessReturn: averageExcess,
      equityCurve: portfolio.equityCurve,
      monthly: portfolio.monthly,
      quarterly: portfolio.quarterly,
      distribution: DISTRIBUTION_BUCKETS.map((bucket) => ({
        bucket: bucket.label,
        count: net.filter(
          (value) => value >= bucket.min && value < bucket.max,
        ).length,
      })),
      winLoss: {
        wins: wins.length,
        losses: losses.length,
        breakeven: breakeven.length,
      },
    };
  }
  return {
    generatedAt: args.generatedAt,
    methodologyVersion: args.methodologyVersion,
    backtestVersion: args.backtestVersion,
    ranges: result,
    paper: {
      active: paper.filter((rec) => rec.status === "active").length,
      recommendations: paper.length,
      note: "Paper track: forward-generated cycles. They are simulations, not actual published track records, and are excluded from reconstructed success-rate and drawdown calculations until positions close.",
    },
  };
}
