/**
 * Recomputes the Alpha performance dataset from the published archive.
 *
 * Use this after a performance methodology change. It never touches immutable
 * recommendation snapshots or reports.
 *
 * Run: pnpm alpha:performance
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildPerformance } from "../lib/alpha/performance";
import type {
  AlphaIndex,
  AlphaManifest,
  AlphaRecommendation,
} from "../lib/alpha/types";
import type { PricePoint } from "../lib/schemas";

const ALPHA = path.join(process.cwd(), "data", "alpha");
const RECOMMENDATIONS = path.join(ALPHA, "recommendations");
const INPUTS = path.join(ALPHA, "inputs");

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function writeJson(file: string, value: unknown) {
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function main() {
  const index = readJson<AlphaIndex>(path.join(ALPHA, "index.json"));
  if (!index) throw new Error("Alpha index is missing; run pnpm alpha:build");
  const benchmarks = readJson<{
    retrievedAt: string;
    tickers: Record<string, Array<{ d: string; c: number }>>;
  }>(path.join(INPUTS, "benchmarks.json"));
  if (!benchmarks) throw new Error("missing data/alpha/inputs/benchmarks.json");
  const recommendations = index.recommendations.flatMap((summary) => {
    const rec = readJson<AlphaRecommendation>(
      path.join(RECOMMENDATIONS, `${summary.id}.json`),
    );
    return rec ? [rec] : [];
  });
  const prices = new Map<string, PricePoint[]>();
  for (const rec of recommendations) {
    if (prices.has(rec.ticker)) continue;
    const points = readJson<PricePoint[]>(
      path.join(process.cwd(), "data", "processed", rec.ticker, "prices.json"),
    );
    if (points) prices.set(rec.ticker, points);
  }
  const benchmark: PricePoint[] = (benchmarks.tickers.SPY ?? []).map(
    (point) => ({
      d: point.d,
      o: point.c,
      h: point.c,
      l: point.c,
      c: point.c,
      a: point.c,
      v: 0,
    }),
  );
  const generatedAt = new Date().toISOString();
  const performance = buildPerformance({
    recommendations,
    prices,
    benchmark,
    dataDate: index.dataDate,
    generatedAt,
    methodologyVersion: index.methodologyVersion,
    backtestVersion: index.backtestVersion,
  });
  const updated: AlphaIndex = { ...index, generatedAt, performance };
  writeJson(path.join(ALPHA, "index.json"), updated);
  const manifest = readJson<AlphaManifest>(path.join(ALPHA, "manifest.json"));
  if (manifest) {
    writeJson(path.join(ALPHA, "manifest.json"), {
      ...manifest,
      generatedAt,
      contentHash: crypto
        .createHash("sha256")
        .update(JSON.stringify(updated.recommendations))
        .digest("hex"),
    });
  }
  for (const range of ["1Y", "3Y", "5Y"] as const) {
    const item = performance.ranges[range];
    console.log(
      `[alpha:performance] ${range}: ${item.closed} closed, ${(
        (item.successRate ?? 0) * 100
      ).toFixed(1)}% success, ${(
        (item.averageReturn ?? 0) * 100
      ).toFixed(2)}% average, ${((item.maxDrawdown ?? 0) * 100).toFixed(
        2,
      )}% max drawdown`,
    );
  }
  console.log(
    `[alpha:performance] ${performance.ranges["5Y"].equityCurve.length} display points; average gross ${(
      (performance.ranges["5Y"].averageGrossReturn ?? 0) * 100
    ).toFixed(2)}%`,
  );
}

main();
