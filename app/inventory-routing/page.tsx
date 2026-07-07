import { ScanBarcode } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RecoveryValueComparison } from "@/components/charts/RecoveryValueComparison";
import { getDemoDataset } from "@/lib/data/demoData";
import { routeReturnedItem, routingInputFromProduct } from "@/lib/finance/inventoryRouting";
import { formatCompactCurrency, formatNumber } from "@/lib/utils/formatters";

export default function InventoryRoutingPage() {
  const data = getDemoDataset();

  // Illustrative routing on a representative conditioned product.
  const sample = data.products.find((p) => p.name === "Wireless Earbuds") ?? data.products[0];
  const decision = routeReturnedItem(
    routingInputFromProduct(sample, { conditionGrade: "minor_damage", functional: true }),
  );

  const totalExpected = data.inventoryRecoveries.reduce((a, r) => a + r.expectedRecoveryValue, 0);
  const pending = data.inventoryRecoveries.filter((r) => r.status === "pending").length;

  return (
    <ModuleShell
      title="Returned Inventory Routing AI"
      description="Route each returned item to its highest net-recovery disposition: restock, open-box, refurbish, liquidate, donate, recycle, or dispose."
      icon={ScanBarcode}
      metrics={[
        { label: "Expected recovery", value: formatCompactCurrency(totalExpected), accent: "emerald" },
        { label: "Items in queue", value: formatNumber(data.inventoryRecoveries.length), accent: "electric" },
        { label: "Pending decisions", value: formatNumber(pending), accent: "amber" },
        { label: "Best route (sample)", value: decision.best.replace(/_/g, " "), accent: "violet" },
      ]}
      capabilities={[
        { title: "Net-recovery ranking", description: "Computes net recovery per feasible route and picks the best." },
        { title: "Condition-aware", description: "Feasible routes gate on grade, functionality, and missing parts." },
        { title: "Storage drag", description: "Accounts for handling, refurb cost, and time-to-recovery." },
        { title: "Donation & disposal", description: "Models tax value and disposal cost when resale isn't viable." },
      ]}
      disclaimer="Recovery values are estimates. Confirm against your resale channels and processing costs."
    >
      <Card>
        <CardHeader>
          <CardTitle>Route recovery comparison — {sample.name} (minor damage)</CardTitle>
          <CardDescription>{decision.rationale}</CardDescription>
        </CardHeader>
        <CardContent>
          <RecoveryValueComparison
            data={decision.feasibleRoutes.map((r) => ({ route: r.route, netRecovery: r.netRecovery }))}
          />
        </CardContent>
      </Card>
    </ModuleShell>
  );
}
