export type AlphaTrack = "reconstructed" | "paper";
export type AlphaStatus = "active" | "closed";
export type AlphaOutcome = "WIN" | "LOSS" | "BREAKEVEN" | "PENDING";
export type AlphaExitReason =
  | "target"
  | "stop"
  | "max-holding"
  | "data-end";

export type AlphaFactorKey = "growth" | "quality" | "valuation" | "technical";

export type AlphaEvidence = {
  id: string;
  label: string;
  value: number | string | null;
  unit: string;
  period: string | null;
  source: string;
  formula: string;
  maxPoints: number;
  points: number | null;
  available: boolean;
  reason?: string;
};

export type AlphaFactorSnapshot = {
  key: AlphaFactorKey;
  label: string;
  weight: number;
  score: number | null;
  coverage: number;
  status: "complete" | "provisional";
  included: boolean;
  summary: string;
  evidence: AlphaEvidence[];
};

export type AlphaCycle = {
  id: string;
  scheduledDate: string;
  recommendationDate: string;
  entryDate: string;
  track: AlphaTrack;
  picks: number;
  eligible: number;
  scored: number;
  status: "open" | "closed";
  methodologyVersion: string;
  backtestVersion: string;
  weightProfile: string;
  weights: Record<AlphaFactorKey, number>;
  createdAt: string;
};

export type AlphaRecommendationSummary = {
  id: string;
  cycleId: string;
  ticker: string;
  name: string;
  sector: string;
  industry: string;
  exchange: string | null;
  track: AlphaTrack;
  status: AlphaStatus;
  recommendationDate: string;
  entryDate: string;
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  rawEntryPrice: number;
  rawTargetPrice: number;
  rawStopLoss: number;
  rawExitPrice: number | null;
  cumulativeSplitFactor: number;
  maxHoldingDays: number;
  exitDate: string | null;
  exitPrice: number | null;
  exitReason: AlphaExitReason | null;
  holdingDays: number | null;
  grossReturn: number | null;
  netReturn: number | null;
  annualizedReturn: number | null;
  outcome: AlphaOutcome;
  riskReward: number;
  targetPct: number;
  stopPct: number;
  atrPct: number;
  composite: number | null;
  compositeCoverage: number;
  compositeStatus: "complete" | "incomplete";
  compositeClassification: string;
  weightProfile: string;
  weights: Record<AlphaFactorKey, number>;
  factors: Record<
    AlphaFactorKey,
    { score: number | null; coverage: number; included: boolean; status: string }
  >;
  marketCap: number | null;
  dollarVolume: number | null;
  selectionRank: number;
  eligibleCount: number;
  reportPath: string;
  archiveLabel:
    | "RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY PUBLISHED"
    | "PAPER RECOMMENDATION";
  snapshotHash: string;
  createdAt: string;
  updatedAt: string;
};

export type AlphaRecommendation = AlphaRecommendationSummary & {
  factorSnapshots: AlphaFactorSnapshot[];
  peer: {
    tickers: string[];
    basis: string;
    median: {
      revenueGrowth: number | null;
      operatingMargin: number | null;
      grossMargin: number | null;
      roic: number | null;
      pe: number | null;
      evEbitda: number | null;
      marketCap: number | null;
    };
    percentile: {
      revenueGrowth: number | null;
      operatingMargin: number | null;
      grossMargin: number | null;
      roic: number | null;
      pe: number | null;
      evEbitda: number | null;
      marketCap: number | null;
    };
  };
  filters: {
    price: number;
    marketCap: number | null;
    dollarVolume: number | null;
    historySessions: number;
  };
  dataAsOf: string;
  financialDataAsOf: string | null;
  methodologyVersion: string;
  backtestVersion: string;
};

export type AlphaFinancialRow = {
  label: string;
  periodEnd: string;
  published: string | null;
  revenue: number | null;
  ebitda: number | null;
  netIncome: number | null;
  epsDiluted: number | null;
  roe: number | null;
  roic: number | null;
  debtToEquity: number | null;
  freeCashFlow: number | null;
};

