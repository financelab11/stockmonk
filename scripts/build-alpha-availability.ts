/**
 * Builds a period -> earliest filing date map from raw SEC companyfacts.
 *
 * The processed statement rows keep the latest restatement filing date. For a
 * point-in-time backtest we need the date the period first became public, not
 * the date of a later comparative filing. This cache supplies that date.
 *
 * Run: pnpm alpha:availability
 */
import fs from "node:fs";
import path from "node:path";
import { RESEARCH_TICKERS } from "../config/universe";

const ROOT = process.cwd();
const SEC = path.join(ROOT, "data", "raw", "sec");
const OUT = path.join(
  ROOT,
  "data",
  "alpha",
  "inputs",
  "financial-availability.json",
);

type CompanyFacts = {
  facts?: Record<
    string,
    Record<
      string,
      {
        units?: Record<
          string,
          Array<{ end?: string; filed?: string; form?: string }>
        >;
      }
    >
  >;
};

type Cache = {
  retrievedAt: string;
  source: string;
  tickers: Record<string, Record<string, string>>;
};

function eligibleForm(form: string | undefined): boolean {
  if (!form) return false;
  return /^(10-K|10-Q|20-F|6-K)/.test(form);
}

const HISTORY_CIKS: Record<string, string[]> = {
  XOM: ["0000034088"],
};

function cikFor(ticker: string): string[] {
  const out: string[] = [];
  try {
    const sec = JSON.parse(
      fs.readFileSync(path.join(ROOT, "data", "processed", ticker, "sec.json"), "utf8"),
    ) as { cik?: string };
    if (sec.cik) out.push(sec.cik.padStart(10, "0"));
  } catch {
    // no current CIK
  }
  out.push(...(HISTORY_CIKS[ticker] ?? []));
  return [...new Set(out)];
}

function main() {
  const cache: Cache = {
    retrievedAt: new Date().toISOString(),
    source:
      "Earliest SEC filing date for each reported period, derived from raw XBRL companyfacts",
    tickers: {},
  };
  let parsed = 0;
  let missing = 0;
  for (const ticker of RESEARCH_TICKERS) {
    const ciks = cikFor(ticker);
    if (!ciks.length) {
      missing += 1;
      continue;
    }
    const dates: Record<string, string> = {};
    let loaded = false;
    for (const cik of ciks) {
      const file = path.join(SEC, `companyfacts-${cik}.json`);
      if (!fs.existsSync(file)) continue;
      let facts: CompanyFacts;
      try {
        facts = JSON.parse(fs.readFileSync(file, "utf8")) as CompanyFacts;
      } catch {
        continue;
      }
      loaded = true;
      for (const namespace of Object.values(facts.facts ?? {})) {
        for (const tag of Object.values(namespace)) {
          for (const units of Object.values(tag.units ?? {})) {
            for (const fact of units) {
              if (!fact.end || !fact.filed || !eligibleForm(fact.form)) continue;
              const current = dates[fact.end];
              if (!current || fact.filed < current) dates[fact.end] = fact.filed;
            }
          }
        }
      }
    }
    if (!loaded) {
      missing += 1;
      continue;
    }
    cache.tickers[ticker] = dates;
    parsed += 1;
    if (parsed % 50 === 0) console.log(`[alpha:availability] ${parsed}`);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(cache)}\n`, "utf8");
  console.log(
    `[alpha:availability] parsed ${parsed} tickers, ${missing} missing; wrote ${path.relative(
      ROOT,
      OUT,
    )}`,
  );
}

main();
