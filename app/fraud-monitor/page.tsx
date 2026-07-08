"use client";

import * as React from "react";
import { ShieldAlert, AlertTriangle, Flame, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard, type MetricCardProps } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  FraudMonitorTable,
  type FraudRow,
} from "@/components/fraud/FraudMonitorTable";
import {
  AIRecommendationPanel,
  type AIRecommendationView,
} from "@/components/ai/AIRecommendationPanel";
import {
  EvidenceChecklist,
  type ChecklistItem,
} from "@/components/ai/EvidenceChecklist";
import { EditableDraftBox } from "@/components/ai/EditableDraftBox";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { useDataset } from "@/lib/data/store";
import { scoreFraudRisk } from "@/lib/finance/riskScoring";
import { computePortfolioMetrics } from "@/lib/finance/portfolio";
import type {
  RiskLevel,
  RiskScoreResult,
  ReturnRequest,
  Customer,
  Product,
  Order,
} from "@/lib/types";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatDate,
  humanize,
} from "@/lib/utils/formatters";

interface ScoredReturn {
  row: FraudRow;
  result: RiskScoreResult;
  ret: ReturnRequest;
  customer?: Customer;
  product?: Product;
  order?: Order;
}

function fraudConfidence(score: number): number {
  // More decisive at the extremes of the 0..100 band.
  return Math.min(0.95, 0.55 + (Math.abs(score - 50) / 100) * 0.7);
}

function fraudActions(level: RiskLevel): string[] {
  switch (level) {
    case "critical":
      return [
        "Manual review",
        "Request additional evidence",
        "Refund after inspection",
        "Escalate to risk team",
      ];
    case "high":
      return ["Manual review", "Refund after inspection", "Request additional evidence"];
    case "medium":
      return ["Refund after carrier scan", "Approve exchange only", "Store credit"];
    default:
      return ["Approve refund"];
  }
}

function customerSafeDraft(customerName: string, returnNumber: string): string {
  return [
    `Hi ${customerName},`,
    "",
    `Thanks for reaching out about return ${returnNumber}. We've received your request and it's currently going through our standard review so we can process it accurately.`,
    "",
    "This is a routine step and may take a couple of business days. We'll follow up as soon as it's complete, and we'll be in touch if we need anything further from you.",
    "",
    "We appreciate your patience.",
  ].join("\n");
}

