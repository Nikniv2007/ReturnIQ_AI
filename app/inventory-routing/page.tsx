"use client";

import * as React from "react";
import { ScanBarcode, Sparkles, Boxes, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/tabs";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { EmptyState } from "@/components/ui/states";
import { RecoveryValueComparison } from "@/components/charts/RecoveryValueComparison";
import { AIRecommendationPanel, type AIRecommendationView } from "@/components/ai/AIRecommendationPanel";
import { InventoryRoutingPanel, routeLabel } from "@/components/operations/InventoryRoutingPanel";
import { useDataset } from "@/lib/data/store";
import { routeReturnedItem, routingInputFromProduct } from "@/lib/finance/inventoryRouting";
import { scoreInventoryRoutingRisk } from "@/lib/finance/riskScoring";
import type { ConditionGrade, CosmeticDamageLevel } from "@/lib/types";
import { formatCurrency, formatCompactCurrency, humanize } from "@/lib/utils/formatters";

const CONDITION_GRADES: ConditionGrade[] = [
  "new",
  "like_new",
  "open_box",
  "minor_damage",
  "major_damage",
  "missing_parts",
  "unsellable",
];

const COSMETIC_LEVELS: CosmeticDamageLevel[] = ["none", "light", "moderate", "heavy"];

const gradeOptions = CONDITION_GRADES.map((g) => ({ value: g, label: humanize(g) }));
const packagingOptions = gradeOptions;
const cosmeticOptions = COSMETIC_LEVELS.map((c) => ({ value: c, label: humanize(c) }));

/** A field wrapper keeping form rhythm consistent. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

export default function InventoryRoutingPage() {
  const { data } = useDataset();
  const products = data.products;

  const [productId, setProductId] = React.useState<string>(() => products[0]?.id ?? "");
  const [conditionGrade, setConditionGrade] = React.useState<ConditionGrade>("minor_damage");
  const [packaging, setPackaging] = React.useState<ConditionGrade>("open_box");
  const [missingAccessories, setMissingAccessories] = React.useState(false);
  const [functional, setFunctional] = React.useState(true);
  const [cosmetic, setCosmetic] = React.useState<CosmeticDamageLevel>("light");
  const [laborCost, setLaborCost] = React.useState(3);
  const [refurbCost, setRefurbCost] = React.useState(12);
  const [openBoxDiscount, setOpenBoxDiscount] = React.useState(18); // percent
  const [liquidationRate, setLiquidationRate] = React.useState(35); // percent
  const [demandForecast, setDemandForecast] = React.useState(70); // 0..100
  const [storageCost, setStorageCost] = React.useState(0.5);

  const product = products.find((p) => p.id === productId) ?? products[0];

  // Derived engine inputs (percent → fraction). resaleValuePercent is the share
  // of price recoverable open-box, i.e. 1 − discount.
  const resaleValueFraction = Math.min(1, Math.max(0, 1 - openBoxDiscount / 100));
  const liquidationFraction = Math.min(1, Math.max(0, liquidationRate / 100));
  const packagingDamaged = packaging !== "new" && packaging !== "like_new";
  const timeSensitive = storageCost > 0.75 || demandForecast >= 75;

  const { decision, risk } = React.useMemo(() => {
    if (!product) {
      return { decision: null, risk: null };
    }
    const input = routingInputFromProduct(product, {
      conditionGrade,
      functional,
      missingAccessories,
      resaleValuePercent: resaleValueFraction,
      liquidationValuePercent: liquidationFraction,
      handlingCost: laborCost,
      refurbishCost: refurbCost,
    });
    const decision = routeReturnedItem(input);
    const risk = scoreInventoryRoutingRisk({
      conditionGrade,
      packagingDamaged,
      missingAccessories,
      functional,
      demandForecast,
      resaleValuePercent: resaleValueFraction,
      refurbishmentCost: refurbCost,
      timeSensitive,
      storageCostPerDay: storageCost,
      liquidationValuePercent: liquidationFraction,
    });
    return { decision, risk };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    product,
    conditionGrade,
    functional,
    missingAccessories,
    resaleValueFraction,
    liquidationFraction,
    laborCost,
    refurbCost,
    packagingDamaged,
    demandForecast,
    timeSensitive,
    storageCost,
  ]);

  if (!product || !decision || !risk) {
    return (
      <AppShell>
        <PageHeader
          title="Returned Inventory Routing AI"
          description="Route each returned item to its highest net-recovery disposition."
          icon={ScanBarcode}
        />
        <div className="mt-6">
          <EmptyState
            title="No products available"
            message="Import or reset the demo dataset to configure a routing decision."
          />
        </div>
      </AppShell>
    );
  }

  // Comparison figures for the natural-language summary.
  const liquidateRoute = decision.feasibleRoutes.find((r) => r.route === "liquidate");
  const liquidationNet = liquidateRoute?.netRecovery ?? 0;

  const summary =
    `Best path: ${routeLabel(decision.best).toLowerCase()}` +
    (decision.best === "open_box" ? ` at ${openBoxDiscount}% discount` : "") +
    `. Packaging is ${packagingDamaged ? "damaged" : "intact"} ` +
    `${functional ? "but the product is functional" : "and the product is non-functional"}` +
    ` and demand is ${demandForecast >= 65 ? "strong" : demandForecast >= 40 ? "moderate" : "soft"}. ` +
    `Expected recovery ${formatCurrency(decision.bestNetRecovery)}` +
    (liquidateRoute ? ` vs ${formatCurrency(liquidationNet)} liquidation.` : ".");

  const rec: AIRecommendationView = {
    title: "Routing recommendation",
    riskLevel: risk.riskLevel,
    confidence: 0.72,
    summary,
    drivers: risk.topDrivers,
    actions: [
      `Route to ${routeLabel(decision.best)} — highest net recovery at ${formatCurrency(
        decision.bestNetRecovery,
      )} per unit.`,
      risk.recommendedAction,
    ],
    assumptions: [
      `Warehouse labor ${formatCurrency(laborCost)} and refurbishment ${formatCurrency(
        refurbCost,
      )} per unit.`,
      `Open-box discount ${openBoxDiscount}% and liquidation recovery ${liquidationRate}% of cost.`,
      `Demand forecast ${demandForecast}/100; storage drag ${formatCurrency(storageCost)}/day.`,
    ],
    disclaimer:
      "Recovery values are deterministic estimates. Confirm against your actual resale channels and processing costs before disposition.",
    notice: "Routing risk is an indicator, not a final disposition decision.",
  };

  return (
    <AppShell>
      <PageHeader
        title="Returned Inventory Routing AI"
        description="Configure a returned item's condition and economics to see its highest net-recovery disposition: restock, open-box, refurbish, liquidate, donate, recycle, or dispose."
        icon={ScanBarcode}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Best route"
          value={routeLabel(decision.best)}
          icon={Boxes}
          accent="emerald"
          sublabel={humanize(conditionGrade)}
        />
        <MetricCard
          label="Expected recovery"
          value={formatCurrency(decision.bestNetRecovery)}
          icon={Sparkles}
          accent="electric"
          sublabel="Per unit, net of handling"
        />
        <MetricCard
          label="Routing risk"
          value={`${risk.score}/100`}
          icon={ShieldAlert}
          accent={risk.riskLevel === "low" ? "emerald" : risk.riskLevel === "medium" ? "amber" : "danger"}
          sublabel={humanize(risk.riskLevel)}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,340px)_1fr]">
        {/* Configuration form */}
        <Card>
          <CardHeader>
            <CardTitle>Configure returned item</CardTitle>
            <CardDescription>Recomputes the routing decision live.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label="Product">
              <Select
                options={products.map((p) => ({ value: p.id, label: p.name }))}
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              />
            </Field>
            <Field label="Condition grade">
              <Select
                options={gradeOptions}
                value={conditionGrade}
                onChange={(e) => setConditionGrade(e.target.value as ConditionGrade)}
              />
            </Field>
            <Field label="Packaging condition">
              <Select
                options={packagingOptions}
                value={packaging}
                onChange={(e) => setPackaging(e.target.value as ConditionGrade)}
              />
            </Field>
            <Field label="Cosmetic damage">
              <Select
                options={cosmeticOptions}
                value={cosmetic}
                onChange={(e) => setCosmetic(e.target.value as CosmeticDamageLevel)}
              />
            </Field>

            <div className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2">
              <span className="text-sm text-ink-secondary">Functional</span>
              <Switch checked={functional} onCheckedChange={setFunctional} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2">
              <span className="text-sm text-ink-secondary">Missing accessories</span>
              <Switch checked={missingAccessories} onCheckedChange={setMissingAccessories} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Labor cost ($)">
                <Input
                  type="number"
                  min={0}
                  step={0.5}
                  value={laborCost}
                  onChange={(e) => setLaborCost(Number(e.target.value))}
                />
              </Field>
              <Field label="Refurb cost ($)">
                <Input
                  type="number"
                  min={0}
                  step={0.5}
                  value={refurbCost}
                  onChange={(e) => setRefurbCost(Number(e.target.value))}
                />
              </Field>
              <Field label="Open-box discount (%)">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={openBoxDiscount}
                  onChange={(e) => setOpenBoxDiscount(Number(e.target.value))}
                />
              </Field>
              <Field label="Liquidation rate (%)">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={liquidationRate}
                  onChange={(e) => setLiquidationRate(Number(e.target.value))}
                />
              </Field>
              <Field label="Demand forecast (0–100)">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={demandForecast}
                  onChange={(e) => setDemandForecast(Number(e.target.value))}
                />
              </Field>
              <Field label="Storage cost ($/day)">
                <Input
                  type="number"
                  min={0}
                  step={0.1}
                  value={storageCost}
                  onChange={(e) => setStorageCost(Number(e.target.value))}
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-4">
          <InventoryRoutingPanel decision={decision} conditionGrade={conditionGrade} />

          <Card>
            <CardHeader>
              <CardTitle>Recovery value comparison</CardTitle>
              <CardDescription>
                Net recovery per feasible route — best is {formatCompactCurrency(decision.bestNetRecovery)}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RecoveryValueComparison
                data={decision.feasibleRoutes.map((r) => ({
                  route: r.route,
                  netRecovery: r.netRecovery,
                }))}
              />
            </CardContent>
          </Card>

          <AIRecommendationPanel rec={rec} />
        </div>
      </div>
    </AppShell>
  );
}
