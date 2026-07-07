"use client";

import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WaterfallStep } from "@/lib/finance/portfolio";
import { CHART_COLORS, tooltipStyle, axisStyle } from "@/components/charts/theme";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils/formatters";

/**
 * Floating-bar waterfall. Each step draws a bar from its previous cumulative to
 * its new cumulative using a transparent base + visible delta segment.
 */
export function ReturnAdjustedRevenueWaterfall({ steps }: { steps: WaterfallStep[] }) {
  const data = steps.map((s, i) => {
    const prev = i === 0 ? 0 : steps[i - 1].cumulative;
    const isTotalLike = s.kind === "start" || s.kind === "total";
    const base = isTotalLike ? 0 : Math.min(prev, s.cumulative);
    const delta = isTotalLike ? s.cumulative : Math.abs(s.value);
    return { name: s.label, base, delta, kind: s.kind, value: s.value, cumulative: s.cumulative };
  });

  const colorFor = (kind: WaterfallStep["kind"]) =>
    kind === "start"
      ? CHART_COLORS.electric
      : kind === "total"
        ? CHART_COLORS.emerald
        : kind === "add"
          ? CHART_COLORS.emerald
          : CHART_COLORS.danger;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 20, right: 12, left: 4, bottom: 4 }}>
        <XAxis
          dataKey="name"
          tick={{ ...axisStyle }}
          interval={0}
          angle={-18}
          textAnchor="end"
          height={64}
          stroke={CHART_COLORS.border}
        />
        <YAxis
          tick={{ ...axisStyle }}
          tickFormatter={(v) => formatCompactCurrency(v)}
          stroke={CHART_COLORS.border}
          width={54}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: "rgba(255,255,255,0.03)" }}
          formatter={(_v, _n, item) => {
            const p = item?.payload as (typeof data)[number];
            return [formatCurrency(p.kind === "start" || p.kind === "total" ? p.cumulative : p.value), "Impact"];
          }}
        />
        <Bar dataKey="base" stackId="wf" fill="transparent" />
        <Bar dataKey="delta" stackId="wf" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={colorFor(d.kind)} />
          ))}
          <LabelList
            dataKey="cumulative"
            position="top"
            formatter={(v: number) => formatCompactCurrency(v)}
            style={{ fill: "#a3b0c9", fontSize: 10 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
