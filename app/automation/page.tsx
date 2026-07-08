"use client";

import * as React from "react";
import {
  Workflow,
  Play,
  Loader2,
  Clock,
  Check,
  FileBarChart,
  ShieldAlert,
  PackageX,
  PackageSearch,
  ScanBarcode,
  Users,
  Gavel,
  SlidersHorizontal,
  MessageSquare,
  Boxes,
  PackageOpen,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { DisclaimerBox } from "@/components/ui/states";
import { AIInsightPanel } from "@/components/ai/AIInsightPanel";
import { buildContextForTask } from "@/lib/ai/actions";
import { useDataset } from "@/lib/data/store";
import { automations, type AutomationOutput } from "@/lib/automation/runners";
import { downloadJson, copyToClipboard } from "@/lib/utils/download";
import { formatNumber } from "@/lib/utils/formatters";

const ICONS: Record<string, LucideIcon> = {
  weekly_return_loss: FileBarChart,
  scan_high_risk_refunds: ShieldAlert,
  products_above_threshold: PackageX,
  product_page_fix_plan: PackageSearch,
  route_warehouse_returns: ScanBarcode,
  detect_serial_returners: Users,
  chargeback_evidence_packet: Gavel,
  simulate_policy: SlidersHorizontal,
  draft_refund_replies: MessageSquare,
  cfo_margin_brief: Boxes,
  open_box_opportunities: PackageOpen,
  aging_refunds: Timer,
};

export default function AutomationPage() {
  const { data } = useDataset();
  const [running, setRunning] = React.useState<string | null>(null);
  const [outputs, setOutputs] = React.useState<Record<string, AutomationOutput>>({});
  const [copied, setCopied] = React.useState<string | null>(null);

  const run = (id: string) => {
    setRunning(id);
    // Simulate async execution for UX; the compute itself is deterministic.
    window.setTimeout(() => {
      const def = automations.find((a) => a.id === id)!;
      setOutputs((prev) => ({ ...prev, [id]: def.run(data) }));
      setRunning(null);
    }, 450);
  };

  const totalTimeSaved = Object.values(outputs).reduce((a, o) => a + o.timeSavedMinutes, 0);

  return (
    <AppShell>
      <PageHeader
        title="Automation Center"
        description="Run deterministic automations across your return data. Each produces a real, exportable output."
        icon={Workflow}
        actions={
          totalTimeSaved > 0 ? (
            <Badge variant="emerald">
              <Clock className="h-3 w-3" /> ~{formatNumber(totalTimeSaved)} min saved
            </Badge>
          ) : undefined
        }
      />

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {automations.map((a) => {
          const Icon = ICONS[a.id] ?? Workflow;
          const output = outputs[a.id];
          const isRunning = running === a.id;
          return (
            <Card key={a.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-electric/10 text-electric ring-1 ring-electric/20">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink-primary">{a.label}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{a.description}</p>
                  </div>
                </div>

                {output && (
                  <div className="mt-3 space-y-2 rounded-lg border border-surface-border bg-surface-raised/40 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald">
                      <Check className="h-3 w-3" /> Completed · ~{output.timeSavedMinutes} min saved
                    </div>
                    <p className="text-xs text-ink-secondary">{output.headline}</p>
                    <ul className="space-y-0.5">
                      {output.lines.slice(0, 4).map((l, i) => (
                        <li key={i} className="truncate text-[11px] text-ink-muted">
                          • {l}
                        </li>
                      ))}
                    </ul>
                    {output.table && (
                      <div className="max-h-40 overflow-auto rounded border border-surface-border">
                        <Table>
                          <THead>
                            <TR>
                              {output.table.headers.map((h) => (
                                <TH key={h}>{h}</TH>
                              ))}
                            </TR>
                          </THead>
                          <TBody>
                            {output.table.rows.slice(0, 5).map((row, i) => (
                              <TR key={i}>
                                {output.table!.headers.map((h) => (
                                  <TD key={h} className="whitespace-nowrap text-[11px]">
                                    {String(row[h] ?? "—")}
                                  </TD>
                                ))}
                              </TR>
                            ))}
                          </TBody>
                        </Table>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-3 flex items-center gap-1.5 pt-1">
                  <Button size="sm" onClick={() => run(a.id)} disabled={isRunning}>
                    {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                    {output ? "Re-run" : "Run"}
                  </Button>
                  {output && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          if (await copyToClipboard([output.headline, ...output.lines].join("\n"))) {
                            setCopied(a.id);
                            setTimeout(() => setCopied(null), 1500);
                          }
                        }}
                      >
                        {copied === a.id ? <Check className="h-3.5 w-3.5 text-emerald" /> : null}
                        {copied === a.id ? "Copied" : "Copy"}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => downloadJson(`${a.id}.json`, output.exportJson)}>
                        Export
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-6">
        <AIInsightPanel
          task="return_command_briefing"
          title="AI Automation Briefing"
          context={buildContextForTask("return_command_briefing", data)}
        />
      </div>

      <DisclaimerBox className="mt-6">
        Automations run on deterministic demo logic and produce real outputs. Recommendations require
        human review before action. Not a final fraud determination.
      </DisclaimerBox>
    </AppShell>
  );
}
