/**
 * Syncs the committed Alpha archive into Supabase Postgres.
 *
 * Recommendations are upserted (mutable exit fields only). Reports are
 * insert-only; the database trigger enforces immutability.
 *
 * The sync commits in stages so a pooler statement timeout cannot roll back
 * hours of uploads. Every stage is idempotent and safe to rerun.
 *
 * Run: pnpm alpha:sync
 */
import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { Client } from "pg";
import type { PricePoint } from "../lib/schemas";
import type {
  AlphaIndex,
  AlphaPerformance,
  AlphaRecommendation,
  AlphaReport,
} from "../lib/alpha/types";

const ALPHA = path.join(process.cwd(), "data", "alpha");
const RECOMMENDATIONS = path.join(ALPHA, "recommendations");
const REPORTS = path.join(ALPHA, "reports");

type Json = Record<string, unknown>;
type AuditEvent = {
  at: string;
  action: string;
  entity: string;
  id: string;
  detail: string;
};

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function readReport(id: string): AlphaReport | null {
  try {
    return JSON.parse(
      gunzipSync(fs.readFileSync(path.join(REPORTS, `${id}.json.gz`))).toString(
        "utf8",
      ),
    ) as AlphaReport;
  } catch {
    return null;
  }
}

function sourceId(id: string, index: number): string {
  return `${id}-src-${String(index + 1).padStart(2, "0")}`;
}

function archiveVersion(id: string): string {
  return id.includes("-pit-") || id.includes("-cycle-pit-")
    ? "pit"
    : "original";
}

async function transaction<T>(
  client: Client,
  label: string,
  fn: () => Promise<T>,
): Promise<T> {
  await client.query("begin");
  // Supabase's pooler applies a short default statement timeout. Alpha report
  // payloads are large JSON snapshots, so lift it for this transaction only.
  await client
    .query("set local statement_timeout = 0")
    .catch(() => undefined);
  try {
    const result = await fn();
    await client.query("commit");
    console.log(`[alpha:sync] ${label}`);
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  }
}

async function upsert(
  client: Client,
  table: string,
  rows: Json[],
  conflict: string,
  options: { batchSize?: number; updateColumns?: string[] } = {},
): Promise<number> {
  if (!rows.length) return 0;
  const conflictColumns = conflict.split(",");
  const columns = Object.keys(rows[0]);
  const updates = (
    options.updateColumns ??
    columns.filter((column) => !conflictColumns.includes(column))
  )
    .map((column) => `${column} = excluded.${column}`)
    .join(", ");
  const conflictClause = updates
    ? `do update set ${updates}`
    : "do nothing";
  const batchSize = options.batchSize ?? 100;
  let written = 0;
  for (let index = 0; index < rows.length; index += batchSize) {
    const batch = rows.slice(index, index + batchSize);
    const params: unknown[] = [];
    const placeholders = batch.map((row) => {
      const cells = columns.map((column) => {
        const value = row[column];
        params.push(
          value != null && typeof value === "object"
            ? JSON.stringify(value)
            : (value ?? null),
        );
        return `$${params.length}`;
      });
      return `(${cells.join(",")})`;
    });
    await client.query(
      `insert into public.${table} (${columns.join(", ")}) values ${placeholders.join(
        ",",
      )} on conflict (${conflict}) ${conflictClause}`,
      params,
    );
    written += batch.length;
  }
  return written;
}

function performanceRows(
  performance: AlphaPerformance,
  range: string,
  methodologyVersion: string,
  backtestVersion: string,
  asOf: string,
): Json[] {
  const values: Array<[string, number | null, string]> = [
    ["total", performance.total, "count"],
    ["closed", performance.closed, "count"],
    ["active", performance.active, "count"],
    ["winning", performance.winning, "count"],
    ["losing", performance.losing, "count"],
    ["breakeven", performance.breakeven, "count"],
    ["success_rate", performance.successRate, "ratio"],
    ["average_holding_days", performance.averageHoldingDays, "days"],
    ["median_holding_days", performance.medianHoldingDays, "days"],
    ["average_return", performance.averageReturn, "ratio"],
    ["average_gross_return", performance.averageGrossReturn, "ratio"],
    ["average_winning_return", performance.averageWinningReturn, "ratio"],
    ["average_losing_return", performance.averageLosingReturn, "ratio"],
    ["profit_factor", performance.profitFactor, "multiple"],
    ["expectancy", performance.expectancy, "ratio"],
    ["max_drawdown", performance.maxDrawdown, "ratio"],
    ["portfolio_return", performance.portfolioReturn, "ratio"],
    ["cagr", performance.cagr, "ratio"],
    ["sharpe", performance.sharpe, "multiple"],
    ["volatility", performance.volatility, "ratio"],
    ["turnover", performance.turnover, "multiple"],
    ["cost_drag", performance.costDrag, "ratio"],
    ["average_exposure", performance.averageExposure, "ratio"],
    ["benchmark_return", performance.benchmarkReturn, "ratio"],
    ["average_benchmark_return", performance.averageBenchmarkReturn, "ratio"],
    ["average_excess_return", performance.averageExcessReturn, "ratio"],
  ];
  return values.map(([metric, value, unit]) => ({
    track: "reconstructed",
    range_key: range,
    metric,
    value,
    unit,
    sample_size: performance.closed,
    methodology_version: methodologyVersion,
    backtest_version: backtestVersion,
    as_of: asOf,
  }));
}

