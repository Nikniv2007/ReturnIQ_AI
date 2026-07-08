"use client";

import * as React from "react";
import type { Product, SalesChannel, SizeComplexity } from "@/lib/types";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { num } from "@/lib/utils/validators";
import { humanize } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Form state                                                                 */
/* -------------------------------------------------------------------------- */

export interface ReturnRiskFormState {
  orderId: string;
  customerId: string;
  productId: string;
  productCategory: string;
  salePrice: number;
  grossMarginPct: number; // 0..100
  discountAmount: number; // currency
  customerPurchaseCount: number;
  customerReturnCount: number;
  historicalReturnRatePct: number; // 0..100 (product / variant return rate)
  sizeComplexity: SizeComplexity; // none | low | medium | high
  shippingMethod: string;
  deliveryTimeDays: number;
  reviewRating: number; // 1..5
  returnWindowDays: number;
  seasonalEventTiming: boolean;
  descriptionQualityScore: number; // 0..100
  imageAccuracyScore: number; // 0..100
  sizeGuideAvailable: boolean;
  priorSupportTickets: number;
  customerLocation: string;
  channel: SalesChannel;
}

export const defaultReturnRiskState: ReturnRiskFormState = {
  orderId: "",
  customerId: "",
  productId: "",
  productCategory: "",
  salePrice: 120,
  grossMarginPct: 46,
  discountAmount: 20,
  customerPurchaseCount: 1,
  customerReturnCount: 0,
  historicalReturnRatePct: 22,
  sizeComplexity: "medium",
  shippingMethod: "standard",
  deliveryTimeDays: 4,
  reviewRating: 4,
  returnWindowDays: 30,
  seasonalEventTiming: false,
  descriptionQualityScore: 70,
  imageAccuracyScore: 72,
  sizeGuideAvailable: true,
  priorSupportTickets: 0,
  customerLocation: "",
  channel: "shopify",
};

/* -------------------------------------------------------------------------- */
/* Option sets                                                                */
/* -------------------------------------------------------------------------- */

