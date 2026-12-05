export const CHART = {
  blue: "#0891b2",
  violet: "#7c3aed",
  coral: "#f09819",
  green: "#1d652f",
  amber: "#a05c00",
  red: "#c6303a",
  grid: "#ededed",
  axis: "#d9d9d9",
  text: "#333333",
  surface: "#ffffff",
} as const;

export const axisProps = {
  stroke: CHART.axis,
  tick: { fill: "#6f6f6f", fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

export const chartAnimation = {
  get isAnimationActive(): boolean {
    return (
      typeof window === "undefined" ||
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  },
  animationDuration: 320,
  animationEasing: "ease-out" as const,
};

export const tooltipStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e6e6e6",
  borderRadius: 0,
  color: CHART.text,
  fontSize: 12,
  padding: "6px 8px",
  boxShadow: "0 12px 32px -20px rgba(0, 0, 0, 0.35)",
} as const;
