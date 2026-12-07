import { createHash } from "node:crypto";
import type { PricePoint, RangePricePoint } from "@/lib/schemas";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatMultiple,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import { macd, obvSlope, relativeVolume, rsi, sma } from "@/lib/scoring-v2/indicators";
import type { AlphaCompany, AlphaFilingRef, PointInTimeSnapshot } from "./engine";
import {
  ALPHA_COST_BPS,
  ALPHA_MAX_HOLDING_DAYS,
  ALPHA_REPORT_VERSION,
  financialRowsAsOf,
  latestFilingsAsOf,
} from "./engine";
import type {
  AlphaFactorKey,
  AlphaFinancialRow,
  AlphaRecommendation,
  AlphaReport,
  AlphaReportSection,
  AlphaReportSnapshot,
  AlphaTechnicalSnapshot,
} from "./types";

function toRangePoints(points: PricePoint[]): RangePricePoint[] {
  return points.map((point) => ({
    t: Math.floor(new Date(`${point.d}T00:00:00Z`).getTime() / 1000),
    o: point.o,
    h: point.h,
    l: point.l,
    c: point.c,
    v: point.v,
  }));
}

function rollingAverage(values: number[], window: number): number[] {
  const out: number[] = [];
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) {
    sum += values[index];
    if (index >= window) sum -= values[index - window];
    out.push(index >= window - 1 ? sum / window : Number.NaN);
  }
  return out;
}

function excess(
  stock: RangePricePoint[],
  benchmark: RangePricePoint[],
  days: number,
): number | null {
  const stockReturn = returnOverDays(stock, days);
  const benchmarkReturn = returnOverDays(benchmark, days);
  return stockReturn == null || benchmarkReturn == null
    ? null
    : stockReturn - benchmarkReturn;
}

function returnOverDays(
  points: RangePricePoint[],
  days: number,
): number | null {
  if (!points.length) return null;
  const last = points[points.length - 1];
  const cutoff =
    last.t - days * 86_400;
  const start = points.find((point) => point.t >= cutoff) ?? points[0];
  if (!start || start.c <= 0) return null;
  return last.c / start.c - 1;
}

function technicalSnapshot(
  snapshot: PointInTimeSnapshot,
  benchmark: PricePoint[],
  asOf: string,
): AlphaTechnicalSnapshot {
  const points = toRangePoints(snapshot.pricePoints);
  const closes = points.map((point) => point.c);
  const benchmarkPoints = toRangePoints(
    benchmark.filter((point) => point.d <= asOf),
  );
  const recent = snapshot.pricePoints.slice(-252);
  const closeSeries = recent.map((point) => point.c);
  const sma50SeriesValues = rollingAverage(closeSeries, 50);
  const sma200SeriesValues = rollingAverage(closeSeries, 200);
  const benchmarkByDate = new Map(
    benchmarkPoints.map((point) => [
      new Date(point.t * 1000).toISOString().slice(0, 10),
      point.c,
    ]),
  );
  const benchmarkSeries = recent.map((point) => ({
    date: point.d,
    close: benchmarkByDate.get(point.d) ?? 0,
  }));
  const high52 = recent.length
    ? Math.max(...recent.map((point) => point.h))
    : null;
  const low52 = recent.length
    ? Math.min(...recent.map((point) => point.l))
    : null;
  const last20 = snapshot.pricePoints.slice(-20);
  const macdResult = macd(closes);
  const close = closes[closes.length - 1] ?? null;
  return {
    asOf,
    close: close ?? 0,
    sma50: sma(closes, 50),
    sma200: sma(closes, 200),
    rsi14: rsi(closes, 14),
    macdHistogramPct:
      macdResult && close
        ? (macdResult.histogram / close) * 100
        : null,
    relativeStrength3m: excess(points, benchmarkPoints, 91),
    relativeStrength6m: excess(points, benchmarkPoints, 182),
    relativeStrength12m: excess(points, benchmarkPoints, 365),
    relativeVolume: relativeVolume(points, 50),
    obvSlope: obvSlope(points, 20),
    support20: last20.length ? Math.min(...last20.map((point) => point.l)) : null,
    resistance20: last20.length
      ? Math.max(...last20.map((point) => point.h))
      : null,
    high52,
    low52,
    drawdown52:
      high52 != null && close != null && high52 > 0
        ? close / high52 - 1
        : null,
    priceSeries: recent.map((point) => ({
      date: point.d,
      close: point.c,
    })),
    sma50Series: recent.map((point, index) => ({
      date: point.d,
      close: Number.isFinite(sma50SeriesValues[index])
        ? sma50SeriesValues[index]
        : null,
    })),
    sma200Series: recent.map((point, index) => ({
      date: point.d,
      close: Number.isFinite(sma200SeriesValues[index])
        ? sma200SeriesValues[index]
        : null,
    })),
    benchmarkSeries,
  };
}

