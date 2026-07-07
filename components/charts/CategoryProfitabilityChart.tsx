"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryProfitability } from "@/lib/finance/portfolio";
import { CHART_COLORS, tooltipStyle, axisStyle } from "@/components/charts/theme";
import { formatPercent } from "@/lib/utils/formatters";

export function CategoryProfitabilityChart({ data }: { data: CategoryProfitability[] }) {
  const rows = data.map((d) => ({
    category: d.category,
    gross: Math.round(d.grossMargin * 100),
    returnAdj: Math.round(d.returnAdjustedMargin * 100),
    fraudAdj: Math.round(d.fraudAdjustedMargin * 100),
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={rows} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis
          dataKey="category"
          tick={{ ...axisStyle }}
          interval={0}
          angle={-18}
          textAnchor="end"
          height={64}
          stroke={CHART_COLORS.border}
        />
        <YAxis
          tick={{ ...axisStyle }}
          tickFormatter={(v) => `${v}%`}
          stroke={CHART_COLORS.border}
          width={40}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: "rgba(255,255,255,0.03)" }}
          formatter={(v: number) => formatPercent(v / 100)}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: CHART_COLORS.axis }} />
        <Bar dataKey="gross" name="Gross margin" fill={CHART_COLORS.electric} radius={[3, 3, 0, 0]} />
        <Bar dataKey="returnAdj" name="Return-adjusted" fill={CHART_COLORS.amber} radius={[3, 3, 0, 0]} />
        <Bar dataKey="fraudAdj" name="Fraud-adjusted" fill={CHART_COLORS.violet} radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
