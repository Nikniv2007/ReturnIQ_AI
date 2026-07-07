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

export interface AgingBucket {
  bucket: string;
  count: number;
  breaching: boolean;
}

/** Returned-inventory aging by days-in-queue vs SLA. */
export function WarehouseAgingChart({ data }: { data: AgingBucket[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis dataKey="bucket" tick={{ ...axisStyle }} stroke={CHART_COLORS.border} />
        <YAxis tick={{ ...axisStyle }} stroke={CHART_COLORS.border} width={32} allowDecimals={false} />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: "rgba(255,255,255,0.03)" }}
          formatter={(v: number) => [v, "Units"]}
        />
        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.breaching ? CHART_COLORS.danger : CHART_COLORS.electric} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
