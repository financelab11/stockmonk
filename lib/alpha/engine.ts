import { createHash } from "node:crypto";
import type {
  Consensus,
  FinancialRow,
  PricePoint,
  RangePricePoint,
  SegmentMix,
  TickerData,
} from "@/lib/schemas";
import {
  buildMultipleHistoryFromStatements,
  computeMetrics,
} from "@/lib/metrics";
import { scoreCompany } from "@/lib/scoring-v2";
import { buildPeerContext, type PeerInput } from "@/lib/scoring-v2/peer";
import type { V2ScoreRecord } from "@/lib/scoring-v2/types";
import type {
  AlphaEvidence,
  AlphaFactorKey,
  AlphaFactorSnapshot,
  AlphaFinancialRow,
  AlphaRecommendation,
  AlphaRecommendationSummary,
  AlphaTrack,
} from "./types";

export const ALPHA_METHODOLOGY_VERSION = "stockmonk-4factor-2.1.0";
export const ALPHA_BACKTEST_VERSION = "alpha-backtest-v1.0.0";
export const ALPHA_REPORT_VERSION = "alpha-report-v1.0.0";
export const ALPHA_MAX_HOLDING_DAYS = 60;
export const ALPHA_COST_BPS = 20;
export const ALPHA_BREAKEVEN_BAND = 0.005;
export const ALPHA_MIN_PRICE = 5;
export const ALPHA_MIN_DOLLAR_VOLUME = 5_000_000;
export const ALPHA_MIN_MARKET_CAP = 250_000_000;
export const ALPHA_MIN_HISTORY_SESSIONS = 200;
/**
 * Version prefix for the corrected point-in-time archive. Existing published
 * report IDs stay immutable, so corrected records are inserted alongside them
 * rather than overwriting the original archive.
 */
export const ALPHA_ARCHIVE_TAG = "pit";
export const ALPHA_CYCLE_PREFIX = `alpha-cycle-${ALPHA_ARCHIVE_TAG}`;
export const ALPHA_RECOMMENDATION_PREFIX = `alpha-${ALPHA_ARCHIVE_TAG}`;

export function alphaRecommendationId(
  cycleDate: string,
  ticker: string,
): string {
  return `${ALPHA_RECOMMENDATION_PREFIX}-${cycleDate.replace(
    /-/g,
    "",
  )}-${ticker.toLowerCase()}`;
}

export type SplitEvent = {
  date: string;
  ratio: number;
  description: string;
};

export type AlphaCompany = {
  ticker: string;
  data: TickerData;
  prices: PricePoint[];
  consensus: Consensus | null;
  segments: SegmentMix | null;
  splits: SplitEvent[];
  filings: AlphaFilingRef[];
  financialAvailability: Record<string, string>;
  historical: true;
};

export type AlphaFilingRef = {
  form: string;
  filed: string;
  accession: string;
  primaryDocument: string;
  url: string;
};

export type PointInTimeSnapshot = {
  ticker: string;
  sector: string;
  industry: string;
  data: TickerData;
  consensus: Consensus | null;
  pricePoints: PricePoint[];
  latestPoint: PricePoint;
  shares: number;
  annual: FinancialRow[];
  quarterly: FinancialRow[];
  record: V2ScoreRecord;
  peer: AlphaRecommendation["peer"];
  financialAsOf: string | null;
};

type SnapshotBase = {
  ticker: string;
  sector: string;
  industry: string;
  data: TickerData;
  consensus: Consensus | null;
  pricePoints: PricePoint[];
  latestPoint: PricePoint;
  shares: number;
  annual: FinancialRow[];
  quarterly: FinancialRow[];
  financialAsOf: string | null;
};

function finite(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value);
}

function availableDate(
  company: AlphaCompany,
  row: { reportDate: string; publishDate?: string | null },
): string {
  return (
    company.financialAvailability[row.reportDate] ??
    row.publishDate ??
    row.reportDate
  );
}

function latestBy<T>(values: T[], key: (value: T) => string | null): T | null {
  return [...values]
    .filter((value) => {
      const date = key(value);
      return date != null && date.length >= 10;
    })
    .sort((a, b) => (key(a) ?? "").localeCompare(key(b) ?? ""))
    .at(-1) ?? null;
}

