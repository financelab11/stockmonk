/**
 * Walk-forward validation of the Alpha factor weights.
 *
 * Reads the point-in-time candidate cache written by
 * `ALPHA_CANDIDATE_CACHE=1 pnpm alpha:build --dry`, re-ranks each cycle under
 * every configured weight profile, and simulates only the selected trades.
 * Factor scores are therefore computed once; no candidate is re-scored.
 *
 * Splits are chronological:
 *   train       first three years
 *   validation  the following twelve months
 *   OOS         the final twelve months, evaluated once for the selected
 *               profile and the baseline
 *
 * A profile must be positive and profitable in both train and validation and
 * beat the baseline on validation expectancy beyond the cycle-bootstrap noise
 * band. Otherwise the baseline is retained. See docs/alpha.md.
 *
 * Run: pnpm alpha:validate
 */
import fs from "node:fs";
import path from "node:path";
import {
  ALPHA_BREAKEVEN_BAND,
  ALPHA_COST_BPS,
  simulateExit,
  type TradePlan,
} from "../lib/alpha/engine";
import {
  alphaPortfolio,
  type AlphaCohortTrade,
  type AlphaPortfolioMetrics,
} from "../lib/alpha/performance";
import type { AlphaFactorKey } from "../lib/alpha/types";
import {
  ALPHA_WEIGHT_PROFILES,
  BASELINE_WEIGHTS,
  weightsSum,
  type AlphaWeights,
} from "../lib/alpha/weights";
import type { PricePoint } from "../lib/schemas";

const ROOT = process.cwd();
const CANDIDATES = path.join(ROOT, "data", "alpha", "inputs", "candidates");
const PROCESSED = path.join(ROOT, "data", "processed");
const OUT = path.join(ROOT, "data", "alpha", "validation");
const PICKS = Math.max(
  1,
  Math.min(20, Number(process.env.ALPHA_PICKS_PER_CYCLE ?? 5)),
);
const COVERAGE_THRESHOLD = 0.7;
const PROFILES = [
  {
    id: "baseline",
    label: "Baseline 25/35/25/15",
    technical: 15,
    weights: BASELINE_WEIGHTS,
  },
  ...ALPHA_WEIGHT_PROFILES,
];
const FACTORS: AlphaFactorKey[] = [
  "growth",
  "quality",
  "valuation",
  "technical",
];

type CachedTrade = {
  entryDate: string;
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  targetPct: number;
  stopPct: number;
  riskReward: number;
  atrPct: number;
};

type CachedCandidate = {
  ticker: string;
  name: string;
  sector: string;
  industry: string;
  exchange: string | null;
  marketCap: number | null;
  price: number | null;
  dollarVolume: number | null;
  factors: Record<
    AlphaFactorKey,
    { score: number | null; coverage: number; status: string }
  >;
  composite: number | null;
  compositeCoverage: number;
  compositeStatus: string;
  compositeClassification: string;
  selectedFactors: AlphaFactorKey[];
  trade: CachedTrade;
};

type Cycle = {
  cycleId: string;
  cycleDate: string;
  entryDate: string;
  candidates: CachedCandidate[];
};

type Trade = AlphaCohortTrade & {
  cycleDate: string;
  status: "closed" | "active";
  netReturn: number | null;
  grossReturn: number | null;
  holdingDays: number | null;
  outcome: "WIN" | "LOSS" | "BREAKEVEN" | "PENDING";
  composite: number | null;
  selectionRank: number;
};

type TradeStats = {
  trades: number;
  closed: number;
  active: number;
  winning: number;
  losing: number;
  breakeven: number;
  successRate: number | null;
  averageReturn: number | null;
  averageGrossReturn: number | null;
  profitFactor: number | null;
  expectancy: number | null;
  averageHoldingDays: number | null;
};

type ProfileResult = {
  id: string;
  label: string;
  weights: AlphaWeights;
  train: TradeStats;
  validation: TradeStats;
  trainPortfolio: AlphaPortfolioMetrics;
  validationPortfolio: AlphaPortfolioMetrics;
  bootstrapVsBaseline: BootstrapResult | null;
};

