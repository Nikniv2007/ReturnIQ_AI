/** Shared Recharts theming tokens so every chart reads as one system. */

export const CHART_COLORS = {
  electric: "#3b82f6",
  emerald: "#10b981",
  amber: "#f59e0b",
  danger: "#ef4444",
  violet: "#8b5cf6",
  grid: "#232d44",
  axis: "#6b7a96",
  surface: "#151c2e",
  border: "#232d44",
};

export const CATEGORICAL = [
  CHART_COLORS.electric,
  CHART_COLORS.emerald,
  CHART_COLORS.amber,
  CHART_COLORS.violet,
  CHART_COLORS.danger,
  "#22d3ee",
  "#f472b6",
  "#a3e635",
];

export const tooltipStyle = {
  backgroundColor: "#111726",
  border: "1px solid #232d44",
  borderRadius: 10,
  color: "#e8edf7",
  fontSize: 12,
  boxShadow: "0 8px 30px rgba(0,0,0,0.5)",
} as const;

export const axisStyle = {
  fontSize: 11,
  fill: CHART_COLORS.axis,
} as const;
