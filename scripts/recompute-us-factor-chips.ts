/**
 * Recomputes factor chips for the full US score universe from the processed
 * records.
 *
 * Chips are normally written during ingestion. Run this after changing the
 * chip copy, the percentile formatting, or after a partitioned ingestion so
 * the committed dataset matches the current `buildFactorChips` implementation.
 */
import fs from "node:fs/promises";
import { SCORE_TICKERS } from "../config/universe";
import { buildFactorChips } from "../lib/metrics";
import { tickerDataSchema, type TickerData } from "../lib/schemas";
import { tickerDir } from "./lib/data-paths";

async function readJson(file: string): Promise<unknown | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as unknown;
  } catch {
    return null;
  }
}

async function main() {
  const companies: TickerData[] = [];
  for (const ticker of SCORE_TICKERS) {
    const raw = await readJson(tickerDir(ticker, "data.json"));
    if (!raw) continue;
    const parsed = tickerDataSchema.safeParse(raw);
    if (!parsed.success) {
      console.warn(
        `[chips] ${ticker}: skipped (${parsed.error.issues[0]?.message})`,
      );
      continue;
    }
    companies.push(parsed.data);
  }

  const chips = buildFactorChips(
    companies.map((company) => ({
      ticker: company.ticker,
      metrics: company.metrics,
      currency: company.currency,
    })),
  );

  for (const data of companies) {
    data.factorChips = chips[data.ticker] ?? [];
    await fs.writeFile(
      tickerDir(data.ticker, "data.json"),
      JSON.stringify(data, null, 2),
      "utf8",
    );
  }
  console.log(`[chips] refreshed ${companies.length} US records`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