export function sharesAtDate(company: AlphaCompany, asOf: string): number {
  const reported = company.data.quarterly
    .filter(
      (row) =>
        !row.ttm &&
        availableDate(company, row) <= asOf &&
        finite(row.netIncome) &&
        finite(row.epsDiluted) &&
        row.epsDiluted !== 0,
    )
    .sort((a, b) => availableDate(company, a).localeCompare(availableDate(company, b)))
    .at(-1);
  const annual = company.data.annual
    .filter(
      (row) =>
        !row.ttm &&
        availableDate(company, row) <= asOf &&
        finite(row.netIncome) &&
        finite(row.epsDiluted) &&
        row.epsDiluted !== 0,
    )
    .sort((a, b) => availableDate(company, a).localeCompare(availableDate(company, b)))
    .at(-1);
  const shareRow = reported ?? annual;
  const reportDate = shareRow ? availableDate(company, shareRow) : null;
  const implied =
    shareRow && finite(shareRow.netIncome) && finite(shareRow.epsDiluted)
      ? shareRow.netIncome / shareRow.epsDiluted
      : null;
  const factor = reportDate
    ? company.splits
        .filter((split) => split.date > reportDate)
        .reduce((product, split) => product * split.ratio, 1)
    : 1;
  const adjusted = implied != null ? implied * factor : null;
  if (
    adjusted != null &&
    adjusted >= 100_000 &&
    adjusted <= 50_000_000_000
  ) {
    return adjusted;
  }
  // Do not fall back to current shares outstanding: that would inject a
  // current capital structure into a historical point-in-time snapshot.
  return 0;
}

export function reconstructedConsensus(
  company: AlphaCompany,
  asOf: string,
  quarterly: FinancialRow[],
): Consensus | null {
  if (!company.consensus?.history.length) return null;
  const reported = quarterly.filter(
    (row) => availableDate(company, row) <= asOf,
  );
  const history = company.consensus.history
    .filter((row) => row.endDate != null)
    .map((row) => {
      const match = reported
        .filter(
          (candidate) =>
            Math.abs(
              new Date(candidate.reportDate).getTime() -
                new Date(row.endDate!).getTime(),
            ) <=
            10 * 86_400_000,
        )
        .sort(
          (a, b) =>
            Math.abs(
              new Date(a.reportDate).getTime() -
                new Date(row.endDate!).getTime(),
            ) -
            Math.abs(
              new Date(b.reportDate).getTime() -
                new Date(row.endDate!).getTime(),
            ),
        )[0];
      return match ? { ...row, endDate: match.reportDate } : null;
    })
    .filter((row): row is NonNullable<typeof row> => row != null)
    .sort((a, b) => (a.endDate ?? "").localeCompare(b.endDate ?? ""));
  if (!history.length) return null;
  return {
    ticker: company.ticker,
    provider: "Yahoo Finance earnings history (point-in-time reconstruction)",
    asOf,
    sourceUrl: `https://finance.yahoo.com/quote/${encodeURIComponent(
      company.ticker,
    )}/analysis`,
    targetMean: null,
    targetHigh: null,
    targetLow: null,
    recommendationKey: null,
    analystCount: null,
    distribution: null,
    estimates: [],
    history: history.slice(-4),
    currentQuarter: null,
    revisions: null,
  };
}

