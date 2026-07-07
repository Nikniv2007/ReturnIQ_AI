"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS, tooltipStyle, axisStyle } from "@/components/charts/theme";
import { formatCurrency, formatCompactCurrency, humanize } from "@/lib/utils/formatters";

export interface RecoveryComparisonPoint {
  route: string;
  netRecovery: number;
}

/** Compares net recovery across disposition routes; negatives render red. */
export function RecoveryValueComparison({ data }: { data: RecoveryComparisonPoint[] }) {
  const rows = data.map((d) => ({ ...d, label: humanize(d.route) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
        <XAxis
          type="number"
          tick={{ ...axisStyle }}
          tickFormatter={(v) => formatCompactCurrency(v)}
          stroke={CHART_COLORS.border}
        />
        <YAxis
          type="category"
          dataKey="label"
          tick={{ ...axisStyle }}
          width={92}
          stroke={CHART_COLORS.border}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: "rgba(255,255,255,0.03)" }}
          formatter={(v: number) => [formatCurrency(v), "Net recovery"]}
        />
        <Bar dataKey="netRecovery" radius={[0, 4, 4, 0]}>
          {rows.map((d, i) => (
            <Cell key={i} fill={d.netRecovery >= 0 ? CHART_COLORS.emerald : CHART_COLORS.danger} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