const SIZE_OPTIONS: { value: SizeComplexity; label: string }[] = [
  { value: "none", label: "None — one size / no fit risk" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High — many sizes / fit sensitive" },
];

const CHANNEL_OPTIONS: { value: SalesChannel; label: string }[] = (
  ["shopify", "amazon", "retail_store", "wholesale", "marketplace"] as SalesChannel[]
).map((c) => ({ value: c, label: humanize(c) }));

const SHIPPING_OPTIONS = ["standard", "express", "economy", "overnight"].map((s) => ({
  value: s,
  label: humanize(s),
}));

/* -------------------------------------------------------------------------- */
/* Field helpers                                                              */
/* -------------------------------------------------------------------------- */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Switch({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:focus-ring",
        checked ? "bg-electric" : "border border-surface-border bg-surface-hover",
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 rounded-full bg-white transition-transform",
          checked ? "translate-x-4" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Form                                                                       */
/* -------------------------------------------------------------------------- */

export function ReturnRiskForm({
  value,
  onChange,
  products,
}: {
  value: ReturnRiskFormState;
  onChange: (patch: Partial<ReturnRiskFormState>) => void;
  products: Product[];
}) {
  const productOptions = React.useMemo(
    () => products.map((p) => ({ value: p.id, label: p.name })),
    [products],
  );

  function handleProduct(id: string) {
    const p = products.find((x) => x.id === id);
    if (!p) {
      onChange({ productId: id });
      return;
    }
    onChange({
      productId: id,
      productCategory: p.category,
      salePrice: p.sellingPrice,
      grossMarginPct: Math.round(p.grossMargin * 100),
      historicalReturnRatePct: Math.round(p.historicalReturnRate * 100),
      sizeComplexity: p.sizeComplexity,
      descriptionQualityScore: p.descriptionQualityScore,
      imageAccuracyScore: p.imageAccuracyScore,
      sizeGuideAvailable: p.sizeGuideAvailable,
    });
  }

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      <Field label="Order ID">
        <Input
          value={value.orderId}
          onChange={(e) => onChange({ orderId: e.target.value })}
          placeholder="e.g. ORD-10231"
        />
      </Field>

      <Field label="Customer ID">
        <Input
          value={value.customerId}
          onChange={(e) => onChange({ customerId: e.target.value })}
          placeholder="e.g. CUST-4417"
        />
      </Field>

      <Field label="Product">
        <Select
          value={value.productId}
          onChange={(e) => handleProduct(e.target.value)}
          options={productOptions}
          placeholder="Select a product"
        />
      </Field>

      <Field label="Product category">
        <Input
          value={value.productCategory}
          onChange={(e) => onChange({ productCategory: e.target.value })}
          placeholder="e.g. Footwear"
        />
      </Field>

      <Field label="Sale price">
        <Input
          type="number"
          value={value.salePrice}
          onChange={(e) => onChange({ salePrice: num(e.target.value) })}
        />
      </Field>

      <Field label="Gross margin (%)">
        <Input
          type="number"
          value={value.grossMarginPct}
          onChange={(e) => onChange({ grossMarginPct: num(e.target.value) })}
        />
      </Field>

      <Field label="Discount used">
        <Input
          type="number"
          value={value.discountAmount}
          onChange={(e) => onChange({ discountAmount: num(e.target.value) })}
        />
      </Field>

      <Field label="Customer purchase count">
        <Input
          type="number"
          value={value.customerPurchaseCount}
          onChange={(e) => onChange({ customerPurchaseCount: num(e.target.value) })}
        />
      </Field>

      <Field label="Customer return count">
        <Input
          type="number"
          value={value.customerReturnCount}
          onChange={(e) => onChange({ customerReturnCount: num(e.target.value) })}
        />
      </Field>

      <Field label="Historical return rate (%)">
        <Input
          type="number"
          value={value.historicalReturnRatePct}
          onChange={(e) => onChange({ historicalReturnRatePct: num(e.target.value) })}
        />
      </Field>

      <Field label="Size / color variant">
        <Select
          value={value.sizeComplexity}
          onChange={(e) => onChange({ sizeComplexity: e.target.value as SizeComplexity })}
          options={SIZE_OPTIONS}
        />
      </Field>

      <Field label="Shipping method">
        <Select
          value={value.shippingMethod}
          onChange={(e) => onChange({ shippingMethod: e.target.value })}
          options={SHIPPING_OPTIONS}
        />
      </Field>

      <Field label="Delivery time (days)">
        <Input
          type="number"
          value={value.deliveryTimeDays}
          onChange={(e) => onChange({ deliveryTimeDays: num(e.target.value) })}
        />
      </Field>

      <Field label="Product review rating (1–5)">
        <Input
          type="number"
          min={1}
          max={5}
          step={0.1}
          value={value.reviewRating}
          onChange={(e) => onChange({ reviewRating: num(e.target.value) })}
        />
      </Field>

      <Field label="Return window (days)">
        <Input
          type="number"
          value={value.returnWindowDays}
          onChange={(e) => onChange({ returnWindowDays: num(e.target.value) })}
        />
      </Field>

      <Field label="Description quality (0–100)">
        <Input
          type="number"
          min={0}
          max={100}
          value={value.descriptionQualityScore}
          onChange={(e) => onChange({ descriptionQualityScore: num(e.target.value) })}
        />
      </Field>

      <Field label="Image accuracy (0–100)">
        <Input
          type="number"
          min={0}
          max={100}
          value={value.imageAccuracyScore}
          onChange={(e) => onChange({ imageAccuracyScore: num(e.target.value) })}
        />
      </Field>

      <Field label="Prior support tickets">
        <Input
          type="number"
          value={value.priorSupportTickets}
          onChange={(e) => onChange({ priorSupportTickets: num(e.target.value) })}
        />
      </Field>

      <Field label="Customer location">
        <Input
          value={value.customerLocation}
          onChange={(e) => onChange({ customerLocation: e.target.value })}
          placeholder="e.g. CA, US"
        />
      </Field>

      <Field label="Marketplace / channel">
        <Select
          value={value.channel}
          onChange={(e) => onChange({ channel: e.target.value as SalesChannel })}
          options={CHANNEL_OPTIONS}
        />
      </Field>

      <Field label="Seasonal / event timing">
        <div className="flex h-9 items-center gap-2">
          <Switch
            checked={value.seasonalEventTiming}
            onCheckedChange={(v) => onChange({ seasonalEventTiming: v })}
            label="Seasonal or event timing"
          />
          <span className="text-sm text-ink-secondary">
            {value.seasonalEventTiming ? "Yes" : "No"}
          </span>
        </div>
      </Field>

      <Field label="Size guide available">
        <div className="flex h-9 items-center gap-2">
          <Switch
            checked={value.sizeGuideAvailable}
            onCheckedChange={(v) => onChange({ sizeGuideAvailable: v })}
            label="Size guide available"
          />
          <span className="text-sm text-ink-secondary">
            {value.sizeGuideAvailable ? "Yes" : "No"}
          </span>
        </div>
      </Field>
    </div>
  );
}