export function buildSnapshotBase(
  company: AlphaCompany,
  asOf: string,
): SnapshotBase | null {
  const annual = company.data.annual
    .filter((row) => !row.ttm && availableDate(company, row) <= asOf)
    .map((row) => ({
      ...row,
      publishDate: availableDate(company, row),
    }))
    .sort((a, b) => a.fyear - b.fyear);
  const quarterly = company.data.quarterly
    .filter((row) => !row.ttm && availableDate(company, row) <= asOf)
    .map((row) => ({
      ...row,
      publishDate: availableDate(company, row),
    }))
    .sort((a, b) => a.reportDate.localeCompare(b.reportDate));
  if (!annual.length && !quarterly.length) return null;
  const pricePoints = company.prices.filter((point) => point.d <= asOf);
  if (pricePoints.length < ALPHA_MIN_HISTORY_SESSIONS) return null;
  const latestPoint = pricePoints[pricePoints.length - 1];
  const previousPoint = pricePoints[pricePoints.length - 2] ?? null;
  const shares = sharesAtDate(company, asOf);
  if (!finite(shares) || shares <= 0) return null;
  const withMarketCap: PricePoint[] = pricePoints.map((point, index) => ({
    ...point,
    // Alpha is a price-return simulation: use the split-adjusted close for
    // every derived price and market-cap calculation. Dividends are excluded.
    a: point.c,
    mc:
      index === pricePoints.length - 1
        ? point.c * shares
        : point.mc,
  }));
  const computed = computeMetrics(quarterly, annual, withMarketCap);
  const marketCap = computed.snapshot.marketCap;
  const multipleHistory = buildMultipleHistoryFromStatements(
    withMarketCap,
    quarterly,
    marketCap,
    5,
  );
  const data: TickerData = {
    ...company.data,
    latestPrice: {
      ...computed.snapshot,
      close: latestPoint.c,
      prevClose: previousPoint?.c ?? null,
      changePct:
        previousPoint && previousPoint.c > 0
          ? latestPoint.c / previousPoint.c - 1
          : null,
      sharesOutstanding: shares,
      marketCap,
    },
    ttm: computed.ttm,
    quarterly,
    annual,
    metrics: computed.metrics,
    multipleHistory,
    factorChips: [],
    updatedAt: `${asOf}T00:00:00.000Z`,
  };
  const financialRow = latestBy([...annual, ...quarterly], (row) =>
    availableDate(company, row),
  );
  return {
    ticker: company.ticker,
    sector: company.data.sector,
    industry: company.data.industry,
    data,
    consensus: reconstructedConsensus(company, asOf, quarterly),
    pricePoints: withMarketCap,
    latestPoint: withMarketCap[withMarketCap.length - 1],
    shares,
    annual,
    quarterly,
    financialAsOf: financialRow ? availableDate(company, financialRow) : null,
  };
}

/** Daily range points for the existing indicators; no chart downsampling. */
function dailyRange(points: PricePoint[]): RangePricePoint[] {
  return points.map((point) => ({
    t: Math.floor(new Date(`${point.d}T00:00:00Z`).getTime() / 1000),
    o: point.o,
    h: point.h,
    l: point.l,
    c: point.c,
    v: point.v,
  }));
}