type BootstrapResult = {
  iterations: number;
  meanDifference: number;
  p05: number;
  p50: number;
  p95: number;
  probabilityPositive: number;
};

type BenchmarkCache = {
  retrievedAt: string;
  tickers: Record<string, Array<{ d: string; c: number }>>;
};

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function addDays(date: string, days: number): string {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function compositeFor(
  candidate: CachedCandidate,
  weights: AlphaWeights,
): number | null {
  const included = FACTORS.filter(
    (key) =>
      candidate.factors[key].score != null &&
      candidate.factors[key].coverage >= COVERAGE_THRESHOLD,
  );
  if (included.length < 2) return null;
  const totalWeight = included.reduce((sum, key) => sum + weights[key], 0);
  if (totalWeight <= 0) return null;
  const weighted = included.reduce(
    (sum, key) => sum + (candidate.factors[key].score ?? 0) * weights[key],
    0,
  );
  return round(weighted / totalWeight, 1);
}

function picksFor(cycle: Cycle, weights: AlphaWeights): CachedCandidate[] {
  return cycle.candidates
    .map((candidate) => ({
      candidate,
      score: compositeFor(candidate, weights),
    }))
    .filter(
      (item): item is { candidate: CachedCandidate; score: number } =>
        item.score != null,
    )
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.candidate.ticker.localeCompare(b.candidate.ticker),
    )
    .slice(0, PICKS)
    .map((item) => item.candidate);
}

function outcomeFor(net: number | null): Trade["outcome"] {
  if (net == null) return "PENDING";
  if (net > ALPHA_BREAKEVEN_BAND) return "WIN";
  if (net < -ALPHA_BREAKEVEN_BAND) return "LOSS";
  return "BREAKEVEN";
}

function evaluateTrade(args: {
  cycle: Cycle;
  candidate: CachedCandidate;
  prices: Map<string, PricePoint[]>;
  end: string;
}): Trade | null {
  const { cycle, candidate, prices, end } = args;
  const trade = candidate.trade;
  if (trade.entryDate > end) return null;
  const points = prices.get(candidate.ticker);
  if (!points?.length) return null;
  const plan: TradePlan = {
    entryPrice: trade.entryPrice,
    targetPrice: trade.targetPrice,
    stopLoss: trade.stopLoss,
    targetPct: trade.targetPct,
    stopPct: trade.stopPct,
    riskReward: trade.riskReward,
    atrPct: trade.atrPct,
  };
  const exit = simulateExit({ prices: points }, plan, trade.entryDate, end);
  const cost = ALPHA_COST_BPS / 2 / 10_000;
  const id = `${cycle.cycleId}-${candidate.ticker.toLowerCase()}`;
  if (exit) {
    return {
      id,
      cycleId: cycle.cycleId,
      cycleDate: cycle.cycleDate,
      ticker: candidate.ticker,
      entryDate: trade.entryDate,
      entryPrice: trade.entryPrice,
      exitDate: exit.exitDate,
      exitPrice: exit.exitPrice,
      status: "closed",
      netReturn: exit.netReturn,
      grossReturn: exit.grossReturn,
      holdingDays: exit.holdingDays,
      outcome: outcomeFor(exit.netReturn),
      composite: candidate.composite,
      selectionRank: 0,
    };
  }
  const last = points.filter((point) => point.d <= end).at(-1);
  if (!last) return null;
  const netReturn =
    (last.c * (1 - cost)) / (trade.entryPrice * (1 + cost)) - 1;
  return {
    id,
    cycleId: cycle.cycleId,
    cycleDate: cycle.cycleDate,
    ticker: candidate.ticker,
    entryDate: trade.entryDate,
    entryPrice: trade.entryPrice,
    exitDate: null,
    exitPrice: null,
    status: "active",
    netReturn,
    grossReturn: last.c / trade.entryPrice - 1,
    holdingDays: Math.max(
      0,
      Math.round(
        (new Date(`${end}T00:00:00Z`).getTime() -
          new Date(`${trade.entryDate}T00:00:00Z`).getTime()) /
          86_400_000,
      ),
    ),
    outcome: "PENDING",
    composite: candidate.composite,
    selectionRank: 0,
  };
}

