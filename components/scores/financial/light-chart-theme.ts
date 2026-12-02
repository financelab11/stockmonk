export const LIGHT_CHART = {
  green: "#16856b",
  red: "#d65353",
  amber: "#b07a1d",
  blue: "#355c7d",
  violet: "#7b6daa",
  coral: "#d47b54",
  grid: "#eef2f6",
  line: "#e9eef3",
  crosshair: "#9aa9b8",
  crosshairLabel: "#355c7d",
  greenFill: "rgba(22,133,107,0.14)",
  redFill: "rgba(214,83,83,0.12)",
  greenVolume: "rgba(22,133,107,0.26)",
  redVolume: "rgba(214,83,83,0.22)",
  axis: "#718096",
  text: "#3b4e63",
  surface: "#ffffff",
} as const;

export const axisProps = {
  stroke: LIGHT_CHART.axis,
  tick: { fill: LIGHT_CHART.axis, fontSize: 10 },
  tickLine: false,
  axisLine: false,
} as const;

export const chartTooltipStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #dce3eb",
  borderRadius: 8,
  color: LIGHT_CHART.text,
  fontSize: 11,
  padding: "7px 9px",
  boxShadow: "0 8px 24px -16px rgba(23,38,60,0.35)",
} as const;