export function buildPointInTimeUniverse(
  companies: AlphaCompany[],
  asOf: string,
  benchmark: PricePoint[],
  sectorPrices: Map<string, PricePoint[]>,
  sectorFor: (ticker: string) => string,
  weights?: Record<AlphaFactorKey, number>,
): PointInTimeSnapshot[] {
  const bases = companies
    .map((company) => ({ company, base: buildSnapshotBase(company, asOf) }))
    .filter(
      (entry): entry is { company: AlphaCompany; base: SnapshotBase } =>
        entry.base != null,
    );
  if (!bases.length) return [];
  const benchmarkSlice = dailyRange(
    benchmark.filter((point) => point.d <= asOf),
  );
  const peerInputs: PeerInput[] = bases.map(({ base }) => ({
    ticker: base.ticker,
    data: base.data,
    consensus: base.consensus,
  }));
  const peerByTicker = new Map(peerInputs.map((peer) => [peer.ticker, peer]));
  const sectorCache = new Map<string, RangePricePoint[]>();
  return bases.flatMap(({ company, base }) => {
    const subject = peerByTicker.get(base.ticker);
    if (!subject) return [];
    const etf = sectorFor(base.ticker);
    let sectorMax = sectorCache.get(etf);
    if (!sectorMax) {
      const slice = sectorPrices.get(etf) ?? [];
      sectorMax = dailyRange(
        slice.filter((point) => point.d <= asOf),
      );
      sectorCache.set(etf, sectorMax);
    }
    const peerContext = buildPeerContext(subject, peerInputs);
    const daily = dailyRange(base.pricePoints);
    const record = scoreCompany({
      data: base.data,
      consensus: base.consensus,
      segments: company.segments,
      prices: daily.slice(-252),
      pricesMax: daily,
      benchmark: benchmarkSlice,
      sectorBenchmark: sectorMax.length ? sectorMax : benchmarkSlice,
      peerContext,
      peerInputs,
      groupName: base.data.sector,
      exchange: base.data.market ?? null,
      historical: true,
      weights,
    });
    return [
      {
        ticker: base.ticker,
        sector: base.sector,
        industry: base.industry,
        data: base.data,
        consensus: base.consensus,
        pricePoints: base.pricePoints,
        latestPoint: base.latestPoint,
        shares: base.shares,
        annual: base.annual,
        quarterly: base.quarterly,
        record,
        peer: {
          tickers: peerContext.tickers,
          basis: peerContext.basis,
          median: {
            revenueGrowth: peerContext.median.revenueGrowth,
            operatingMargin: peerContext.median.operatingMargin,
            grossMargin: peerContext.median.grossMargin,
            roic: peerContext.median.roic,
            pe: peerContext.median.pe,
            evEbitda: peerContext.median.evEbitda,
            marketCap: peerContext.median.marketCap,
          },
          percentile: {
            revenueGrowth: peerContext.percentile.revenueGrowth,
            operatingMargin: peerContext.percentile.operatingMargin,
            grossMargin: peerContext.percentile.grossMargin,
            roic: peerContext.percentile.roic,
            pe: peerContext.percentile.pe,
            evEbitda: peerContext.percentile.evEbitda,
            marketCap: peerContext.percentile.marketCap,
          },
        },
        financialAsOf: base.financialAsOf,
      },
    ];
  });
}

export function factorSnapshots(record: V2ScoreRecord): AlphaFactorSnapshot[] {
  const included = new Set(record.composite.factors);
  return (Object.keys(record.scores) as AlphaFactorKey[]).map((key) => {
    const component = record.scores[key];
    return {
      key,
      label: component.label,
      weight: component.weight,
      score: component.score,
      coverage: component.coverage,
      status: component.status,
      included: included.has(key),
      summary: component.summary,
      evidence: component.evidence.map(
        (item): AlphaEvidence => ({
          id: item.id,
          label: item.label,
          value: item.value,
          unit: item.unit,
          period: item.period,
          source: item.source,
          formula: item.formula,
          maxPoints: item.maxPoints,
          points: item.points,
          available: item.available,
          reason: item.reason,
        }),
      ),
    };
  });
}

export function passesEligibility(record: V2ScoreRecord): boolean {
  if (record.composite.status !== "complete" || record.composite.score == null) {
    return false;
  }
  const included = new Set(record.composite.factors);
  if (
    !included.has("quality") ||
    !included.has("valuation") ||
    !included.has("technical")
  ) {
    return false;
  }
  if (included.size < 3) return false;
  if (!finite(record.marketCap) || record.marketCap < ALPHA_MIN_MARKET_CAP) {
    return false;
  }
  if (!finite(record.price) || record.price < ALPHA_MIN_PRICE) return false;
  return true;
}

export function dollarVolumeAt(snapshot: PointInTimeSnapshot): number | null {
  const points = snapshot.pricePoints.slice(-20);
  if (points.length < 20) return null;
  const total = points.reduce(
    (sum, point) => sum + point.c * point.v,
    0,
  );
  return total / points.length;
}

export type TradePlan = {
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  targetPct: number;
  stopPct: number;
  riskReward: number;
  atrPct: number;
};