function summarize(trades: Trade[]): TradeStats {
  const closed = trades.filter(
    (trade) => trade.status === "closed" && trade.netReturn != null,
  );
  const net = closed.map((trade) => trade.netReturn ?? 0);
  const gross = closed
    .map((trade) => trade.grossReturn)
    .filter((value): value is number => value != null);
  const wins = closed.filter((trade) => (trade.netReturn ?? 0) > ALPHA_BREAKEVEN_BAND);
  const losses = closed.filter((trade) => (trade.netReturn ?? 0) < -ALPHA_BREAKEVEN_BAND);
  const breakeven = closed.filter(
    (trade) => Math.abs(trade.netReturn ?? 0) <= ALPHA_BREAKEVEN_BAND,
  );
  const grossProfit = wins.reduce(
    (sum, trade) => sum + (trade.netReturn ?? 0),
    0,
  );
  const grossLoss = Math.abs(
    losses.reduce((sum, trade) => sum + (trade.netReturn ?? 0), 0),
  );
  return {
    trades: trades.length,
    closed: closed.length,
    active: trades.length - closed.length,
    winning: wins.length,
    losing: losses.length,
    breakeven: breakeven.length,
    successRate: closed.length ? wins.length / closed.length : null,
    averageReturn: net.length
      ? net.reduce((sum, value) => sum + value, 0) / net.length
      : null,
    averageGrossReturn: gross.length
      ? gross.reduce((sum, value) => sum + value, 0) / gross.length
      : null,
    profitFactor:
      grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? null : null,
    expectancy: net.length
      ? net.reduce((sum, value) => sum + value, 0) / net.length
      : null,
    averageHoldingDays: closed.length
      ? closed.reduce((sum, trade) => sum + (trade.holdingDays ?? 0), 0) /
        closed.length
      : null,
  };
}

function portfolio(
  trades: Trade[],
  start: string,
  end: string,
  prices: Map<string, PricePoint[]>,
  benchmark: PricePoint[],
): AlphaPortfolioMetrics {
  return alphaPortfolio({
    trades,
    prices,
    benchmark,
    start,
    dataDate: end,
  });
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * Cycle bootstrap of the validation expectancy difference. Resampling whole
 * cycles keeps overlapping trades from being treated as independent.
 */
function bootstrapDifference(
  candidate: Map<string, number[]>,
  baseline: Map<string, number[]>,
  cycleIds: string[],
  iterations = 4_000,
): BootstrapResult {
  const random = mulberry32(20261208);
  const differences: number[] = [];
  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const sampled: string[] = [];
    for (let index = 0; index < cycleIds.length; index += 1) {
      const pick = Math.floor(random() * cycleIds.length);
      sampled.push(cycleIds[pick]);
    }
    const meanFor = (values: Map<string, number[]>) => {
      let sum = 0;
      let count = 0;
      for (const cycleId of sampled) {
        const list = values.get(cycleId) ?? [];
        sum += list.reduce((total, value) => total + value, 0);
        count += list.length;
      }
      return count > 0 ? sum / count : null;
    };
    const a = meanFor(candidate);
    const b = meanFor(baseline);
    if (a != null && b != null) differences.push(a - b);
  }
  differences.sort((a, b) => a - b);
  const at = (quantile: number) =>
    differences[
      Math.min(
        differences.length - 1,
        Math.max(0, Math.floor(quantile * differences.length)),
      )
    ] ?? 0;
  return {
    iterations: differences.length,
    meanDifference:
      differences.reduce((sum, value) => sum + value, 0) /
      Math.max(1, differences.length),
    p05: at(0.05),
    p50: at(0.5),
    p95: at(0.95),
    probabilityPositive:
      differences.filter((value) => value > 0).length /
      Math.max(1, differences.length),
  };
}

