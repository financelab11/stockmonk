import { classifyComponent } from "./scoring-v2/util";

export type ScoreStatus =
  "Strong" | "Good" | "Average" | "Weak" | "Poor" | "Unavailable";

export type StatusStyle = {
  label: ScoreStatus;
  text: string;
  soft: string;
  border: string;
  dot: string;
  bar: string;
};

const STYLES: Record<ScoreStatus, StatusStyle> = {
  Strong: {
    label: "Strong",
    text: "text-score-strong",
    soft: "bg-score-strong-soft",
    border: "border-score-strong/20",
    dot: "bg-score-strong",
    bar: "bg-score-strong",
  },
  Good: {
    label: "Good",
    text: "text-score-good",
    soft: "bg-score-good-soft",
    border: "border-score-good/20",
    dot: "bg-score-good",
    bar: "bg-score-good",
  },
  Average: {
    label: "Average",
    text: "text-score-average",
    soft: "bg-score-average-soft",
    border: "border-score-average/20",
    dot: "bg-score-average",
    bar: "bg-score-average",
  },
  Weak: {
    label: "Weak",
    text: "text-score-weak",
    soft: "bg-score-weak-soft",
    border: "border-score-weak/25",
    dot: "bg-score-weak",
    bar: "bg-score-weak",
  },
  Poor: {
    label: "Poor",
    text: "text-score-poor",
    soft: "bg-score-poor-soft",
    border: "border-score-poor/25",
    dot: "bg-score-poor",
    bar: "bg-score-poor",
  },
  Unavailable: {
    label: "Unavailable",
    text: "text-score-unavailable",
    soft: "bg-score-unavailable-soft",
    border: "border-line",
    dot: "bg-score-unavailable",
    bar: "bg-line-strong",
  },
};

const BAND_TO_STATUS: Record<string, ScoreStatus> = {
  "Very high": "Strong",
  High: "Good",
  Average: "Average",
  Low: "Weak",
  "Very low": "Poor",
};

/**
 * Factor scores use the methodology's own 80/65/50/35 bands. The public label
 * is title-cased; the underlying thresholds are unchanged.
 */
export function factorBand(score: number | null | undefined): string {
  if (score == null || !Number.isFinite(score)) return "N/A";
  return classifyComponent(score).replace(/\b\w/g, (letter) =>
    letter.toUpperCase(),
  );
}

export function statusFromScore(score: number | null | undefined): ScoreStatus {
  if (score == null || !Number.isFinite(score)) return "Unavailable";
  return BAND_TO_STATUS[classifyComponent(score)] ?? "Unavailable";
}

/**
 * Metric status follows the metric's own earned points, not the raw value.
 * The scoring bands already encode directionality (debt, leverage, margins,
 * valuation versus peers/history), so this never assumes higher is better.
 */
export function statusFromContribution(
  points: number | null | undefined,
  maxPoints: number | null | undefined,
): ScoreStatus {
  if (
    points == null ||
    maxPoints == null ||
    !Number.isFinite(points) ||
    !Number.isFinite(maxPoints) ||
    maxPoints <= 0
  ) {
    return "Unavailable";
  }
  return statusFromScore((Math.max(0, points) / maxPoints) * 100);
}

export function statusStyle(status: ScoreStatus): StatusStyle {
  return STYLES[status];
}

const COMPOSITE_LABEL_TO_STATUS: Record<string, ScoreStatus> = {
  Exceptional: "Strong",
  Strong: "Strong",
  Good: "Good",
  Average: "Average",
  Weak: "Weak",
  Poor: "Poor",
  Incomplete: "Unavailable",
};

/** The composite uses its own 85/75/65/50/35 bands, not the factor bands. */
export function statusFromClassification(
  classification: string | null | undefined,
): ScoreStatus {
  return classification
    ? (COMPOSITE_LABEL_TO_STATUS[classification] ?? "Unavailable")
    : "Unavailable";
}

export function factorStatusLabel(score: number | null | undefined): string {
  return factorBand(score);
}
