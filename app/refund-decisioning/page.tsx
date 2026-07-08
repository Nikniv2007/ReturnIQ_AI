"use client";

import * as React from "react";
import { Banknote } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Select, type SelectOption } from "@/components/ui/select";
import { Switch } from "@/components/ui/tabs";
import {
  RefundDecisionPanel,
  type RefundPath,
} from "@/components/finance/RefundDecisionPanel";
import {
  AIRecommendationPanel,
  type AIRecommendationView,
} from "@/components/ai/AIRecommendationPanel";
import { EditableDraftBox } from "@/components/ai/EditableDraftBox";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { useDataset } from "@/lib/data/store";
import {
  scoreRefundDecision,
  type RefundDecisionInput,
  type RefundDecisionResult,
} from "@/lib/finance/riskScoring";
import {
  calculateExpectedRefundLoss,
  calculateChargebackExposure,
} from "@/lib/finance/calculations";
import { fraction, round } from "@/lib/utils/validators";
import type {
  ReturnRequest,
  ReturnReasonCategory,
  ConditionGrade,
  LoyaltyTier,
  RefundDecision,
  ReturnIQDataset,
} from "@/lib/types";
import { formatPercent, humanize } from "@/lib/utils/formatters";

/* -------------------------------------------------------------------------- */
/* Static option lists + lookup maps                                          */
/* -------------------------------------------------------------------------- */

const REASON_CATEGORIES: ReturnReasonCategory[] = [
  "sizing",
  "color",
  "damage",
  "not_as_described",
  "changed_mind",
  "wrong_item",
  "missing_accessory",
  "quality",
  "late_delivery",
  "wardrobing",
  "not_received",
  "empty_box",
  "defective",
  "compatibility",
];

const CONDITION_GRADES: ConditionGrade[] = [
  "new",
  "like_new",
  "open_box",
  "minor_damage",
  "major_damage",
  "missing_parts",
  "unsellable",
];

const LOYALTY_TIERS: LoyaltyTier[] = ["new", "bronze", "silver", "gold", "platinum"];

const toOptions = (values: string[]): SelectOption[] =>
  values.map((v) => ({ value: v, label: humanize(v) }));

const CREDIBILITY: Record<ReturnReasonCategory, number> = {
  sizing: 80,
  color: 78,
  damage: 72,
  not_as_described: 68,
  changed_mind: 55,
  wrong_item: 82,
  missing_accessory: 70,
  quality: 74,
  late_delivery: 65,
  wardrobing: 28,
  not_received: 30,
  empty_box: 18,
  defective: 80,
  compatibility: 72,
};

const SUBSTITUTION: Record<ConditionGrade, number> = {
  new: 5,
  like_new: 12,
  open_box: 25,
  minor_damage: 40,
  major_damage: 60,
  missing_parts: 70,
  unsellable: 85,
};

const LOYALTY_GOODWILL: Record<LoyaltyTier, number> = {
  new: 0.02,
  bronze: 0.03,
  silver: 0.04,
  gold: 0.05,
  platinum: 0.06,
};

const DECISION_ORDER: RefundDecision[] = [
  "instant_refund",
  "refund_after_carrier_scan",
  "refund_after_inspection",
  "manual_review",
  "deny",
];

const decisionColor: Record<RefundDecision, string> = {
  instant_refund: "bg-emerald",
  refund_after_carrier_scan: "bg-electric",
  refund_after_inspection: "bg-amber",
  manual_review: "bg-danger",
  deny: "bg-danger",
};

/* -------------------------------------------------------------------------- */
/* Form model                                                                 */
/* -------------------------------------------------------------------------- */

interface Form {
  orderValue: number;
  clv: number;
  returnRate: number; // 0..1
  fraudScore: number; // 0..100
  resalePct: number; // 0..1
  condition: ConditionGrade;
  deliveryProof: boolean;
  reasonCategory: ReturnReasonCategory;
  inspectionRequired: boolean;
  loyaltyTier: LoyaltyTier;
  chargebackRisk: number; // 0..100
}

