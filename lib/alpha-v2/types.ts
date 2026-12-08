export type PanelCompany = {
  ric: string;
  ticker: string;
  name: string;
  price: Array<number | null>;
  mcap: Array<number | null>;
};

export type PanelFlags = {
  breaks: Record<string, string[]>;
  mcapJumps: Record<string, string[]>;
};

export type MonthlyPanel = {
  version: string;
  generatedAt: string;
  source: string;
  sourceNotes: Record<string, string>;
  dates: string[];
  companies: PanelCompany[];
  memberships: Record<string, string[]>;
  flags: PanelFlags;
  audit: {
    changesRows: number;
    flagsRows: number;
    companies: number;
    months: number;
  };
};

export type ScoreComponents = {
  momentum3: number;
  momentum6: number;
  momentum12: number;
  rsi14: number;
  macdHistPct: number;
  trend: number;
  relativeStrength6: number;
  distanceFrom6mHigh: number;
  volatility12: number;
};

export type BaselinePick = {
  signalDate: string;
  rank: number;
  name: string;
  ticker: string;
  ric: string;
  close: number;
  entryDate: string;
  entryPrice: number;
  marketCapM: number | null;
  marketCap: number | null;
  components: ScoreComponents;
  score: number;
  holdingMonths: number;
  exitDate: string;
  exitPrice: number | null;
  grossReturn: number | null;
  status: string;
};

export type BaselineTrade = {
  tradeNumber: number;
  signalDate: string;
  ticker: string;
  ric: string;
  name: string;
  entryDate: string;
  entryPrice: number | null;
  exitDate: string;
  exitPrice: number | null;
  holdingMonths: number;
  grossReturn: number | null;
  netReturn: number | null;
  winLoss: string;
  status: string;
  exitYear: number | null;
  note: string | null;
};

export type BaselineMonth = {
  date: string;
  strategy: number | null;
  strategyEquity: number | null;
  runningPeak: number | null;
  strategyDrawdown: number | null;
  proxy: number | null;
  proxyEquity: number | null;
  proxyDrawdown: number | null;
  equalWeightEligible: number | null;
  equalWeightEquity: number | null;
  excessVsProxy: number | null;
  regime: string;
  exposure: number | null;
};

export type BaselineAnnual = {
  year: number;
  months: number;
  strategy: number | null;
  proxy: number | null;
  excess: number | null;
  cagr: number | null;
  sharpe: number | null;
  maxDrawdown: number | null;
  winRate: number | null;
  closedTrades: number | null;
  tradeWinRate: number | null;
};

export type BaselineLedger = {
  version: string;
  generatedAt: string;
  source: string;
  assumptions: {
    initialCapital: number | null;
    riskFree: number | null;
    oneWayCost: number | null;
    holdingMonths: number | null;
    stocksPerSignal: number | null;
    costNote: string;
  };
  methodology: {
    family: string | null;
    score: string | null;
    hardFilters: string | null;
    holding: string | null;
    execution: string | null;
    selectionRule: string | null;
  };
  headline: Record<string, number | null>;
  picks: BaselinePick[];
  trades: BaselineTrade[];
  monthly: BaselineMonth[];
  annual: BaselineAnnual[];
  live: Array<{
    name: string;
    ticker: string;
    close: number | null;
    marketCapM: number | null;
    score: number | null;
    allocation: string | null;
  }>;
  summaryRows: string[][];
};

export type StudyPick = {
  signalDate: string;
  rank: number;
  ticker: string;
  name: string;
  close: number;
  marketCap: number;
  score: number;
  regime: "ON" | "OFF";
  entryDate: string;
  entryPrice: number;
  exitDate: string | null;
  exitPrice: number | null;
  grossReturn: number | null;
};

export type StudyMonth = {
  date: string;
  baseline: number | null;
  capOnly: number | null;
  regimeOnly: number | null;
  improved: number | null;
  nasdaqProxy: number | null;
  regimeOn: boolean;
};

export type StudyLedger = {
  version: string;
  generatedAt: string;
  source: string;
  picks: StudyPick[];
  monthly: StudyMonth[];
  summary: Array<Array<string | null>>;
};

export type ScoreConfig = {
  weights: {
    trend: number;
    momentum6: number;
    macd: number;
    rsi: number;
    relativeStrength: number;
    breakout: number;
    lowVolatility: number;
  };
  rsiCap: number;
  volatilityMonths: number;
  minHistoryMonths: number;
  minMarketCap: number;
  costBps: number;
};

