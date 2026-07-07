import { Settings } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DisclaimerBox } from "@/components/ui/states";
import { getDemoDataset } from "@/lib/data/demoData";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";

export default function SettingsPage() {
  const { company } = getDemoDataset();

  const fields: { section: string; items: { label: string; value: string; note?: string }[] }[] = [
    {
      section: "Company",
      items: [
        { label: "Store name", value: company.name },
        { label: "Platform", value: company.platform },
        { label: "Default currency", value: company.defaultCurrency },
      ],
    },
    {
      section: "Returns policy",
      items: [
        { label: "Return window", value: `${company.defaultReturnWindowDays} days` },
        { label: "Return shipping cost", value: formatCurrency(company.defaultReturnShippingCost) },
        { label: "Restocking cost", value: formatCurrency(company.defaultRestockingCost) },
        { label: "Warehouse SLA", value: `${company.warehouseSLADays} days` },
      ],
    },
    {
      section: "Risk & refunds",
      items: [
        { label: "Instant-refund threshold", value: formatCurrency(company.instantRefundThreshold), note: "Orders at/under this auto-qualify" },
        { label: "Fraud tolerance", value: `${company.defaultFraudRiskTolerance}/100`, note: "Scores above force manual review" },
        { label: "Target margin", value: formatPercent(company.defaultTargetMargin) },
      ],
    },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Settings"
        description="Company defaults, thresholds, and policy that drive the deterministic engine."
        icon={Settings}
        actions={<Badge variant="amber">Editing lands in Part 2</Badge>}
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {fields.map((group) => (
          <Card key={group.section}>
            <CardHeader>
              <CardTitle>{group.section}</CardTitle>
              <CardDescription>Applied across all modules.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {group.items.map((item) => (
                <div key={item.label} className="border-b border-surface-border pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-ink-secondary">{item.label}</span>
                    <span className="text-sm font-medium capitalize text-ink-primary">{item.value}</span>
                  </div>
                  {item.note && <p className="mt-0.5 text-[11px] text-ink-muted">{item.note}</p>}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <DisclaimerBox className="mt-6">
        Thresholds shown are the demo company defaults. Editable configuration and per-category
        overrides ship in Part 2.
      </DisclaimerBox>
    </AppShell>
  );
}
