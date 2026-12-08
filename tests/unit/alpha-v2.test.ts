import { describe, expect, it } from "vitest";
import { loadPanel, loadStudy } from "@/lib/alpha-v2/data";
import { scoreUniverse } from "@/lib/alpha-v2/score";
import { reproduceStudyImproved } from "@/lib/alpha-v2/study";

describe("Alpha v2 monthly panel", () => {
  it("loads the supplied study panel and membership history", () => {
    const panel = loadPanel();
    expect(panel.companies.length).toBeGreaterThan(3800);
    expect(panel.dates.length).toBe(200);
    expect(panel.dates[0]).toBe("2010-04-30");
    expect(panel.dates.at(-1)).toBe("2026-11-30");
    expect(panel.memberships["2016"].length).toBeGreaterThan(2500);
  });

  it("ranks a finite 0-100 score on a signal date", () => {
    const panel = loadPanel();
    const ranked = scoreUniverse(panel, "2024-12-31");
    expect(ranked.length).toBeGreaterThan(100);
    expect(ranked[0].score).toBeLessThanOrEqual(100);
    expect(ranked.at(-1)!.score).toBeGreaterThanOrEqual(0);
    expect(ranked[0].marketCap).toBeGreaterThanOrEqual(1_000_000_000);
    for (let index = 1; index < ranked.length; index += 1) {
      expect(ranked[index - 1].score).toBeGreaterThanOrEqual(ranked[index].score);
    }
  });

  it("reports the Gate A accounting mismatch explicitly", () => {
    const panel = loadPanel();
    const study = loadStudy();
    const result = reproduceStudyImproved(panel, study);
    expect(result.comparedMonths).toBe(119);
    expect(result.maxAbsoluteError).not.toBeNull();
    // The current candidate accounting is not the study's undisclosed ramp.
    expect(result.withinOneMicro).toBeLessThan(result.comparedMonths);
  });
});
