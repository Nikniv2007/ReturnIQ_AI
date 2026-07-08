"use client";

import * as React from "react";
import { Database, Download, RotateCcw, Import, AlertTriangle, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { DisclaimerBox } from "@/components/ui/states";
import { CSVUploader } from "@/components/data/CSVUploader";
import { DataPreviewTable } from "@/components/data/DataPreviewTable";
import { ValidationSummary } from "@/components/data/ValidationSummary";
import { SampleTemplateButton } from "@/components/data/SampleTemplateButton";
import { useDataset } from "@/lib/data/store";
import { importCsv, auditDataset, ENTITY_SPECS, type EntityKey, type ImportResult } from "@/lib/data/importers";
import { importTemplates, templateFor } from "@/lib/data/templates";
import { downloadJson } from "@/lib/utils/download";
import { formatNumber } from "@/lib/utils/formatters";

const ENTITY_OPTIONS = importTemplates.map((t) => ({ value: t.id, label: t.label }));

export default function DataRoomPage() {
  const { data, importEntities, resetDemo, isModified } = useDataset();
  const [entity, setEntity] = React.useState<EntityKey>("products");
  const [csvText, setCsvText] = React.useState<string>("");
  const [fileName, setFileName] = React.useState<string>("");
  const [result, setResult] = React.useState<ImportResult | null>(null);
  const [imported, setImported] = React.useState<string | null>(null);

  const onFile = (text: string, name: string) => {
    setCsvText(text);
    setFileName(name);
    setResult(importCsv(entity, text, data));
    setImported(null);
  };

  const reparse = (nextEntity: EntityKey) => {
    setEntity(nextEntity);
    if (csvText) setResult(importCsv(nextEntity, csvText, data));
  };

  const doImport = () => {
    if (!result || result.missingColumns.length > 0 || result.parsed.length === 0) return;
    importEntities({ [result.entity]: result.parsed } as unknown as Parameters<typeof importEntities>[0], "append");
    setImported(`${result.successCount} ${result.label.toLowerCase()} imported into local state.`);
  };

  const audit = React.useMemo(() => auditDataset(data), [data]);

  const loaded: { label: string; count: number }[] = [
    { label: "Products", count: data.products.length },
    { label: "Customers", count: data.customers.length },
    { label: "Orders", count: data.orders.length },
    { label: "Order lines", count: data.orderLines.length },
    { label: "Returns", count: data.returnRequests.length },
    { label: "Inspections", count: data.inspections.length },
    { label: "Chargebacks", count: data.chargebacks.length },
    { label: "Reviews", count: data.reviews.length },
    { label: "Support tickets", count: data.supportTickets.length },
    { label: "Policy scenarios", count: data.policyScenarios.length },
  ];

  const currentTemplate = templateFor(entity);

  return (
    <AppShell>
      <PageHeader
        title="Data Room"
        description="Import your catalog, orders, returns, and more. Preview, validate, and import — all locally, no upload required."
        icon={Database}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => downloadJson("returniq_dataset.json", data)}>
              <Download className="h-3.5 w-3.5" /> Export JSON
            </Button>
            <Button variant="outline" size="sm" onClick={resetDemo} disabled={!isModified}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset demo
            </Button>
          </div>
        }
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_360px]">
        {/* Import workflow */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Import CSV</CardTitle>
              <CardDescription>
                Choose an entity, upload a CSV, review validation, then import into local state.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-56">
                  <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    Entity
                  </label>
                  <Select
                    options={ENTITY_OPTIONS}
                    value={entity}
                    onChange={(e) => reparse(e.target.value as EntityKey)}
                  />
                </div>
                {currentTemplate && <SampleTemplateButton template={currentTemplate} />}
                <p className="text-[11px] text-ink-muted">
                  Required: {ENTITY_SPECS[entity].required.join(", ")}
                </p>
              </div>

              <CSVUploader onFile={onFile} />

              {result && (
                <>
                  <ValidationSummary result={result} />

                  <div>
                    <p className="stat-label mb-2">Raw preview {fileName ? `· ${fileName}` : ""}</p>
                    <DataPreviewTable headers={result.headers} rows={result.rawRows} />
                  </div>

                  {result.parsed.length > 0 && (
                    <div>
                      <p className="stat-label mb-2">Parsed preview (typed entities)</p>
                      <DataPreviewTable
                        headers={Object.keys(result.parsed[0] as Record<string, unknown>).slice(0, 8)}
                        rows={result.parsed as Record<string, unknown>[]}
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <Button
                      onClick={doImport}
                      disabled={result.missingColumns.length > 0 || result.parsed.length === 0}
                    >
                      <Import className="h-4 w-4" /> Import {formatNumber(result.successCount)} rows
                    </Button>
                    {imported && (
                      <span className="flex items-center gap-1.5 text-xs text-emerald">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {imported}
                      </span>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right rail: loaded data + quality */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Loaded dataset</CardTitle>
              <CardDescription>{isModified ? "Modified from demo" : "Pristine demo data"}</CardDescription>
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
              <CardTitle>Data quality</CardTitle>
              <CardDescription>Referential and field-level checks on the loaded dataset.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {audit.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald/30 bg-emerald/5 px-3 py-2 text-xs text-emerald">
                  <CheckCircle2 className="h-4 w-4" /> No data-quality issues detected.
                </div>
              ) : (
                audit.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/40 px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-xs text-ink-secondary">
                      <AlertTriangle
                        className={f.severity === "error" ? "h-3.5 w-3.5 text-danger" : "h-3.5 w-3.5 text-amber"}
                      />
                      {f.entity}: {f.message}
                    </span>
                    <Badge variant={f.severity === "error" ? "danger" : "amber"}>{f.count}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <DisclaimerBox className="mt-6">
        Demo mode persists imports to your browser only (local storage). Reset restores the pristine
        deterministic dataset. Supabase-ready structure ships behind the same interface.
      </DisclaimerBox>
    </AppShell>
  );
}