export type AlphaReportMetric = {
  label: string;
  value: string;
  detail?: string;
};

export type AlphaReportSection = {
  key: string;
  title: string;
  paragraphs: string[];
  bullets?: Array<{ title: string; detail: string }>;
  metrics?: AlphaReportMetric[];
  table?: {
    columns: string[];
    rows: Array<Array<string | number | null>>;
    caption?: string;
  };
};

export type AlphaReportSource = {
  name: string;
  publisher: string;
  url: string;
  date: string | null;
  retrievedAt: string;
  note: string;
};

export type AlphaTechnicalSnapshot = {
  asOf: string;
  close: number;
  sma50: number | null;
  sma200: number | null;
  rsi14: number | null;
  macdHistogramPct: number | null;
  relativeStrength3m: number | null;
  relativeStrength6m: number | null;
  relativeStrength12m: number | null;
  relativeVolume: number | null;
  obvSlope: number | null;
  support20: number | null;
  resistance20: number | null;
  high52: number | null;
  low52: number | null;
  drawdown52: number | null;
  priceSeries: Array<{ date: string; close: number }>;
  sma50Series: Array<{ date: string; close: number | null }>;
  sma200Series: Array<{ date: string; close: number | null }>;
  benchmarkSeries: Array<{ date: string; close: number }>;
};

export type AlphaReportSnapshot = {
  annual: AlphaFinancialRow[];
  quarterly: AlphaFinancialRow[];
  current: {
    revenueTtm: number | null;
    revenueGrowthTtm: number | null;
    grossMargin: number | null;
    operatingMargin: number | null;
    netMargin: number | null;
    fcfMargin: number | null;
    roic: number | null;
    roe: number | null;
    netDebt: number | null;
    netDebtToEbitda: number | null;
    freeCashFlowTtm: number | null;
    ebitdaTtm: number | null;
    pe: number | null;
    evEbitda: number | null;
    evSales: number | null;
    pfcf: number | null;
    fcfYield: number | null;
  };
  valuation: {
    pe: number | null;
    evEbitda: number | null;
    evSales: number | null;
    pfcf: number | null;
    fcfYield: number | null;
    earningsYield: number | null;
  };
  segments: {
    asOf: string;
    label: string;
    slices: Array<{ name: string; revenue: number; share: number }>;
  } | null;
  technical: AlphaTechnicalSnapshot;
  peer: AlphaRecommendation["peer"];
  factorSnapshots: AlphaFactorSnapshot[];
  composite: {
    score: number | null;
    coverage: number;
    includedCoverage: number;
    status: "complete" | "incomplete";
    classification: string;
    factors: AlphaFactorKey[];
    weightProfile: string;
    weights: Record<AlphaFactorKey, number>;
    formula: string;
    minimumFactors: number;
  };
};

export type AlphaReport = {
  id: string;
  recommendationId: string;
  ticker: string;
  name: string;
  track: AlphaTrack;
  reportVersion: string;
  generator: string;
  aiAssisted: boolean;
  generatedAt: string;
  dataAsOf: string;
  immutable: true;
  contentHash: string;
  archiveLabel:
    | "RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY PUBLISHED"
    | "PAPER RECOMMENDATION";
  sections: AlphaReportSection[];
  snapshot: AlphaReportSnapshot;
  sources: AlphaReportSource[];
  disclaimer: string;
};

export type AlphaPerformanceRange = "1Y" | "3Y" | "5Y";

