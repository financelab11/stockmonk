import "server-only";

import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import {
  consensusSchema,
  rangePricePointSchema,
  tickerDataSchema,
  type Consensus,
  type RangePricePoint,
  type TickerData,
} from "./schemas";
import { getScreenerSnapshot } from "./company-identity";
import { returnOverCalendarDays } from "./scoring-v2/indicators";

const ROOT = process.cwd();
const PROCESSED = path.join(ROOT, "data", "processed");
const CONSENSUS = path.join(ROOT, "data", "consensus");

export type FinancialAnnualPoint = {
  label: string;
  year: number;
  reportDate: string;
  revenue: number | null;
  operatingIncome: number | null;
  netIncome: number | null;
  eps: number | null;
  grossMargin: number | null;
  operatingMargin: number | null;
  ebitda: number | null;
  ebitdaMargin: number | null;
  netMargin: number | null;
  roe: number | null;
  roa: number | null;
  roic: number | null;
  cfo: number | null;
  fcf: number | null;
  fcfMargin: number | null;
  cashConversion: number | null;
  debtToEquity: number | null;
  debtToAssets: number | null;
  interestCover: number | null;
  netDebt: number | null;
  netDebtToEbitda: number | null;
  revenueGrowth: number | null;
  ebitdaGrowth: number | null;
  epsGrowth: number | null;
  fcfGrowth: number | null;
};

export type ValuationHistoryPoint = {
  date: string;
  pe: number | null;
  evEbitda: number | null;
  evSales: number | null;
  pfcf: number | null;
};

export type CompanyFinancials = {
  available: boolean;
  annual: FinancialAnnualPoint[];
  multipleHistory: ValuationHistoryPoint[];
  consensus: Consensus | null;
  currency: string;
  asOf: string | null;
  updatedAt: string | null;
  sources: TickerData["sources"];
  current: {
    revenueTtm: number | null;
    revenueGrowth: number | null;
    epsTtm: number | null;
    epsGrowth: number | null;
    grossMargin: number | null;
    operatingMargin: number | null;
    ebitdaMargin: number | null;
    netMargin: number | null;
    fcfMargin: number | null;
    roe: number | null;
    roa: number | null;
    roic: number | null;
    netDebt: number | null;
    netDebtToEbitda: number | null;
    interestCover: number | null;
    freeCashFlowTtm: number | null;
    pe: number | null;
    forwardPe: number | null;
    evEbitda: number | null;
    evSales: number | null;
    ps: number | null;
    peg: number | null;
    pfcf: number | null;
    dividendYield: number | null;
    return1m: number | null;
    return3m: number | null;
    return6m: number | null;
    return1y: number | null;
    currentRatio: number | null;
    quickRatio: number | null;
  };
  cagr: {
    revenue3y: number | null;
    revenue5y: number | null;
    eps3y: number | null;
    fcf3y: number | null;
  };
  forward: {
    period: string | null;
    endDate: string | null;
    revenueGrowth: number | null;
    epsGrowth: number | null;
  };
};

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function ratio(
  numerator: number | null | undefined,
  denominator: number | null | undefined,
): number | null {
  if (!finite(numerator) || !finite(denominator) || denominator === 0) {
    return null;
  }
  return numerator / denominator;
}

/** Do not manufacture a growth rate from a zero or negative base. */
function growth(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (!finite(current) || !finite(previous) || previous <= 0 || current <= 0) {
    return null;
  }
  return current / previous - 1;
}

function cagr(
  first: number | null | undefined,
  last: number | null | undefined,
  years: number,
): number | null {
  if (
    !finite(first) ||
    !finite(last) ||
    first <= 0 ||
    last <= 0 ||
    years <= 0
  ) {
    return null;
  }
  return (last / first) ** (1 / years) - 1;
}

