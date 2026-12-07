/**
 * Builds point-in-time statement rows for Alpha.
 *
 * For each period, only XBRL facts filed on or before that period's original
 * availability date are eligible. This is deliberately separate from the live
 * processed statements, which keep the latest restated value.
 *
 * Run: pnpm alpha:pit
 */
import fs from "node:fs";
import path from "node:path";
import { RESEARCH_TICKERS } from "../config/universe";
import { mergeCompanyFacts, type CompanyFacts, type FactCutoffs } from "../lib/edgar";
import type { FinancialRow } from "../lib/schemas";
import {
  HISTORY_CIKS,
  applyAverageAnnualRoic,
  assembleRows,
  hasUsGaapRevenue,
  latestSharesOutstanding,
  normalizeFiscalPeriods,
  reportingCurrency,
  seriesFor,
  sortRows,
  US_GAAP_TAGS,
  IFRS_TAGS,
} from "../scripts/ingest-edgar";

const ROOT = process.cwd();
const SEC = path.join(ROOT, "data", "raw", "sec");
const PROCESSED = path.join(ROOT, "data", "processed");
const OUT = path.join(ROOT, "data", "alpha", "inputs", "pit");

type Availability = {
  tickers: Record<string, Record<string, string>>;
};

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

function factsFor(ticker: string, cik: string): CompanyFacts | null {
  const files = [
    path.join(SEC, `companyfacts-${cik}.json`),
    ...(HISTORY_CIKS[ticker] ?? []).map((history) =>
      path.join(SEC, `companyfacts-${String(history).padStart(10, "0")}.json`),
    ),
  ];
  let merged: CompanyFacts | null = null;
  for (const file of files) {
    const facts = readJson<CompanyFacts>(file);
    if (!facts) continue;
    merged = merged ? mergeCompanyFacts(merged, facts) : facts;
  }
  return merged;
}

function main() {
  const availability =
    readJson<Availability>(
      path.join(ROOT, "data", "alpha", "inputs", "financial-availability.json"),
    )?.tickers ?? {};
  fs.mkdirSync(OUT, { recursive: true });
  let written = 0;
  let skipped = 0;
  let foreign = 0;
  for (const ticker of RESEARCH_TICKERS) {
    const processed = readJson<{
      cik?: string;
      annual?: FinancialRow[];
      quarterly?: FinancialRow[];
    }>(path.join(PROCESSED, ticker, "data.json"));
    if (!processed?.cik) {
      skipped += 1;
      continue;
    }
    const cik = String(processed.cik).padStart(10, "0");
    const facts = factsFor(ticker, cik);
    if (!facts) {
      skipped += 1;
      continue;
    }
    const namespace = hasUsGaapRevenue(facts) ? "us-gaap" : "ifrs-full";
    const tags = namespace === "us-gaap" ? US_GAAP_TAGS : IFRS_TAGS;
    const currency = reportingCurrency(facts, namespace);
    if (currency !== "USD") {
      // The live pipeline converts foreign reporters with daily FX. Alpha keeps
      // the original currency only where the provider reports USD; otherwise
      // record the names as unavailable rather than mixing currency bases.
      foreign += 1;
      fs.writeFileSync(
        path.join(OUT, `${ticker}.json`),
        `${JSON.stringify(
          {
            ticker,
            cik,
            currency,
            pit: false,
            reason: `Reporting currency ${currency} requires FX conversion; not reconstructed`,
            annual: [],
            quarterly: [],
          },
          null,
          2,
        )}\n`,
        "utf8",
      );
      written += 1;
      continue;
    }
    const cutoffs: FactCutoffs = {};
    for (const row of [...(processed.annual ?? []), ...(processed.quarterly ?? [])]) {
      if (row.ttm) continue;
      cutoffs[row.reportDate] =
        availability[ticker]?.[row.reportDate] ??
        row.publishDate ??
        row.reportDate;
    }
    const annualSeries = seriesFor(facts, true, tags, namespace, cutoffs);
    const quarterlySeries = seriesFor(facts, false, tags, namespace, cutoffs);
    const annual = applyAverageAnnualRoic(
      sortRows(
        assembleRows(
          facts,
          annualSeries,
          "annual",
          tags,
          namespace,
          cutoffs,
        ),
      ).slice(-8),
    );
    const quarterly = normalizeFiscalPeriods(
      sortRows(
        assembleRows(
          facts,
          quarterlySeries,
          "quarterly",
          tags,
          namespace,
          cutoffs,
        ),
      ).slice(-32),
      annual,
    );
    fs.writeFileSync(
      path.join(OUT, `${ticker}.json`),
      `${JSON.stringify(
        {
          ticker,
          cik,
          currency,
          pit: true,
          source:
            "SEC XBRL companyfacts; each period uses the latest fact filed on or before its original availability date",
          sharesOutstanding: latestSharesOutstanding(facts, cutoffs),
          annual,
          quarterly,
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
    written += 1;
    if (written % 50 === 0) console.log(`[alpha:pit] ${written}`);
  }
  console.log(
    `[alpha:pit] wrote ${written} tickers (${foreign} foreign currency, ${skipped} skipped) to ${path.relative(
      ROOT,
      OUT,
    )}`,
  );
}

main();
