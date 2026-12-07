/**
 * Builds the StockMonk Alpha recommendation archive.
 *
 * The engine reuses the existing 4-factor `scoreCompany` implementation with
 * point-in-time financial statements and price history. It does not define a
 * new score, factor or weight. Every recommendation stores the original
 * snapshot; reports are write-once.
 *
 * Run:
 *   pnpm alpha:build
 *   pnpm alpha:build --dry
 *   ALPHA_PICKS_PER_CYCLE=8 pnpm alpha:build
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { getCoverageGroup } from "../config/coverage";
import { sectorEtf } from "../config/sector-etfs";
import { RESEARCH_TICKERS } from "../config/universe";
import {
  ALPHA_BACKTEST_VERSION,
  ALPHA_CYCLE_PREFIX,
  ALPHA_METHODOLOGY_VERSION,
  buildCandidateTrade,
  buildPointInTimeUniverse,
  buildRecommendation,
  dollarVolumeAt,
  outcomeFromNet,
  passesEligibility,
  simulateExit,
  type AlphaCompany,
  type AlphaFilingRef,
  type SplitEvent,
} from "../lib/alpha/engine";
import { buildPerformance } from "../lib/alpha/performance";
import { buildAlphaReport } from "../lib/alpha/report";
import { resolveWeights } from "../lib/alpha/weights";
import type {
  AlphaCycle,
  AlphaFactorKey,
  AlphaIndex,
  AlphaManifest,
  AlphaPerformanceRange,
  AlphaRecommendation,
  AlphaRecommendationSummary,
  AlphaTrack,
} from "../lib/alpha/types";
import {
  consensusSchema,
  segmentMixSchema,
  tickerDataSchema,
  type FinancialRow,
  type PricePoint,
} from "../lib/schemas";

const ROOT = process.cwd();
const PROCESSED = path.join(ROOT, "data", "processed");
const SEGMENTS = path.join(ROOT, "data", "segments");
const CONSENSUS = path.join(ROOT, "data", "consensus");
const SEC = path.join(ROOT, "data", "raw", "sec");
const ALPHA = path.join(ROOT, "data", "alpha");
const INPUTS = path.join(ALPHA, "inputs");
const RECOMMENDATIONS = path.join(ALPHA, "recommendations");
const REPORTS = path.join(ALPHA, "reports");
const AUDIT = path.join(ALPHA, "audit-log.json");
const CANDIDATES = path.join(INPUTS, "candidates");
const CANDIDATE_CACHE = process.env.ALPHA_CANDIDATE_CACHE === "1";
const DRY = process.argv.includes("--dry");
const PICKS = Math.max(
  1,
  Math.min(20, Number(process.env.ALPHA_PICKS_PER_CYCLE ?? 5)),
);
const CYCLE_LIMIT = Number(process.env.ALPHA_CYCLES_LIMIT ?? 0);
const START_DATE = "2021-12-06";
const FORTNIGHT_DAYS = 14;

type BenchmarkCache = {
  retrievedAt: string;
  tickers: Record<string, Array<{ d: string; c: number }>>;
};

type SplitCache = {
  retrievedAt: string;
  tickers: Record<string, SplitEvent[]>;
};

type FilingCache = {
  retrievedAt: string;
  tickers: Record<string, AlphaFilingRef[]>;
};

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function writeJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function writeGzip(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, gzipSync(JSON.stringify(value)));
}

function addDays(date: string, days: number): string {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

function benchmarkPoints(ticker: string, cache: BenchmarkCache): PricePoint[] {
  return (cache.tickers[ticker] ?? []).map((point) => ({
    d: point.d,
    o: point.c,
    h: point.c,
    l: point.c,
    c: point.c,
    a: point.c,
    v: 0,
  }));
}

function filingUrl(
  cik: string,
  accession: string,
  primaryDocument: string,
): string {
  return `https://www.sec.gov/Archives/edgar/data/${Number(
    cik,
  )}/${accession.replace(/-/g, "")}/${primaryDocument}`;
}

function loadFilings(companies: AlphaCompany[], retrievedAt: string) {
  const cacheFile = path.join(INPUTS, "filings.json");
  const existing = readJson<FilingCache>(cacheFile);
  if (existing && !process.env.ALPHA_REFRESH_FILINGS) return existing;
  const cache: FilingCache = { retrievedAt, tickers: {} };
  for (const company of companies) {
    const cik = (company.data.cik ?? "").padStart(10, "0");
    if (!cik || cik === "0000000000") continue;
    const submissions = readJson<{
      filings?: {
        recent?: {
          form?: string[];
          filingDate?: string[];
          accessionNumber?: string[];
          primaryDocument?: string[];
        };
      };
    }>(path.join(SEC, `submissions-${cik}.json`));
    const recent = submissions?.filings?.recent;
    if (!recent?.form || !recent.filingDate || !recent.accessionNumber) continue;
    const refs: AlphaFilingRef[] = [];
    for (let index = 0; index < recent.form.length; index += 1) {
      const form = recent.form[index];
      if (!["10-K", "10-Q", "20-F", "6-K"].includes(form)) continue;
      const filed = recent.filingDate[index];
      const accession = recent.accessionNumber[index];
      const primaryDocument = recent.primaryDocument?.[index] ?? "";
      if (!filed || !accession || !primaryDocument) continue;
      refs.push({
        form,
        filed,
        accession,
        primaryDocument,
        url: filingUrl(cik, accession, primaryDocument),
      });
    }
    cache.tickers[company.ticker] = refs;
  }
  writeJson(cacheFile, cache);
  console.log(
    `[alpha] cached ${Object.keys(cache.tickers).length} filing histories`,
  );
  return cache;
}

function loadCompanies(): AlphaCompany[] {
  const splits = readJson<SplitCache>(path.join(INPUTS, "splits.json"));
  if (!splits) throw new Error("missing data/alpha/inputs/splits.json");
  const availability = readJson<{
    tickers: Record<string, Record<string, string>>;
  }>(path.join(INPUTS, "financial-availability.json"));
  const pitDir = path.join(INPUTS, "pit");
  const companies: AlphaCompany[] = [];
  for (const ticker of RESEARCH_TICKERS) {
    const data = readJson<unknown>(path.join(PROCESSED, ticker, "data.json"));
    const parsed = data ? tickerDataSchema.safeParse(data) : null;
    if (!parsed?.success) {
      console.warn(`[alpha] ${ticker}: missing processed data`);
      continue;
    }
    const prices = readJson<PricePoint[]>(
      path.join(PROCESSED, ticker, "prices.json"),
    );
    if (!prices?.length) {
      console.warn(`[alpha] ${ticker}: missing price history`);
      continue;
    }
    const pit = readJson<{
      pit: boolean;
      annual: FinancialRow[];
      quarterly: FinancialRow[];
      sharesOutstanding?: number | null;
      reason?: string;
    }>(path.join(pitDir, `${ticker}.json`));
    if (!pit) {
      console.warn(
        `[alpha] ${ticker}: point-in-time statements missing; run pnpm alpha:pit`,
      );
      continue;
    }
    if (!pit.pit) {
      console.warn(
        `[alpha] ${ticker}: point-in-time statements unavailable (${pit.reason ?? "unknown"})`,
      );
      continue;
    }
    const rawConsensus = readJson<unknown>(
      path.join(CONSENSUS, `${ticker}.json`),
    );
    const consensusParsed = rawConsensus
      ? consensusSchema.safeParse(rawConsensus)
      : null;
    const rawSegments = readJson<unknown>(
      path.join(SEGMENTS, `${ticker}.json`),
    );
    const segmentsParsed = rawSegments
      ? segmentMixSchema.safeParse(rawSegments)
      : null;
    const annual = pit?.annual?.length ? pit.annual : parsed.data.annual;
    const quarterly = pit?.quarterly?.length
      ? pit.quarterly
      : parsed.data.quarterly;
    const availabilityForTicker = { ...(availability?.tickers[ticker] ?? {}) };
    for (const row of [...annual, ...quarterly]) {
      if (row.ttm) continue;
      const published = row.publishDate ?? row.reportDate;
      const existing = availabilityForTicker[row.reportDate];
      if (!existing || published < existing) {
        availabilityForTicker[row.reportDate] = published;
      }
    }
    companies.push({
      ticker,
      data: {
        ...parsed.data,
        annual,
        quarterly,
        latestPrice: {
          ...parsed.data.latestPrice,
          sharesOutstanding:
            pit?.sharesOutstanding ?? parsed.data.latestPrice.sharesOutstanding,
        },
      },
      prices: [...prices].sort((a, b) => a.d.localeCompare(b.d)),
      consensus: consensusParsed?.success ? consensusParsed.data : null,
      segments: segmentsParsed?.success ? segmentsParsed.data : null,
      splits: splits.tickers[ticker] ?? [],
      filings: [],
      financialAvailability: availabilityForTicker,
      historical: true,
    });
  }
  return companies;
}

function nextTradingDate(scheduled: string, tradingDates: string[]): string | null {
  return tradingDates.find((date) => date >= scheduled) ?? null;
}

function cycleDates(tradingDates: string[], dataDate: string): string[] {
  const out: string[] = [];
  for (
    let scheduled = START_DATE;
    scheduled <= dataDate;
    scheduled = addDays(scheduled, FORTNIGHT_DAYS)
  ) {
    const date = nextTradingDate(scheduled, tradingDates);
    if (!date || date > dataDate) continue;
    if (out[out.length - 1] !== date) out.push(date);
  }
  return CYCLE_LIMIT > 0 ? out.slice(-CYCLE_LIMIT) : out;
}

function toSummary(rec: AlphaRecommendation): AlphaRecommendationSummary {
  return {
    id: rec.id,
    cycleId: rec.cycleId,
    ticker: rec.ticker,
    name: rec.name,
    sector: rec.sector,
    industry: rec.industry,
    exchange: rec.exchange,
    track: rec.track,
    status: rec.status,
    recommendationDate: rec.recommendationDate,
    entryDate: rec.entryDate,
    entryPrice: rec.entryPrice,
    targetPrice: rec.targetPrice,
    stopLoss: rec.stopLoss,
    rawEntryPrice: rec.rawEntryPrice,
    rawTargetPrice: rec.rawTargetPrice,
    rawStopLoss: rec.rawStopLoss,
    rawExitPrice: rec.rawExitPrice,
    cumulativeSplitFactor: rec.cumulativeSplitFactor,
    maxHoldingDays: rec.maxHoldingDays,
    exitDate: rec.exitDate,
    exitPrice: rec.exitPrice,
    exitReason: rec.exitReason,
    holdingDays: rec.holdingDays,
    grossReturn: rec.grossReturn,
    netReturn: rec.netReturn,
    annualizedReturn: rec.annualizedReturn,
    outcome: rec.outcome,
    riskReward: rec.riskReward,
    targetPct: rec.targetPct,
    stopPct: rec.stopPct,
    atrPct: rec.atrPct,
    composite: rec.composite,
    compositeCoverage: rec.compositeCoverage,
    compositeStatus: rec.compositeStatus,
    compositeClassification: rec.compositeClassification,
    weightProfile: rec.weightProfile,
    weights: rec.weights,
    factors: rec.factors,
    marketCap: rec.marketCap,
    dollarVolume: rec.dollarVolume,
    selectionRank: rec.selectionRank,
    eligibleCount: rec.eligibleCount,
    reportPath: rec.reportPath,
    archiveLabel: rec.archiveLabel,
    snapshotHash: rec.snapshotHash,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
  };
}

function updateActiveRecommendation(
  rec: AlphaRecommendation,
  company: AlphaCompany,
  dataDate: string,
): AlphaRecommendation {
  if (rec.status === "closed") return rec;
  const prices = company.prices.filter((point) => point.d <= dataDate);
  if (!prices.length) return rec;
  const last = prices[prices.length - 1];
  const cost = 10 / 10_000;
  const marked =
    (last.c * (1 - cost)) / (rec.entryPrice * (1 + cost)) - 1;
  const exit = simulateExit(
    company,
    {
      entryPrice: rec.entryPrice,
      targetPrice: rec.targetPrice,
      stopLoss: rec.stopLoss,
      targetPct: rec.targetPct,
      stopPct: rec.stopPct,
      riskReward: rec.riskReward,
      atrPct: rec.atrPct,
    },
    rec.entryDate,
    dataDate,
  );
  if (!exit) {
    return {
      ...rec,
      grossReturn: last.c / rec.entryPrice - 1,
      netReturn: marked,
      holdingDays: Math.max(
        0,
        Math.round(
          (new Date(`${last.d}T00:00:00Z`).getTime() -
            new Date(`${rec.entryDate}T00:00:00Z`).getTime()) /
            86_400_000,
        ),
      ),
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    ...rec,
    status: "closed",
    exitDate: exit.exitDate,
    exitPrice: exit.exitPrice,
    rawExitPrice: exit.exitPrice * rec.cumulativeSplitFactor,
    exitReason: exit.exitReason,
    holdingDays: exit.holdingDays,
    grossReturn: exit.grossReturn,
    netReturn: exit.netReturn,
    annualizedReturn: exit.annualizedReturn,
    outcome: outcomeFromNet(exit.netReturn),
    updatedAt: new Date().toISOString(),
  };
}

function main() {
  const { id: weightProfile, weights } = resolveWeights();
  const benchmarks = readJson<BenchmarkCache>(
    path.join(INPUTS, "benchmarks.json"),
  );
  if (!benchmarks) throw new Error("missing data/alpha/inputs/benchmarks.json");
  const companies = loadCompanies();
  const filingCache = loadFilings(companies, benchmarks.retrievedAt);
  for (const company of companies) {
    company.filings = filingCache.tickers[company.ticker] ?? [];
  }
  const spy = benchmarkPoints("SPY", benchmarks);
  const dataDate = spy.at(-1)?.d;
  if (!dataDate) throw new Error("SPY history is empty");
  const tradingDates = spy.map((point) => point.d);
  const dates = cycleDates(tradingDates, dataDate);
  if (!dates.length) throw new Error("no Alpha cycles generated");
  const latestCycle = dates[dates.length - 1];
  const sectorPrices = new Map<string, PricePoint[]>();
  for (const etf of Object.keys(benchmarks.tickers)) {
    sectorPrices.set(etf, benchmarkPoints(etf, benchmarks));
  }
  const sectorFor = (ticker: string) =>
    sectorEtf(getCoverageGroup(ticker)?.id);
  const companyByTicker = new Map(
    companies.map((company) => [company.ticker, company]),
  );

  const existingIndex = readJson<AlphaIndex>(path.join(ALPHA, "index.json"));
  const existingCycles = new Map(
    (existingIndex?.cycles ?? []).map((cycle) => [cycle.id, cycle]),
  );
  if (CANDIDATE_CACHE) {
    // Remove pre-version cache files so a versioned rebuild cannot load two
    // copies of the same cycle.
    for (const file of fs.existsSync(CANDIDATES)
      ? fs.readdirSync(CANDIDATES)
      : []) {
      if (/^alpha-cycle-\d{4}-\d{2}-\d{2}\.json$/.test(file)) {
        fs.unlinkSync(path.join(CANDIDATES, file));
      }
    }
  }
  const cycles: AlphaCycle[] = [];
  const recommendations: AlphaRecommendation[] = [];
  const audit: Array<{
    at: string;
    action: string;
    entity: string;
    id: string;
    detail: string;
  }> = [];
  const generatedAt = new Date().toISOString();

  for (let cycleIndex = 0; cycleIndex < dates.length; cycleIndex += 1) {
    const date = dates[cycleIndex];
    const cycleId = `${ALPHA_CYCLE_PREFIX}-${date}`;
    const existingCycle = existingCycles.get(cycleId);
    const track: AlphaTrack = existingCycle
      ? existingCycle.track
      : date === latestCycle
        ? "paper"
        : "reconstructed";
    console.log(`[alpha] ${cycleId}: scoring universe`);
    const universe = buildPointInTimeUniverse(
      companies,
      date,
      spy,
      sectorPrices,
      sectorFor,
      weights,
    );
    const candidates = universe
      .filter((snapshot) => passesEligibility(snapshot.record))
      .map((snapshot) => ({
        snapshot,
        dollar: dollarVolumeAt(snapshot),
      }))
      .filter(
        (item) =>
          item.dollar != null &&
          item.dollar >= 5_000_000 &&
          (item.snapshot.record.price ?? 0) >= 5,
      )
      .sort(
        (a, b) =>
          (b.snapshot.record.composite.score ?? 0) -
            (a.snapshot.record.composite.score ?? 0) ||
          a.snapshot.ticker.localeCompare(b.snapshot.ticker),
      );
    const selected = candidates.slice(0, PICKS);
    console.log(
      `[alpha] ${cycleId}: ${universe.length} scored, ${candidates.length} eligible, ${selected.length} selected`,
    );
    if (CANDIDATE_CACHE) {
      const records = candidates.flatMap((item) => {
        const company = companyByTicker.get(item.snapshot.ticker);
        if (!company) return [];
        const record = item.snapshot.record;
        const trade = buildCandidateTrade({
          cycleDate: date,
          dataDate,
          snapshot: item.snapshot,
          company,
        });
        const factors = Object.fromEntries(
          (Object.keys(record.scores) as AlphaFactorKey[]).map((key) => [
            key,
            {
              score: record.scores[key].score,
              coverage: record.scores[key].coverage,
              status: record.scores[key].status,
            },
          ]),
        );
        return [
          {
            ticker: item.snapshot.ticker,
            name: item.snapshot.data.name,
            sector: item.snapshot.sector,
            industry: item.snapshot.industry,
            exchange: item.snapshot.data.market ?? null,
            marketCap: record.marketCap,
            price: record.price,
            dollarVolume: item.dollar,
            factors,
            composite: record.composite.score,
            compositeCoverage: record.composite.coverage,
            compositeStatus: record.composite.status,
            compositeClassification: record.composite.classification,
            selectedFactors: record.composite.factors,
            trade: {
              entryDate: trade.entryDate,
              entryPrice: trade.entryPrice,
              targetPrice: trade.plan.targetPrice,
              stopLoss: trade.plan.stopLoss,
              targetPct: trade.plan.targetPct,
              stopPct: trade.plan.stopPct,
              riskReward: trade.plan.riskReward,
              atrPct: trade.plan.atrPct,
              exitDate: trade.exit?.exitDate ?? null,
              exitPrice: trade.exit?.exitPrice ?? null,
              exitReason: trade.exit?.exitReason ?? null,
              holdingDays: trade.holdingDays,
              grossReturn: trade.grossReturn,
              netReturn: trade.netReturn,
              annualizedReturn: trade.exit?.annualizedReturn ?? null,
              outcome: trade.outcome,
              active: trade.active,
            },
          },
        ];
      });
      writeJson(path.join(CANDIDATES, `${cycleId}.json`), {
        cycleId,
        cycleDate: date,
        entryDate: tradingDates.find((day) => day > date) ?? date,
        generatedAt,
        weightProfile,
        candidates: records,
      });
    }
    const cycle: AlphaCycle = {
      id: cycleId,
      scheduledDate: addDays(START_DATE, cycleIndex * FORTNIGHT_DAYS),
      recommendationDate: date,
      entryDate: tradingDates.find((day) => day > date) ?? date,
      track,
      picks: selected.length,
      eligible: candidates.length,
      scored: universe.length,
      status: "open",
      methodologyVersion: ALPHA_METHODOLOGY_VERSION,
      backtestVersion: ALPHA_BACKTEST_VERSION,
      weightProfile,
      weights,
      createdAt: existingCycle?.createdAt ?? generatedAt,
    };
    const cycleRecs: AlphaRecommendation[] = [];
    for (let index = 0; index < selected.length; index += 1) {
      const item = selected[index];
      const company = companyByTicker.get(item.snapshot.ticker);
      if (!company) continue;
      const fresh = buildRecommendation({
        cycleId,
        cycleDate: date,
        dataDate,
        track,
        snapshot: item.snapshot,
        company,
        rank: index + 1,
        eligibleCount: candidates.length,
        createdAt: generatedAt,
        weightProfile,
        weights,
      });
      const existing = readJson<AlphaRecommendation>(
        path.join(RECOMMENDATIONS, `${fresh.id}.json`),
      );
      const rec = existing
        ? updateActiveRecommendation(existing, company, dataDate)
        : fresh;
      if (!existing) {
        audit.push({
          at: generatedAt,
          action: "recommendation-created",
          entity: "alpha_recommendation",
          id: rec.id,
          detail: `${rec.ticker} selected at rank ${rec.selectionRank} on ${date}`,
        });
      } else if (rec.status !== existing.status) {
        audit.push({
          at: generatedAt,
          action: "recommendation-closed",
          entity: "alpha_recommendation",
          id: rec.id,
          detail: `Closed by ${rec.exitReason} at ${rec.exitPrice}`,
        });
      }
      recommendations.push(rec);
      cycleRecs.push(rec);
      if (!DRY && (!existing || rec.status !== existing.status)) {
        writeJson(path.join(RECOMMENDATIONS, `${rec.id}.json`), rec);
      }
      if (DRY) continue;
      const reportFile = path.join(REPORTS, `${rec.id}.json.gz`);
      if (fs.existsSync(reportFile)) continue;
      const segments =
        company.segments &&
        company.segments.asOf <= rec.recommendationDate &&
        (company.segments.source?.date ?? company.segments.asOf) <=
          rec.recommendationDate
          ? {
              asOf: company.segments.asOf,
              label: company.segments.segmentLabel,
              slices: company.segments.segments.map((slice) => ({
                name: slice.name,
                revenue: slice.revenue,
                share: slice.share,
              })),
            }
          : null;
      const etf = sectorFor(rec.ticker);
      const report = buildAlphaReport({
        recommendation: rec,
        company,
        snapshot: item.snapshot,
        benchmark: spy,
        sectorEtf: etf,
        sectorBenchmark: sectorPrices.get(etf) ?? spy,
        generatedAt,
        dataRetrievedAt: benchmarks.retrievedAt,
        segments,
      });
      writeGzip(reportFile, report);
      audit.push({
        at: generatedAt,
        action: "report-generated",
        entity: "alpha_report",
        id: rec.id,
        detail: report.contentHash,
      });
    }
    cycle.picks = cycleRecs.length;
    cycle.status = cycleRecs.every((rec) => rec.status === "closed")
      ? "closed"
      : "open";
    cycles.push(cycle);
  }

  const pricesByTicker = new Map<string, PricePoint[]>();
  for (const company of companies) {
    pricesByTicker.set(company.ticker, company.prices);
  }
  const performance = buildPerformance({
    recommendations,
    prices: pricesByTicker,
    benchmark: spy,
    dataDate,
    generatedAt,
    methodologyVersion: ALPHA_METHODOLOGY_VERSION,
    backtestVersion: ALPHA_BACKTEST_VERSION,
  });
  const summaries = recommendations
    .map(toSummary)
    .sort((a, b) => b.recommendationDate.localeCompare(a.recommendationDate));
  const index: AlphaIndex = {
    generatedAt,
    latestCycleDate: latestCycle,
    recommendationFrequency: "Every 14 calendar days, adjusted to the next trading session",
    horizon: "2 weeks to 2 months",
    tracks: {
      reconstructed: recommendations.filter((rec) => rec.track === "reconstructed")
        .length,
      paper: recommendations.filter((rec) => rec.track === "paper").length,
    },
    recommendations: summaries,
    cycles: [...cycles].sort((a, b) =>
      b.recommendationDate.localeCompare(a.recommendationDate),
    ),
    dataDate,
    methodologyVersion: ALPHA_METHODOLOGY_VERSION,
    backtestVersion: ALPHA_BACKTEST_VERSION,
    weightProfile,
    weights,
    performance,
  };
  const contentHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(summaries))
    .digest("hex");
  const manifest: AlphaManifest = {
    version: "alpha-2026.12.08-pit",
    generatedAt,
    dataDate,
    latestCycleDate: latestCycle,
    cycles: cycles.length,
    recommendations: recommendations.length,
    active: recommendations.filter((rec) => rec.status === "active").length,
    closed: recommendations.filter((rec) => rec.status === "closed").length,
    reconstructed: index.tracks.reconstructed,
    paper: index.tracks.paper,
    methodologyVersion: ALPHA_METHODOLOGY_VERSION,
    backtestVersion: ALPHA_BACKTEST_VERSION,
    weightProfile,
    weights,
    contentHash,
    source: {
      financials:
        "SEC XBRL company facts, each period versioned by original filing availability",
      prices: "Yahoo Finance split-adjusted daily OHLC, price return basis",
      benchmark: "SPY and sector ETF daily split-adjusted closes",
      splits: "Yahoo Finance split events",
    },
  };
  if (DRY) {
    console.log(
      `[alpha] dry run: ${cycles.length} cycles, ${recommendations.length} recommendations, ${manifest.active} active, ${manifest.closed} closed`,
    );
    console.log(
      `[alpha] 5Y success ${(
        (performance.ranges["5Y"].successRate ?? 0) * 100
      ).toFixed(1)}% on ${performance.ranges["5Y"].closed} closed`,
    );
    return;
  }
  writeJson(path.join(ALPHA, "index.json"), index);
  writeJson(path.join(ALPHA, "manifest.json"), manifest);
  const priorAudit = readJson<typeof audit>(AUDIT) ?? [];
  writeJson(AUDIT, [...audit, ...priorAudit].slice(0, 2000));
  console.log(
    `[alpha] wrote ${cycles.length} cycles, ${recommendations.length} recommendations (${manifest.active} active, ${manifest.closed} closed)`,
  );
  for (const range of ["1Y", "3Y", "5Y"] as AlphaPerformanceRange[]) {
    const item = performance.ranges[range];
    console.log(
      `[alpha] ${range}: ${item.closed} closed, ${(
        (item.successRate ?? 0) * 100
      ).toFixed(1)}% success, ${(
        (item.averageReturn ?? 0) * 100
      ).toFixed(2)}% average, ${((item.maxDrawdown ?? 0) * 100).toFixed(2)}% max drawdown`,
    );
  }
}

main();
