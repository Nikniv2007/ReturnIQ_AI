"use client";

import * as React from "react";
import { TrendingDown } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ReturnRiskForm,
  defaultReturnRiskState,
  type ReturnRiskFormState,
} from "@/components/finance/ReturnRiskForm";
import { ReturnRiskSummary } from "@/components/finance/ReturnRiskSummary";
import { AIRecommendationPanel, type AIRecommendationView } from "@/components/ai/AIRecommendationPanel";
import { useDataset } from "@/lib/data/store";
import { scoreReturnRisk, type ReturnRiskInput } from "@/lib/finance/riskScoring";
import {
  calculateExpectedReturnCost,
  calculateReturnAdjustedMargin,
  calculateExpectedTrueMargin,
} from "@/lib/finance/calculations";
import type { RiskScoreResult } from "@/lib/types";
import { clamp, safeDivide, round } from "@/lib/utils/validators";
import { formatPercent, relativeDays } from "@/lib/utils/formatters";

/* -------------------------------------------------------------------------- */
/* Recommendation copy helpers                                                */
/* -------------------------------------------------------------------------- */

const DRIVER_ACTIONS: Record<string, string[]> = {
  "Size/fit complexity": ["Confirm size before shipping", "Send fit/usage guide"],
  "Discount depth": ["Reduce discounting"],
  "First-time customer": ["Offer exchange-first option"],
  "Product-page quality gap": ["Add product-page warning"],
  "Review sentiment": ["Review product quality issue"],
  "Category return history": ["Mark for post-delivery follow-up"],
  "Variant-specific returns": ["Mark for post-delivery follow-up"],
  "Customer return history": ["Exclude from instant refund", "Require paid return"],
  "Support ticket history": ["Mark for post-delivery follow-up"],
};

function buildActions(result: RiskScoreResult): string[] {
  if (result.riskLevel === "low") {
    return ["No action — proceed with standard fulfillment."];
  }
  const actions: string[] = [];
  for (const driver of result.topDrivers) {
    for (const action of DRIVER_ACTIONS[driver.label] ?? []) {
      if (!actions.includes(action)) actions.push(action);
    }
  }
  if (result.riskLevel === "high" || result.riskLevel === "critical") {
    for (const action of ["Require paid return", "Exclude from instant refund"]) {
      if (!actions.includes(action)) actions.push(action);
    }
  }
  if (actions.length === 0) actions.push("Mark for post-delivery follow-up");
  return actions.slice(0, 4);
}

