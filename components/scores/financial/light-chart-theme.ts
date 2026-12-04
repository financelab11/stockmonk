export const LIGHT_CHART = {
  green: "#16856b",
  red: "#d65353",
  amber: "#b07a1d",
  blue: "#355c7d",
  violet: "#7b6daa",
  coral: "#d47b54",
  grid: "#e9e2d6",
  line: "#e2dccf",
  crosshair: "#8b978e",
  crosshairLabel: "#2d6b51",
  greenFill: "rgba(22,133,107,0.14)",
  redFill: "rgba(214,83,83,0.12)",
  greenVolume: "rgba(22,133,107,0.26)",
  redVolume: "rgba(214,83,83,0.22)",
  axis: "#526057",
  text: "#3b4d43",
  surface: "#fffdf8",
} as const;

export const axisProps = {
  stroke: LIGHT_CHART.axis,
  tick: { fill: LIGHT_CHART.axis, fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

export const chartTooltipStyle = {
  backgroundColor: "#fffdf8",
  border: "1px solid #e2dccf",
  borderRadius: 8,
  color: LIGHT_CHART.text,
  fontSize: 12,
  padding: "7px 9px",
  boxShadow: "0 8px 24px -16px rgb(17 35 27 / 0.35)",
} as const;
