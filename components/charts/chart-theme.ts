export const CHART = {
  blue: "#9db4c0",
  violet: "#b9a7d6",
  coral: "#e8a06f",
  green: "#4fd1a5",
  amber: "#e2b467",
  red: "#f08f80",
  grid: "rgba(244, 241, 232, 0.12)",
  axis: "#b7c6bd",
  text: "#f4f1e8",
  surface: "#0a2a1f",
} as const;

export const axisProps = {
  stroke: CHART.axis,
  tick: { fill: CHART.axis, fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

export const tooltipStyle = {
  backgroundColor: "#11231b",
  border: "1px solid rgba(244, 241, 232, 0.18)",
  borderRadius: 8,
  color: CHART.text,
  fontSize: 11,
  padding: "8px 10px",
} as const;