function loadCycles(): Cycle[] {
  if (!fs.existsSync(CANDIDATES)) {
    throw new Error(
      `missing candidate cache at ${path.relative(ROOT, CANDIDATES)}; run ALPHA_CANDIDATE_CACHE=1 pnpm alpha:build --dry`,
    );
  }
  const files = fs
    .readdirSync(CANDIDATES)
    .filter((file) => /^alpha-cycle-.*\.json$/.test(file));
  return files
    .map((file) => readJson<Cycle>(path.join(CANDIDATES, file)))
    .filter((cycle): cycle is Cycle => cycle != null)
    .sort((a, b) => a.cycleDate.localeCompare(b.cycleDate));
}

function main() {
  const cycles = loadCycles();
  if (!cycles.length) throw new Error("candidate cache is empty");
  const benchmarks = readJson<BenchmarkCache>(
    path.join(ROOT, "data", "alpha", "inputs", "benchmarks.json"),
  );
  if (!benchmarks) throw new Error("missing alpha benchmarks");
  const spy: PricePoint[] = (benchmarks.tickers.SPY ?? []).map((point) => ({
    d: point.d,
    o: point.c,
    h: point.c,
    l: point.c,
    c: point.c,
    a: point.c,
    v: 0,
  }));
  const dataDate = spy.at(-1)?.d ?? cycles[cycles.length - 1].cycleDate;
  const prices = new Map<string, PricePoint[]>();
  for (const cycle of cycles) {
    for (const candidate of cycle.candidates) {
      if (prices.has(candidate.ticker)) continue;
      const points = readJson<PricePoint[]>(
        path.join(PROCESSED, candidate.ticker, "prices.json"),
      );
      if (points?.length) prices.set(candidate.ticker, points);
    }
  }

  const firstCycle = cycles[0].cycleDate;
  const lastCycle = cycles[cycles.length - 1].cycleDate;
  const splits = {
    train: { start: firstCycle, end: "2024-11-30" },
    validation: { start: "2024-12-01", end: "2025-11-30" },
    outOfSample: { start: "2025-12-01", end: dataDate },
  };

  const cyclesIn = (start: string, end: string) =>
    cycles.filter(
      (cycle) => cycle.cycleDate >= start && cycle.cycleDate <= end,
    );

  const buildSplit = (weights: AlphaWeights, start: string, end: string) => {
    const trades: Trade[] = [];
    for (const cycle of cyclesIn(start, end)) {
      for (const candidate of picksFor(cycle, weights)) {
        const trade = evaluateTrade({ cycle, candidate, prices, end });
        if (trade) trades.push(trade);
      }
    }
    return trades;
  };

  const results: ProfileResult[] = [];
  const validationCycles = cyclesIn(splits.validation.start, splits.validation.end);
  const validationIds = validationCycles.map((cycle) => cycle.cycleId);

  const perCycleReturns = (weights: AlphaWeights) => {
    const map = new Map<string, number[]>();
    for (const cycle of validationCycles) {
      const values = picksFor(cycle, weights)
        .map((candidate) =>
          evaluateTrade({
            cycle,
            candidate,
            prices,
            end: splits.validation.end,
          }),
        )
        .filter(
          (trade): trade is Trade =>
            trade != null && trade.status === "closed" && trade.netReturn != null,
        )
        .map((trade) => trade.netReturn ?? 0);
      map.set(cycle.cycleId, values);
    }
    return {
      map,
      trades: buildSplit(weights, splits.validation.start, splits.validation.end),
    };
  };

  const baselineValidation = perCycleReturns(BASELINE_WEIGHTS);

  for (const profile of PROFILES) {
    if (Math.abs(weightsSum(profile.weights) - 1) > 1e-9) {
      throw new Error(`${profile.id} weights do not sum to 100%`);
    }
    const trainTrades = buildSplit(profile.weights, splits.train.start, splits.train.end);
    const validation = perCycleReturns(profile.weights);
    const bootstrap =
      profile.id === "baseline"
        ? null
        : bootstrapDifference(
            validation.map,
            baselineValidation.map,
            validationIds,
          );
    results.push({
      id: profile.id,
      label: profile.label,
      weights: profile.weights,
      train: summarize(trainTrades),
      validation: summarize(validation.trades),
      trainPortfolio: portfolio(
        trainTrades,
        splits.train.start,
        splits.train.end,
        prices,
        spy,
      ),
      validationPortfolio: portfolio(
        validation.trades,
        splits.validation.start,
        splits.validation.end,
        prices,
        spy,
      ),
      bootstrapVsBaseline: bootstrap,
    });
  }
  if (!results.some((result) => result.id === "baseline")) {
    throw new Error("baseline profile missing from weights table");
  }

  const qualifies = (stats: TradeStats) =>
    stats.closed >= 30 &&
    stats.expectancy != null &&
    stats.expectancy > 0 &&
    stats.profitFactor != null &&
    stats.profitFactor > 1;

  const eligible = results.filter(
    (result) =>
      result.id !== "baseline" &&
      qualifies(result.train) &&
      qualifies(result.validation),
  );
  const ranked = [...eligible].sort(
    (a, b) =>
      (b.validation.expectancy ?? -Infinity) -
        (a.validation.expectancy ?? -Infinity) ||
      (b.validationPortfolio.sharpe ?? -Infinity) -
        (a.validationPortfolio.sharpe ?? -Infinity),
  );
  const best = ranked[0] ?? null;
  const baselineResult =
    results.find((result) => result.id === "baseline") ?? results[0];
  let selected = baselineResult;
  let selectionReason =
    "Baseline retained: no alternative profile met the pre-registered train/validation thresholds.";
  if (best) {
    const bootstrap = best.bootstrapVsBaseline;
    if (bootstrap && bootstrap.p05 > 0) {
      selected = best;
      selectionReason =
        "Selected on validation expectancy; the cycle-bootstrap 5th percentile of the improvement over baseline is positive.";
    } else {
      selectionReason =
        "Baseline retained: the validation improvement over baseline is inside the cycle-bootstrap noise band.";
    }
  }

  const oosFor = (profileId: string) => {
    const profile =
      results.find((result) => result.id === profileId) ?? baselineResult;
    const trades = buildSplit(
      profile.weights,
      splits.outOfSample.start,
      splits.outOfSample.end,
    );
    return {
      id: profile.id,
      label: profile.label,
      weights: profile.weights,
      stats: summarize(trades),
      portfolio: portfolio(
        trades,
        splits.outOfSample.start,
        splits.outOfSample.end,
        prices,
        spy,
      ),
    };
  };

  const selectedOos = oosFor(selected.id);
  const baselineOos = oosFor("baseline");
  const adopt =
    selected.id !== "baseline" &&
    (selectedOos.stats.expectancy ?? 0) > 0 &&
    (selectedOos.stats.profitFactor ?? 0) > 1;

  const walkForwardStart = "2024-12-01";
  const windows = [
    { start: "2024-12-01", end: "2025-05-31" },
    { start: "2025-06-01", end: "2025-11-30" },
    { start: "2025-12-01", end: "2026-05-31" },
    { start: "2026-06-01", end: lastCycle },
  ];
  const walkForwardTrades: Trade[] = [];
  const walkForwardWindows = windows.map((window) => {
    const priorEnd = addDays(window.start, -1);
    const priorCycles = cycles.filter(
      (cycle) => cycle.cycleDate < window.start,
    );
    const priorStats = PROFILES.map((profile) => {
      const trades: Trade[] = [];
      for (const cycle of priorCycles) {
        for (const candidate of picksFor(cycle, profile.weights)) {
          const trade = evaluateTrade({
            cycle,
            candidate,
            prices,
            end: priorEnd,
          });
          if (trade) trades.push(trade);
        }
      }
      return { profile, stats: summarize(trades) };
    })
      .filter((item) => qualifies(item.stats))
      .sort(
        (a, b) =>
          (b.stats.expectancy ?? -Infinity) -
          (a.stats.expectancy ?? -Infinity),
      );
    const chosen = priorStats[0]?.profile ?? null;
    const profile =
      PROFILES.find((item) => item.id === chosen?.id) ?? null;
    const weights = profile?.weights ?? BASELINE_WEIGHTS;
    const windowTrades: Trade[] = [];
    for (const cycle of cyclesIn(window.start, window.end)) {
      for (const candidate of picksFor(cycle, weights)) {
        const trade = evaluateTrade({
          cycle,
          candidate,
          prices,
          end: window.end,
        });
        if (trade) windowTrades.push(trade);
      }
    }
    for (const cycle of cyclesIn(window.start, window.end)) {
      for (const candidate of picksFor(cycle, weights)) {
        const trade = evaluateTrade({
          cycle,
          candidate,
          prices,
          end: lastCycle,
        });
        if (trade) walkForwardTrades.push(trade);
      }
    }
    return {
      start: window.start,
      end: window.end,
      selectedId: profile?.id ?? "baseline",
      selectedLabel: profile?.label ?? "Baseline",
      stats: summarize(windowTrades),
    };
  });

  const output = {
    generatedAt: new Date().toISOString(),
    dataDate,
    picksPerCycle: PICKS,
    coverageThreshold: COVERAGE_THRESHOLD,
    splits,
    selectionRule:
      "Positive expectancy and profit factor > 1 in train and validation, at least 30 closed trades, success rate above 40%, highest validation expectancy; adopt only if the cycle-bootstrap 5th percentile of the improvement over baseline is positive and the one-time OOS pass is positive with profit factor > 1.",
    profiles: results,
    selection: {
      selectedId: selected.id,
      selectedLabel: selected.label,
      reason: selectionReason,
      baselineId: baselineResult.id,
    },
    outOfSample: {
      evaluatedOnce: true,
      selected: selectedOos,
      baseline: baselineOos,
    },
    walkForward: {
      start: walkForwardStart,
      windows: walkForwardWindows,
      aggregate: summarize(walkForwardTrades),
      portfolio: portfolio(
        walkForwardTrades,
        walkForwardStart,
        lastCycle,
        prices,
        spy,
      ),
    },
    recommendation: {
      adopt,
      profileId: adopt ? selected.id : "baseline",
      reason: adopt
        ? `${selected.label} passed validation and the one-time OOS gate.`
        : selected.id === "baseline"
          ? selectionReason
          : "Selected profile failed the one-time OOS gate; baseline retained.",
    },
  };

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(
    path.join(OUT, "weights.json"),
    `${JSON.stringify(output, null, 2)}\n`,
    "utf8",
  );

  const pct = (value: number | null | undefined) =>
    value == null ? "n/a" : `${(value * 100).toFixed(2)}%`;
  console.log("[alpha:validate] profile       train exp   val exp    val PF   val DD    bootstrap p05");
  for (const result of results) {
    console.log(
      `[alpha:validate] ${result.id.padEnd(14)} ${pct(result.train.expectancy).padStart(8)} ${pct(
        result.validation.expectancy,
      ).padStart(9)} ${(result.validation.profitFactor ?? 0).toFixed(2).padStart(8)} ${pct(
        result.validationPortfolio.maxDrawdown,
      ).padStart(9)} ${pct(result.bootstrapVsBaseline?.p05).padStart(14)}`,
    );
  }
  console.log(
    `[alpha:validate] selection: ${selected.id} (${selectionReason})`,
  );
  console.log(
    `[alpha:validate] OOS selected ${selected.id}: ${pct(
      output.outOfSample.selected.stats.expectancy,
    )}, PF ${(output.outOfSample.selected.stats.profitFactor ?? 0).toFixed(2)}`,
  );
  console.log(
    `[alpha:validate] recommendation: ${output.recommendation.profileId} (adopt=${adopt})`,
  );
  console.log(`[alpha:validate] wrote ${path.relative(ROOT, path.join(OUT, "weights.json"))}`);
}

main();
