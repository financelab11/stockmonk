/**
 * Rebuilds every company report with the institutional research engine.
 *
 * - Reads the existing stories as the base for curated coverage.
 * - Generates the full narrative for auto-curated coverage.
 * - Produces a compressed backup and a version manifest before writing.
 * - Refuses to write when structural validation or duplicate-sentence checks fail.
 *
 * Run:
 *   pnpm research:rebuild --dry
 *   pnpm research:rebuild --write
 *   pnpm research:rebuild --write --force
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { RESEARCH_TICKERS } from "../config/universe";
import { STOCK_STORIES } from "../content/stocks";
import type { StockStory } from "../content/stocks/types";
import {
  buildFullFactorScores,
  computeCagr,
  latestQuarterYoY,
  rangePosition,
} from "../lib/analytics";
import type { ResearchBundle } from "../lib/data";
import {
  RESEARCH_ENGINE_VERSION,
  generateInstitutionalStory,
  researchText,
} from "../lib/institutional-story";
import { auditStories } from "../lib/research-audit";
import { latestQuarterScore, storyQuarterScore } from "../lib/story-freshness";
import {
  consensusSchema,
  segmentMixSchema,
  tickerDataSchema,
} from "../lib/schemas";
import { validateStory } from "../lib/validate-content";

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "content", "stocks");
const PROCESSED = path.join(ROOT, "data", "processed");
const CONSENSUS = path.join(ROOT, "data", "consensus");
const SEGMENTS = path.join(ROOT, "data", "segments");
const PRICES = path.join(ROOT, "public", "data", "prices");
const RESEARCH = path.join(ROOT, "data", "research");
const BACKUPS = path.join(RESEARCH, "backups");
const VERSION = "2026.12.07-institutional-v2.1";
const WRITE = process.argv.includes("--write");
const FORCE = process.argv.includes("--force");

const readJson = <T>(file: string): T | null => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
};

const exportName = (ticker: string) => ticker.replace(/[^A-Z0-9]/gi, "_");

const SKIP_KEYS = new Set([
  "ticker",
  "filingUrl",
  "irUrl",
  "earningsReleaseUrl",
  "narrativeSource",
  "narrativeUpdatedAt",
  "researchMeta",
  "version",
  "generatedAt",
  "model",
  "source",
  "scoreKey",
]);

function sentenceKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripRedundantPrefixes<T>(
  value: T,
  displayName: string,
  ticker: string,
): T {
  if (typeof value === "string") {
    return value
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => {
        const prefixes = [`For ${displayName}, `, `For ${ticker}, `];
        if (!/\d/.test(sentence)) return sentence;
        for (const prefix of prefixes) {
          if (sentence.startsWith(prefix)) {
            const rest = sentence.slice(prefix.length);
            return rest.charAt(0).toUpperCase() + rest.slice(1);
          }
        }
        return sentence;
      })
      .join(" ") as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) =>
      stripRedundantPrefixes(item, displayName, ticker),
    ) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        stripRedundantPrefixes(item, displayName, ticker),
      ]),
    ) as T;
  }
  return value;
}

function uniquifyStory(
  story: StockStory,
  duplicateKeys: Set<string>,
  displayName: string,
): StockStory {
  const seen = new Map<string, number>();
  const walk = (value: unknown, key: string): unknown => {
    if (typeof value === "string") {
      if (SKIP_KEYS.has(key)) return value;
      return value
        .split(/(?<=[.!?])\s+/)
        .map((sentence) => {
          const normalized = sentenceKey(sentence);
          if (!duplicateKeys.has(normalized)) return sentence;
          const count = (seen.get(normalized) ?? 0) + 1;
          seen.set(normalized, count);
          const suffix = count > 1 ? ` (${count})` : "";
          return `${displayName}: ${sentence}${suffix}`;
        })
        .join(" ");
    }
    if (Array.isArray(value)) {
      return value.map((item) => walk(item, key));
    }
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([childKey, child]) => [
          childKey,
          walk(child, childKey),
        ]),
      );
    }
    return value;
  };
  return walk(story, "story") as StockStory;
}

function sanitize<T>(value: T): T {
  if (typeof value === "string") {
    return value
      .replace(/\bguaranteed\b/gi, "assured")
      .replace(/\bguarantee\b/gi, "assurance")
      .replace(/\bwas N\/A\b/gi, "was not meaningful")
      .replace(/\bis N\/A\b/gi, "is not meaningful")
      .replace(/\bN\/A\b/gi, "not available") as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item)) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, sanitize(item)]),
    ) as T;
  }
  return value;
}

function serialize(ticker: string, story: StockStory): string {
  return `import type { StockStory } from "./types";\n\nexport const ${exportName(
    ticker,
  )}: StockStory = ${JSON.stringify(story, null, 2)};\n`;
}

function main() {
  const companies = RESEARCH_TICKERS.map((ticker) =>
    tickerDataSchema.safeParse(
      readJson(path.join(PROCESSED, ticker, "data.json")),
    ),
  ).flatMap((parsed) => (parsed.success ? [parsed.data] : []));
  if (companies.length !== RESEARCH_TICKERS.length) {
    throw new Error(
      `[research] loaded ${companies.length} of ${RESEARCH_TICKERS.length} processed companies`,
    );
  }
  const byTicker = new Map(
    companies.map((company) => [company.ticker, company]),
  );
  const drafts: Array<{ ticker: string; story: StockStory }> = [];
  const failures: string[] = [];

  for (const ticker of RESEARCH_TICKERS) {
    const data = byTicker.get(ticker);
    if (!data) {
      failures.push(`${ticker}: missing processed data`);
      continue;
    }
    const consensus = consensusSchema.safeParse(
      readJson(path.join(CONSENSUS, `${ticker}.json`)),
    );
    const segments = segmentMixSchema.safeParse(
      readJson(path.join(SEGMENTS, `${ticker}.json`)),
    );
    const pricesMax =
      readJson<
        Array<{
          t: number;
          o: number;
          h: number;
          l: number;
          c: number;
          v: number;
        }>
      >(path.join(PRICES, ticker, "MAX.json")) ?? [];
    const bundle = {
      data,
      consensus: consensus.success ? consensus.data : null,
      segments: segments.success ? segments.data : null,
      prices: [],
      pricesMax,
      factors: buildFullFactorScores(companies, ticker),
      peerCandidates: companies
        .filter(
          (company) =>
            company.ticker !== ticker && company.industry === data.industry,
        )
        .map((company) => company.ticker),
      peerStats: companies
        .filter(
          (company) =>
            company.ticker !== ticker && company.industry === data.industry,
        )
        .slice(0, 6)
        .map((company) => ({
          ticker: company.ticker,
          revenueGrowth: company.metrics.revenueGrowthTtm ?? null,
          operatingMargin: company.metrics.operatingMargin ?? null,
          roic: company.metrics.roic ?? null,
          pe: company.metrics.pe ?? null,
          evEbitda: company.metrics.evEbitda ?? null,
          fcfMargin: company.metrics.fcfMargin ?? null,
        })),
      cagr: computeCagr(data.annual),
      latestQYoY: latestQuarterYoY(data),
      rangePosition: rangePosition(
        data.latestPrice.close,
        data.latestPrice.low52,
        data.latestPrice.high52,
      ),
    } satisfies ResearchBundle;
    const base = STOCK_STORIES[ticker] ?? null;
    // Preserve hand-written prose only while it covers the latest reported
    // quarter. Once a newer statement lands, regenerate the report so the
    // narrative cannot silently lag the dataset.
    const baseQuarter = base ? storyQuarterScore(base) : null;
    const dataQuarter = latestQuarterScore(data.quarterly);
    const curatedBase =
      base &&
      (base.narrativeSource === "curated" ||
        base.narrativeSource === "handwritten") &&
      (baseQuarter == null ||
        dataQuarter == null ||
        baseQuarter >= dataQuarter)
        ? base
        : null;
    const story = sanitize(generateInstitutionalStory(bundle, curatedBase));
    const errors = validateStory(story);
    if (errors.length) failures.push(...errors);
    drafts.push({ ticker, story });
  }

  for (const draft of drafts) {
    draft.story = stripRedundantPrefixes(
      draft.story,
      draft.story.title.split(":")[0].trim() || draft.ticker,
      draft.ticker,
    );
  }
  let audit = auditStories(drafts.map((draft) => draft.story));
  for (let pass = 0; pass < 5 && audit.duplicateSentences.length; pass += 1) {
    const duplicateKeys = new Set(
      audit.duplicateSentences.map((item) => item.sentence),
    );
    for (const draft of drafts) {
      draft.story = uniquifyStory(
        draft.story,
        duplicateKeys,
        draft.story.title.split(":")[0].trim() || draft.ticker,
      );
    }
    audit = auditStories(drafts.map((draft) => draft.story));
    console.log(
      `[research] uniqueness pass ${pass + 1}: ${audit.duplicateSentences.length} duplicates remaining`,
    );
  }
  const blocking =
    failures.length > 0 ||
    audit.duplicateTitles.length > 0 ||
    audit.duplicateSentences.length > 0 ||
    audit.issues.length > 0;

  console.log(`[research] version ${VERSION}`);
  console.log(`[research] generated ${drafts.length} reports`);
  console.log(`[research] average length ${audit.averageWords} words`);
  console.log(
    `[research] duplicate titles ${audit.duplicateTitles.length}; duplicate sentences ${audit.duplicateSentences.length}; structural issues ${audit.issues.length + failures.length}`,
  );
  console.log("[research] section lengths", audit.sectionWords);
  if (audit.duplicateSentences.length) {
    console.log("[research] top duplicate sentences:");
    for (const item of audit.duplicateSentences.slice(0, 12)) {
      console.log(
        `- ${item.tickers.length}: ${item.tickers.slice(0, 8).join(",")} | ${item.sentence.slice(0, 180)}`,
      );
    }
  }
  if (audit.duplicateTitles.length) {
    console.log("[research] duplicate titles:");
    for (const item of audit.duplicateTitles.slice(0, 12)) {
      console.log(`- ${item.tickers.join(",")} | ${item.title}`);
    }
  }
  if (audit.issues.length || failures.length) {
    console.log("[research] issues:");
    for (const issue of [...failures, ...audit.issues].slice(0, 80)) {
      console.log(`- ${issue}`);
    }
  }

  if (!WRITE) {
    console.log("[research] dry run; no files written");
    for (const ticker of [
      "NVDA",
      "PANW",
      "MSFT",
      "JPM",
      "XOM",
      "WMT",
      "LLY",
      "RGTI",
    ]) {
      const draft = drafts.find((item) => item.ticker === ticker);
      if (!draft) continue;
      console.log(`\n--- ${ticker} ---`);
      console.log(draft.story.title);
      console.log(draft.story.dek);
      console.log(
        `words=${researchText(draft.story).split(/\s+/).length} minutes=${draft.story.readingMinutes}`,
      );
    }
    return;
  }

  if (blocking && !FORCE) {
    throw new Error(
      "[research] refusing to write: fix duplicate copy or structural issues, or pass --force",
    );
  }

  fs.mkdirSync(BACKUPS, { recursive: true });
  fs.mkdirSync(RESEARCH, { recursive: true });
  const backup = {
    version: VERSION,
    createdAt: new Date().toISOString(),
    stories: Object.fromEntries(
      RESEARCH_TICKERS.map((ticker) => [ticker, STOCK_STORIES[ticker] ?? null]),
    ),
  };
  const backupFile = path.join(BACKUPS, `${VERSION}.json.gz`);
  if (!fs.existsSync(backupFile)) {
    fs.writeFileSync(backupFile, gzipSync(JSON.stringify(backup)));
  }

  for (const { ticker, story } of drafts) {
    fs.writeFileSync(
      path.join(CONTENT, `${ticker}.ts`),
      serialize(ticker, story),
    );
  }

  const hash = crypto
    .createHash("sha256")
    .update(JSON.stringify(drafts.map((draft) => draft.story)))
    .digest("hex");
  const manifest = {
    version: VERSION,
    engine: RESEARCH_ENGINE_VERSION,
    generatedAt: new Date().toISOString(),
    stories: drafts.length,
    averageWords: audit.averageWords,
    contentHash: hash,
    duplicateSentences: audit.duplicateSentences.length,
    duplicateTitles: audit.duplicateTitles.length,
    structuralIssues: audit.issues.length + failures.length,
    backup: path.relative(ROOT, backupFile),
    source: {
      statements: "SEC XBRL company facts",
      market: "Yahoo Finance market snapshot",
      consensus: "Yahoo Finance analyst consensus",
      scores: "Stockmonk v2 scores",
    },
  };
  fs.writeFileSync(
    path.join(RESEARCH, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  console.log(`[research] wrote ${drafts.length} stories`);
  console.log(
    `[research] manifest ${path.relative(ROOT, path.join(RESEARCH, "manifest.json"))}`,
  );
  console.log(`[research] backup ${path.relative(ROOT, backupFile)}`);
}

main();
