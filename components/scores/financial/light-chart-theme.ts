export const LIGHT_CHART = {
  green: "#1d652f",
  red: "#a2454e",
  amber: "#a05c00",
  blue: "#0891b2",
  violet: "#7c3aed",
  coral: "#f09819",
  grid: "#f0f0f0",
  line: "#e6e6e6",
  crosshair: "#bdbdbd",
  crosshairLabel: "#0b0b0b",
  greenFill: "rgba(29,101,47,0.12)",
  redFill: "rgba(162,69,78,0.10)",
  greenVolume: "rgba(29,101,47,0.24)",
  redVolume: "rgba(162,69,78,0.20)",
  axis: "#6f6f6f",
  text: "#333333",
  surface: "#ffffff",
} as const;

export const axisProps = {
  stroke: LIGHT_CHART.axis,
  tick: { fill: LIGHT_CHART.axis, fontSize: 11 },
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

export const chartTooltipStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e6e6e6",
  borderRadius: 0,
  color: LIGHT_CHART.text,
  fontSize: 12,
  padding: "6px 8px",
  boxShadow: "0 12px 32px -20px rgba(0, 0, 0, 0.35)",
} as const;
