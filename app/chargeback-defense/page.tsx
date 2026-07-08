"use client";

import * as React from "react";
import { Gavel } from "lucide-react";
import type { EvidenceStrength } from "@/lib/types";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { StatusBadge, EmptyState } from "@/components/ui/states";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { AIRecommendationPanel, type AIRecommendationView } from "@/components/ai/AIRecommendationPanel";
import { ChargebackEvidenceBuilder } from "@/components/fraud/ChargebackEvidenceBuilder";
import { useDataset } from "@/lib/data/store";
import { summarizeChargebacks } from "@/lib/finance/chargebackScoring";
import type { ChargebackDefenseResult } from "@/lib/finance/chargebackScoring";
import type { Chargeback } from "@/lib/types";
import { formatCompactCurrency, formatCurrency, formatPercent, humanize } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils";

const evidenceBadge: Record<EvidenceStrength, { variant: "emerald" | "amber" | "danger" | "neutral"; label: string }> = {
  strong: { variant: "emerald", label: "Strong" },
  moderate: { variant: "amber", label: "Moderate" },
  weak: { variant: "danger", label: "Weak" },
  none: { variant: "neutral", label: "None" },
};

const strengthConfidence: Record<EvidenceStrength, number> = {
  strong: 0.85,
  moderate: 0.7,
  weak: 0.55,
  none: 0.4,
};

function buildRecommendation(cb: Chargeback, defense: ChargebackDefenseResult): AIRecommendationView {
  const strengthLabel = humanize(cb.evidenceStrength);
  const have: string[] = [];
  const gaps: string[] = [];
  if (cb.deliveryProofAvailable) have.push("delivery proof");
  else gaps.push("delivery proof");
  if (cb.policyAccepted) have.push("policy acceptance");
  else gaps.push("policy acceptance");
  if (cb.customerMessagesAvailable) have.push("customer communication history");
  else gaps.push("customer communication history");

  const haveText = have.length > 0 ? `${have.join(" and ")} ${have.length === 1 ? "is" : "are"} available` : "core records are incomplete";
  const gapText = gaps.length > 0 ? `, but ${gaps.join(" and ")} ${gaps.length === 1 ? "is" : "are"} incomplete` : "";

  let closing: string;
  let actions: string[];
  switch (defense.recommendation) {
    case "fight":
      closing = "Recommendation: contest with the delivery proof and policy acceptance already on file.";
      actions = [
        "Contest with delivery proof and policy acceptance",
        "Attach order confirmation and carrier tracking to the representment",
        "Submit before the processor response deadline",
      ];
      break;
    case "fight_with_more_evidence":
      closing = "Recommendation: contest only if policy acceptance and delivery confirmation can be attached.";
      actions = [
        "Gather customer messages before submitting",
        "Confirm delivery proof and policy acceptance are attached",
        "Escalate for review if key records remain missing",
      ];
      break;
    case "accept":
    default:
      closing = "Recommendation: accepting is likely cheaper than fighting given the available evidence.";
      actions = [
        "Accept — cost of fighting exceeds amount",
        "Document the outcome and root cause",
        "Adjust prevention controls to avoid repeat disputes",
      ];
      break;
  }

  return {
    title: "Representment posture",
    riskLevel: defense.riskLevel,
    confidence: strengthConfidence[cb.evidenceStrength],
    summary: `Evidence strength: ${strengthLabel}. ${haveText}${gapText}. ${closing}`,
    drivers: defense.topDrivers,
    actions,
    assumptions: [
      "Win probability is a deterministic estimate from recorded evidence, not a processor guarantee.",
      "Exposure assumes the full disputed amount is lost if the dispute is not defended.",
    ],
    notice: "Organizational support only — not legal advice.",
    disclaimer:
      "ReturnIQ AI provides organizational support only and does not guarantee chargeback outcomes or provide legal advice.",
  };
}

export default function ChargebackDefensePage() {
  const { data } = useDataset();
  const summary = React.useMemo(() => summarizeChargebacks(data.chargebacks), [data.chargebacks]);

  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const selected = React.useMemo(() => {
    const byId = selectedId ? summary.results.find((r) => r.chargeback.id === selectedId) : undefined;
    return byId ?? summary.results[0];
  }, [selectedId, summary.results]);

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Chargeback Defense Builder"
          description="Estimate representment win probability, quantify exposure, and assemble the evidence to fight or accept each dispute. Organizational support only — not legal advice."
          icon={Gavel}
        />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MetricCard label="Open disputes" value={String(summary.open)} accent="danger" />
          <MetricCard label="Total disputed" value={formatCompactCurrency(summary.totalAmount)} accent="amber" />
          <MetricCard label="Est. exposure" value={formatCompactCurrency(summary.totalExposure)} accent="danger" />
          <MetricCard label="Likely winnable" value={String(summary.winnable)} accent="emerald" />
        </div>

        {summary.results.length === 0 || !selected ? (
          <EmptyState
            icon={Gavel}
            title="No chargebacks"
            message="There are no disputes in the current dataset."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Dispute queue</CardTitle>
                  <CardDescription>Ranked by estimated exposure. Select a dispute to build its evidence package.</CardDescription>
                </CardHeader>
                <CardContent className="px-0 pb-0">
                  <Table>
                    <THead>
                      <TR>
                        <TH>Chargeback</TH>
                        <TH>Customer</TH>
                        <TH className="text-right">Amount</TH>
                        <TH>Reason</TH>
                        <TH className="text-right">Win prob.</TH>
                        <TH>Evidence</TH>
                        <TH>Status</TH>
                        <TH>Risk</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {summary.results.map(({ chargeback: cb, defense }) => {
                        const customer = data.customers.find((c) => c.id === cb.customerId);
                        const strength = evidenceBadge[cb.evidenceStrength];
                        const isSelected = cb.id === selected.chargeback.id;
                        return (
                          <TR
                            key={cb.id}
                            onClick={() => setSelectedId(cb.id)}
                            className={cn(
                              "cursor-pointer",
                              isSelected && "bg-electric/5 hover:bg-electric/5",
                            )}
                          >
                            <TD className="font-medium text-ink-primary">{cb.chargebackNumber}</TD>
                            <TD>{customer?.name ?? "—"}</TD>
                            <TD className="text-right tabular font-semibold text-ink-primary">
                              {formatCurrency(cb.amount)}
                            </TD>
                            <TD className="text-xs">{humanize(cb.reasonCode)}</TD>
                            <TD className="text-right tabular text-emerald">{formatPercent(defense.winProbability)}</TD>
                            <TD>
                              <Badge variant={strength.variant}>{strength.label}</Badge>
                            </TD>
                            <TD>
                              <StatusBadge status={cb.status} />
                            </TD>
                            <TD>
                              <RiskBadge level={defense.riskLevel} />
                            </TD>
                          </TR>
                        );
                      })}
                    </TBody>
                  </Table>
                </CardContent>
              </Card>

              <AIRecommendationPanel rec={buildRecommendation(selected.chargeback, selected.defense)} />
            </div>

            <div>
              <ChargebackEvidenceBuilder
                chargeback={selected.chargeback}
                order={data.orders.find((o) => o.id === selected.chargeback.orderId)}
                customer={data.customers.find((c) => c.id === selected.chargeback.customerId)}
                defense={selected.defense}
              />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