function recommendationRow(rec: AlphaRecommendation): Json {
  return {
    id: rec.id,
    cycle_id: rec.cycleId,
    ticker: rec.ticker,
    name: rec.name,
    sector: rec.sector,
    industry: rec.industry,
    exchange: rec.exchange,
    track: rec.track,
    status: rec.status,
    recommendation_date: rec.recommendationDate,
    entry_date: rec.entryDate,
    entry_price: rec.entryPrice,
    target_price: rec.targetPrice,
    stop_loss: rec.stopLoss,
    raw_entry_price: rec.rawEntryPrice,
    raw_target_price: rec.rawTargetPrice,
    raw_stop_loss: rec.rawStopLoss,
    raw_exit_price: rec.rawExitPrice,
    cumulative_split_factor: rec.cumulativeSplitFactor,
    max_holding_days: rec.maxHoldingDays,
    exit_date: rec.exitDate,
    exit_price: rec.exitPrice,
    exit_reason: rec.exitReason,
    holding_days: rec.holdingDays,
    gross_return: rec.grossReturn,
    net_return: rec.netReturn,
    annualized_return: rec.annualizedReturn,
    outcome: rec.outcome,
    risk_reward: rec.riskReward,
    target_pct: rec.targetPct,
    stop_pct: rec.stopPct,
    atr_pct: rec.atrPct,
    composite_score: rec.composite,
    composite_coverage: rec.compositeCoverage,
    composite_status: rec.compositeStatus,
    composite_classification: rec.compositeClassification,
    weight_profile: rec.weightProfile,
    weights: rec.weights,
    growth_score: rec.factors.growth.score,
    quality_score: rec.factors.quality.score,
    valuation_score: rec.factors.valuation.score,
    technical_score: rec.factors.technical.score,
    factor_coverage: Object.fromEntries(
      Object.entries(rec.factors).map(([key, value]) => [key, value.coverage]),
    ),
    factor_included: Object.fromEntries(
      Object.entries(rec.factors).map(([key, value]) => [key, value.included]),
    ),
    market_cap: rec.marketCap,
    dollar_volume: rec.dollarVolume,
    selection_rank: rec.selectionRank,
    eligible_count: rec.eligibleCount,
    report_path: rec.reportPath,
    snapshot_hash: rec.snapshotHash,
    data_as_of: rec.dataAsOf,
    financial_data_as_of: rec.financialDataAsOf,
    methodology_version: rec.methodologyVersion,
    backtest_version: rec.backtestVersion,
    archive_version: archiveVersion(rec.id),
    created_at: rec.createdAt,
    updated_at: rec.updatedAt,
  };
}

function factorRowsFor(rec: AlphaRecommendation): Json[] {
  return rec.factorSnapshots.map((factor) => ({
    recommendation_id: rec.id,
    factor: factor.key,
    score: factor.score,
    coverage: factor.coverage,
    status: factor.status,
    included: factor.included,
    summary: factor.summary,
    evidence: factor.evidence,
    methodology_version: rec.methodologyVersion,
  }));
}

