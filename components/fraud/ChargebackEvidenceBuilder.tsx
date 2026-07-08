"use client";

import * as React from "react";
import { CalendarClock, PackageCheck, ScrollText, Truck } from "lucide-react";
import type { Chargeback, Customer, EvidenceStrength, Order } from "@/lib/types";
import type {
  ChargebackDefenseResult,
  ChargebackRecommendation,
} from "@/lib/finance/chargebackScoring";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { StatusBadge, DisclaimerBox } from "@/components/ui/states";
import { EvidenceChecklist, type ChecklistItem } from "@/components/ai/EvidenceChecklist";
import { EditableDraftBox } from "@/components/ai/EditableDraftBox";
import { formatCurrency, formatDate, formatPercent, humanize } from "@/lib/utils/formatters";

const evidenceBadge: Record<EvidenceStrength, { variant: "emerald" | "amber" | "danger" | "neutral"; label: string }> = {
  strong: { variant: "emerald", label: "Strong evidence" },
  moderate: { variant: "amber", label: "Moderate evidence" },
  weak: { variant: "danger", label: "Weak evidence" },
  none: { variant: "neutral", label: "No evidence" },
};

/** Internal posture label derived from the deterministic recommendation. */
const recommendationLabel: Record<
  ChargebackRecommendation,
  { label: string; tone: "emerald" | "amber" | "danger" }
> = {
  fight: { label: "Contest", tone: "emerald" },
  fight_with_more_evidence: { label: "Escalate — gather more evidence", tone: "amber" },
  accept: { label: "Accept loss", tone: "danger" },
};

function buildChecklist(cb: Chargeback, order?: Order, customer?: Customer): ChecklistItem[] {
  return [
    {
      label: "Order confirmation",
      status: order ? "present" : "missing",
      detail: order ? `Order ${order.orderNumber}, placed ${formatDate(order.orderDate)}` : "Order record not linked",
    },
    {
      label: "Shipping confirmation",
      status: order?.trackingNumber ? "present" : "missing",
      detail: order?.trackingNumber ? "Carrier handoff on file" : "No dispatch record",
    },
    {
      label: "Delivery proof",
      status: cb.deliveryProofAvailable ? "present" : "missing",
      detail: cb.deliveryProofAvailable ? "Carrier delivery confirmation available" : "No delivery confirmation on file",
    },
    {
      label: "Tracking number",
      status: order?.trackingNumber ? "present" : "missing",
      detail: order?.trackingNumber ?? "Not available",
    },
    {
      label: "Return request history",
      status: customer ? "present" : "optional",
      detail: customer
        ? `${customer.totalReturns} prior return${customer.totalReturns === 1 ? "" : "s"} on this account`
        : "Customer record not linked",
    },
    {
      label: "Refund status",
      status: "present",
      detail: cb.refundAlreadyIssued
        ? "Refund already issued — document to avoid double credit"
        : "No refund issued for this order",
    },
    {
      label: "Customer messages",
      status: cb.customerMessagesAvailable ? "present" : "missing",
      detail: cb.customerMessagesAvailable ? "Support communication history available" : "No customer communication on file",
    },
    {
      label: "Product page snapshot",
      status: "optional",
      detail: "Listing description / images as presented at purchase",
    },
    {
      label: "Terms / policy accepted",
      status: cb.policyAccepted ? "present" : "missing",
      detail: cb.policyAccepted ? "Policy acceptance recorded at checkout" : "No policy acceptance on record",
    },
    {
      label: "Warehouse inspection notes",
      status: "optional",
      detail: "Condition / receipt notes if the item was returned",
    },
    {
      label: "Previous chargebacks",
      status: customer && customer.totalChargebacks > 0 ? "present" : "optional",
      detail: customer
        ? `${customer.totalChargebacks} prior chargeback${customer.totalChargebacks === 1 ? "" : "s"} on this account`
        : "Customer record not linked",
    },
  ];
}

interface TimelineEvent {
  label: string;
  date: string;
  icon: React.ComponentType<{ className?: string }>;
}

function buildTimeline(cb: Chargeback, order?: Order): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  if (order) {
    events.push({ label: "Order placed", date: order.orderDate, icon: PackageCheck });
    if (order.deliveryDate) {
      events.push({ label: "Delivered", date: order.deliveryDate, icon: Truck });
    }
  }
  events.push({ label: "Chargeback filed", date: cb.createdAt, icon: ScrollText });
  return events;
}

