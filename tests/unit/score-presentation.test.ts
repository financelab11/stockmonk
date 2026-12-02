import { describe, expect, it } from "vitest";
import {
  factorBand,
  factorStatusLabel,
  statusFromContribution,
  statusFromScore,
} from "@/lib/score-presentation";

describe("score presentation", () => {
  it("maps factor scores to the public Very High/High/Average/Low/Very Low bands", () => {
    expect(factorBand(100)).toBe("Very High");
    expect(factorBand(80)).toBe("Very High");
    expect(factorBand(79)).toBe("High");
    expect(factorBand(65)).toBe("High");
    expect(factorBand(64)).toBe("Average");
    expect(factorBand(50)).toBe("Average");
    expect(factorBand(49)).toBe("Low");
    expect(factorBand(35)).toBe("Low");
    expect(factorBand(34)).toBe("Very Low");
    expect(factorBand(0)).toBe("Very Low");
    expect(factorBand(null)).toBe("N/A");
    expect(factorStatusLabel(82)).toBe("Very High");
  });

  it("maps scores to semantic statuses without changing thresholds", () => {
    expect(statusFromScore(82)).toBe("Strong");
    expect(statusFromScore(70)).toBe("Good");
    expect(statusFromScore(55)).toBe("Average");
    expect(statusFromScore(40)).toBe("Weak");
    expect(statusFromScore(20)).toBe("Poor");
    expect(statusFromScore(null)).toBe("Unavailable");
  });

  it("uses earned points for metric status, preserving directionality", () => {
    // A high points result is strong even for a lower-is-better metric.
    expect(statusFromContribution(5, 5)).toBe("Strong");
    expect(statusFromContribution(4, 5)).toBe("Strong");
    expect(statusFromContribution(3.25, 5)).toBe("Good");
    expect(statusFromContribution(2.5, 5)).toBe("Average");
    expect(statusFromContribution(1.75, 5)).toBe("Weak");
    expect(statusFromContribution(0.5, 5)).toBe("Poor");
    expect(statusFromContribution(0, 5)).toBe("Poor");
    expect(statusFromContribution(null, 5)).toBe("Unavailable");
    expect(statusFromContribution(5, 0)).toBe("Unavailable");
  });
});
