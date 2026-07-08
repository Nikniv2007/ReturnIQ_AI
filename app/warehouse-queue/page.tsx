"use client";

import * as React from "react";
import { AIInsightPanel } from "@/components/ai/AIInsightPanel";
import { buildContextForTask } from "@/lib/ai/actions";
import { Warehouse, Zap, AlertTriangle, Clock, DollarSign } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { EmptyState } from "@/components/ui/states";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { WarehouseAgingChart } from "@/components/charts/WarehouseAgingChart";
import {
  WarehouseQueueBoard,
  type QueueCard,
  type QueueColumn,
  type QueuePriority,
} from "@/components/warehouse/WarehouseQueueBoard";
import { routeLabel } from "@/components/operations/InventoryRoutingPanel";
import { useDataset } from "@/lib/data/store";
import type { InventoryRecovery, InventoryRoute, ReturnInspection } from "@/lib/types";
import { formatCurrency, formatCompactCurrency, formatNumber, humanize } from "@/lib/utils/formatters";

const HIGH_VALUE_THRESHOLD = 100;

const STAGES: { key: string; title: string }[] = [
  { key: "received", title: "Received" },
  { key: "needs_inspection", title: "Needs inspection" },
  { key: "awaiting_decision", title: "Awaiting decision" },
  { key: "restock", title: "Restock" },
  { key: "open_box", title: "Open-box" },
  { key: "refurbish", title: "Refurbish" },
  { key: "liquidate", title: "Liquidate" },
  { key: "donate_recycle", title: "Donate / recycle" },
  { key: "closed", title: "Closed" },
];

/** Which disposition column a route lands in once a decision is made. */
function routeColumn(route: InventoryRoute): string {
  switch (route) {
    case "restock":
      return "restock";
    case "open_box":
      return "open_box";
    case "refurbish":
      return "refurbish";
    case "liquidate":
      return "liquidate";
    default:
      return "donate_recycle"; // donate, recycle, dispose
  }
}

/** Derive the starting stage from inspection presence + recovery status + route. */
function baseStageFor(rec: InventoryRecovery, inspection?: ReturnInspection): string {
  if (rec.status === "recovered" || rec.status === "written_off") return "closed";
  if (!inspection) return "received";
  if (!inspection.inspectedDate) return "needs_inspection";
  if (rec.status === "pending") return "awaiting_decision";
  return routeColumn(rec.route); // in_progress with a decision
}

/** Advance one step toward closure. */
function nextStage(current: string, route: InventoryRoute): string {
  switch (current) {
    case "received":
      return "needs_inspection";
    case "needs_inspection":
      return "awaiting_decision";
    case "awaiting_decision":
      return routeColumn(route);
    case "closed":
      return "closed";
    default:
      return "closed"; // any disposition column → closed
  }
}

function priorityFor(expectedRecovery: number, slaBreached: boolean): QueuePriority {
  if (expectedRecovery >= HIGH_VALUE_THRESHOLD || (slaBreached && expectedRecovery >= 40))
    return "high";
  if (expectedRecovery >= 40) return "medium";
  return "low";
}

interface BaseCard {
  card: QueueCard;
  route: InventoryRoute;
  baseStage: string;
}

