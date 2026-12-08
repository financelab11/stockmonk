export type PanelCompany = {
  ric: string;
  ticker: string;
  name: string;
  price: Array<number | null>;
  mcap: Array<number | null>;
};

export type MonthlyPanel = {
  version: string;
  generatedAt: string;
  source: string;
  sourceNotes: Record<string, string>;
  dates: string[];
  companies: PanelCompany[];
  memberships: Record<string, string[]>;
  audit: {
    changesRows: number;
    flagsRows: number;
    companies: number;
    months: number;
  };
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
  exitPrice: number;
  grossReturn: number;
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
  momentumMonths: number[];
  volatilityMonths: number;
  lowVolWeight: number;
  minMomentumHistory: number;
};

export type StrategyConfig = {
  id: string;
  picks: number;
  minMarketCap: number;
  regime: "none" | "tsmom12_cash";
  skipHeld: boolean;
  costBps: number;
  entryMode: "study" | "executable";
  startDate: string;
  endDate: string;
};

export type MonthlyReturnPoint = {
  date: string;
  strategy: number;
  benchmark: number | null;
  exposure: number;
  regimeOn: boolean;
};

export type BacktestMetrics = {
  months: number;
  totalReturn: number | null;
  cagr: number | null;
  volatility: number | null;
  sharpe: number | null;
  maxDrawdown: number | null;
  calmar: number | null;
  positiveMonths: number;
  negativeMonths: number;
  averageMonthlyReturn: number | null;
  averageExposure: number | null;
  turnover: number | null;
  costDrag: number | null;
};

export type StrategyResult = {
  config: StrategyConfig;
  metrics: BacktestMetrics;
  monthly: MonthlyReturnPoint[];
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