function fundamentalRowsFor(rec: AlphaRecommendation, report: AlphaReport): Json[] {
  const current = report.snapshot.current;
  const metrics: Array<[string, string, number | null, string]> = [
    ["revenue_ttm", "Revenue TTM", current.revenueTtm, "currency"],
    ["revenue_growth_ttm", "Revenue growth TTM", current.revenueGrowthTtm, "ratio"],
    ["gross_margin", "Gross margin", current.grossMargin, "ratio"],
    ["operating_margin", "Operating margin", current.operatingMargin, "ratio"],
    ["net_margin", "Net margin", current.netMargin, "ratio"],
    ["fcf_margin", "FCF margin", current.fcfMargin, "ratio"],
    ["roic", "ROIC", current.roic, "ratio"],
    ["roe", "ROE", current.roe, "ratio"],
    ["net_debt", "Net debt", current.netDebt, "currency"],
    ["net_debt_ebitda", "Net debt / EBITDA", current.netDebtToEbitda, "multiple"],
    ["pe", "P/E", current.pe, "multiple"],
    ["ev_ebitda", "EV/EBITDA", current.evEbitda, "multiple"],
    ["ev_sales", "EV/Sales", current.evSales, "multiple"],
    ["pfcf", "P/FCF", current.pfcf, "multiple"],
    ["fcf_yield", "FCF yield", current.fcfYield, "ratio"],
  ];
  return metrics.map(([metric, label, value, unit]) => ({
    recommendation_id: rec.id,
    metric,
    label,
    value,
    unit,
    period: "TTM at recommendation date",
    source: "SEC XBRL / Yahoo Finance",
    as_of: rec.recommendationDate,
  }));
}

function technicalRowsFor(rec: AlphaRecommendation, report: AlphaReport): Json[] {
  const technical: Array<[string, string, number | null, string]> = [
    ["sma50", "50-day moving average", report.snapshot.technical.sma50, "currency"],
    ["sma200", "200-day moving average", report.snapshot.technical.sma200, "currency"],
    ["rsi14", "RSI(14)", report.snapshot.technical.rsi14, "index"],
    [
      "macd_histogram_pct",
      "MACD histogram",
      report.snapshot.technical.macdHistogramPct,
      "percent_of_price",
    ],
    [
      "relative_strength_3m",
      "3M excess return vs SPY",
      report.snapshot.technical.relativeStrength3m,
      "ratio",
    ],
    [
      "relative_strength_6m",
      "6M excess return vs SPY",
      report.snapshot.technical.relativeStrength6m,
      "ratio",
    ],
    [
      "relative_strength_12m",
      "12M excess return vs SPY",
      report.snapshot.technical.relativeStrength12m,
      "ratio",
    ],
    ["support20", "20-session support", report.snapshot.technical.support20, "currency"],
    [
      "resistance20",
      "20-session resistance",
      report.snapshot.technical.resistance20,
      "currency",
    ],
    ["drawdown52", "Drawdown from 52-week high", report.snapshot.technical.drawdown52, "ratio"],
  ];
  return technical.map(([metric, label, value, unit]) => ({
    recommendation_id: rec.id,
    metric,
    label,
    value,
    unit,
    period: "At recommendation date",
  }));
}

async function insertReports(
  client: Client,
  reports: AlphaReport[],
): Promise<number> {
  let written = 0;
  for (let index = 0; index < reports.length; index += 5) {
    const batch = reports.slice(index, index + 5);
    await transaction(client, `reports ${index + batch.length}/${reports.length}`, async () => {
      const reportRows = batch.map((report) => ({
        id: report.id,
        recommendation_id: report.recommendationId,
        ticker: report.ticker,
        report_version: report.reportVersion,
        generator: report.generator,
        ai_assisted: report.aiAssisted,
        generated_at: report.generatedAt,
        data_as_of: report.dataAsOf,
        immutable: report.immutable,
        content_hash: report.contentHash,
        archive_label: report.archiveLabel,
        sections: report.sections,
        snapshot: report.snapshot,
        sources: report.sources,
        disclaimer: report.disclaimer,
      }));
      const sectionRows = batch.flatMap((report) =>
        report.sections.map((section, ordinal) => ({
          report_id: report.id,
          section_key: section.key,
          title: section.title,
          ordinal,
          paragraphs: section.paragraphs,
          bullets: section.bullets ?? null,
          metrics: section.metrics ?? null,
          table_data: section.table ?? null,
        })),
      );
      await upsert(client, "alpha_reports", reportRows, "id", {
        batchSize: 5,
        updateColumns: [],
      });
      await upsert(client, "alpha_report_sections", sectionRows, "report_id,section_key", {
        batchSize: 40,
        updateColumns: [],
      });
    });
    written += batch.length;
  }
  return written;
}