export function buildTradePlan(
  snapshot: PointInTimeSnapshot,
  entryPriceOverride?: number,
): TradePlan {
  const points = snapshot.pricePoints.slice(-15);
  const ranges = points.slice(1).map((point) => point.h - point.l);
  const trueRanges = points.slice(1).map((point, index) => {
    const previous = points[index];
    return Math.max(
      point.h - point.l,
      Math.abs(point.h - previous.c),
      Math.abs(point.l - previous.c),
    );
  });
  const atr =
    trueRanges.length > 0
      ? trueRanges.reduce((sum, value) => sum + value, 0) / trueRanges.length
      : ranges.length
        ? ranges.reduce((sum, value) => sum + value, 0) / ranges.length
        : null;
  const latest = snapshot.latestPoint ??
    snapshot.pricePoints[snapshot.pricePoints.length - 1];
  const entryPrice = entryPriceOverride ?? latest.c;
  const atrPct =
    atr != null && entryPrice > 0 ? Math.min(0.2, atr / entryPrice) : 0.02;
  const targetPct = Math.max(0.08, Math.min(0.2, 2.5 * atrPct));
  const stopPct = Math.max(0.04, Math.min(0.12, 1.25 * atrPct));
  const targetPrice = Math.round(entryPrice * (1 + targetPct) * 100) / 100;
  const stopLoss = Math.round(entryPrice * (1 - stopPct) * 100) / 100;
  return {
    entryPrice,
    targetPrice,
    stopLoss,
    targetPct,
    stopPct,
    riskReward:
      targetPrice > entryPrice && entryPrice > stopLoss
        ? (targetPrice - entryPrice) / (entryPrice - stopLoss)
        : 0,
    atrPct,
  };
}

export type SimulatedExit = {
  exitDate: string;
  exitPrice: number;
  exitReason: "target" | "stop" | "max-holding" | "data-end";
  holdingDays: number;
  grossReturn: number;
  netReturn: number;
  annualizedReturn: number | null;
};

export function simulateExit(
  company: Pick<AlphaCompany, "prices">,
  plan: TradePlan,
  entryDate: string,
  dataDate: string,
): SimulatedExit | null {
  const deadline = new Date(
    new Date(`${entryDate}T00:00:00Z`).getTime() +
      ALPHA_MAX_HOLDING_DAYS * 86_400_000,
  )
    .toISOString()
    .slice(0, 10);
  const forward = company.prices.filter(
    (point) => point.d >= entryDate && point.d <= deadline,
  );
  if (!forward.length) return null;
  const cost = ALPHA_COST_BPS / 2 / 10_000;
  const finish = (
    exitDate: string,
    exitPrice: number,
    exitReason: SimulatedExit["exitReason"],
  ): SimulatedExit => {
    const holdingDays = Math.max(
      1,
      Math.round(
        (new Date(`${exitDate}T00:00:00Z`).getTime() -
          new Date(`${entryDate}T00:00:00Z`).getTime()) /
          86_400_000,
      ),
    );
    const grossReturn = exitPrice / plan.entryPrice - 1;
    const netReturn =
      (exitPrice * (1 - cost)) / (plan.entryPrice * (1 + cost)) - 1;
    return {
      exitDate,
      exitPrice,
      exitReason,
      holdingDays,
      grossReturn,
      netReturn,
      annualizedReturn:
        holdingDays >= 7 && 1 + netReturn > 0
          ? (1 + netReturn) ** (365 / holdingDays) - 1
          : null,
    };
  };
  for (const point of forward) {
    if (point.o <= plan.stopLoss) {
      return finish(point.d, point.o, "stop");
    }
    if (point.o >= plan.targetPrice) {
      return finish(point.d, point.o, "target");
    }
    const hitStop = point.l <= plan.stopLoss;
    const hitTarget = point.h >= plan.targetPrice;
    if (hitStop && hitTarget) {
      // Conservative same-candle assumption: the stop is assumed first.
      return finish(point.d, plan.stopLoss, "stop");
    }
    if (hitStop) return finish(point.d, plan.stopLoss, "stop");
    if (hitTarget) return finish(point.d, plan.targetPrice, "target");
  }
  const last = forward[forward.length - 1];
  if (last.d >= deadline) {
    return finish(last.d, last.c, "max-holding");
  }
  // The global market dataset ends before the holding window closes. That is
  // an open position, not a delisting: keep it active and mark it to market.
  if (last.d >= dataDate) return null;
  return finish(last.d, last.c, "data-end");
}