function defaultForm(): Form {
  return {
    orderValue: 180,
    clv: 900,
    returnRate: 0.2,
    fraudScore: 30,
    resalePct: 0.55,
    condition: "like_new",
    deliveryProof: true,
    reasonCategory: "sizing",
    inspectionRequired: false,
    loyaltyTier: "bronze",
    chargebackRisk: 20,
  };
}

function formFromReturn(ret: ReturnRequest, data: ReturnIQDataset): Form {
  const customer = data.customers.find((c) => c.id === ret.customerId);
  const product = data.products.find((p) => p.id === ret.productId);
  const order = data.orders.find((o) => o.id === ret.orderId);
  return {
    orderValue: order?.grossRevenue ?? ret.requestedRefundAmount,
    clv: customer?.customerLifetimeValue ?? 0,
    returnRate: customer?.returnRate ?? 0,
    fraudScore: ret.fraudRiskScore,
    resalePct: product?.resaleValuePercent ?? 0.5,
    condition: "like_new",
    deliveryProof: order?.deliveryProofAvailable ?? true,
    reasonCategory: ret.reasonCategory,
    inspectionRequired: ret.inspectionRequired,
    loyaltyTier: customer?.loyaltyTier ?? "new",
    chargebackRisk: Math.min(
      100,
      (customer?.totalChargebacks ?? 0) * 40 + ret.fraudRiskScore * 0.3,
    ),
  };
}

/* -------------------------------------------------------------------------- */
/* Refund-path resolution (map the 5 engine decisions onto the 10 UI paths)   */
/* -------------------------------------------------------------------------- */

function resolveRefundPath(result: RefundDecisionResult, f: Form): RefundPath {
  const reason: string = f.reasonCategory;
  switch (result.decision) {
    case "manual_review":
      return "Manual review";
    case "deny":
      return "Deny or escalate under policy";
    case "refund_after_inspection":
      if (f.condition === "minor_damage") return "Repair/refurbish option";
      if (f.condition === "major_damage" || f.condition === "missing_parts")
        return "Partial refund";
      if (reason === "damage" || reason === "defective" || reason === "wrong_item")
        return "Replacement shipment";
      return "Refund after warehouse inspection";
    case "refund_after_carrier_scan":
      if (["changed_mind", "sizing", "color"].includes(reason) && f.resalePct > 0.55)
        return "Exchange-first offer";
      return "Refund after carrier scan";
    case "instant_refund":
    default:
      if (
        ["changed_mind", "sizing", "color", "wardrobing"].includes(reason) &&
        f.resalePct > 0.55
      )
        return "Exchange-first offer";
      if (reason === "damage" || reason === "defective")
        return "Replacement shipment";
      if (f.fraudScore >= 25) return "Store credit";
      return "Instant refund";
  }
}

function refundConfidence(score: number): number {
  return Math.min(0.95, 0.55 + (Math.abs(score - 50) / 100) * 0.7);
}

/* -------------------------------------------------------------------------- */
/* Small field helpers                                                        */
/* -------------------------------------------------------------------------- */