async function syncAlpha() {
  if (!process.env.SUPABASE_DB_PASSWORD) {
    throw new Error("SUPABASE_DB_PASSWORD is not configured");
  }
  const index = readJson<AlphaIndex>(path.join(ALPHA, "index.json"));
  if (!index) throw new Error("Alpha index is missing; run pnpm alpha:build");
  const audit =
    readJson<AuditEvent[]>(path.join(ALPHA, "audit-log.json")) ?? [];
  const recommendations = index.recommendations.flatMap((summary) => {
    const rec = readJson<AlphaRecommendation>(
      path.join(RECOMMENDATIONS, `${summary.id}.json`),
    );
    return rec ? [rec] : [];
  });
  const reports = recommendations.flatMap((rec) => {
    const report = readReport(rec.id);
    return report ? [report] : [];
  });
  console.log(
    `[alpha:sync] loaded ${recommendations.length} recommendations and ${reports.length} reports`,
  );

  const client = new Client({
    host:
      process.env.SUPABASE_DB_HOST ||
      "aws-0-ap-northeast-1.pooler.supabase.com",
    port: 6543,
    user: process.env.SUPABASE_DB_USER || "postgres.fqzfmvnmmiisvtgnsyqa",
    password: process.env.SUPABASE_DB_PASSWORD,
    database: "postgres",
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });
  await client.connect();
  try {
    await transaction(client, "cycles", () =>
      upsert(
        client,
        "alpha_recommendation_cycles",
        index.cycles.map((cycle) => ({
          id: cycle.id,
          scheduled_date: cycle.scheduledDate,
          recommendation_date: cycle.recommendationDate,
          entry_date: cycle.entryDate,
          track: cycle.track,
          picks: cycle.picks,
          eligible: cycle.eligible,
          scored: cycle.scored,
          status: cycle.status,
          methodology_version: cycle.methodologyVersion,
          backtest_version: cycle.backtestVersion,
          weight_profile: cycle.weightProfile,
          weights: cycle.weights,
          archive_version: archiveVersion(cycle.id),
          created_at: cycle.createdAt,
        })),
        "id",
        { batchSize: 50 },
      ),
    );

    await transaction(client, "recommendations", () =>
      upsert(
        client,
        "alpha_recommendations",
        recommendations.map(recommendationRow),
        "id",
        {
          batchSize: 50,
          updateColumns: [
            "status",
            "exit_date",
            "exit_price",
            "exit_reason",
            "holding_days",
            "gross_return",
            "net_return",
            "annualized_return",
            "outcome",
            "updated_at",
          ],
        },
      ),
    );

    const ids = recommendations.map((rec) => rec.id);
    const priceRows: Json[] = [];
    const tradeRows: Json[] = [];
    const sourceRows: Json[] = [];
    const factorRows: Json[] = [];
    const fundamentalRows: Json[] = [];
    const technicalRows: Json[] = [];
    for (const rec of recommendations) {
      factorRows.push(...factorRowsFor(rec));
      const prices = readJson<PricePoint[]>(
        path.join(process.cwd(), "data", "processed", rec.ticker, "prices.json"),
      );
      const entry = prices?.find((point) => point.d === rec.entryDate);
      priceRows.push({
        recommendation_id: rec.id,
        price_date: rec.entryDate,
        open: entry?.o ?? null,
        high: entry?.h ?? null,
        low: entry?.l ?? null,
        close: rec.entryPrice,
        basis: "split-adjusted close",
      });
      if (rec.exitDate && rec.exitPrice != null) {
        const exit = prices?.find((point) => point.d === rec.exitDate);
        priceRows.push({
          recommendation_id: rec.id,
          price_date: rec.exitDate,
          open: exit?.o ?? null,
          high: exit?.h ?? null,
          low: exit?.l ?? null,
          close: rec.exitPrice,
          basis: "split-adjusted close",
        });
      }
      tradeRows.push({
        id: `${rec.id}-entry`,
        recommendation_id: rec.id,
        execution_type: "entry",
        execution_date: rec.entryDate,
        price: rec.entryPrice,
        reason: "next-session open",
        cost_bps: 20,
      });
      if (rec.exitDate && rec.exitPrice != null) {
        tradeRows.push({
          id: `${rec.id}-exit`,
          recommendation_id: rec.id,
          execution_type: "exit",
          execution_date: rec.exitDate,
          price: rec.exitPrice,
          reason: rec.exitReason ?? "exit",
          cost_bps: 20,
        });
      }
      const report = reports.find((item) => item.id === rec.id);
      if (!report) continue;
      fundamentalRows.push(...fundamentalRowsFor(rec, report));
      technicalRows.push(...technicalRowsFor(rec, report));
      report.sources.forEach((source, sourceIndex) => {
        sourceRows.push({
          id: sourceId(rec.id, sourceIndex),
          recommendation_id: rec.id,
          name: source.name,
          publisher: source.publisher,
          url: source.url,
          source_date: source.date,
          retrieved_at: source.retrievedAt,
          note: source.note,
        });
      });
    }

    await transaction(client, "factor snapshots", () =>
      upsert(client, "alpha_factor_snapshots", factorRows, "recommendation_id,factor", {
        batchSize: 50,
        updateColumns: [],
      }),
    );
    await transaction(client, "price history", () =>
      upsert(client, "alpha_price_history", priceRows, "recommendation_id,price_date", {
        batchSize: 100,
        updateColumns: [],
      }),
    );
    await transaction(client, "fundamental snapshots", () =>
      upsert(
        client,
        "alpha_fundamental_snapshots",
        fundamentalRows,
        "recommendation_id,metric",
        { batchSize: 100, updateColumns: [] },
      ),
    );
    await transaction(client, "technical snapshots", () =>
      upsert(
        client,
        "alpha_technical_snapshots",
        technicalRows,
        "recommendation_id,metric",
        { batchSize: 100, updateColumns: [] },
      ),
    );
    await transaction(client, "trade executions", () =>
      upsert(client, "alpha_trade_executions", tradeRows, "id", {
        batchSize: 100,
        updateColumns: [],
      }),
    );
    await transaction(client, "data sources", () =>
      upsert(client, "alpha_data_sources", sourceRows, "id", {
        batchSize: 100,
        updateColumns: [],
      }),
    );

    const performance: Json[] = [];
    for (const range of ["1Y", "3Y", "5Y"] as const) {
      performance.push(
        ...performanceRows(
          index.performance.ranges[range],
          range,
          index.methodologyVersion,
          index.backtestVersion,
          index.dataDate,
        ),
      );
    }
    performance.push(
      {
        track: "paper",
        range_key: "live",
        metric: "active",
        value: index.performance.paper.active,
        unit: "count",
        sample_size: index.performance.paper.recommendations,
        methodology_version: index.methodologyVersion,
        backtest_version: index.backtestVersion,
        as_of: index.dataDate,
      },
      {
        track: "paper",
        range_key: "live",
        metric: "recommendations",
        value: index.performance.paper.recommendations,
        unit: "count",
        sample_size: index.performance.paper.recommendations,
        methodology_version: index.methodologyVersion,
        backtest_version: index.backtestVersion,
        as_of: index.dataDate,
      },
    );
    await transaction(client, "performance metrics", () =>
      upsert(
        client,
        "alpha_performance_metrics",
        performance,
        "track,range_key,metric",
        { batchSize: 100 },
      ),
    );

    const existingReports = new Set(
      (
        await client.query<{ id: string }>(
          "select id from public.alpha_reports where id = any($1::text[])",
          [ids],
        )
      ).rows.map((row) => row.id),
    );
    const pendingReports = reports.filter(
      (report) => !existingReports.has(report.id),
    );
    if (pendingReports.length) {
      await insertReports(client, pendingReports);
    }

    const auditRows = audit.map((event) => ({
      id: crypto
        .createHash("sha256")
        .update(`${event.at}|${event.entity}|${event.id}|${event.action}|${event.detail}`)
        .digest("hex")
        .slice(0, 32),
      entity: event.entity,
      entity_id: event.id,
      action: event.action,
      detail: event.detail,
      created_at: event.at,
    }));
    if (auditRows.length) {
      await transaction(client, "audit log", () =>
        upsert(client, "alpha_audit_logs", auditRows, "id", {
          batchSize: 100,
          updateColumns: [],
        }),
      );
    }

    console.log(
      `[alpha:sync] ${recommendations.length} recommendations, ${pendingReports.length} new reports, ${performance.length} performance rows`,
    );
  } finally {
    await client.end().catch(() => undefined);
  }
}

let attempt = 0;

async function run() {
  attempt += 1;
  try {
    await syncAlpha();
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    const retryable =
      code === "ECONNRESET" ||
      code === "ETIMEDOUT" ||
      code === "EPIPE" ||
      code === "57P01" ||
      code === "08006";
    if (retryable && attempt < 3) {
      console.warn(
        `[alpha:sync] connection lost (${code}); resuming from committed work (attempt ${attempt}/3)`,
      );
      await new Promise((resolve) => setTimeout(resolve, 5_000 * attempt));
      return run();
    }
    throw error;
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
