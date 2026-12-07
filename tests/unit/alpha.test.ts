import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  ALPHA_MAX_HOLDING_DAYS,
  buildTradePlan,
  outcomeFromNet,
  passesEligibility,
  simulateExit,
  type AlphaCompany,
  type TradePlan,
} from "@/lib/alpha/engine";
import { buildPerformance } from "@/lib/alpha/performance";
import type {
  AlphaPerformanceRange,
  AlphaRecommendation,
} from "@/lib/alpha/types";
import type { PricePoint, TickerData } from "@/lib/schemas";

function price(
  d: string,
  o: number,
  h: number,
  l: number,
  c: number,
): PricePoint {
  return { d, o, h, l, c, a: c, v: 1_000_000 };
}

function companyWith(points: PricePoint[]): AlphaCompany {
  return {
    ticker: "TEST",
    data: {
      latestPrice: { close: points.at(-1)?.c ?? 100 },
    } as unknown as TickerData,
    prices: points,
    consensus: null,
    segments: null,
    splits: [],
    filings: [],
    financialAvailability: {},
  };
}

const plan: TradePlan = {
  entryPrice: 100,
  targetPrice: 110,
  stopLoss: 95,
  targetPct: 0.1,
  stopPct: 0.05,
  riskReward: 2,
  atrPct: 0.04,
};

describe("Alpha trade engine", () => {
  it("assumes the stop first when both levels are touched in one candle", () => {
    const exit = simulateExit(
      companyWith([
        price("2026-01-02", 100, 100, 100, 100),
        price("2026-01-05", 101, 112, 89, 105),
      ]),
      plan,
      "2026-01-02",
      "2026-01-10",
    );
    expect(exit).not.toBeNull();
    expect(exit!.exitReason).toBe("stop");
    expect(exit!.exitPrice).toBe(95);
  });

  it("fills a gap through the stop at the open", () => {
    const exit = simulateExit(
      companyWith([
        price("2026-01-02", 100, 100, 100, 100),
        price("2026-01-05", 90, 100, 88, 98),
      ]),
      plan,
      "2026-01-02",
      "2026-01-10",
    );
    expect(exit!.exitReason).toBe("stop");
    expect(exit!.exitPrice).toBe(90);
  });

  it("keeps a position active when the data ends before the deadline", () => {
    const exit = simulateExit(
      companyWith([
        price("2026-01-02", 100, 100, 100, 100),
        price("2026-01-05", 101, 102, 98, 101),
      ]),
      plan,
      "2026-01-02",
      "2026-01-05",
    );
    expect(exit).toBeNull();
  });

  it("closes at the last close when the maximum holding period expires", () => {
    const start = new Date("2026-01-02T00:00:00Z");
    const points = [price("2026-01-02", 100, 100, 100, 100)];
    for (let day = 1; day <= ALPHA_MAX_HOLDING_DAYS; day += 1) {
      const date = new Date(start.getTime() + day * 86_400_000)
        .toISOString()
        .slice(0, 10);
      points.push(price(date, 101, 102, 99, 101));
    }
    const exit = simulateExit(
      companyWith(points),
      plan,
      "2026-01-02",
      points.at(-1)!.d,
    );
    expect(exit!.exitReason).toBe("max-holding");
    expect(exit!.exitDate).toBe(points.at(-1)!.d);
  });

  it("builds bounded target and stop levels from entry ATR", () => {
    const snapshot = {
      data: { latestPrice: { close: 100 } } as unknown as TickerData,
      pricePoints: [
        price("2025-12-01", 98, 101, 97, 99),
        price("2025-12-02", 99, 102, 98, 100),
        price("2025-12-03", 100, 103, 99, 101),
        price("2025-12-04", 101, 104, 100, 102),
        price("2025-12-05", 102, 105, 101, 103),
        price("2025-12-08", 103, 106, 102, 104),
        price("2025-12-09", 104, 107, 103, 105),
        price("2025-12-10", 105, 108, 104, 106),
        price("2025-12-11", 106, 109, 105, 107),
        price("2025-12-12", 107, 110, 106, 108),
        price("2025-12-15", 108, 111, 107, 109),
        price("2025-12-16", 109, 112, 108, 110),
        price("2025-12-17", 110, 113, 109, 111),
        price("2025-12-18", 111, 114, 110, 112),
        price("2025-12-19", 112, 115, 111, 113),
      ],
    } as Parameters<typeof buildTradePlan>[0];
    const result = buildTradePlan(snapshot);
    expect(result.targetPrice).toBeGreaterThan(result.entryPrice);
    expect(result.stopLoss).toBeLessThan(result.entryPrice);
    expect(result.targetPct).toBeGreaterThanOrEqual(0.08);
    expect(result.targetPct).toBeLessThanOrEqual(0.2);
    expect(result.stopPct).toBeGreaterThanOrEqual(0.04);
    expect(result.stopPct).toBeLessThanOrEqual(0.12);
  });

  it("classifies outcomes after costs", () => {
    expect(outcomeFromNet(0.01)).toBe("WIN");
    expect(outcomeFromNet(-0.01)).toBe("LOSS");
    expect(outcomeFromNet(0.001)).toBe("BREAKEVEN");
    expect(outcomeFromNet(null)).toBe("PENDING");
  });

  it("requires quality, valuation and technical inclusion", () => {
    const base = {
      composite: { status: "complete", score: 70, factors: ["quality", "valuation", "technical"] },
      marketCap: 1_000_000_000,
      price: 50,
    } as unknown as Parameters<typeof passesEligibility>[0];
    expect(passesEligibility(base)).toBe(true);
    expect(
      passesEligibility({
        ...base,
        composite: { ...base.composite, factors: ["quality", "valuation"] },
      } as typeof base),
    ).toBe(false);
  });
});

