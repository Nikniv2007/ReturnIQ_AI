"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS, tooltipStyle, axisStyle } from "@/components/charts/theme";
import { formatCurrency, formatCompactCurrency } from "@/lib/utils/formatters";

export interface PolicyImpactPoint {
  name: string;
  profitImpact: number;
}

export function PolicyImpactChart({ data }: { data: PolicyImpactPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 20, right: 12, left: 4, bottom: 4 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ ...axisStyle }}
          interval={0}
          angle={-12}
          textAnchor="end"
          height={56}
          stroke={CHART_COLORS.border}
        />
        <YAxis
          tick={{ ...axisStyle }}
          tickFormatter={(v) => formatCompactCurrency(v)}
          stroke={CHART_COLORS.border}
          width={52}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: "rgba(255,255,255,0.03)" }}
          formatter={(v: number) => [formatCurrency(v), "Est. profit impact"]}
        />
        <Bar dataKey="profitImpact" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.profitImpact >= 0 ? CHART_COLORS.emerald : CHART_COLORS.danger} />
          ))}
          <LabelList
            dataKey="profitImpact"
            position="top"
            formatter={(v: number) => formatCompactCurrency(v)}
            style={{ fill: "#a3b0c9", fontSize: 10 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