export function outcomeFromNet(netReturn: number | null): "WIN" | "LOSS" | "BREAKEVEN" | "PENDING" {
  if (netReturn == null) return "PENDING";
  if (netReturn > ALPHA_BREAKEVEN_BAND) return "WIN";
  if (netReturn < -ALPHA_BREAKEVEN_BAND) return "LOSS";
  return "BREAKEVEN";
}

/**
 * Simulates the executable trade for one candidate: next-session open entry,
 * ATR target/stop, 60-day maximum hold, 10 bps per side.
 */
export function buildCandidateTrade(args: {
  cycleDate: string;
  dataDate: string;
  snapshot: PointInTimeSnapshot;
  company: AlphaCompany;
}) {
  const { cycleDate, dataDate, snapshot, company } = args;
  const entryPoint =
    company.prices.find((point) => point.d > cycleDate) ?? null;
  const entryDate = entryPoint?.d ?? cycleDate;
  const entryPrice = entryPoint?.o ?? snapshot.latestPoint.c;
  const plan = buildTradePlan(snapshot, entryPrice);
  const exit = simulateExit(company, plan, entryDate, dataDate);
  const active = exit == null;
  const lastPrice =
    company.prices.filter((point) => point.d <= dataDate).at(-1)?.c ??
    plan.entryPrice;
  const markNet =
    (lastPrice * (1 - ALPHA_COST_BPS / 2 / 10_000)) /
      (plan.entryPrice * (1 + ALPHA_COST_BPS / 2 / 10_000)) -
    1;
  const netReturn = active ? markNet : exit.netReturn;
  const grossReturn = active ? lastPrice / plan.entryPrice - 1 : exit.grossReturn;
  const holdingDays = active
    ? Math.max(
        0,
        Math.round(
          (new Date(`${dataDate}T00:00:00Z`).getTime() -
            new Date(`${entryDate}T00:00:00Z`).getTime()) /
            86_400_000,
        ),
      )
    : exit.holdingDays;
  const cumulativeSplitFactor = company.splits
    .filter((split) => split.date > cycleDate)
    .reduce((product, split) => product * split.ratio, 1);
  return {
    entryDate,
    entryPrice,
    plan,
    exit,
    active,
    netReturn,
    grossReturn,
    holdingDays,
    cumulativeSplitFactor,
    outcome: active ? ("PENDING" as const) : outcomeFromNet(netReturn),
  };
}