export type StrategyConfig = {
  id: string;
  picks: number;
  minMarketCap: number;
  regime: "none" | "tsmom12_cash";
  costBps: number;
  entryMode: "study" | "executable";
  startDate: string;
  endDate: string;
  pickSource: "generated" | "baseline" | "improved";
};

export type MonthlyReturnPoint = {
  date: string;
  strategy: number;
  benchmark: number | null;
  exposure: number;
  regimeOn: boolean;
  positions: number;
  turnover: number;
  costDrag: number;
};

export type BacktestMetrics = {
  months: number;
  totalReturn: number | null;
  cagr: number | null;
  volatility: number | null;
  sharpe: number | null;
  sortino: number | null;
  maxDrawdown: number | null;
  calmar: number | null;
  positiveMonths: number;
  negativeMonths: number;
  averageMonthlyReturn: number | null;
  averageExposure: number | null;
  averagePositions: number | null;
  turnover: number | null;
  costDrag: number | null;
};

export type StrategyPick = {
  signalDate: string;
  ticker: string;
  score: number;
  marketCap: number;
  price: number;
  entryDate: string;
  entryPrice: number;
  exitDate: string;
  exitPrice: number | null;
  grossReturn: number | null;
};

export type StrategyResult = {
  config: StrategyConfig;
  metrics: BacktestMetrics;
  monthly: MonthlyReturnPoint[];
  picks: StrategyPick[];
  latest: {
    signalDate: string | null;
    regimeOn: boolean;
    picks: Array<{
      ticker: string;
      score: number;
      marketCap: number;
      price: number;
    }>;
  };
};

export type DailyBar = {
  dates: string[];
  open: Array<number | null>;
  high: Array<number | null>;
  low: Array<number | null>;
  close: Array<number | null>;
  adjClose: Array<number | null>;
  volume: Array<number | null>;
};

export type DailyCoverage = {
  source: string;
  first: string | null;
  last: string | null;
  bars: number;
  status: "full" | "partial" | "missing";
};

export type DailyStore = {
  version: string;
  generatedAt: string;
  sources: string[];
  note: string;
  tickers: number;
  coverage: Record<string, DailyCoverage>;
  biases: Record<string, string>;
  benchmarks: Record<string, DailyBar>;
  series: Record<string, DailyBar>;
};

export type DailyMetrics = {
  days: number;
  totalReturn: number | null;
  cagr: number | null;
  volatility: number | null;
  sharpe: number | null;
  sortino: number | null;
  maxDrawdown: number | null;
  calmar: number | null;
  averageExposure: number | null;
  averagePositions: number | null;
  turnover: number | null;
  costDrag: number | null;
  excludedPicks: number;
  coveredPicks: number;
  totalPicks: number;
};

export type DailyStrategyResult = {
  id: string;
  metrics: DailyMetrics;
  benchmark: {
    id: string;
    metrics: DailyMetrics;
  } | null;
  daily: Array<{
    date: string;
    equity: number;
    strategy: number;
    benchmark: number | null;
    drawdown: number;
    exposure: number;
    positions: number;
    turnover: number;
    cost: number;
  }>;
  excluded: Array<{
    signalDate: string;
    ticker: string;
    entryDate: string;
    exitDate: string;
    reason: string;
  }>;
};

export type ScorePickMatch = {
  signalDate: string;
  expected: string[];
  generated: string[];
  exact: boolean;
  overlap: number;
  scoreGap: number;
};

export type ScoreReproduction = {
  months: number;
  exactMonths: number;
  onePickMonths: number;
  zeroPickMonths: number;
  nearTieMonths: number;
  componentMaxError: number;
  componentCompared: number;
  matches: ScorePickMatch[];
};

export type TradeValidation = {
  trades: number;
  compared: number;
  maxAbsoluteError: number;
  meanAbsoluteError: number;
  withinOneNano: number;
};

export type LedgerReproduction = {
  source: string;
  months: number;
  comparedMonths: number;
  maxAbsoluteError: number | null;
  meanAbsoluteError: number | null;
  withinTolerance: number;
  tolerance: number;
  mismatches: Array<{
    date: string;
    engine: number;
    study: number;
    difference: number;
  }>;
  monthly: Array<{ date: string; engine: number; study: number | null }>;
};