function recommendation(args: {
  id: string;
  entryDate: string;
  exitDate: string;
  netReturn: number;
}): AlphaRecommendation {
  return {
    id: args.id,
    ticker: "TEST",
    name: "Test Company",
    track: "reconstructed",
    status: "closed",
    recommendationDate: args.entryDate,
    entryDate: args.entryDate,
    exitDate: args.exitDate,
    holdingDays: 30,
    netReturn: args.netReturn,
  } as unknown as AlphaRecommendation;
}

describe("Alpha performance", () => {
  it("computes success rate and profit factor from closed records", () => {
    const dates = [
      "2026-01-02",
      "2026-01-05",
      "2026-01-06",
      "2026-01-07",
      "2026-01-08",
    ];
    const benchmark = dates.map((d, index) =>
      price(d, 100 + index, 100 + index, 100 + index, 100 + index),
    );
    const prices = new Map([
      [
        "TEST",
        dates.map((d, index) =>
          price(d, 100 + index, 100 + index, 100 + index, 100 + index),
        ),
      ],
    ]);
    const performance = buildPerformance({
      recommendations: [
        recommendation({
          id: "alpha-20260102-test",
          entryDate: "2026-01-02",
          exitDate: "2026-01-05",
          netReturn: 0.1,
        }),
        recommendation({
          id: "alpha-20260105-test",
          entryDate: "2026-01-05",
          exitDate: "2026-01-08",
          netReturn: -0.05,
        }),
      ],
      prices,
      benchmark,
      dataDate: "2026-01-08",
      generatedAt: "2026-01-09T00:00:00Z",
      methodologyVersion: "test",
      backtestVersion: "test",
    });
    const fiveYear = performance.ranges["5Y" as AlphaPerformanceRange];
    expect(fiveYear.closed).toBe(2);
    expect(fiveYear.winning).toBe(1);
    expect(fiveYear.losing).toBe(1);
    expect(fiveYear.successRate).toBe(0.5);
    expect(fiveYear.profitFactor).toBeCloseTo(2, 5);
  });
});

describe("Alpha archive integrity", () => {
  const root = process.cwd();
  const index = JSON.parse(
    fs.readFileSync(path.join(root, "data", "alpha", "index.json"), "utf8"),
  ) as {
    cycles: Array<{ picks: number }>;
    recommendations: Array<{
      id: string;
      status: string;
      snapshotHash: string;
      reportPath: string;
    }>;
    latestCycleDate: string;
    dataDate: string;
    tracks: { reconstructed: number; paper: number };
  };
  const reports = fs.readdirSync(
    path.join(root, "data", "alpha", "reports"),
  );

  it("has a five-year fortnightly archive", () => {
    expect(index.cycles.length).toBeGreaterThanOrEqual(120);
    expect(index.dataDate).toBe("2026-12-04");
    expect(index.recommendations.length).toBeGreaterThanOrEqual(600);
    expect(index.cycles.every((cycle) => cycle.picks === 5)).toBe(true);
  });

  it("has an immutable report and snapshot hash for every recommendation", () => {
    expect(reports.length).toBe(index.recommendations.length);
    expect(index.recommendations.every((rec) => rec.snapshotHash.length === 64)).toBe(
      true,
    );
    expect(index.recommendations.every((rec) => rec.reportPath.startsWith("/alpha/reports/"))).toBe(
      true,
    );
  });

  it("keeps reconstructed and paper tracks separate", () => {
    expect(index.tracks.reconstructed).toBeGreaterThan(0);
    expect(index.tracks.paper).toBeGreaterThan(0);
    expect(index.tracks.reconstructed + index.tracks.paper).toBe(
      index.recommendations.length,
    );
  });

  it("ships immutable point-in-time reports with no later price data", () => {
    const files = reports.filter((file) => file.endsWith(".json.gz"));
    expect(files.length).toBe(index.recommendations.length);
    const sample = [files[0], files[Math.floor(files.length / 2)], files.at(-1)!];
    for (const file of sample) {
      const report = JSON.parse(
        gunzipSync(
          fs.readFileSync(path.join(root, "data", "alpha", "reports", file)),
        ).toString("utf8"),
      ) as {
        immutable: boolean;
        contentHash: string;
        dataAsOf: string;
        recommendationId: string;
        sections: Array<{ key: string }>;
        snapshot: {
          technical: {
            asOf: string;
            priceSeries: Array<{ date: string }>;
          };
        };
      };
      expect(report.immutable).toBe(true);
      expect(report.contentHash).toHaveLength(64);
      expect(report.recommendationId).toBe(file.replace(".json.gz", ""));
      expect(report.snapshot.technical.asOf).toBe(report.dataAsOf);
      expect(report.snapshot.technical.priceSeries.length).toBeGreaterThan(0);
      expect(
        report.snapshot.technical.priceSeries.at(-1)!.date <= report.dataAsOf,
      ).toBe(true);
      expect(report.sections.map((section) => section.key)).toEqual([
        "overview",
        "fundamentals",
        "business-quality",
        "technical",
        "thesis",
        "valuation-targets",
        "sources",
      ]);
    }
  });
});
