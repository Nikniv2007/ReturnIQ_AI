"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS, tooltipStyle, axisStyle } from "@/components/charts/theme";

export interface FraudTrendPoint {
  label: string;
  flagged: number;
  exposure: number;
}

export function FraudRiskTrendChart({ data }: { data: FraudTrendPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
        <defs>
          <linearGradient id="fraudFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.danger} stopOpacity={0.35} />
            <stop offset="100%" stopColor={CHART_COLORS.danger} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis dataKey="label" tick={{ ...axisStyle }} stroke={CHART_COLORS.border} />
        <YAxis tick={{ ...axisStyle }} stroke={CHART_COLORS.border} width={32} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: CHART_COLORS.grid }} />
        <Area
          type="monotone"
          dataKey="flagged"
          name="Flagged returns"
          stroke={CHART_COLORS.danger}
          strokeWidth={2}
          fill="url(#fraudFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