export type AlphaPerformance = {
  total: number;
  closed: number;
  active: number;
  winning: number;
  losing: number;
  breakeven: number;
  successRate: number | null;
  averageHoldingDays: number | null;
  medianHoldingDays: number | null;
  averageReturn: number | null;
  averageGrossReturn: number | null;
  averageWinningReturn: number | null;
  averageLosingReturn: number | null;
  best: {
    id: string;
    ticker: string;
    name: string;
    return: number;
  } | null;
  worst: {
    id: string;
    ticker: string;
    name: string;
    return: number;
  } | null;
  profitFactor: number | null;
  expectancy: number | null;
  maxDrawdown: number | null;
  /** Net equal-weight overlapping-cohort portfolio over the range. */
  portfolioReturn: number | null;
  cagr: number | null;
  sharpe: number | null;
  volatility: number | null;
  /** Annualized two-way traded notional divided by average equity. */
  turnover: number | null;
  /** Annualized commission/slippage drag as a fraction of average equity. */
  costDrag: number | null;
  averageExposure: number | null;
  benchmarkReturn: number | null;
  averageBenchmarkReturn: number | null;
  averageExcessReturn: number | null;
  equityCurve: Array<{ date: string; strategy: number; benchmark: number }>;
  monthly: Array<{ period: string; strategy: number; benchmark: number }>;
  quarterly: Array<{ period: string; strategy: number; benchmark: number }>;
  distribution: Array<{ bucket: string; count: number }>;
  winLoss: { wins: number; losses: number; breakeven: number };
};

export type AlphaPerformanceDataset = {
  generatedAt: string;
  methodologyVersion: string;
  backtestVersion: string;
  ranges: Record<AlphaPerformanceRange, AlphaPerformance>;
  paper: {
    active: number;
    recommendations: number;
    note: string;
  };
};

export type AlphaTradeStats = {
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

export type AlphaPortfolioSummary = {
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

export type AlphaBootstrapResult = {
  iterations: number;
  meanDifference: number;
  p05: number;
  p50: number;
  p95: number;
  probabilityPositive: number;
};

export type AlphaWeightEvaluation = {
  id: string;
  label: string;
  weights: Record<AlphaFactorKey, number>;
  stats: AlphaTradeStats;
  portfolio: AlphaPortfolioSummary;
};

export type AlphaWeightValidation = {
  generatedAt: string;
  dataDate: string;
  picksPerCycle: number;
  coverageThreshold: number;
  splits: Record<"train" | "validation" | "outOfSample", { start: string; end: string }>;
  selectionRule: string;
  profiles: Array<{
    id: string;
    label: string;
    weights: Record<AlphaFactorKey, number>;
    train: AlphaTradeStats;
    validation: AlphaTradeStats;
    trainPortfolio: AlphaPortfolioSummary;
    validationPortfolio: AlphaPortfolioSummary;
    bootstrapVsBaseline: AlphaBootstrapResult | null;
  }>;
  selection: {
    selectedId: string;
    selectedLabel: string;
    reason: string;
    baselineId: string;
  };
  outOfSample: {
    evaluatedOnce: true;
    selected: AlphaWeightEvaluation;
    baseline: AlphaWeightEvaluation;
  };
  walkForward: {
    start: string;
    windows: Array<{
      start: string;
      end: string;
      selectedId: string;
      selectedLabel: string;
      stats: AlphaTradeStats;
    }>;
    aggregate: AlphaTradeStats;
    portfolio: AlphaPortfolioSummary;
  };
  recommendation: {
    adopt: boolean;
    profileId: string;
    reason: string;
  };
};

export type AlphaIndex = {
  generatedAt: string;
  latestCycleDate: string;
  recommendationFrequency: string;
  horizon: string;
  tracks: Record<AlphaTrack, number>;
  recommendations: AlphaRecommendationSummary[];
  cycles: AlphaCycle[];
  dataDate: string;
  methodologyVersion: string;
  backtestVersion: string;
  weightProfile: string;
  weights: Record<AlphaFactorKey, number>;
  performance: AlphaPerformanceDataset;
};

export type AlphaManifest = {
  version: string;
  generatedAt: string;
  dataDate: string;
  latestCycleDate: string;
  cycles: number;
  recommendations: number;
  active: number;
  closed: number;
  reconstructed: number;
  paper: number;
  methodologyVersion: string;
  backtestVersion: string;
  weightProfile: string;
  weights: Record<AlphaFactorKey, number>;
  contentHash: string;
  source: {
    financials: string;
    prices: string;
    benchmark: string;
    splits: string;
  };
};