function buildSummary(
  result: RiskScoreResult,
  input: ReturnRiskInput,
  baselineMargin: number,
  returnAdjustedMargin: number,
): string {
  if (result.riskLevel === "low") {
    return `Low return risk: the order's product, customer, and page-quality signals are within normal ranges. Expected return-adjusted margin holds near ${formatPercent(returnAdjustedMargin)}.`;
  }
  const phrases: string[] = [];
  if (input.categoryReturnRate >= 0.2) phrases.push("a high-return category");
  if (input.firstTimeCustomer) phrases.push("a first-time customer");
  else if (input.customerReturnRate >= 0.3) phrases.push("a customer with a high personal return rate");
  if (input.discountDepth >= 0.25) phrases.push("a heavy discount");
  if (input.variantReturnRate >= 0.2)
    phrases.push(`a variant with a ${Math.round(input.variantReturnRate * 100)}% historical return rate`);
  if (phrases.length === 0) {
    if (input.sizeComplexity === "high" || input.sizeComplexity === "medium")
      phrases.push("a fit-sensitive variant");
    if (input.averageReviewRating <= 3) phrases.push("weak review sentiment");
  }
  const combined = phrases.length ? phrases.join(", ").replace(/, ([^,]*)$/, ", and $1") : "several elevated signals";
  const levelWord = result.riskLevel === "critical" ? "Critical" : result.riskLevel === "high" ? "High" : "Moderate";
  return `${levelWord} return risk: this order combines ${combined}. Expected return-adjusted margin falls from ${formatPercent(baselineMargin)} to ${formatPercent(returnAdjustedMargin)}.`;
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ReturnRiskPage() {
  const { data } = useDataset();
  const [form, setForm] = React.useState<ReturnRiskFormState>(defaultReturnRiskState);
  const [demoId, setDemoId] = React.useState("");

  const patch = React.useCallback(
    (p: Partial<ReturnRiskFormState>) => setForm((prev) => ({ ...prev, ...p })),
    [],
  );

  const demoOptions = React.useMemo(
    () =>
      data.returnRequests.map((r) => {
        const product = data.products.find((p) => p.id === r.productId);
        return { value: r.id, label: `${r.returnNumber} · ${product?.name ?? "Order"}` };
      }),
    [data.returnRequests, data.products],
  );

  function loadDemo(returnId: string) {
    setDemoId(returnId);
    const rr = data.returnRequests.find((r) => r.id === returnId);
    if (!rr) return;
    const order = data.orders.find((o) => o.id === rr.orderId);
    const customer = data.customers.find((c) => c.id === rr.customerId);
    const product = data.products.find((p) => p.id === rr.productId);
    const line = data.orderLines.find((l) => l.orderId === rr.orderId && l.productId === rr.productId);
    const reviews = data.reviews.filter((rv) => rv.productId === rr.productId);
    const avgRating = reviews.length
      ? reviews.reduce((a, rv) => a + rv.rating, 0) / reviews.length
      : 4;
    const deliveryDays =
      order?.deliveryDate && order?.orderDate
        ? Math.max(0, relativeDays(order.orderDate, order.deliveryDate))
        : defaultReturnRiskState.deliveryTimeDays;

    setForm({
      ...defaultReturnRiskState,
      orderId: order?.orderNumber ?? "",
      customerId: customer?.name ?? "",
      productId: product?.id ?? "",
      productCategory: product?.category ?? "",
      salePrice: line ? round(line.unitPrice) : product?.sellingPrice ?? 0,
      grossMarginPct: Math.round((line?.grossMargin ?? product?.grossMargin ?? 0) * 100),
      discountAmount: round(line?.discountAmount ?? order?.discountAmount ?? 0),
      customerPurchaseCount: customer?.totalOrders ?? 1,
      customerReturnCount: customer?.totalReturns ?? 0,
      historicalReturnRatePct: Math.round((product?.historicalReturnRate ?? 0) * 100),
      sizeComplexity: product?.sizeComplexity ?? "medium",
      deliveryTimeDays: deliveryDays,
      reviewRating: Math.round(avgRating * 10) / 10,
      returnWindowDays: data.company.defaultReturnWindowDays,
      seasonalEventTiming: rr.reason === "used_for_event",
      descriptionQualityScore: product?.descriptionQualityScore ?? 70,
      imageAccuracyScore: product?.imageAccuracyScore ?? 70,
      sizeGuideAvailable: product?.sizeGuideAvailable ?? true,
      priorSupportTickets: customer?.supportTicketCount ?? 0,
      channel: order?.channel ?? "shopify",
    });
  }

  const model = React.useMemo(() => {
    const product = data.products.find((p) => p.id === form.productId);

    const customerReturnRate = safeDivide(form.customerReturnCount, form.customerPurchaseCount, 0);
    const discountDepth = safeDivide(form.discountAmount, form.salePrice, 0);
    const productPageQualityScore = clamp(
      (form.descriptionQualityScore + form.imageAccuracyScore) / 2 - (form.sizeGuideAvailable ? 0 : 10),
      0,
      100,
    );

    const input: ReturnRiskInput = {
      categoryReturnRate: form.historicalReturnRatePct / 100,
      customerReturnRate,
      productPageQualityScore,
      sizeComplexity: form.sizeComplexity,
      discountDepth,
      deliveryDelayDays: Math.max(0, form.deliveryTimeDays - 3),
      averageReviewRating: form.reviewRating,
      variantReturnRate: form.historicalReturnRatePct / 100,
      firstTimeCustomer: form.customerPurchaseCount <= 1,
      orderValue: form.salePrice,
      highOrderValueThreshold: data.company.instantRefundThreshold,
      seasonalEventTiming: form.seasonalEventTiming,
      supportTicketCount: form.priorSupportTickets,
    };

    const result = scoreReturnRisk(input);
    const returnProbability = result.score / 100;

    const grossMargin = form.grossMarginPct / 100;
    const grossProfit = form.salePrice * grossMargin;
    const expectedRefundAmount = Math.max(0, form.salePrice - form.discountAmount);
    const returnShippingCost = data.company.defaultReturnShippingCost;
    const restockingCost = data.company.defaultRestockingCost;
    const resaleValuePercent = product?.resaleValuePercent ?? 0.6;
    const expectedRecoveryValue = form.salePrice * resaleValuePercent;

    const expectedReturnCost = calculateExpectedReturnCost({
      returnProbability,
      expectedRefundAmount,
      returnShippingCost,
      restockingCost,
      expectedRecoveryValue,
    }).value;

    const returnAdjustedMargin = calculateReturnAdjustedMargin({
      grossProfit,
      expectedReturnCost,
      sellingPrice: form.salePrice,
    }).value;

    const trueMargin = calculateExpectedTrueMargin({
      grossProfit,
      expectedReturnCost,
      expectedFraudLoss: 0,
      grossSales: form.salePrice,
    }).value;

    const expectedProfitAfterReturn = grossProfit - expectedReturnCost;

    const view: AIRecommendationView = {
      title: "Return Risk Recommendation",
      riskLevel: result.riskLevel,
      confidence: Math.min(0.92, 0.6 + result.topDrivers.length * 0.06),
      summary: buildSummary(result, input, grossMargin, returnAdjustedMargin),
      drivers: result.topDrivers,
      actions: buildActions(result),
      assumptions: [
        `Return probability modeled at ${formatPercent(returnProbability)} from the deterministic score.`,
        `Recovery assumes ${formatPercent(resaleValuePercent)} resale value; handling costs use company defaults.`,
      ],
      disclaimer:
        "Return-risk scores are estimates from historical patterns, not a guarantee of any individual outcome.",
    };

    return {
      result,
      baselineMargin: grossMargin,
      returnAdjustedMargin,
      expectedProfitAfterReturn,
      expected: {
        refundCost: returnProbability * expectedRefundAmount,
        returnShipping: returnProbability * returnShippingCost,
        restocking: returnProbability * restockingCost,
        resaleRecovery: returnProbability * expectedRecoveryValue,
        trueMargin,
      },
      view,
    };
  }, [form, data.products, data.company]);

  return (
    <AppShell>
      <PageHeader
        title="Return Risk Predictor"
        description="Score any order for return likelihood, see the margin impact live, and get an explainable recommendation."
        icon={TrendingDown}
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* Left: inputs */}
        <Card>
          <CardHeader>
            <CardTitle>Order & product signals</CardTitle>
            <CardDescription>
              Adjust any field to recompute the score and financials instantly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Load an existing demo order</Label>
              <Select
                value={demoId}
                onChange={(e) => loadDemo(e.target.value)}
                options={demoOptions}
                placeholder="Prefill from a demo return"
              />
            </div>
            <ReturnRiskForm value={form} onChange={patch} products={data.products} />
          </CardContent>
        </Card>

        {/* Right: results */}
        <div className="space-y-4">
          <ReturnRiskSummary
            result={model.result}
            expectedProfitAfterReturn={model.expectedProfitAfterReturn}
            returnAdjustedMargin={model.returnAdjustedMargin}
            baselineMargin={model.baselineMargin}
            expected={model.expected}
          />
          <AIRecommendationPanel rec={model.view} />
        </div>
      </div>
    </AppShell>
  );
}
