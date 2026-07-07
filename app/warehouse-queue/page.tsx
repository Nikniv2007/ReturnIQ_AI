import { Warehouse } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { WarehouseAgingChart } from "@/components/charts/WarehouseAgingChart";
import { InventoryRecoveryQueue } from "@/components/dashboard/InventoryRecoveryQueue";
import { getDemoDataset } from "@/lib/data/demoData";
import { buildRecoveryQueue } from "@/lib/finance/portfolio";
import { formatNumber } from "@/lib/utils/formatters";

export default function WarehouseQueuePage() {
  const data = getDemoDataset();
  const sla = data.company.warehouseSLADays;
  const queue = buildRecoveryQueue(data, 8);

  // Aging buckets by time-to-recovery vs SLA.
  const buckets = [
    { bucket: "0–2d", max: 2 },
    { bucket: "3–5d", max: 5 },
    { bucket: "6–9d", max: 9 },
    { bucket: "10d+", max: Infinity },
  ].map((b, i, arr) => {
    const min = i === 0 ? 0 : arr[i - 1].max + 1;
    const count = data.inventoryRecoveries.filter(
      (r) => r.timeToRecoveryDays >= min && r.timeToRecoveryDays <= b.max,
    ).length;
    return { bucket: b.bucket, count, breaching: min > sla };
  });

  const awaiting = data.returnRequests.filter((r) => r.status === "received").length;
  const inspected = data.inspections.filter((i) => i.inspectedDate).length;

  return (
    <ModuleShell
      title="Warehouse Reverse-Logistics Queue"
      description="Inspect, grade, and dispose returned inventory within SLA — the physical side of recovery."
      icon={Warehouse}
      metrics={[
        { label: "Awaiting inspection", value: formatNumber(awaiting), accent: "amber" },
        { label: "Inspected", value: formatNumber(inspected), accent: "electric" },
        { label: "In recovery queue", value: formatNumber(data.inventoryRecoveries.length), accent: "electric" },
        { label: "Warehouse SLA", value: `${sla} days`, accent: "violet" },
      ]}
      capabilities={[
        { title: "Condition grading", description: "New through unsellable, with packaging and functionality checks." },
        { title: "Disposition routing", description: "Each item gets a recommended route on inspection." },
        { title: "SLA aging", description: "Flags items breaching the recovery SLA before value decays." },
        { title: "Recovery capture", description: "Tracks expected vs actual recovery per item." },
      ]}
      disclaimer="Recovery and aging figures are estimates from the demo dataset."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recovery queue aging</CardTitle>
            <CardDescription>Units by time-to-recovery; red bars breach SLA.</CardDescription>
          </CardHeader>
          <CardContent>
            <WarehouseAgingChart data={buckets} />
          </CardContent>
        </Card>
        <InventoryRecoveryQueue items={queue} />
      </div>
    </ModuleShell>
  );
}
