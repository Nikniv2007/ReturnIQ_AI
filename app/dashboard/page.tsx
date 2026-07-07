import {
  LayoutDashboard,
  ShoppingCart,
  DollarSign,
  Undo2,
  RotateCcw,
  Percent,
  Wallet,
  ShieldAlert,
  Truck,
  PackageCheck,
  Recycle,
  PackageX,
  UserCog,
  PiggyBank,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard, type MetricCardProps } from "@/components/dashboard/MetricCard";
import { ReturnCommandBriefing } from "@/components/dashboard/ReturnCommandBriefing";
import { PortfolioStatusCard } from "@/components/dashboard/PortfolioStatusCard";
import { ReturnRevenueWaterfall } from "@/components/dashboard/ReturnRevenueWaterfall";
import { FraudRiskQueue } from "@/components/dashboard/FraudRiskQueue";
import { InventoryRecoveryQueue } from "@/components/dashboard/InventoryRecoveryQueue";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProductReturnHeatmap } from "@/components/charts/ProductReturnHeatmap";
import { CategoryProfitabilityChart } from "@/components/charts/CategoryProfitabilityChart";
import { getDemoDataset } from "@/lib/data/demoData";
import {
  computePortfolioMetrics,
  buildRevenueWaterfall,
  buildCategoryProfitability,
  buildReturnHeatmap,
  buildFraudQueue,
  buildRecoveryQueue,
} from "@/lib/finance/portfolio";
import { getCommandBriefing } from "@/lib/ai/actions";
import { formatCurrency, formatCompactCurrency, formatNumber, formatPercent } from "@/lib/utils/formatters";

export default function DashboardPage() {
  const data = getDemoDataset();
  const m = computePortfolioMetrics(data);
  const waterfall = buildRevenueWaterfall(m);
  const categories = buildCategoryProfitability(data);
  const heatmap = buildReturnHeatmap(data, 10);
  const fraudQueue = buildFraudQueue(data, 6);
  const recoveryQueue = buildRecoveryQueue(data, 6);
  const briefing = getCommandBriefing(data);

  const metrics: MetricCardProps[] = [
    { label: "Orders analyzed", value: formatNumber(m.totalOrders), icon: ShoppingCart, accent: "electric" },
    { label: "Total sales", value: formatCompactCurrency(m.totalSales), icon: DollarSign, accent: "emerald" },
    { label: "Predicted returns", value: formatNumber(m.predictedReturns), icon: Undo2, accent: "amber", sublabel: "From historical rates" },
    { label: "Actual returns", value: formatNumber(m.actualReturns), icon: RotateCcw, accent: "amber" },
    { label: "Return rate", value: formatPercent(m.returnRate), icon: Percent, accent: "amber" },
    { label: "Return-adj. revenue", value: formatCompactCurrency(m.returnAdjustedRevenue), icon: Wallet, accent: "electric" },
    { label: "Refunds issued", value: formatCompactCurrency(m.refundsIssued), icon: Undo2, accent: "danger" },
    { label: "Fraud / abuse exposure", value: formatCompactCurrency(m.fraudExposure), icon: ShieldAlert, accent: "danger", sublabel: "Estimated, flagged" },
    { label: "Return shipping cost", value: formatCompactCurrency(m.returnShippingCost), icon: Truck, accent: "neutral" },
    { label: "Restocking cost", value: formatCompactCurrency(m.restockingCost), icon: PackageCheck, accent: "neutral" },
    { label: "Recovered resale value", value: formatCompactCurrency(m.recoveredResaleValue), icon: Recycle, accent: "emerald" },
    { label: "SKUs above threshold", value: formatNumber(m.productsAboveThreshold), icon: PackageX, accent: "amber" },
    { label: "Customers flagged", value: formatNumber(m.customersFlagged), icon: UserCog, accent: "danger", sublabel: "For manual review" },
    { label: "Net retained revenue", value: formatCompactCurrency(m.netRetainedRevenue), icon: PiggyBank, accent: "emerald" },
  ];

  return (
    <AppShell notice={briefing.notice}>
      <PageHeader
        title="Return Command Center"
        description="Return-adjusted economics, risk queues, and reverse-logistics for Northwind Apparel & Home."
        icon={LayoutDashboard}
      />

      {/* Metric grid */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>

      {/* Briefing + portfolio */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ReturnCommandBriefing briefing={briefing.payload} notice={briefing.notice} />
        </div>
        <PortfolioStatusCard metrics={m} />
      </div>

      {/* Waterfall + category profitability */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ReturnRevenueWaterfall steps={waterfall} />
        <Card>
          <CardHeader>
            <CardTitle>Category Profitability</CardTitle>
            <CardDescription>
              Gross vs return-adjusted vs fraud-adjusted margin by category.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryProfitabilityChart data={categories} />
          </CardContent>
        </Card>
      </div>

      {/* Heatmap */}
      <div className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Product Return Heatmap</CardTitle>
            <CardDescription>
              Return frequency by reason across the highest-return products.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProductReturnHeatmap rows={heatmap} />
          </CardContent>
        </Card>
      </div>

      {/* Queues */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <FraudRiskQueue items={fraudQueue} />
        <InventoryRecoveryQueue items={recoveryQueue} />
      </div>
    </AppShell>
  );
}
