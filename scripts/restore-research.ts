/**
 * Restores a research version from the compressed backup created by
 * `scripts/rebuild-research.ts`.
 *
 * Run: pnpm research:restore
 *      pnpm research:restore --write
 *      pnpm research:restore --version=2026.12.06-institutional-v2.1 --write
 */
import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import type { StockStory } from "../content/stocks/types";

const ROOT = process.cwd();
const RESEARCH = path.join(ROOT, "data", "research");
const CONTENT = path.join(ROOT, "content", "stocks");
const MANIFEST = path.join(RESEARCH, "manifest.json");
const WRITE = process.argv.includes("--write");
const VERSION = process.argv
  .find((arg) => arg.startsWith("--version="))
  ?.split("=")[1];

type Manifest = {
  version: string;
  backup: string;
  contentHash: string;
  stories: number;
};

type Backup = {
  version: string;
  createdAt: string;
  stories: Record<string, StockStory | null>;
};

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

function exportName(ticker: string): string {
  return ticker.replace(/[^A-Z0-9]/gi, "_");
}

function serialize(ticker: string, story: StockStory): string {
  return `import type { StockStory } from "./types";\n\nexport const ${exportName(
    ticker,
  )}: StockStory = ${JSON.stringify(story, null, 2)};\n`;
}

const manifest = readJson<Manifest>(MANIFEST);
const version = VERSION || manifest.version;
const backupPath = path.join(RESEARCH, "backups", `${version}.json.gz`);
if (!fs.existsSync(backupPath)) {
  throw new Error(`[research] missing backup ${backupPath}`);
}
const backup = JSON.parse(
  gunzipSync(fs.readFileSync(backupPath)).toString("utf8"),
) as Backup;
if (backup.version !== version) {
  throw new Error(
    `[research] backup version ${backup.version} does not match ${version}`,
  );
}
const available = Object.entries(backup.stories).filter(
  (entry): entry is [string, StockStory] => entry[1] != null,
);
console.log(
  `[research] restoring ${available.length} stories from ${backup.version} (${backup.createdAt})`,
);
if (!WRITE) {
  console.log("[research] dry run; pass --write to restore the files");
  process.exit(0);
}
for (const [ticker, story] of available) {
  fs.writeFileSync(
    path.join(CONTENT, `${ticker}.ts`),
    serialize(ticker, story),
  );
}
console.log(`[research] restored ${available.length} story files`);
