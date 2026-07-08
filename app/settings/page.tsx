"use client";

import * as React from "react";
import { Settings, Check, RotateCcw, Sparkles, Database as DbIcon } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/tabs";
import { DisclaimerBox } from "@/components/ui/states";
import { useDataset } from "@/lib/data/store";
import type { Company } from "@/lib/types";

export default function SettingsPage() {
  const { settings, updateSettings, resetDemo, isModified, hydrated } = useDataset();
  const [saved, setSaved] = React.useState(false);
  const [demoMode, setDemoMode] = React.useState(true);
  const [ack, setAck] = React.useState(false);

  const patch = (key: keyof Company, value: string | number) => {
    updateSettings({ [key]: value } as Partial<Company>);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1200);
  };

  const numberField = (
    key: keyof Company,
    label: string,
    opts: { step?: string; note?: string; suffix?: string } = {},
  ) => (
    <div>
      <Label>{label}</Label>
      <Input
        type="number"
        step={opts.step ?? "any"}
        defaultValue={String(settings[key] ?? "")}
        onBlur={(e) => patch(key, Number(e.target.value))}
      />
      {opts.note && <p className="mt-1 text-[11px] text-ink-muted">{opts.note}</p>}
    </div>
  );

  return (
    <AppShell>
      <PageHeader
        title="Settings"
        description="Company defaults and thresholds that drive the deterministic engine. Changes apply immediately across modules."
        icon={Settings}
        actions={
          <div className="flex items-center gap-2">
            {saved && (
              <span className="flex items-center gap-1 text-xs text-emerald">
                <Check className="h-3.5 w-3.5" /> Saved
              </span>
            )}
            <Button variant="outline" size="sm" onClick={resetDemo} disabled={!isModified}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset defaults
            </Button>
          </div>
        }
      />

      {!hydrated ? null : (
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {/* Company */}
          <Card>
            <CardHeader>
              <CardTitle>Company</CardTitle>
              <CardDescription>Store identity and currency.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>Store / company name</Label>
                <Input defaultValue={settings.name} onBlur={(e) => patch("name", e.target.value)} />
              </div>
              <div>
                <Label>Platform</Label>
                <Select
                  value={settings.platform}
                  onChange={(e) => patch("platform", e.target.value)}
                  options={[
                    { value: "shopify", label: "Shopify" },
                    { value: "amazon", label: "Amazon" },
                    { value: "woocommerce", label: "WooCommerce" },
                    { value: "bigcommerce", label: "BigCommerce" },
                    { value: "retail_pos", label: "Retail POS" },
                    { value: "custom", label: "Custom" },
                  ]}
                />
              </div>
              <div>
                <Label>Default currency</Label>
                <Select
                  value={settings.defaultCurrency}
                  onChange={(e) => patch("defaultCurrency", e.target.value)}
                  options={[
                    { value: "USD", label: "USD" },
                    { value: "EUR", label: "EUR" },
                    { value: "GBP", label: "GBP" },
                    { value: "CAD", label: "CAD" },
                    { value: "AUD", label: "AUD" },
                  ]}
                />
              </div>
            </CardContent>
          </Card>

          {/* Returns policy */}
          <Card>
            <CardHeader>
              <CardTitle>Returns policy</CardTitle>
              <CardDescription>Windows, handling costs, and SLA.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {numberField("defaultReturnWindowDays", "Return window (days)")}
              {numberField("defaultReturnShippingCost", "Return shipping cost", { step: "0.5" })}
              {numberField("defaultRestockingCost", "Restocking labor cost", { step: "0.5" })}
              {numberField("warehouseSLADays", "Warehouse SLA (days)")}
            </CardContent>
          </Card>

          {/* Risk & refunds */}
          <Card>
            <CardHeader>
              <CardTitle>Risk &amp; refunds</CardTitle>
              <CardDescription>Thresholds driving refund and fraud logic.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {numberField("instantRefundThreshold", "Instant-refund threshold", {
                note: "Orders at/under this value auto-qualify for instant refund.",
              })}
              {numberField("defaultFraudRiskTolerance", "Fraud risk tolerance (0–100)", {
                note: "Scores above this force manual review.",
              })}
              {numberField("defaultTargetMargin", "Default target margin (0–1)", { step: "0.01" })}
            </CardContent>
          </Card>
        </div>
      )}

      {/* System status */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Demo mode</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Switch checked={demoMode} onCheckedChange={setDemoMode} label="Use deterministic local demo data" />
            <p className="text-xs text-ink-muted">
              Demo mode keeps everything local. Live mode (Supabase-backed) ships behind the same
              interface.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Integrations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-ink-secondary">
                <Sparkles className="h-4 w-4 text-violet" /> AI provider
              </span>
              <Badge variant="amber">Deterministic fallback</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-ink-secondary">
                <DbIcon className="h-4 w-4 text-electric" /> Supabase
              </span>
              <Badge variant="neutral">Not connected</Badge>
            </div>
            <p className="pt-1 text-[11px] text-ink-muted">
              No API keys required. AI narration and Supabase persistence activate when configured.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Disclaimer acknowledgement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Switch
              checked={ack}
              onCheckedChange={setAck}
              label="I understand outputs are informational only"
            />
            <p className="text-xs text-ink-muted">
              ReturnIQ AI does not make final fraud, legal, or eligibility decisions. Review all
              recommendations under your own policies.
            </p>
          </CardContent>
        </Card>
      </div>

      <DisclaimerBox className="mt-6">
        Settings persist to local storage in demo mode. Reset restores the demo company defaults.
      </DisclaimerBox>
    </AppShell>
  );
}
