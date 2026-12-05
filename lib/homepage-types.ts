export type HomeCompany = {
  ticker: string;
  name: string;
  sector: string;
  group: string;
  research: boolean;
  href: string;
  price: number | null;
  marketCap: number | null;
  asOf: string | null;
  return1d: number | null;
  return1y: number | null;
  revenueGrowth: number | null;
  operatingMargin: number | null;
  fcfMargin: number | null;
  pe: number | null;
  evEbitda: number | null;
  composite: number | null;
  growth: number | null;
  quality: number | null;
  valuation: number | null;
  technical: number | null;
  coverage: number | null;
};

export type HomeStats = {
  companies: number;
  reports: number;
  portfolios: number;
  asOf: string | null;
  scoreAsOf: string | null;
  weights: {
    growth: number;
    quality: number;
    valuation: number;
    technical: number;
  };
};

export type HomeResearchItem = {
  ticker: string;
  name: string;
  sector: string;
  href: string;
  title: string;
  dek: string;
  updated: string | null;
  score: number | null;
};

export type HomeFeaturedResearch = {
  company: HomeCompany;
  title: string;
  dek: string;
  scoreRecord: {
    growth: number | null;
    quality: number | null;
    valuation: number | null;
    technical: number | null;
    composite: number | null;
    coverage: number | null;
    classification: string;
  };
  metrics: Array<{
    label: string;
    value: number | null;
    kind: "percent" | "multiple" | "currency";
  }>;
};
