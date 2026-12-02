import { describe, expect, it } from "vitest";
import { growthBand, thresholdScore } from "@/lib/scoring-v2/bands";
import { rsi, sma } from "@/lib/scoring-v2/indicators";
import type { ScoreEvidence, ScoreKey } from "@/lib/scoring-v2/types";
import {
  classifyComposite,
  componentScore,
  compositeScore,
} from "@/lib/scoring-v2/util";

function item(
  id: string,
  maxPoints: number,
  points: number | null,
): ScoreEvidence {
  return {
    id,
    label: id,
    value: points,
    unit: "score",
    period: null,
    source: "test",
    formula: "test",
    maxPoints,
    points,
    available: points != null,
  };
}

describe("V2 scoring", () => {
  it("calculates coverage and marks a component provisional below 70%", () => {
    const complete = componentScore({
      key: "growth",
      label: "Growth",
      weight: 0.25,
      evidence: [item("a", 60, 45), item("b", 40, 20)],
      summary: "test",
    });
    expect(complete.score).toBe(65);
    expect(complete.coverage).toBe(1);
    expect(complete.status).toBe("complete");

    const provisional = componentScore({
      key: "growth",
      label: "Growth",
      weight: 0.25,
      evidence: [item("a", 50, 40), item("b", 50, null)],
      summary: "test",
    });
    expect(provisional.score).toBe(80);
    expect(provisional.coverage).toBe(0.5);
    expect(provisional.status).toBe("provisional");
  });

  it("renormalises the composite across at least two qualifying factors", () => {
    const c = (
      key: ScoreKey,
      label: string,
      weight: number,
      points: number | null,
    ) =>
      componentScore({
        key,
        label,
        weight,
        evidence: [item(key, 100, points)],
        summary: "",
      });

    const four = compositeScore(
      {
        growth: c("growth", "G", 0.25, 80),
        quality: c("quality", "Q", 0.35, 90),
        valuation: c("valuation", "V", 0.25, 70),
        technical: c("technical", "T", 0.15, 60),
      },
      "2026-11-24",
    );
    expect(four.score).toBe(78);
    expect(four.status).toBe("complete");
    expect(four.classification).toBe("Strong");
    expect(four.factors).toEqual([
      "growth",
      "quality",
      "valuation",
      "technical",
    ]);
    expect(four.includedCoverage).toBe(1);

    const three = compositeScore(
      {
        growth: c("growth", "G", 0.25, 80),
        quality: componentScore({
          key: "quality",
          label: "Q",
          weight: 0.35,
          evidence: [item("q", 50, 40), item("q2", 50, null)],
          summary: "",
        }),
        valuation: c("valuation", "V", 0.25, 70),
        technical: c("technical", "T", 0.15, 60),
      },
      "2026-11-24",
    );
    expect(three.score).toBe(71.5);
    expect(three.status).toBe("complete");
    expect(three.factors).toEqual(["growth", "valuation", "technical"]);
    expect(three.components.quality.included).toBe(false);
    expect(three.includedCoverage).toBe(1);
    expect(three.coverage).toBe(0.825);

    const two = compositeScore(
      {
        growth: c("growth", "G", 0.25, 80),
        quality: componentScore({
          key: "quality",
          label: "Q",
          weight: 0.35,
          evidence: [item("q", 50, 40), item("q2", 50, null)],
          summary: "",
        }),
        valuation: c("valuation", "V", 0.25, 70),
        technical: c("technical", "T", 0.15, null),
      },
      "2026-11-24",
    );
    expect(two.score).toBe(75);
    expect(two.status).toBe("complete");
    expect(two.factors).toEqual(["growth", "valuation"]);
    expect(two.coverage).toBe(0.675);

    const one = compositeScore(
      {
        growth: c("growth", "G", 0.25, 80),
        quality: componentScore({
          key: "quality",
          label: "Q",
          weight: 0.35,
          evidence: [item("q", 100, null)],
          summary: "",
        }),
        valuation: componentScore({
          key: "valuation",
          label: "V",
          weight: 0.25,
          evidence: [item("v", 100, null)],
          summary: "",
        }),
        technical: componentScore({
          key: "technical",
          label: "T",
          weight: 0.15,
          evidence: [item("t", 100, null)],
          summary: "",
        }),
      },
      "2026-11-24",
    );
    expect(one.score).toBeNull();
    expect(one.status).toBe("incomplete");
    expect(one.classification).toBe("Incomplete");
    expect(one.factors).toEqual([]);
    expect(one.reason).toContain("Fewer than 2");

    const archived = compositeScore(
      {
        growth: c("growth", "G", 0.25, 80),
        quality: c("quality", "Q", 0.35, 90),
        valuation: c("valuation", "V", 0.25, 70),
        technical: c("technical", "T", 0.15, 60),
      },
      "2026-11-24",
      { forceIncomplete: true },
    );
    expect(archived.score).toBeNull();
    expect(archived.status).toBe("incomplete");
    expect(archived.factors).toEqual([]);
    expect(archived.reason).toContain("Archived");
  });

  it("classifies composite bands and interpolates growth bands", () => {
    expect(classifyComposite(90)).toBe("Exceptional");
    expect(classifyComposite(64)).toBe("Average");
    expect(classifyComposite(20)).toBe("Poor");
    expect(growthBand(null)).toBeNull();
    expect(growthBand(0.25)).toBeGreaterThan(90);
    expect(
      thresholdScore(5, [
        [0, 0],
        [10, 100],
      ]),
    ).toBe(50);
  });

  it("calculates basic technical indicators", () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toBe(4);
    expect(rsi([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], 14)).toBe(
      100,
    );
    expect(rsi([1, 2, 3], 14)).toBeNull();
  });
});
