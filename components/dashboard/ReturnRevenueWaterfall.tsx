import type { WaterfallStep } from "@/lib/finance/portfolio";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ReturnAdjustedRevenueWaterfall } from "@/components/charts/ReturnAdjustedRevenueWaterfall";

/** Dashboard card wrapping the return-adjusted revenue waterfall chart. */
export function ReturnRevenueWaterfall({ steps }: { steps: WaterfallStep[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Return-Adjusted Revenue Waterfall</CardTitle>
        <CardDescription>
          Gross sales to net retained revenue, net of refunds, handling, fraud exposure, and resale
          recovery.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ReturnAdjustedRevenueWaterfall steps={steps} />
      </CardContent>
    </Card>
  );
}
