import type { StockStory } from "@/content/stocks/types";
import { researchText } from "./institutional-story";

const BANNED = [
  /\bwe recommend\b/i,
  /\bbuy rating\b/i,
  /\bsell rating\b/i,
  /\bhold rating\b/i,
  /\bstrong buy\b/i,
  /\bprice target of ours\b/i,
  /\bour price target\b/i,
  /\bguaranteed\b/i,
];

function words(text: string): number {
  return text.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word)).length;
}

function normalized(sentence: string): string {
  return sentence
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sentences(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export type ResearchAudit = {
  stories: number;
  duplicateTitles: Array<{ title: string; tickers: string[] }>;
  duplicateSentences: Array<{ sentence: string; tickers: string[] }>;
  repeatedOpenings: Array<{ opening: string; tickers: string[] }>;
  issues: string[];
  averageWords: number;
  sectionWords: Record<string, { average: number; min: number; max: number }>;
};

export function auditStories(stories: StockStory[]): ResearchAudit {
  const titleOwners = new Map<string, Set<string>>();
  const sentenceOwners = new Map<string, Set<string>>();
  const openingOwners = new Map<string, Set<string>>();
  const issues: string[] = [];
  let totalWords = 0;
  const sectionCounts = new Map<string, number[]>();

  for (const story of stories) {
    const text = researchText(story);
    const count = words(text);
    totalWords += count;
    if (!story.researchMeta)
      issues.push(`${story.ticker}: missing researchMeta`);
    if (!story.title || story.title.length < 20)
      issues.push(`${story.ticker}: title too short`);
    if (story.title.length > 128)
      issues.push(`${story.ticker}: title too long (${story.title.length})`);
    if (!story.dek || story.dek.length < 60)
      issues.push(`${story.ticker}: dek too short`);
    if (story.takeaways.length < 3)
      issues.push(`${story.ticker}: fewer than 3 takeaways`);
    if (!story.industry || story.industry.paragraphs.length < 2)
      issues.push(`${story.ticker}: industry needs 2 paragraphs`);
    if (!story.technical || story.technical.paragraphs.length < 2)
      issues.push(`${story.ticker}: technical needs 2 paragraphs`);
    if (!story.pillars || story.pillars.length !== 3)
      issues.push(`${story.ticker}: needs exactly 3 thesis pillars`);
    for (const pillar of story.pillars ?? []) {
      if (!pillar.title || !pillar.thesis)
        issues.push(`${story.ticker}: incomplete pillar`);
      if (pillar.evidence.length < 2)
        issues.push(`${story.ticker}: pillar ${pillar.title} needs evidence`);
    }
    if (!story.executiveQuestions || story.executiveQuestions.length < 3)
      issues.push(`${story.ticker}: needs 3 executive questions`);
    if (story.risks.items.length < 5)
      issues.push(`${story.ticker}: needs at least 5 risks`);
    if (story.risks.watchlist.length < 3)
      issues.push(`${story.ticker}: needs at least 3 watch items`);
    if (story.bottomLine.questions.length < 3)
      issues.push(`${story.ticker}: needs at least 3 conclusion questions`);
    if (/\bN\/A\b/.test(text)) issues.push(`${story.ticker}: contains N/A`);
    if (/{{|}}\b|\bundefined\b|\bNaN\b|\bnull\b/.test(text))
      issues.push(`${story.ticker}: unresolved token or missing value`);

    const key = story.title.toLowerCase().trim();
    const owners = titleOwners.get(key) ?? new Set<string>();
    owners.add(story.ticker);
    titleOwners.set(key, owners);

    for (const sentence of sentences(text)) {
      const key = normalized(sentence);
      if (key.split(" ").length < 8) continue;
      const owners = sentenceOwners.get(key) ?? new Set<string>();
      owners.add(story.ticker);
      sentenceOwners.set(key, owners);
    }

    const blocks: Record<string, string> = {
      title: story.title,
      deck: story.dek,
      executive: story.bigPicture.paragraphs.join(" "),
      business: [
        ...story.whatItDoes.paragraphs,
        ...story.howItMakesMoney.paragraphs,
      ].join(" "),
      industry: story.industry?.paragraphs.join(" ") ?? "",
      pillars: (story.pillars ?? [])
        .flatMap((pillar) => [pillar.title, pillar.thesis, ...pillar.evidence])
        .join(" "),
      growth: story.growth.paragraphs.join(" "),
      performance: story.performance.paragraphs.join(" "),
      cash: story.cash.paragraphs.join(" "),
      valuation: story.valuation.paragraphs.join(" "),
      expectations: story.analysts.paragraphs.join(" "),
      technical: story.technical?.paragraphs.join(" ") ?? "",
      conclusion: story.bottomLine.paragraphs.join(" "),
    };
    for (const [section, block] of Object.entries(blocks)) {
      const sectionWords = words(block);
      const list = sectionCounts.get(section) ?? [];
      list.push(sectionWords);
      sectionCounts.set(section, list);
      if (section !== "title" && section !== "deck" && sectionWords < 45) {
        issues.push(
          `${story.ticker}: ${section} is only ${sectionWords} words`,
        );
      }
    }

    const first = sentences(text)[0] ?? "";
    const opening = normalized(first).split(" ").slice(0, 4).join(" ");
    if (opening.split(" ").length >= 4) {
      const owners = openingOwners.get(opening) ?? new Set<string>();
      owners.add(story.ticker);
      openingOwners.set(opening, owners);
    }

    for (const pattern of BANNED) {
      const match = text.match(pattern);
      if (match) issues.push(`${story.ticker}: banned phrase ${match[0]}`);
    }
  }

  const duplicateTitles = [...titleOwners.entries()]
    .filter(([, tickers]) => tickers.size > 1)
    .map(([title, tickers]) => ({ title, tickers: [...tickers] }));
  const duplicateSentences = [...sentenceOwners.entries()]
    .filter(([, tickers]) => tickers.size > 1)
    .map(([sentence, tickers]) => ({ sentence, tickers: [...tickers] }))
    .sort((a, b) => b.tickers.length - a.tickers.length);
  const repeatedOpenings = [...openingOwners.entries()]
    .filter(([, tickers]) => tickers.size > 2)
    .map(([opening, tickers]) => ({ opening, tickers: [...tickers] }));

  const sectionWords: Record<
    string,
    { average: number; min: number; max: number }
  > = {};
  for (const [section, counts] of sectionCounts) {
    sectionWords[section] = {
      average: Math.round(counts.reduce((a, b) => a + b, 0) / counts.length),
      min: Math.min(...counts),
      max: Math.max(...counts),
    };
  }

  return {
    stories: stories.length,
    duplicateTitles,
    duplicateSentences,
    repeatedOpenings,
    issues,
    averageWords: Math.round(totalWords / stories.length),
    sectionWords,
  };
}
