export type StoryBlock = {
  paragraphs: string[];
  bullets?: Array<{ title: string; detail: string }>;
  quote?: string;
};

export type RiskItem = {
  title: string;
  severity: "High" | "Medium" | "Low";
  detail: string;
  watch: string;
};

export type ExecutiveQuestion = {
  question: string;
  answer: string;
};

export type ThesisPillar = {
  title: string;
  thesis: string;
  evidence: string[];
  scoreKey: "growth" | "quality" | "valuation";
};

export type ResearchMeta = {
  version: string;
  generatedAt: string;
  model: "institutional-v2" | "curated-v2";
  source: string;
};

export type StockStory = {
  ticker: string;
  kicker: string;
  title: string;
  dek: string;
  readingMinutes: number;
  takeaways: string[];
  filingUrl: string;
  irUrl: string;
  earningsReleaseUrl?: string;
  /** How the narrative was produced and when it was last written by hand. */
  narrativeSource?: "handwritten" | "curated" | "auto-curated" | "generated";
  narrativeUpdatedAt?: string;
  researchMeta?: ResearchMeta;
  executiveQuestions?: ExecutiveQuestion[];
  industry?: StoryBlock;
  pillars?: ThesisPillar[];
  technical?: StoryBlock;
  bigPicture: StoryBlock;
  whatItDoes: StoryBlock;
  howItMakesMoney: StoryBlock;
  growth: StoryBlock;
  performance: StoryBlock;
  cash: StoryBlock;
  valuation: StoryBlock;
  analysts: StoryBlock;
  risks: {
    intro: string;
    items: RiskItem[];
    watchlist: Array<{ title: string; detail: string }>;
  };
  bottomLine: {
    paragraphs: string[];
    questions: string[];
  };
};