function buildNarrative(cb: Chargeback, order?: Order, customer?: Customer): string {
  const orderRef = order ? `order ${order.orderNumber}` : "the disputed order";
  const amount = formatCurrency(cb.amount);
  const paras: string[] = [];

  paras.push(
    `We respectfully submit this representment in response to chargeback ${cb.chargebackNumber} for ${amount}, filed under the reason code "${humanize(
      cb.reasonCode,
    )}". Our records show ${orderRef}${
      customer ? ` was placed by ${customer.name}` : ""
    }${order ? ` on ${formatDate(order.orderDate)}` : ""}, and we believe the enclosed documentation supports that the transaction was valid and fulfilled as agreed.`,
  );

  const proofs: string[] = [];
  if (order) proofs.push("the original order confirmation");
  if (order?.trackingNumber) proofs.push(`carrier tracking (${order.trackingNumber})`);
  if (cb.deliveryProofAvailable) proofs.push("carrier delivery confirmation");
  if (proofs.length > 0) {
    paras.push(
      `Fulfilment is evidenced by ${proofs.join(", ")}${
        order?.deliveryDate ? `, with delivery recorded on ${formatDate(order.deliveryDate)}` : ""
      }. This documentation indicates the goods were dispatched and delivered to the address on file for the order.`,
    );
  } else {
    paras.push(
      `We are compiling fulfilment and delivery documentation for this order. Any records located will be attached to substantiate that the goods were dispatched to the address on file.`,
    );
  }

  if (cb.policyAccepted) {
    paras.push(
      `At checkout the customer accepted our published terms, including our returns and refund policy. This acceptance was recorded with the order and is included for the reviewer's reference.`,
    );
  }

  if (cb.customerMessagesAvailable) {
    paras.push(
      `Support communications associated with this account are enclosed to provide additional context on the customer's interactions relating to this order.`,
    );
  }

  if (cb.refundAlreadyIssued) {
    paras.push(
      `Please note that a refund was previously issued for this order. We are documenting this to help the reviewer avoid a duplicate credit and to reconcile the amount in dispute.`,
    );
  }

  paras.push(
    `We ask that the enclosed records be considered when reviewing this dispute and remain available to provide any further documentation required to reconcile the matter.`,
  );

  return paras.join("\n\n");
}

/**
 * Assembles the evidence package for a single chargeback: risk header, evidence
 * checklist, missing-evidence gaps, an event timeline, an editable representment
 * narrative, and the internal fight/accept posture. Deterministic — the model
 * only organizes existing records.
 */
export function ChargebackEvidenceBuilder({
  chargeback,
  order,
  customer,
  defense,
}: {
  chargeback: Chargeback;
  order?: Order;
  customer?: Customer;
  defense: ChargebackDefenseResult;
}) {
  const checklist = React.useMemo(
    () => buildChecklist(chargeback, order, customer),
    [chargeback, order, customer],
  );
  const missing = checklist.filter((i) => i.status === "missing");
  const timeline = React.useMemo(() => buildTimeline(chargeback, order), [chargeback, order]);
  const narrative = React.useMemo(
    () => buildNarrative(chargeback, order, customer),
    [chargeback, order, customer],
  );
  const strength = evidenceBadge[chargeback.evidenceStrength];
  const rec = recommendationLabel[defense.recommendation];

  const recToneCls: Record<"emerald" | "amber" | "danger", string> = {
    emerald: "text-emerald",
    amber: "text-amber",
    danger: "text-danger",
  };

  return (
    <Card raised>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>{chargeback.chargebackNumber}</CardTitle>
            <CardDescription>
              {customer?.name ?? "Unknown customer"} · {humanize(chargeback.reasonCode)}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={strength.variant}>{strength.label}</Badge>
            <RiskBadge level={defense.riskLevel} score={defense.score} showScore />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <div>
            <p className="stat-label">Amount</p>
            <p className="tabular text-lg font-semibold text-ink-primary">{formatCurrency(chargeback.amount)}</p>
          </div>
          <div>
            <p className="stat-label">Win probability</p>
            <p className="tabular text-lg font-semibold text-emerald">{formatPercent(defense.winProbability)}</p>
          </div>
          <div>
            <p className="stat-label">Status</p>
            <div className="mt-0.5">
              <StatusBadge status={chargeback.status} />
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <EvidenceChecklist title="Evidence checklist" items={checklist} />

        <div className="rounded-lg border border-surface-border bg-surface-raised/50 p-3">
          <p className="stat-label mb-2">Missing evidence</p>
          {missing.length === 0 ? (
            <p className="text-sm text-emerald">All key records are on file for this dispute.</p>
          ) : (
            <ul className="space-y-1.5">
              {missing.map((item) => (
                <li key={item.label} className="flex gap-2 text-sm text-ink-secondary">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-danger" />
                  <span>
                    <span className="text-ink-primary">{item.label}</span>
                    {item.detail && <span className="block text-xs text-ink-muted">{item.detail}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-surface-border bg-surface-raised/50 p-3">
          <div className="mb-3 flex items-center gap-2">
            <CalendarClock className="h-3.5 w-3.5 text-ink-muted" />
            <p className="stat-label">Timeline</p>
          </div>
          <ol className="space-y-3">
            {timeline.map((event, i) => {
              const Icon = event.icon;
              return (
                <li key={i} className="flex items-start gap-3">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-surface-border bg-surface-base">
                    <Icon className="h-3 w-3 text-ink-muted" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-ink-primary">{event.label}</p>
                    <p className="text-xs text-ink-muted tabular">{formatDate(event.date)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <EditableDraftBox title="Professional dispute narrative" value={narrative} rows={12} />

        <div className="flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/50 px-3 py-2.5">
          <span className="stat-label">Internal recommendation</span>
          <span className={`text-sm font-semibold ${recToneCls[rec.tone]}`}>{rec.label}</span>
        </div>

        <DisclaimerBox>
          ReturnIQ AI provides organizational support only and does not guarantee chargeback outcomes or
          provide legal advice.
        </DisclaimerBox>
      </CardContent>
    </Card>
  );
}
