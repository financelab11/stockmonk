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

function pctChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null;
  }
  return current / previous - 1;
}

function returnsByDay(
  rec: AlphaRecommendation,
  prices: Map<string, number>,
  dates: string[],
  dataDate: string,
): Map<string, number> {
  const out = new Map<string, number>();
  const relevant = dates.filter(
    (date) =>
      date > rec.entryDate &&
      date <= (rec.exitDate ?? dataDate),
  );
  for (const date of relevant) {
    const index = dates.indexOf(date);
    const previous = index > 0 ? dates[index - 1] : null;
    const currentClose = prices.get(date);
    const previousClose = previous ? prices.get(previous) : null;
    if (currentClose == null || previousClose == null) continue;
    const value = pctChange(currentClose, previousClose);
    if (value != null) out.set(date, value);
  }
  return out;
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
  const allDates = args.benchmark
    .map((point) => point.d)
    .filter((date) => date <= args.dataDate);
  const ranges: AlphaPerformanceRange[] = ["1Y", "3Y", "5Y"];
  const result = {} as Record<AlphaPerformanceRange, AlphaPerformance>;
  for (const range of ranges) {
    const days = range === "1Y" ? 365 : range === "3Y" ? 1095 : 1825;
    const start = new Date(
      new Date(`${args.dataDate}T00:00:00Z`).getTime() - days * 86_400_000,
    )
      .toISOString()
      .slice(0, 10);
    const dates = allDates.filter((date) => date >= start);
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
    const daily = new Map<string, { sum: number; count: number }>();
    for (const rec of reconstructed) {
      const tickerPrices = args.prices.get(rec.ticker);
      if (!tickerPrices) continue;
      const closes = closeByDate(tickerPrices);
      const recDates = allDates.filter((date) => date >= start);
      const recReturns = returnsByDay(rec, closes, recDates, args.dataDate);
      for (const [date, value] of recReturns) {
        const current = daily.get(date) ?? { sum: 0, count: 0 };
        current.sum += value;
        current.count += 1;
        daily.set(date, current);
      }
    }
    let strategy = 100;
    let benchmark = 100;
    let previousBenchmark: number | null = null;
    const curve: Array<{ date: string; strategy: number; benchmark: number }> = [];
    for (const date of dates) {
      const day = daily.get(date);
      if (day && day.count > 0) {
        strategy *= 1 + day.sum / day.count;
      }
      const spy = benchmarkByDate.get(date) ?? null;
      if (spy != null && previousBenchmark != null && previousBenchmark !== 0) {
        benchmark *= spy / previousBenchmark;
      }
      if (spy != null) previousBenchmark = spy;
      curve.push({ date, strategy, benchmark });
    }
    const monthly = groupReturns(curve, "month");
    const quarterly = groupReturns(curve, "quarter");
    const displayCurve = curve.filter(
      (_, index) => index % 5 === 0 || index === curve.length - 1,
    );
    const benchmarkReturn = curve.length
      ? curve[curve.length - 1].benchmark / 100 - 1
      : null;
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
      expectancy:
        successRate != null && averageWin != null && averageLoss != null
          ? successRate * averageWin + (1 - successRate) * averageLoss
          : null,
      maxDrawdown: curve.length ? drawdown(curve) : null,
      benchmarkReturn,
      averageBenchmarkReturn,
      averageExcessReturn: averageExcess,
      equityCurve: displayCurve,
      monthly,
      quarterly,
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