export default function WarehouseQueuePage() {
  const { data, settings } = useDataset();
  const sla = settings.warehouseSLADays;

  const [overrides, setOverrides] = React.useState<Record<string, string>>({});
  const [batchSummary, setBatchSummary] = React.useState<string | null>(null);

  // Build the base card set once per dataset/SLA.
  const baseCards = React.useMemo<BaseCard[]>(() => {
    return data.inventoryRecoveries.map((rec) => {
      const inspection = data.inspections.find((i) => i.returnRequestId === rec.returnRequestId);
      const ret = data.returnRequests.find((r) => r.id === rec.returnRequestId);
      const product = data.products.find((p) => p.id === rec.productId);
      const daysInQueue = rec.timeToRecoveryDays;
      const slaBreached = daysInQueue > sla;
      const expectedRecovery = rec.expectedRecoveryValue;
      const card: QueueCard = {
        id: rec.id,
        returnNumber: ret?.returnNumber ?? rec.returnRequestId,
        product: product?.name ?? "Unknown",
        condition: inspection ? humanize(inspection.conditionGrade) : "Pending",
        daysInQueue,
        slaBreached,
        expectedRecovery,
        recommendedAction: routeLabel(rec.route),
        priority: priorityFor(expectedRecovery, slaBreached),
      };
      return { card, route: rec.route, baseStage: baseStageFor(rec, inspection) };
    });
  }, [data.inventoryRecoveries, data.inspections, data.returnRequests, data.products, sla]);

  // Effective stage = override (from advancing / batch) or base stage.
  const effectiveStage = React.useCallback(
    (bc: BaseCard) => overrides[bc.card.id] ?? bc.baseStage,
    [overrides],
  );

  const columns = React.useMemo<QueueColumn[]>(() => {
    return STAGES.map((s) => ({
      key: s.key,
      title: s.title,
      items: baseCards.filter((bc) => effectiveStage(bc) === s.key).map((bc) => bc.card),
    }));
  }, [baseCards, effectiveStage]);

  const advance = React.useCallback(
    (itemId: string) => {
      const bc = baseCards.find((b) => b.card.id === itemId);
      if (!bc) return;
      const current = overrides[itemId] ?? bc.baseStage;
      setOverrides((prev) => ({ ...prev, [itemId]: nextStage(current, bc.route) }));
    },
    [baseCards, overrides],
  );

  // Batch simulation: fast-track every SLA-breaching high-value item to closed.
  const runBatch = React.useCallback(() => {
    const targets = baseCards.filter((bc) => {
      const stage = overrides[bc.card.id] ?? bc.baseStage;
      return stage !== "closed" && bc.card.slaBreached && bc.card.expectedRecovery >= 40;
    });
    if (targets.length === 0) {
      setBatchSummary("No aging high-value items are waiting — the queue is within SLA.");
      return;
    }
    const captured = targets.reduce((a, bc) => a + bc.card.expectedRecovery, 0);
    setOverrides((prev) => {
      const next = { ...prev };
      targets.forEach((bc) => {
        next[bc.card.id] = "closed";
      });
      return next;
    });
    setBatchSummary(
      `Batched ${targets.length} aging high-value ${
        targets.length === 1 ? "item" : "items"
      } to closure — estimated ${formatCurrency(captured)} recovery captured before further value decay.`,
    );
  }, [baseCards, overrides]);

  // Metrics (derived from effective stages).
  const awaitingInspection = baseCards.filter((bc) => {
    const s = effectiveStage(bc);
    return s === "received" || s === "needs_inspection";
  }).length;
  const agingCards = baseCards.filter((bc) => bc.card.slaBreached && effectiveStage(bc) !== "closed");
  const recoveryAtRisk = agingCards.reduce((a, bc) => a + bc.card.expectedRecovery, 0);

  // Delay callout — high-value items past SLA.
  const delayHighValue = agingCards.filter((bc) => bc.card.expectedRecovery >= HIGH_VALUE_THRESHOLD);
  const delayLoss = delayHighValue.reduce((a, bc) => a + bc.card.expectedRecovery, 0);

  // Aging buckets vs SLA.
  const bucketDefs = [
    { bucket: "0–2d", min: 0, max: 2 },
    { bucket: "3–5d", min: 3, max: 5 },
    { bucket: "6–9d", min: 6, max: 9 },
    { bucket: "10d+", min: 10, max: Infinity },
  ];
  const buckets = bucketDefs.map((b) => ({
    bucket: b.bucket,
    count: data.inventoryRecoveries.filter(
      (r) => r.timeToRecoveryDays >= b.min && r.timeToRecoveryDays <= b.max,
    ).length,
    breaching: b.min > sla,
  }));

  // Recovery leaderboard — top items by expected recovery.
  const leaderboard = [...baseCards]
    .sort((a, b) => b.card.expectedRecovery - a.card.expectedRecovery)
    .slice(0, 8);

  const priorityVariant: Record<QueuePriority, React.ComponentProps<typeof Badge>["variant"]> = {
    high: "danger",
    medium: "amber",
    low: "neutral",
  };

  if (data.inventoryRecoveries.length === 0) {
    return (
      <AppShell>
        <PageHeader
          title="Warehouse Reverse-Logistics Queue"
          description="Inspect, grade, and dispose returned inventory within SLA."
          icon={Warehouse}
        />
        <div className="mt-6">
          <EmptyState
            title="No returned inventory"
            message="Import or reset the demo dataset to populate the warehouse queue."
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title="Warehouse Reverse-Logistics Queue"
        description="Inspect, grade, and dispose returned inventory within SLA — the physical side of recovery. Advance cards through the board or fast-track aging high-value items."
        icon={Warehouse}
        actions={
          <Button variant="primary" size="sm" onClick={runBatch}>
            <Zap className="h-4 w-4" />
            Simulate batch action
          </Button>
        }
      />

      {batchSummary && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-2 text-sm text-ink-secondary">
          <Zap className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
          <span>{batchSummary}</span>
        </div>
      )}

      {delayHighValue.length > 0 && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber/30 bg-amber/10 px-3 py-2 text-sm text-ink-secondary">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
          <span>
            {delayHighValue.length} high-value returned{" "}
            {delayHighValue.length === 1 ? "item has" : "items have"} waited beyond the {sla}-day SLA.
            Estimated recovery at risk from delay: <strong>{formatCurrency(delayLoss)}</strong>.
          </span>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Awaiting inspection"
          value={formatNumber(awaitingInspection)}
          icon={Clock}
          accent="amber"
        />
        <MetricCard
          label="Aging beyond SLA"
          value={formatNumber(agingCards.length)}
          icon={AlertTriangle}
          accent="danger"
          sublabel={`> ${sla} days`}
        />
        <MetricCard
          label="Recovery at risk"
          value={formatCompactCurrency(recoveryAtRisk)}
          icon={DollarSign}
          accent="danger"
        />
        <MetricCard
          label="Warehouse SLA"
          value={`${sla} days`}
          icon={Warehouse}
          accent="violet"
        />
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Recovery queue aging</CardTitle>
            <CardDescription>Units by time-to-recovery; red bars breach SLA.</CardDescription>
          </CardHeader>
          <CardContent>
            <WarehouseAgingChart data={buckets} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Reverse-logistics board</CardTitle>
            <CardDescription>
              Drag-free kanban across the disposition lifecycle. Use Advance to move a card forward.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WarehouseQueueBoard columns={columns} onAdvance={advance} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Recovery value leaderboard</CardTitle>
            <CardDescription>Highest expected-recovery items in the queue.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <THead>
                <TR>
                  <TH>#</TH>
                  <TH>Product</TH>
                  <TH>Route</TH>
                  <TH>Condition</TH>
                  <TH className="text-right">Days</TH>
                  <TH className="text-right">Expected recovery</TH>
                  <TH>Priority</TH>
                </TR>
              </THead>
              <TBody>
                {leaderboard.map((bc, i) => (
                  <TR key={bc.card.id}>
                    <TD className="tabular text-ink-muted">{i + 1}</TD>
                    <TD className="text-ink-primary">{bc.card.product}</TD>
                    <TD>{routeLabel(bc.route)}</TD>
                    <TD>{bc.card.condition}</TD>
                    <TD className={`text-right tabular ${bc.card.slaBreached ? "text-danger" : ""}`}>
                      {formatNumber(bc.card.daysInQueue)}
                    </TD>
                    <TD className="text-right tabular font-medium text-emerald">
                      {formatCurrency(bc.card.expectedRecovery)}
                    </TD>
                    <TD>
                      <Badge variant={priorityVariant[bc.card.priority]} className="capitalize">
                        {bc.card.priority}
                      </Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <AIInsightPanel
          task="warehouse_queue_summary"
          title="AI Warehouse Queue Summary"
          context={buildContextForTask("warehouse_queue_summary", data)}
        />
      </div>
    </AppShell>
  );
}