function quarterlyRowLabel(row: AlphaFinancialRow): string {
  return row.label;
}

function availabilityFor(
  company: AlphaCompany,
  row: { reportDate: string; publishDate?: string | null },
): string {
  return (
    company.financialAvailability[row.reportDate] ??
    row.publishDate ??
    row.reportDate
  );
}

function quarterlyRows(
  snapshot: PointInTimeSnapshot,
  company: AlphaCompany,
): AlphaFinancialRow[] {
  return snapshot.quarterly.slice(-8).map((row) => ({
    label: `${row.period} FY${String(row.fyear).slice(-2)}`,
    periodEnd: row.reportDate,
    published: availabilityFor(company, row),
    revenue: row.revenue,
    ebitda: row.ebitda,
    netIncome: row.netIncome,
    epsDiluted: row.epsDiluted,
    roe: row.roe,
    roic: row.roic,
    debtToEquity:
      row.totalDebt != null && row.totalEquity != null && row.totalEquity !== 0
        ? row.totalDebt / row.totalEquity
        : null,
    freeCashFlow: row.freeCashFlow,
  }));
}

function topEvidence(
  recommendation: AlphaRecommendation,
  key: AlphaFactorKey,
  limit = 3,
): string[] {
  const factor = recommendation.factorSnapshots.find((item) => item.key === key);
  if (!factor) return [];
  return factor.evidence
    .filter((item) => item.available)
    .sort(
      (a, b) =>
        (b.points ?? 0) / Math.max(1, b.maxPoints) -
        (a.points ?? 0) / Math.max(1, a.maxPoints),
    )
    .slice(0, limit)
    .map((item) => {
      const value =
        item.value == null
          ? "not available"
          : typeof item.value === "string"
            ? item.value
            : `${item.value}${item.unit === "%" ? "%" : ` ${item.unit}`}`;
      return `${item.label}: ${value} (${item.points ?? 0}/${item.maxPoints} pts)`;
    });
}

function factorSentence(recommendation: AlphaRecommendation): string {
  const included = recommendation.factorSnapshots.filter((factor) => factor.included);
  return included
    .map(
      (factor) =>
        `${factor.label} ${factor.score?.toFixed(1) ?? "N/A"} (${Math.round(
          factor.coverage * 100,
        )}% coverage)`,
    )
    .join("; ");
}

function targetMethod(recommendation: AlphaRecommendation): string {
  return `The target is ${formatPercent(
    recommendation.targetPct,
  )} above entry and the stop is ${formatPercent(
    recommendation.stopPct,
  )} below entry. Both are derived from 14-session ATR as a percentage of the entry close: target = max(8%, min(20%, 2.5 × ATR%)), stop = max(4%, min(12%, 1.25 × ATR%)). At entry, ATR was ${formatPercent(
    recommendation.atrPct,
  )} of price. This is a trade-management rule; it is not a new stock-scoring factor and does not use analyst price targets.`;
}

function filingSource(
  filing: AlphaFilingRef | null,
  form: string,
  retrievedAt: string,
): AlphaReport["sources"][number] | null {
  if (!filing) return null;
  return {
    name: `SEC ${form} filed ${filing.filed}`,
    publisher: "SEC EDGAR",
    url: filing.url,
    date: filing.filed,
    retrievedAt,
    note: "Latest filing of this form published on or before the recommendation date.",
  };
}