export default function FraudMonitorPage() {
  const { data } = useDataset();

  const scored = React.useMemo<ScoredReturn[]>(() => {
    const customerById = new Map(data.customers.map((c) => [c.id, c]));
    const productById = new Map(data.products.map((p) => [p.id, p]));
    const orderById = new Map(data.orders.map((o) => [o.id, o]));

    return data.returnRequests
      .map((ret) => {
        const customer = customerById.get(ret.customerId);
        const product = productById.get(ret.productId);
        const order = orderById.get(ret.orderId);

        const serialReturnBehavior = (customer?.returnRate ?? 0) > 0.45;
        const emptyBoxClaim = ret.reasonCategory === "empty_box";
        const itemNotReceivedClaim = ret.reasonCategory === "not_received";
        const wardrobingPattern = ret.reasonCategory === "wardrobing";
        const returnTimingNearDeadline = ret.returnWindowStatus === "near_deadline";
        const chargebackHistoryCount = customer?.totalChargebacks ?? 0;
        const returnToPurchaseRatio = customer?.returnRate ?? 0;
        const deliveryProofMismatch = ret.reasonCategory === "not_received";
        const refundBeforeInspectionRequested =
          !ret.inspectionRequired && ret.requestedRefundAmount > 150;
        const repeatDamagedItemClaims = ret.reasonCategory === "damage" ? 1 : 0;
        const refundAmount = ret.requestedRefundAmount;

        const result = scoreFraudRisk({
          serialReturnBehavior,
          refundAmount,
          emptyBoxClaim,
          itemNotReceivedClaim,
          wardrobingPattern,
          returnTimingNearDeadline,
          refundBeforeInspectionRequested,
          chargebackHistoryCount,
          multipleAccountSimilarity: false,
          returnToPurchaseRatio,
          repeatDamagedItemClaims,
          deliveryProofMismatch,
        });

        const signals: string[] = [];
        if (serialReturnBehavior) signals.push("High personal return rate");
        if (emptyBoxClaim) signals.push("Empty-box claim");
        if (itemNotReceivedClaim) signals.push("Item-not-received claim");
        if (wardrobingPattern) signals.push("Possible wardrobing");
        if (returnTimingNearDeadline) signals.push("Timed near deadline");
        if (chargebackHistoryCount > 0) signals.push("Chargeback history");
        if (refundBeforeInspectionRequested) signals.push("Refund before inspection");
        if (deliveryProofMismatch) signals.push("Delivery-proof mismatch");
        if (repeatDamagedItemClaims > 0) signals.push("Repeat damage claim");
        if (refundAmount > 300) signals.push("High-value refund");

        const row: FraudRow = {
          returnId: ret.id,
          returnNumber: ret.returnNumber,
          customerName: customer?.name ?? "Unknown",
          productName: product?.name ?? "Unknown",
          orderValue: ret.requestedRefundAmount,
          reason: humanize(ret.reason),
          riskScore: result.score,
          riskLevel: result.riskLevel,
          signals,
        };

        return { row, result, ret, customer, product, order };
      })
      .sort((a, b) => b.result.score - a.result.score);
  }, [data]);

  const [selectedId, setSelectedId] = React.useState<string | undefined>(undefined);
  const selected = scored.find((s) => s.row.returnId === selectedId) ?? scored[0];

  const m = React.useMemo(() => computePortfolioMetrics(data), [data]);
  const critical = scored.filter((s) => s.result.riskLevel === "critical").length;
  const high = scored.filter((s) => s.result.riskLevel === "high").length;

  const metrics: MetricCardProps[] = [
    {
      label: "Est. fraud exposure",
      value: formatCompactCurrency(m.fraudExposure),
      icon: ShieldAlert,
      accent: "danger",
      sublabel: "Estimated, flagged returns",
    },
    {
      label: "Critical-risk returns",
      value: formatNumber(critical),
      icon: Flame,
      accent: "danger",
    },
    {
      label: "High-risk returns",
      value: formatNumber(high),
      icon: AlertTriangle,
      accent: "amber",
    },
    {
      label: "Customers flagged",
      value: formatNumber(m.customersFlagged),
      icon: Users,
      accent: "amber",
      sublabel: "For manual review",
    },
  ];

  // Right-panel context for the selected return.
  const rec: AIRecommendationView | null = selected
    ? {
        title: `Abuse review — ${selected.ret.returnNumber}`,
        riskLevel: selected.result.riskLevel,
        confidence: fraudConfidence(selected.result.score),
        summary: `Possible abuse pattern indicator for this return. ${selected.result.recommendedAction}`,
        drivers: selected.result.topDrivers,
        actions: fraudActions(selected.result.riskLevel),
        assumptions: [
          "Signals derive from historical customer and return behavior, not verified intent.",
          "Delivery, inspection, and messaging evidence should be confirmed before any action.",
        ],
        disclaimer:
          "These are risk indicators estimated from behavioral signals — not a final fraud determination. Human review is required before any action.",
        notice: "Risk indicator — possible abuse pattern. Manual review recommended.",
      }
    : null;

  const checklist: ChecklistItem[] = selected
    ? [
        {
          label: "Delivery proof available",
          status: selected.order?.deliveryProofAvailable ? "present" : "missing",
          detail: selected.order?.trackingNumber
            ? `Tracking ${selected.order.trackingNumber}`
            : "No tracking on file",
        },
        {
          label: "Within policy window",
          status:
            selected.ret.returnWindowStatus === "within_window" ? "present" : "missing",
          detail: humanize(selected.ret.returnWindowStatus),
        },
        {
          label: "Inspection complete",
          status:
            selected.ret.status === "inspected"
              ? "present"
              : selected.ret.inspectionRequired
                ? "missing"
                : "optional",
          detail: selected.ret.inspectionRequired
            ? "Inspection required for this return"
            : "Inspection not required",
        },
        {
          label: "Prior returns reviewed",
          status: (selected.customer?.totalReturns ?? 0) > 1 ? "optional" : "present",
          detail: `${formatNumber(selected.customer?.totalReturns ?? 0)} lifetime returns`,
        },
        {
          label: "Customer messages on file",
          status: data.supportTickets.some(
            (t) => t.customerId === selected.ret.customerId,
          )
            ? "present"
            : "optional",
        },
      ]
    : [];

  const timeline = selected
    ? [...data.returnRequests]
        .filter((r) => r.customerId === selected.ret.customerId)
        .sort(
          (a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime(),
        )
    : [];

  const similar = selected
    ? scored
        .filter(
          (s) =>
            s.ret.reasonCategory === selected.ret.reasonCategory &&
            s.ret.id !== selected.ret.id &&
            s.result.score >= 56,
        )
        .slice(0, 5)
    : [];

  return (
    <AppShell notice="Risk indicators only — never a final fraud determination. Human review required before any action.">
      <PageHeader
        title="Refund Fraud Monitor"
        description="Surface possible refund-abuse indicators across returns. Everything here is a risk indicator, not an accusation."
        icon={ShieldAlert}
      />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Returns under review</CardTitle>
              <CardDescription>
                Ranked by composite abuse-risk score. Select a return to review its
                evidence and recommended posture.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FraudMonitorTable
                items={scored.map((s) => s.row)}
                selectedId={selected?.row.returnId}
                onSelect={setSelectedId}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          {rec && selected ? (
            <>
              <AIRecommendationPanel rec={rec} />
              <EvidenceChecklist title="Manual review checklist" items={checklist} />
              <EditableDraftBox
                title="Customer-safe response draft"
                value={customerSafeDraft(
                  selected.customer?.name ?? "there",
                  selected.ret.returnNumber,
                )}
                rows={8}
              />

              <Card>
                <CardHeader>
                  <CardTitle>Pattern timeline</CardTitle>
                  <CardDescription>
                    {selected.customer?.name ?? "This customer"} — return history by date.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {timeline.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-surface-border bg-surface-raised/40 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-ink-primary">{humanize(r.reason)}</p>
                        <p className="text-xs text-ink-muted">{formatDate(r.requestDate)}</p>
                      </div>
                      <span className="tabular text-xs font-semibold text-ink-secondary">
                        {formatCurrency(r.requestedRefundAmount)}
                      </span>
                    </div>
                  ))}
                  {timeline.length === 0 && (
                    <p className="text-sm text-ink-muted">No prior returns on file.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Similar past cases</CardTitle>
                  <CardDescription>
                    Other high-risk returns citing {humanize(selected.ret.reasonCategory)}.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {similar.map((s) => (
                    <div
                      key={s.ret.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-surface-border bg-surface-raised/40 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-ink-primary">{s.row.customerName}</p>
                        <p className="text-xs text-ink-muted">{s.ret.returnNumber}</p>
                      </div>
                      <span className="tabular text-xs font-semibold text-ink-secondary">
                        {formatNumber(s.result.score)}/100
                      </span>
                    </div>
                  ))}
                  {similar.length === 0 && (
                    <p className="text-sm text-ink-muted">
                      No comparable high-risk cases found.
                    </p>
                  )}
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="py-10 text-center text-sm text-ink-muted">
                No returns available to review.
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Disclaimer kind="fraud" className="mt-6" />
    </AppShell>
  );
}