function readProcessed(ticker: string): TickerData | null {
  const raw = readJson<unknown>(path.join(PROCESSED, ticker, "data.json"));
  if (!raw) return null;
  const parsed = tickerDataSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

function readConsensus(ticker: string): Consensus | null {
  for (const file of [
    path.join(CONSENSUS, `${ticker}.json`),
    path.join(PROCESSED, ticker, "consensus.json"),
  ]) {
    const raw = readJson<unknown>(file);
    if (!raw) continue;
    const parsed = consensusSchema.safeParse(raw);
    if (parsed.success) return parsed.data;
  }
  return null;
}

function currentEstimate(consensus: Consensus | null) {
  if (!consensus) return null;
  return (
    consensus.estimates.find((estimate) =>
      estimate.period.toLowerCase().includes("current fiscal"),
    ) ??
    consensus.estimates[0] ??
    null
  );
}

export const getCompanyFinancials = cache(
  (rawTicker: string): CompanyFinancials => {
    const ticker = rawTicker.trim().toUpperCase();
    const data = readProcessed(ticker);
    const screen = getScreenerSnapshot(ticker);
    const consensus = readConsensus(ticker);
    const estimate = currentEstimate(consensus);
    const metrics = data?.metrics;
    const price = data?.latestPrice.close ?? screen?.price ?? null;
    const revenueTtm = metrics?.revenueTtm ?? null;

    const annualRows = (data?.annual ?? [])
      .filter((row) => !row.ttm && row.reportDate)
      .sort((left, right) => left.reportDate.localeCompare(right.reportDate))
      .slice(-8);

    const annual: FinancialAnnualPoint[] = annualRows.map((row, index) => {
      const previous = annualRows[index - 1];
      return {
        label: `FY${String(row.fyear).slice(-2)}`,
        year: row.fyear,
        reportDate: row.reportDate,
        revenue: row.revenue,
        operatingIncome: row.operatingIncome,
        netIncome: row.netIncome,
        eps: row.epsDiluted,
        grossMargin: row.grossMargin,
        operatingMargin: row.operatingMargin,
        ebitda: row.ebitda,
        ebitdaMargin: ratio(row.ebitda, row.revenue),
        netMargin: row.netMargin,
        roe: row.roe,
        roa: ratio(row.netIncome, row.totalAssets),
        roic: row.roic,
        cfo: row.cfo,
        fcf: row.freeCashFlow,
        fcfMargin: row.fcfMargin,
        cashConversion: ratio(row.freeCashFlow, row.cfo),
        debtToEquity: ratio(row.totalDebt, row.totalEquity),
        debtToAssets: ratio(row.totalDebt, row.totalAssets),
        interestCover: ratio(
          row.operatingIncome,
          Math.abs(row.interestExpense ?? 0),
        ),
        netDebt: row.netDebt,
        netDebtToEbitda: row.netDebtToEbitda,
        revenueGrowth: growth(row.revenue, previous?.revenue),
        ebitdaGrowth: growth(row.ebitda, previous?.ebitda),
        epsGrowth: growth(row.epsDiluted, previous?.epsDiluted),
        fcfGrowth: growth(row.freeCashFlow, previous?.freeCashFlow),
      };
    });

    const latest = annual.at(-1);
    const multipleHistory = (data?.multipleHistory ?? [])
      .filter((row) => row.date)
      .slice(-60)
      .map((row) => ({
        date: row.date,
        pe: row.pe,
        evEbitda: row.evEbitda,
        evSales: row.evSales,
        pfcf: row.pfcf,
      }));

    const forwardPe =
      price != null && estimate?.epsAvg != null && estimate.epsAvg > 0
        ? price / estimate.epsAvg
        : null;

    return {
      available: annual.length > 0,
      annual,
      multipleHistory,
      consensus,
      currency: data?.currency ?? "USD",
      asOf: data?.latestPrice.asOf ?? screen?.asOf ?? null,
      updatedAt: data?.updatedAt ?? null,
      sources: data?.sources ?? [],
      current: {
        revenueTtm,
        revenueGrowth:
          metrics?.revenueGrowthTtm ?? screen?.revenueGrowth ?? null,
        epsTtm: metrics?.epsTtm ?? null,
        epsGrowth: metrics?.epsGrowthTtm ?? null,
        grossMargin: metrics?.grossMargin ?? null,
        operatingMargin:
          metrics?.operatingMargin ?? screen?.operatingMargin ?? null,
        ebitdaMargin: ratio(metrics?.ebitdaTtm, revenueTtm),
        netMargin: metrics?.netMargin ?? screen?.netMargin ?? null,
        fcfMargin: metrics?.fcfMargin ?? screen?.fcfMargin ?? null,
        roe: metrics?.roe ?? screen?.roe ?? null,
        roa: latest?.roa ?? null,
        roic: metrics?.roic ?? null,
        netDebt: metrics?.netDebt ?? null,
        netDebtToEbitda:
          metrics?.netDebtToEbitda ?? screen?.netDebtEbitda ?? null,
        interestCover: metrics?.interestCover ?? null,
        freeCashFlowTtm: metrics?.freeCashFlowTtm ?? null,
        pe: metrics?.pe ?? screen?.pe ?? null,
        forwardPe,
        evEbitda: metrics?.evEbitda ?? screen?.evEbitda ?? null,
        evSales: metrics?.evSales ?? null,
        ps:
          revenueTtm != null && revenueTtm > 0 && data?.latestPrice.marketCap
            ? data.latestPrice.marketCap / revenueTtm
            : null,
        peg: screen?.peg ?? null,
        pfcf: metrics?.pfcf ?? null,
        dividendYield:
          data?.latestPrice.dividendYield ?? screen?.dividendYield ?? null,
        return1m: screen?.return1m ?? null,
        return3m: screen?.return3m ?? null,
        return6m: screen?.return6m ?? null,
        return1y: metrics?.return1y ?? screen?.return1y ?? null,
        currentRatio: null,
        quickRatio: null,
      },
      cagr: {
        revenue3y:
          annual.length >= 4
            ? cagr(annual.at(-4)?.revenue, latest?.revenue, 3)
            : null,
        revenue5y:
          annual.length >= 6
            ? cagr(annual.at(-6)?.revenue, latest?.revenue, 5)
            : null,
        eps3y:
          annual.length >= 4 ? cagr(annual.at(-4)?.eps, latest?.eps, 3) : null,
        fcf3y:
          annual.length >= 4 ? cagr(annual.at(-4)?.fcf, latest?.fcf, 3) : null,
      },
      forward: {
        period: estimate?.period ?? null,
        endDate: estimate?.endDate ?? null,
        revenueGrowth: estimate?.revenueGrowth ?? null,
        epsGrowth: estimate?.epsGrowth ?? null,
      },
    };
  },
);

export type BenchmarkReturns = {
  return1m: number | null;
  return3m: number | null;
  return6m: number | null;
  return1y: number | null;
};

export const getBenchmarkReturns = cache((): BenchmarkReturns => {
  const raw = readJson<unknown[]>(
    path.join(ROOT, "public", "data", "prices", "SPY", "1Y.json"),
  );
  const points: RangePricePoint[] = (raw ?? [])
    .map((point) => rangePricePointSchema.safeParse(point))
    .filter((result) => result.success)
    .map((result) => result.data);
  return {
    return1m: returnOverCalendarDays(points, 30),
    return3m: returnOverCalendarDays(points, 91),
    return6m: returnOverCalendarDays(points, 182),
    return1y: returnOverCalendarDays(points, 365),
  };
});