export function buildAlphaReport(args: {
  recommendation: AlphaRecommendation;
  company: AlphaCompany;
  snapshot: PointInTimeSnapshot;
  benchmark: PricePoint[];
  sectorEtf: string;
  sectorBenchmark: PricePoint[];
  generatedAt: string;
  dataRetrievedAt: string;
  segments: AlphaReportSnapshot["segments"];
}): AlphaReport {
  const {
    recommendation,
    company,
    snapshot,
    benchmark,
    sectorEtf,
    generatedAt,
    dataRetrievedAt,
    segments,
  } = args;
  const technical = technicalSnapshot(
    snapshot,
    benchmark,
    recommendation.recommendationDate,
  );
  const annual = financialRowsAsOf(snapshot.annual);
  const annualSource = snapshot.annual.slice(-5);
  annual.forEach((row, index) => {
    const source = annualSource[index];
    if (source) row.published = availabilityFor(company, source);
  });
  const quarterly = quarterlyRows(snapshot, company);
  const metrics = snapshot.data.metrics;
  const tenK = latestFilingsAsOf(
    company.filings,
    recommendation.recommendationDate,
    ["10-K", "20-F"],
  );
  const tenQ = latestFilingsAsOf(
    company.filings,
    recommendation.recommendationDate,
    ["10-Q", "6-K"],
  );
  const includedFactors = recommendation.factorSnapshots.filter(
    (factor) => factor.included,
  );
  const growth = recommendation.factorSnapshots.find(
    (factor) => factor.key === "growth",
  );
  const quality = recommendation.factorSnapshots.find(
    (factor) => factor.key === "quality",
  );
  const valuation = recommendation.factorSnapshots.find(
    (factor) => factor.key === "valuation",
  );
  const technicalFactor = recommendation.factorSnapshots.find(
    (factor) => factor.key === "technical",
  );
  const latestQ = snapshot.quarterly.at(-1) ?? null;
  const latestAnnual = snapshot.annual.at(-1) ?? null;
  const growthScoreText = growth?.included
    ? `Growth ${growth.score?.toFixed(1)}`
    : `Growth ${growth?.score?.toFixed(1) ?? "N/A"} (provisional; excluded from this composite because point-in-time consensus inputs are unavailable or coverage is below the existing 70% threshold)`;
  const splitNote =
    recommendation.cumulativeSplitFactor !== 1
      ? ` The prices shown are split-adjusted to the current basis; the original traded entry was ${formatCurrency(
          recommendation.rawEntryPrice,
          2,
        )} (split factor ${recommendation.cumulativeSplitFactor.toFixed(
          4,
        )}).`
      : "";
  const overview = [
    `${recommendation.name} (${recommendation.ticker}) was selected on ${formatDate(
      recommendation.recommendationDate,
    )} at rank ${recommendation.selectionRank} of ${recommendation.eligibleCount} eligible companies by the existing StockMonk 4-factor composite. The composite was ${recommendation.composite?.toFixed(
      1,
    )} (${recommendation.compositeClassification}); the included factors were ${factorSentence(
      recommendation,
    )}. ${growthScoreText}.`,
    `Entry is modelled at the ${formatDate(
      recommendation.entryDate,
    )} opening price of ${formatCurrency(
      recommendation.entryPrice,
      2,
    )}. Target ${formatCurrency(
      recommendation.targetPrice,
      2,
    )}, stop ${formatCurrency(
      recommendation.stopLoss,
      2,
    )}, maximum holding ${ALPHA_MAX_HOLDING_DAYS} calendar days, risk/reward ${formatMultiple(
      recommendation.riskReward,
    )}.${splitNote} The recommendation is ${recommendation.status.toUpperCase()} and labelled ${
      recommendation.archiveLabel
    }.`,
  ];
  const fundamentals = [
    `The most recent point-in-time statement available on the recommendation date was ${
      latestQ
        ? `${latestQ.period} FY${String(latestQ.fyear).slice(-2)} for the period ended ${formatDate(
            latestQ.reportDate,
          )}, published ${formatDate(
            availabilityFor(company, latestQ),
          )}`
        : latestAnnual
          ? `FY${String(latestAnnual.fyear).slice(-2)} for the period ended ${formatDate(
              latestAnnual.reportDate,
            )}, published ${formatDate(
              availabilityFor(company, latestAnnual),
            )}`
          : "not available in the current extract"
    }. Only filings published on or before ${formatDate(
      recommendation.recommendationDate,
    )} are used in this report.`,
    `At that date, trailing revenue was ${formatCompactCurrency(
      metrics.revenueTtm,
    )} (${formatSignedPercent(
      metrics.revenueGrowthTtm,
    )} year over year), EBITDA ${formatCompactCurrency(
      metrics.ebitdaTtm,
    )}, net income (profit after tax) ${formatCompactCurrency(
      latestQ?.netIncome ?? latestAnnual?.netIncome,
    )}, diluted EPS ${formatCurrency(
      metrics.epsTtm,
      2,
    )}, and free cash flow ${formatCompactCurrency(
      metrics.freeCashFlowTtm,
    )}. ROIC is used as the return-on-capital-employed proxy. The point-in-time multiples were ${formatMultiple(
      metrics.pe,
    )} trailing earnings, ${formatMultiple(
      metrics.evEbitda,
    )} EV/EBITDA, ${formatMultiple(
      metrics.evSales,
    )} EV/Sales and ${formatMultiple(metrics.pfcf)} P/FCF.`,
  ];
  const businessQuality = [
    segments
      ? `The latest segment disclosure available by the recommendation date was dated ${formatDate(
          segments.asOf,
        )}: ${segments.slices
          .slice(0, 4)
          .map(
            (slice) =>
              `${slice.name} ${formatPercent(slice.share)} of revenue`,
          )
          .join(", ")}.`
      : `No segment disclosure dated on or before the recommendation date is stored in the current extract. The analysis therefore uses the consolidated revenue and margin profile only.`,
    `The peer set is ${recommendation.peer.tickers
      .slice(0, 6)
      .join(", ")}. Peer median revenue growth was ${formatPercent(
      recommendation.peer.median.revenueGrowth,
    )}, operating margin ${formatPercent(
      recommendation.peer.median.operatingMargin,
    )}, ROIC ${formatPercent(
      recommendation.peer.median.roic,
    )} and market cap ${formatCompactCurrency(
      recommendation.peer.median.marketCap,
    )}. ${recommendation.ticker}'s operating margin ranked in the ${Math.round(
      recommendation.peer.percentile.operatingMargin ?? 0,
    )}th percentile of that peer set and its market cap in the ${Math.round(
      recommendation.peer.percentile.marketCap ?? 0,
    )}th percentile.`,
  ];
  const businessBullets = [
    {
      title: "Business overview",
      detail: `${recommendation.name} operates in ${recommendation.industry} within ${recommendation.sector}. ${
        segments
          ? `At the recommendation date the reported mix was ${segments.slices
              .slice(0, 3)
              .map(
                (slice) =>
                  `${slice.name} ${formatPercent(slice.share)}`,
              )
              .join(", ")}.`
          : "The company reported one consolidated revenue line."
      }`,
    },
    {
      title: "Competitive advantages",
      detail:
        topEvidence(recommendation, "quality", 3).join(" · ") ||
        "Quality evidence is incomplete in the point-in-time extract.",
    },
    {
      title: "Industry position",
      detail: `Operating margin ${formatPercent(
        metrics.operatingMargin,
      )} versus a peer median of ${formatPercent(
        recommendation.peer.median.operatingMargin,
      )}; ROIC ${formatPercent(
        metrics.roic,
      )} versus ${formatPercent(recommendation.peer.median.roic)}.`,
    },
    {
      title: "Growth drivers",
      detail:
        topEvidence(recommendation, "growth", 3).join(" · ") ||
        "Growth evidence is unavailable or provisional.",
    },
    {
      title: "Management quality",
      detail:
        topEvidence(recommendation, "quality", 2)
          .filter((item) => /share|buyback|dividend|capex/i.test(item))
          .join(" · ") ||
        "Capital-allocation evidence is limited to the reported cash-flow and dilution data.",
    },
    {
      title: "Financial quality",
      detail: `Net debt ${formatCompactCurrency(
        metrics.netDebt,
      )}; net debt/EBITDA ${formatMultiple(
        metrics.netDebtToEbitda,
      )}; free-cash-flow margin ${formatPercent(
        metrics.fcfMargin,
      )}; CFO/net income and accrual evidence are scored in the quality factor.`,
    },
  ];
  const technicalText = [
    `At the recommendation close of ${formatCurrency(
      technical.close,
      2,
    )}, the price was ${
      technical.sma50 != null && technical.close > technical.sma50
        ? "above"
        : "below"
    } its 50-day average (${formatCurrency(
      technical.sma50,
      2,
    )}) and ${
      technical.sma200 != null && technical.close > technical.sma200
        ? "above"
        : "below"
    } its 200-day average (${formatCurrency(
      technical.sma200,
      2,
    )}). RSI(14) was ${technical.rsi14?.toFixed(1) ?? "N/A"}; the MACD histogram was ${
      technical.macdHistogramPct?.toFixed(2) ?? "N/A"
    }% of price.`,
    `Three-, six- and twelve-month excess returns versus SPY were ${formatSignedPercent(
      technical.relativeStrength3m,
    )}, ${formatSignedPercent(
      technical.relativeStrength6m,
    )} and ${formatSignedPercent(
      technical.relativeStrength12m,
    )}. Relative volume was ${formatMultiple(
      technical.relativeVolume,
    )} and the 20-session on-balance-volume slope was ${
      technical.obvSlope?.toFixed(3) ?? "N/A"
    }; the 20-session support was ${formatCurrency(
      technical.support20,
      2,
    )} and resistance ${formatCurrency(
      technical.resistance20,
      2,
    )}. The stock was ${formatPercent(
      technical.drawdown52,
    )} from its 52-week high.`,
  ];
  const thesisSignals = [
    ...topEvidence(recommendation, "growth", 2),
    ...topEvidence(recommendation, "quality", 2),
    ...topEvidence(recommendation, "valuation", 2),
    ...topEvidence(recommendation, "technical", 2),
  ];
  const technicalSignals = [
    technical.sma50 != null && technical.close > technical.sma50
      ? "Price above the 50-day average"
      : "Price below the 50-day average",
    technical.sma200 != null && technical.close > technical.sma200
      ? "Price above the 200-day average"
      : "Price below the 200-day average",
    technical.rsi14 != null && technical.rsi14 >= 50
      ? `RSI(14) at ${technical.rsi14.toFixed(1)}, in the constructive half of its range`
      : `RSI(14) at ${technical.rsi14?.toFixed(1) ?? "N/A"}`,
    technical.relativeStrength6m != null &&
    technical.relativeStrength6m > 0
      ? `Six-month relative strength ${formatSignedPercent(
          technical.relativeStrength6m,
        )} versus SPY`
      : `Six-month relative strength ${formatSignedPercent(
          technical.relativeStrength6m,
        )} versus SPY`,
  ];
  const thesis = [
    `The recommendation is a pure output of the existing StockMonk scoring engine. ${recommendation.ticker} ranked in the top ${recommendation.selectionRank} of the eligible universe after liquidity and data-completeness filters. The composite uses the existing weights: growth ${(recommendation.weights.growth * 100).toFixed(0)}%, quality ${(recommendation.weights.quality * 100).toFixed(0)}%, valuation ${(recommendation.weights.valuation * 100).toFixed(0)}% and technical ${(recommendation.weights.technical * 100).toFixed(0)}%, with the existing 70% coverage rule and at least two included factors. No additional factor, Alpha Score or bespoke ranking rule was introduced; the weight profile is ${recommendation.weightProfile}.`,
    `The strongest available evidence at the recommendation date was: ${
      thesisSignals.slice(0, 6).join(" · ") || "limited to the factors shown above"
    }. ${includedFactors.length < 4 ? `The composite included ${includedFactors.length} factors; growth is shown separately as a provisional factor where coverage is below the existing 70% threshold.` : "All four factors met the existing coverage threshold."}`,
  ];
  const thesisPillars = [
    {
      title: "Growth evidence",
      detail: growth?.included
        ? `Growth score ${growth.score?.toFixed(1)} with ${Math.round(
            growth.coverage * 100,
          )}% coverage. ${topEvidence(recommendation, "growth", 3).join(" · ")}`
        : `Growth score ${growth?.score?.toFixed(1) ?? "N/A"} with ${Math.round(
            (growth?.coverage ?? 0) * 100,
          )}% coverage. It is excluded from this composite by the existing 70% coverage rule. The reported growth evidence is still shown for context.`,
      evidence: topEvidence(recommendation, "growth", 3),
    },
    {
      title: "Quality evidence",
      detail: quality
        ? `Quality score ${quality.score?.toFixed(1)} with ${Math.round(
            quality.coverage * 100,
          )}% coverage. ${topEvidence(recommendation, "quality", 3).join(" · ")}`
        : "Quality evidence is unavailable.",
      evidence: topEvidence(recommendation, "quality", 3),
    },
    {
      title: "Valuation evidence",
      detail: valuation
        ? `Valuation score ${valuation.score?.toFixed(1)} with ${Math.round(
            valuation.coverage * 100,
          )}% coverage. ${topEvidence(recommendation, "valuation", 3).join(" · ")}`
        : "Valuation evidence is unavailable.",
      evidence: topEvidence(recommendation, "valuation", 3),
    },
    {
      title: "Technical evidence",
      detail: technicalFactor
        ? `Technical score ${technicalFactor.score?.toFixed(1)}. ${technicalSignals.join("; ")}.`
        : "Technical evidence is unavailable.",
      evidence: topEvidence(recommendation, "technical", 3),
    },
  ];
  const thesisSection: AlphaReportSection = {
    key: "thesis",
    title: "Investment thesis",
    paragraphs: thesis,
    bullets: [
      ...thesisPillars.map((pillar) => ({
        title: pillar.title,
        detail: pillar.detail,
      })),
      {
        title: "Short-term catalysts",
        detail: `${technicalSignals.join("; ")}. The model targets ${formatPercent(
          recommendation.targetPct,
        )} over up to ${ALPHA_MAX_HOLDING_DAYS} days; no news or analyst forecast is assumed.`,
      },
      {
        title: "Sector and market context",
        detail: `The peer median operating margin was ${formatPercent(
          recommendation.peer.median.operatingMargin,
        )} and median revenue growth ${formatPercent(
          recommendation.peer.median.revenueGrowth,
        )}. The recommendation needs the company's reported growth and margin to stay at or above that peer context.`,
      },
      {
        title: "Thesis invalidation",
        detail: `A daily close at or below ${formatCurrency(
          recommendation.stopLoss,
          2,
        )} invalidates the trade and is modelled as the stop. At the next cycle, losing quality, valuation or technical inclusion under the existing coverage rule would remove the name from the eligible set. The maximum holding period is ${ALPHA_MAX_HOLDING_DAYS} days.`,
      },
    ],
    metrics: [
      {
        label: "Expected holding",
        value: `Up to ${ALPHA_MAX_HOLDING_DAYS} days`,
      },
      {
        label: "Potential upside to target",
        value: formatPercent(recommendation.targetPct),
      },
      {
        label: "Downside to stop",
        value: formatPercent(-recommendation.stopPct),
      },
      {
        label: "Risk / reward",
        value: formatMultiple(recommendation.riskReward),
      },
    ],
  };
  const sources = [
    filingSource(tenK, tenK?.form ?? "10-K", dataRetrievedAt),
    filingSource(tenQ, tenQ?.form ?? "10-Q", dataRetrievedAt),
    {
      name: "Yahoo Finance split-adjusted daily OHLC",
      publisher: "Yahoo Finance",
      url: `https://finance.yahoo.com/quote/${encodeURIComponent(
        recommendation.ticker,
      )}/history`,
      date: recommendation.recommendationDate,
      retrievedAt: dataRetrievedAt,
      note: "Price return basis; dividends are excluded. Prices are split-adjusted.",
    },
    {
      name: `${sectorEtf} sector ETF daily prices`,
      publisher: "Yahoo Finance",
      url: `https://finance.yahoo.com/quote/${encodeURIComponent(sectorEtf)}/history`,
      date: recommendation.recommendationDate,
      retrievedAt: dataRetrievedAt,
      note: "Sector benchmark used by the existing technical factor.",
    },
    {
      name: "SPY daily prices",
      publisher: "Yahoo Finance",
      url: "https://finance.yahoo.com/quote/SPY/history",
      date: recommendation.recommendationDate,
      retrievedAt: dataRetrievedAt,
      note: "Market benchmark and relative-strength input.",
    },
    {
      name: "StockMonk 4-factor methodology, version 2.1.0",
      publisher: "StockMonk",
      url: "/framework/scores",
      date: "2026-11-26",
      retrievedAt: dataRetrievedAt,
      note: "Growth, quality, valuation and technical definitions, weights and coverage rules. The methodology was not modified for Alpha.",
    },
  ].filter((source): source is NonNullable<typeof source> => source != null);

  const snapshotData: AlphaReportSnapshot = {
    annual,
    quarterly,
    current: {
      revenueTtm: metrics.revenueTtm,
      revenueGrowthTtm: metrics.revenueGrowthTtm,
      grossMargin: metrics.grossMargin,
      operatingMargin: metrics.operatingMargin,
      netMargin: metrics.netMargin,
      fcfMargin: metrics.fcfMargin,
      roic: metrics.roic,
      roe: metrics.roe,
      netDebt: metrics.netDebt,
      netDebtToEbitda: metrics.netDebtToEbitda,
      freeCashFlowTtm: metrics.freeCashFlowTtm,
      ebitdaTtm: metrics.ebitdaTtm,
      pe: metrics.pe,
      evEbitda: metrics.evEbitda,
      evSales: metrics.evSales,
      pfcf: metrics.pfcf,
      fcfYield: metrics.fcfYield,
    },
    valuation: {
      pe: metrics.pe,
      evEbitda: metrics.evEbitda,
      evSales: metrics.evSales,
      pfcf: metrics.pfcf,
      fcfYield: metrics.fcfYield,
      earningsYield:
        metrics.pe != null && metrics.pe > 0 ? 1 / metrics.pe : null,
    },
    segments,
    technical,
    peer: recommendation.peer,
    factorSnapshots: recommendation.factorSnapshots,
    composite: {
      score: recommendation.composite,
      coverage: recommendation.compositeCoverage,
      includedCoverage: snapshot.record.composite.includedCoverage,
      status: recommendation.compositeStatus,
      classification: recommendation.compositeClassification,
      factors: includedFactors.map((factor) => factor.key),
      weightProfile: recommendation.weightProfile,
      weights: recommendation.weights,
      formula: snapshot.record.composite.formula,
      minimumFactors: snapshot.record.composite.minimumFactors,
    },
  };
  const sections: AlphaReportSection[] = [
    {
      key: "overview",
      title: "Investment overview",
      paragraphs: overview,
      metrics: [
        { label: "Signal date", value: formatDate(recommendation.recommendationDate) },
        { label: "Entry date", value: formatDate(recommendation.entryDate) },
        {
          label: "Entry price (split-adjusted)",
          value: formatCurrency(recommendation.entryPrice, 2),
        },
        {
          label: "Original traded entry",
          value: formatCurrency(recommendation.rawEntryPrice, 2),
        },
        { label: "Target price", value: formatCurrency(recommendation.targetPrice, 2) },
        { label: "Stop-loss", value: formatCurrency(recommendation.stopLoss, 2) },
        { label: "Composite score", value: recommendation.composite?.toFixed(1) ?? "N/A" },
        {
          label: "Factor scores",
          value: recommendation.factorSnapshots
            .map((factor) => `${factor.label} ${factor.score?.toFixed(1) ?? "N/A"}`)
            .join(" · "),
        },
        { label: "Expected holding", value: `Up to ${ALPHA_MAX_HOLDING_DAYS} days` },
        { label: "Risk / reward", value: formatMultiple(recommendation.riskReward) },
      ],
    },
    {
      key: "fundamentals",
      title: "Company fundamentals",
      paragraphs: fundamentals,
      table: {
        columns: [
          "Period",
          "Revenue",
          "EBITDA",
          "Net income",
          "EPS",
          "ROE",
          "ROIC",
          "Debt/equity",
          "FCF",
        ],
        rows: annual.map((row) => [
          quarterlyRowLabel(row),
          formatCompactCurrency(row.revenue),
          formatCompactCurrency(row.ebitda),
          formatCompactCurrency(row.netIncome),
          formatCurrency(row.epsDiluted, 2),
          formatPercent(row.roe),
          formatPercent(row.roic),
          formatMultiple(row.debtToEquity),
          formatCompactCurrency(row.freeCashFlow),
        ]),
        caption: "Reported annual statements published on or before the recommendation date.",
      },
    },
    {
      key: "business-quality",
      title: "Business quality",
      paragraphs: businessQuality,
      bullets: businessBullets,
    },
    {
      key: "technical",
      title: "Technical analysis",
      paragraphs: technicalText,
      metrics: [
        { label: "Close", value: formatCurrency(technical.close, 2) },
        { label: "50-DMA", value: formatCurrency(technical.sma50, 2) },
        { label: "200-DMA", value: formatCurrency(technical.sma200, 2) },
        { label: "RSI(14)", value: technical.rsi14?.toFixed(1) ?? "N/A" },
        {
          label: "MACD histogram",
          value: technical.macdHistogramPct?.toFixed(2) ?? "N/A",
        },
        {
          label: "6M vs SPY",
          value: formatSignedPercent(technical.relativeStrength6m),
        },
        { label: "Support (20d)", value: formatCurrency(technical.support20, 2) },
        { label: "Resistance (20d)", value: formatCurrency(technical.resistance20, 2) },
      ],
    },
    thesisSection,
    {
      key: "valuation-targets",
      title: "Valuation and price targets",
      paragraphs: [
        targetMethod(recommendation),
        `The point-in-time multiples were ${formatMultiple(
          metrics.pe,
        )} trailing earnings, ${formatMultiple(
          metrics.evEbitda,
        )} EV/EBITDA, ${formatMultiple(
          metrics.evSales,
        )} EV/Sales and ${formatMultiple(
          metrics.pfcf,
        )} P/FCF, with a free-cash-flow yield of ${formatPercent(
          metrics.fcfYield,
        )}. No analyst target, forecast or post-recommendation news is used.`,
        `Execution assumptions: entry at the next session's opening price after the signal; ${ALPHA_COST_BPS} basis points round-trip cost; stop assumed first when target and stop are both touched in one daily candle; maximum holding ${ALPHA_MAX_HOLDING_DAYS} calendar days; price return basis excluding dividends.`,
      ],
      metrics: [
        { label: "Entry", value: formatCurrency(recommendation.entryPrice, 2) },
        { label: "ATR at entry", value: formatPercent(recommendation.atrPct) },
        { label: "Target", value: `${formatCurrency(recommendation.targetPrice, 2)} (${formatPercent(recommendation.targetPct)})` },
        { label: "Stop", value: `${formatCurrency(recommendation.stopLoss, 2)} (${formatPercent(-recommendation.stopPct)})` },
        { label: "Risk / reward", value: formatMultiple(recommendation.riskReward) },
      ],
    },
    {
      key: "sources",
      title: "Historical data sources",
      paragraphs: [
        `Snapshot generated ${generatedAt}. Market and filing data retrieved ${dataRetrievedAt}. Every figure in this report is limited to information published on or before ${formatDate(
          recommendation.recommendationDate,
        )}.`,
        "This report is an immutable snapshot. It is not updated when new statements, prices or news arrive. Corrections would require a separately versioned report with an audit record.",
      ],
      bullets: sources.map((source) => ({
        title: source.name,
        detail: `${source.publisher} · ${source.date ?? "undated"} · ${source.note} · ${source.url}`,
      })),
    },
  ];
  const reportForHash = {
    recommendationId: recommendation.id,
    ticker: recommendation.ticker,
    track: recommendation.track,
    reportVersion: ALPHA_REPORT_VERSION,
    generator: "stockmonk-alpha-research-engine-v1",
    aiAssisted: false,
    dataAsOf: recommendation.recommendationDate,
    sections,
    snapshot: snapshotData,
    sources,
    disclaimer:
      "Reconstructed simulation. Past or simulated performance does not guarantee future results. Stock recommendations involve market risk. Returns can differ because of execution, costs, liquidity and corporate actions. AI-assisted or model-generated interpretation is limited to the verified data shown here. This is research, not a guaranteed outcome or personalised investment advice.",
  };
  const contentHash = createHash("sha256")
    .update(JSON.stringify(reportForHash))
    .digest("hex");
  return {
    id: recommendation.id,
    recommendationId: recommendation.id,
    ticker: recommendation.ticker,
    name: recommendation.name,
    track: recommendation.track,
    reportVersion: ALPHA_REPORT_VERSION,
    generator: "stockmonk-alpha-research-engine-v1",
    aiAssisted: false,
    generatedAt,
    dataAsOf: recommendation.recommendationDate,
    immutable: true,
    contentHash,
    archiveLabel: recommendation.archiveLabel,
    sections,
    snapshot: snapshotData,
    sources,
    disclaimer: reportForHash.disclaimer,
  };
}

export function allReportMetrics(snapshot: AlphaReportSnapshot) {
  return {
    revenue: snapshot.current.revenueTtm,
    revenueGrowth: snapshot.current.revenueGrowthTtm,
    operatingMargin: snapshot.current.operatingMargin,
    roic: snapshot.current.roic,
    pe: snapshot.current.pe,
    evEbitda: snapshot.current.evEbitda,
    fcfYield: snapshot.current.fcfYield,
    rsi: snapshot.technical.rsi14,
    sma50: snapshot.technical.sma50,
    sma200: snapshot.technical.sma200,
  };
}