function numVal(e: React.ChangeEvent<HTMLInputElement>): number {
  const n = Number(e.target.value);
  return Number.isFinite(n) ? n : 0;
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <Label className="mb-0">{label}</Label>
        <span className="tabular text-xs font-semibold text-ink-primary">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(numVal(e))}
        className="w-full accent-electric"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function RefundDecisioningPage() {
  const { data, settings } = useDataset();

  const returnOptions: SelectOption[] = React.useMemo(
    () =>
      data.returnRequests.map((r) => ({
        value: r.id,
        label: `${r.returnNumber} · ${humanize(r.reason)}`,
      })),
    [data.returnRequests],
  );

  const [selectedReturnId, setSelectedReturnId] = React.useState<string>(
    () => data.returnRequests[0]?.id ?? "",
  );
  const [form, setForm] = React.useState<Form>(() => {
    const first = data.returnRequests[0];
    return first ? formFromReturn(first, data) : defaultForm();
  });

  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));

  const onSelectReturn = (id: string) => {
    setSelectedReturnId(id);
    const ret = data.returnRequests.find((r) => r.id === id);
    if (ret) setForm(formFromReturn(ret, data));
  };

  /* ---- Deterministic recompute (live) ---- */

  const returnReasonCredibility = CREDIBILITY[form.reasonCategory];
  const policyEligible = returnReasonCredibility >= 30 && form.returnRate < 0.7;
  const productSubstitutionRisk = SUBSTITUTION[form.condition];

  const input: RefundDecisionInput = {
    fraudScore: form.fraudScore,
    customerLifetimeValue: form.clv,
    productResaleValuePercent: form.resalePct,
    returnReasonCredibility,
    deliveryProofAvailable: form.deliveryProof,
    policyEligible,
    chargebackRisk: form.chargebackRisk,
    productSubstitutionRisk,
    inspectionRequired: form.inspectionRequired,
    orderValue: form.orderValue,
    instantRefundThreshold: settings.instantRefundThreshold,
  };

  const result = scoreRefundDecision(input);
  const decisionLabel = resolveRefundPath(result, form);

  const refundLoss = calculateExpectedRefundLoss(form.orderValue, 1).value;
  const fraudExposure = calculateChargebackExposure({
    amount: form.orderValue,
    lossProbability: form.chargebackRisk / 100,
  }).value;
  const resaleRecovery = round(form.orderValue * fraction(form.resalePct));
  const goodwillValue = round(form.clv * LOYALTY_GOODWILL[form.loyaltyTier]);
  const netOutcome = round(resaleRecovery - refundLoss - fraudExposure + goodwillValue);

  const financial = {
    refundLoss,
    goodwillValue,
    fraudExposure,
    resaleRecovery,
    netOutcome,
    chargebackRisk: form.chargebackRisk,
  };

  /* ---- Decision mix across all returns ---- */

  const total = Math.max(1, data.returnRequests.length);
  const mix = DECISION_ORDER.map((d) => ({
    decision: d,
    count: data.returnRequests.filter((r) => r.recommendedDecision === d).length,
  }));

  /* ---- AI narration + drafts ---- */

  const rec: AIRecommendationView = {
    title: "Refund decision rationale",
    riskLevel: result.riskLevel,
    confidence: refundConfidence(result.score),
    summary: result.explanation,
    drivers: result.topDrivers,
    actions: [
      `Recommended path: ${decisionLabel}.`,
      result.recommendedAction,
      policyEligible
        ? "Confirm within-policy eligibility before releasing funds."
        : "Outside standard policy — document an exception rationale before proceeding.",
    ],
    assumptions: [
      "Return-reason credibility and substitution risk are derived from the selected reason and condition.",
      "Goodwill value scales with loyalty tier; net outcome nets recovery against refund and fraud exposure.",
    ],
    disclaimer:
      "This is a recommended refund-release path, not a final eligibility decision. Review against your written policy.",
    notice: "Deterministic recommendation from the risk + finance engine.",
  };

  const customerDraft = [
    `Hi there,`,
    "",
    `Thanks for your return request. Here's what happens next: ${decisionLabel.toLowerCase()}.`,
    "",
    result.decision === "instant_refund"
      ? "Your refund is being processed now and should appear on your original payment method shortly."
      : "We'll process your resolution as soon as the next step is complete, and we'll keep you updated along the way.",
    "",
    "If you have any questions in the meantime, just reply to this message.",
  ].join("\n");

  const supportNote = [
    `Internal note — do not send to customer.`,
    "",
    `Recommended path: ${decisionLabel} (risk score ${result.score}/100, ${result.riskLevel}).`,
    `Policy eligible: ${policyEligible ? "yes" : "no"} · Delivery proof: ${
      form.deliveryProof ? "yes" : "no"
    } · Inspection required: ${form.inspectionRequired ? "yes" : "no"}.`,
    `Financials — refund loss ${refundLoss}, fraud exposure ${fraudExposure}, resale recovery ${resaleRecovery}, goodwill ${goodwillValue}, net ${netOutcome}.`,
    `Action: ${result.recommendedAction}`,
  ].join("\n");

  return (
    <AppShell notice="Recommended refund-release timing, not a final eligibility decision. Review against your policy.">
      <PageHeader
        title="Instant Refund Decision Engine"
        description="Balance fraud exposure, policy eligibility, resale value, and customer lifetime value into a recommended refund path."
        icon={Banknote}
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* ---- Inputs ---- */}
        <Card>
          <CardHeader>
            <CardTitle>Scenario inputs</CardTitle>
            <CardDescription>
              Load a demo return or adjust the drivers to recompute live.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Demo return</Label>
              <Select
                options={returnOptions}
                placeholder={returnOptions.length ? undefined : "No returns available"}
                value={selectedReturnId}
                onChange={(e) => onSelectReturn(e.target.value)}
                disabled={returnOptions.length === 0}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Order value</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.orderValue}
                  onChange={(e) => patch({ orderValue: numVal(e) })}
                />
              </div>
              <div>
                <Label>Customer lifetime value</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.clv}
                  onChange={(e) => patch({ clv: numVal(e) })}
                />
              </div>
            </div>

            <SliderField
              label="Customer return rate"
              value={form.returnRate}
              min={0}
              max={1}
              step={0.01}
              display={formatPercent(form.returnRate)}
              onChange={(v) => patch({ returnRate: v })}
            />
            <SliderField
              label="Fraud risk score"
              value={form.fraudScore}
              min={0}
              max={100}
              step={1}
              display={`${Math.round(form.fraudScore)}/100`}
              onChange={(v) => patch({ fraudScore: v })}
            />
            <SliderField
              label="Product resale value"
              value={form.resalePct}
              min={0}
              max={1}
              step={0.01}
              display={formatPercent(form.resalePct)}
              onChange={(v) => patch({ resalePct: v })}
            />
            <SliderField
              label="Chargeback risk"
              value={form.chargebackRisk}
              min={0}
              max={100}
              step={1}
              display={`${Math.round(form.chargebackRisk)}/100`}
              onChange={(v) => patch({ chargebackRisk: v })}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Product condition</Label>
                <Select
                  options={toOptions(CONDITION_GRADES)}
                  value={form.condition}
                  onChange={(e) => patch({ condition: e.target.value as ConditionGrade })}
                />
              </div>
              <div>
                <Label>Return reason</Label>
                <Select
                  options={toOptions(REASON_CATEGORIES)}
                  value={form.reasonCategory}
                  onChange={(e) =>
                    patch({ reasonCategory: e.target.value as ReturnReasonCategory })
                  }
                />
              </div>
              <div>
                <Label>Loyalty tier</Label>
                <Select
                  options={toOptions(LOYALTY_TIERS)}
                  value={form.loyaltyTier}
                  onChange={(e) => patch({ loyaltyTier: e.target.value as LoyaltyTier })}
                />
              </div>
              <div className="flex flex-col justify-end gap-2 pb-1">
                <Switch
                  checked={form.deliveryProof}
                  onCheckedChange={(v) => patch({ deliveryProof: v })}
                  label="Delivery proof"
                />
                <Switch
                  checked={form.inspectionRequired}
                  onCheckedChange={(v) => patch({ inspectionRequired: v })}
                  label="Inspection required"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ---- Decision panel ---- */}
        <RefundDecisionPanel
          result={result}
          financial={financial}
          decisionLabel={decisionLabel}
        />
      </div>

      {/* ---- Decision mix ---- */}
      <div className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Recommended decision mix</CardTitle>
            <CardDescription>
              How current returns route across refund pathways.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {mix.map((c) => {
              const pct = (c.count / total) * 100;
              return (
                <div key={c.decision}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-ink-secondary">{humanize(c.decision)}</span>
                    <span className="tabular text-ink-primary">
                      {c.count} · {pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className={`h-full rounded-full ${decisionColor[c.decision]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* ---- Narration + drafts ---- */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <AIRecommendationPanel rec={rec} />
        <div className="space-y-4">
          <EditableDraftBox title="Customer response draft" value={customerDraft} rows={8} />
          <EditableDraftBox title="Internal support note" value={supportNote} rows={8} />
        </div>
      </div>

      <Disclaimer kind="fraud" className="mt-6" />
    </AppShell>
  );
}
