export const CHART = {
  blue: "#355c7d",
  violet: "#7b6daa",
  coral: "#d47b54",
  green: "#16856b",
  amber: "#b99b65",
  red: "#d65353",
  grid: "#22354e",
  axis: "#8fa0b3",
  text: "#e9eef3",
  surface: "#101e30",
} as const;

export const axisProps = {
  stroke: CHART.axis,
  tick: { fill: CHART.axis, fontSize: 10 },
  tickLine: false,
  axisLine: false,
} as const;

export const tooltipStyle = {
  backgroundColor: "#152539",
  border: "1px solid #2b4159",
  borderRadius: 8,
  color: CHART.text,
  fontSize: 11,
  padding: "8px 10px",
} as const;