export function buildRecommendation(args: {
  cycleId: string;
  cycleDate: string;
  dataDate: string;
  track: AlphaTrack;
  snapshot: PointInTimeSnapshot;
  company: AlphaCompany;
  rank: number;
  eligibleCount: number;
  createdAt: string;
  weightProfile: string;
  weights: Record<AlphaFactorKey, number>;
}): AlphaRecommendation {
  const {
    cycleId,
    cycleDate,
    dataDate,
    track,
    snapshot,
    company,
    rank,
    eligibleCount,
    createdAt,
    weightProfile,
    weights,
  } = args;
  const {
    entryDate,
    plan,
    exit,
    active,
    netReturn,
    grossReturn,
    holdingDays,
    cumulativeSplitFactor,
  } = buildCandidateTrade({ cycleDate, dataDate, snapshot, company });
  const factors = factorSnapshots(snapshot.record);
  const included = new Set(snapshot.record.composite.factors);
  const recommendationId = alphaRecommendationId(
    cycleDate,
    snapshot.ticker,
  );
  const summary: AlphaRecommendationSummary = {
    id: recommendationId,
    cycleId,
    ticker: snapshot.ticker,
    name: snapshot.data.name,
    sector: snapshot.sector,
    industry: snapshot.industry,
    exchange: snapshot.data.market ?? null,
    track,
    status: active ? "active" : "closed",
    recommendationDate: cycleDate,
    entryDate,
    entryPrice: plan.entryPrice,
    targetPrice: plan.targetPrice,
    stopLoss: plan.stopLoss,
    rawEntryPrice: plan.entryPrice * cumulativeSplitFactor,
    rawTargetPrice: plan.targetPrice * cumulativeSplitFactor,
    rawStopLoss: plan.stopLoss * cumulativeSplitFactor,
    rawExitPrice: exit?.exitPrice != null ? exit.exitPrice * cumulativeSplitFactor : null,
    cumulativeSplitFactor,
    maxHoldingDays: ALPHA_MAX_HOLDING_DAYS,
    exitDate: exit?.exitDate ?? null,
    exitPrice: exit?.exitPrice ?? null,
    exitReason: exit?.exitReason ?? null,
    holdingDays,
    grossReturn,
    netReturn,
    annualizedReturn: exit?.annualizedReturn ?? null,
    outcome: active ? "PENDING" : outcomeFromNet(netReturn),
    riskReward: plan.riskReward,
    targetPct: plan.targetPct,
    stopPct: plan.stopPct,
    atrPct: plan.atrPct,
    composite: snapshot.record.composite.score,
    compositeCoverage: snapshot.record.composite.coverage,
    compositeStatus: snapshot.record.composite.status,
    compositeClassification: snapshot.record.composite.classification,
    weightProfile,
    weights,
    factors: Object.fromEntries(
      (Object.keys(snapshot.record.scores) as AlphaFactorKey[]).map((key) => [
        key,
        {
          score: snapshot.record.scores[key].score,
          coverage: snapshot.record.scores[key].coverage,
          included: included.has(key),
          status: snapshot.record.scores[key].status,
        },
      ]),
    ) as AlphaRecommendationSummary["factors"],
    marketCap: snapshot.record.marketCap,
    dollarVolume: dollarVolumeAt(snapshot),
    selectionRank: rank,
    eligibleCount,
    reportPath: `/alpha/reports/${snapshot.ticker}/${recommendationId}`,
    archiveLabel:
      track === "paper"
        ? "PAPER RECOMMENDATION"
        : "RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY PUBLISHED",
    snapshotHash: "",
    createdAt,
    updatedAt: createdAt,
  };
  const contentForHash = {
    ...summary,
    factorSnapshots: factors,
    peer: snapshot.peer,
    filters: {
      price: summary.entryPrice,
      marketCap: summary.marketCap,
      dollarVolume: summary.dollarVolume,
      historySessions: snapshot.pricePoints.length,
    },
    dataAsOf: cycleDate,
    financialDataAsOf: snapshot.financialAsOf,
    methodologyVersion: ALPHA_METHODOLOGY_VERSION,
    backtestVersion: ALPHA_BACKTEST_VERSION,
  };
  const hash = createHash(
    "sha256",
  ).update(JSON.stringify({
      ticker: summary.ticker,
      cycleDate,
      entryPrice: summary.entryPrice,
      targetPrice: summary.targetPrice,
      stopLoss: summary.stopLoss,
      factors: summary.factors,
      composite: summary.composite,
      methodologyVersion: ALPHA_METHODOLOGY_VERSION,
      backtestVersion: ALPHA_BACKTEST_VERSION,
    }),
  ).digest("hex");
  return {
    ...contentForHash,
    snapshotHash: hash,
  };
}



export function financialRowsAsOf(
  annual: FinancialRow[],
): AlphaFinancialRow[] {
  return annual.slice(-5).map((row) => ({
    label: `FY${String(row.fyear).slice(-2)}`,
    periodEnd: row.reportDate,
    published: row.publishDate ?? null,
    revenue: row.revenue,
    ebitda: row.ebitda,
    netIncome: row.netIncome,
    epsDiluted: row.epsDiluted,
    roe: row.roe,
    roic: row.roic,
    debtToEquity:
      finite(row.totalDebt) && finite(row.totalEquity) && row.totalEquity !== 0
        ? row.totalDebt / row.totalEquity
        : null,
    freeCashFlow: row.freeCashFlow,
  }));
}

export function latestFilingsAsOf(
  filings: AlphaFilingRef[],
  asOf: string,
  forms: string[],
): AlphaFilingRef | null {
  return (
    filings
      .filter(
        (filing) =>
          filing.filed <= asOf && forms.includes(filing.form.toUpperCase()),
      )
      .sort((a, b) => b.filed.localeCompare(a.filed))[0] ?? null
  );
}
