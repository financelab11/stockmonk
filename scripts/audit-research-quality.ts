/**
 * Editorial quality audit for the research library.
 *
 * Checks all 500 reports for structural completeness, unresolved values,
 * rating language and cross-company sentence reuse. Run after
 * `pnpm research:rebuild`.
 *
 * Run: pnpm audit:research
 */
import { STOCK_STORIES } from "../content/stocks";
import { auditStories } from "../lib/research-audit";

const stories = Object.values(STOCK_STORIES);
const audit = auditStories(stories);

console.log(
  `[research] ${audit.stories} reports audited, average ${audit.averageWords} words`,
);
console.log(
  `[research] duplicate titles ${audit.duplicateTitles.length}; duplicate sentences ${audit.duplicateSentences.length}; repeated openings ${audit.repeatedOpenings.length}; structural issues ${audit.issues.length}`,
);
console.log("[research] section word counts", audit.sectionWords);

if (audit.duplicateTitles.length) {
  console.log("\nDuplicate titles:");
  for (const item of audit.duplicateTitles.slice(0, 20)) {
    console.log(`- ${item.tickers.join(", ")}: ${item.title}`);
  }
}
if (audit.duplicateSentences.length) {
  console.log("\nDuplicate sentences:");
  for (const item of audit.duplicateSentences.slice(0, 25)) {
    console.log(
      `- ${item.tickers.length} companies (${item.tickers.slice(0, 8).join(", ")}): ${item.sentence.slice(0, 180)}`,
    );
  }
}
if (audit.issues.length) {
  console.log("\nStructural and style issues:");
  for (const issue of audit.issues.slice(0, 80)) console.log(`- ${issue}`);
}

if (
  audit.duplicateTitles.length ||
  audit.duplicateSentences.length ||
  audit.issues.length
) {
  process.exitCode = 1;
}
