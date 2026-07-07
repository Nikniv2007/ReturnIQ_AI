import { Database, Download, FileSpreadsheet } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getDemoDataset } from "@/lib/data/demoData";
import { importTemplates } from "@/lib/data/templates";
import { formatNumber } from "@/lib/utils/formatters";

export default function DataRoomPage() {
  const data = getDemoDataset();

  const loaded = [
    { label: "Products", count: data.products.length },
    { label: "Customers", count: data.customers.length },
    { label: "Orders", count: data.orders.length },
    { label: "Order lines", count: data.orderLines.length },
    { label: "Return requests", count: data.returnRequests.length },
    { label: "Inspections", count: data.inspections.length },
    { label: "Chargebacks", count: data.chargebacks.length },
    { label: "Reviews", count: data.reviews.length },
  ];

  return (
    <ModuleShell
      title="Data Room"
      description="Import your catalog, orders, returns, and customers. Everything runs locally in demo mode — no upload required to explore."
      icon={Database}
      metrics={[
        { label: "Products loaded", value: formatNumber(data.products.length), accent: "electric" },
        { label: "Orders loaded", value: formatNumber(data.orders.length), accent: "electric" },
        { label: "Returns loaded", value: formatNumber(data.returnRequests.length), accent: "amber" },
        { label: "Import templates", value: String(importTemplates.length), accent: "violet" },
      ]}
      capabilities={[
        { title: "CSV import", description: "Map Shopify / Amazon exports with guided templates." },
        { title: "Zod validation", description: "Every row is validated before it enters the engine." },
        { title: "Supabase-ready", description: "Structure is ready for Supabase; demo mode uses local storage." },
        { title: "Round-trip export", description: "Export cleaned data and reports back to CSV." },
      ]}
      disclaimer="Demo mode uses deterministic local data. Imported data stays in your browser until you connect a backend."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Loaded demo dataset</CardTitle>
            <CardDescription>Deterministic local data powering every module.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {loaded.map((l) => (
              <div
                key={l.label}
                className="flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/40 px-3 py-2"
              >
                <span className="text-xs text-ink-secondary">{l.label}</span>
                <span className="tabular text-sm font-semibold text-ink-primary">{formatNumber(l.count)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Import templates</CardTitle>
            <CardDescription>Download, fill, and re-import.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {importTemplates.map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-3 rounded-lg border border-surface-border bg-surface-raised/40 p-3"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink-primary">{t.label}</p>
                  <p className="truncate text-xs text-ink-muted">{t.description}</p>
                </div>
                <Badge variant="neutral">
                  <Download className="h-3 w-3" /> CSV
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </ModuleShell>
  );
}
