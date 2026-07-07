"use client";

import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
  Cell,
  ReferenceLine,
} from "recharts";
import type { CustomerProfitabilitySummary } from "@/lib/finance/customerProfitability";
import { CHART_COLORS, tooltipStyle, axisStyle } from "@/components/charts/theme";
import { formatCurrency } from "@/lib/utils/formatters";

const quadrantColor: Record<CustomerProfitabilitySummary["quadrant"], string> = {
  champion: CHART_COLORS.emerald,
  growth: CHART_COLORS.electric,
  watch: CHART_COLORS.amber,
  drain: CHART_COLORS.danger,
};

/**
 * Profitability (x) vs risk (y) scatter. Bubble size ~ contribution magnitude.
 */
export function CustomerProfitabilityMatrix({
  summaries,
  riskByCustomer,
}: {
  summaries: CustomerProfitabilitySummary[];
  riskByCustomer: Record<string, number>;
}) {
  const points = summaries.map((s) => ({
    x: s.profitabilityScore,
    y: riskByCustomer[s.customerId] ?? 0,
    z: Math.max(20, Math.abs(s.contribution)),
    name: s.name,
    contribution: s.contribution,
    quadrant: s.quadrant,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ScatterChart margin={{ top: 12, right: 16, left: 4, bottom: 12 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} />
        <XAxis
          type="number"
          dataKey="x"
          name="Profitability"
          domain={[0, 100]}
          tick={{ ...axisStyle }}
          stroke={CHART_COLORS.border}
          label={{ value: "Profitability score", position: "insideBottom", offset: -4, fill: CHART_COLORS.axis, fontSize: 11 }}
        />
        <YAxis
          type="number"
          dataKey="y"
          name="Risk"
          domain={[0, 100]}
          tick={{ ...axisStyle }}
          stroke={CHART_COLORS.border}
          width={40}
          label={{ value: "Risk", angle: -90, position: "insideLeft", fill: CHART_COLORS.axis, fontSize: 11 }}
        />
        <ZAxis type="number" dataKey="z" range={[40, 340]} />
        <ReferenceLine x={55} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
        <ReferenceLine y={45} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ strokeDasharray: "3 3", stroke: CHART_COLORS.grid }}
          formatter={(value: number, key: string, item) => {
            if (key === "z") return [formatCurrency((item?.payload as { contribution: number }).contribution), "Contribution"];
            return [Math.round(value), key === "x" ? "Profitability" : "Risk"];
          }}
          labelFormatter={() => ""}
        />
        <Scatter data={points} name="Customers">
          {points.map((p, i) => (
            <Cell key={i} fill={quadrantColor[p.quadrant]} fillOpacity={0.75} />
          ))}
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  );
}
