"use client";

import * as React from "react";
import { FileBarChart } from "lucide-react";
import { AIInsightPanel } from "@/components/ai/AIInsightPanel";
import { buildContextForTask } from "@/lib/ai/actions";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useDataset } from "@/lib/data/store";
import { ReportHeader } from "@/components/reports/ReportHeader";
import { ReportMetricGrid } from "@/components/reports/ReportMetricGrid";
import { ReportActionPlan, ReportNarrativeBlock } from "@/components/reports/ReportActionPlan";
import { PrintButton, CopyReportButton, ExportButton } from "@/components/reports/ReportActions";
import { DisclaimerBox } from "@/components/ui/states";
import {
  REPORT_CATALOG,
  generateReport,
  reportToText,
  type ReportType,
} from "@/lib/reports/generate";

export default function ReportsPage() {
  const { data } = useDataset();
  const [active, setActive] = React.useState<ReportType>("cfo_return_loss");

  const report = React.useMemo(() => generateReport(active, data), [active, data]);
  const reportText = React.useMemo(() => reportToText(report), [report]);

  return (
    <AppShell>
      <PageHeader
        title="Executive Reports"
        description="Board-ready reverse-logistics and return-economics reports. Print, copy, or export any report."
        icon={FileBarChart}
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* Report catalog */}
        <div className="space-y-1.5">
          {REPORT_CATALOG.map((r) => {
            const on = r.type === active;
            return (
              <button
                key={r.type}
                type="button"
                onClick={() => setActive(r.type)}
                className={cn(
                  "w-full rounded-lg border px-3 py-2.5 text-left transition-colors",
                  on
                    ? "border-electric/30 bg-electric/10"
                    : "border-surface-border bg-surface-card hover:bg-surface-hover",
                )}
              >
                <p className={cn("text-sm font-medium", on ? "text-ink-primary" : "text-ink-secondary")}>
                  {r.title}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{r.blurb}</p>
              </button>
            );
          })}
        </div>

        {/* Report body */}
        <Card className="print:border-0 print:shadow-none">
          <CardContent className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
              <Badge variant="electric">Deterministic report</Badge>
              <div className="flex flex-wrap gap-1.5">
                <CopyReportButton text={reportText} />
                <ExportButton
                  fileName={`returniq_${report.type}`}
                  json={report}
                  csv={report.table ? { headers: report.table.headers, rows: report.table.rows } : undefined}
                />
                <PrintButton />
              </div>
            </div>

            <ReportHeader
              title={report.title}
              company={data.company.name}
              period={report.period}
              confidence={report.confidence}
            />

            <ReportMetricGrid metrics={report.metrics} />

            <div className="space-y-4">
              {report.narrative.map((n) => (
                <ReportNarrativeBlock key={n.title} title={n.title} body={n.body} />
              ))}
            </div>

            {report.table && (
              <div>
                <p className="stat-label mb-2">{report.table.title}</p>
                <div className="rounded-lg border border-surface-border">
                  <Table>
                    <THead>
                      <TR>
                        {report.table.headers.map((h) => (
                          <TH key={h}>{h}</TH>
                        ))}
                      </TR>
                    </THead>
                    <TBody>
                      {report.table.rows.map((row, i) => (
                        <TR key={i}>
                          {report.table!.headers.map((h) => (
                            <TD key={h} className="whitespace-nowrap text-xs">
                              {String(row[h] ?? "—")}
                            </TD>
                          ))}
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                </div>
              </div>
            )}

            <ReportActionPlan actions={report.actions} />

            <div>
              <p className="stat-label mb-1">Assumptions</p>
              <p className="text-xs text-ink-muted">{report.assumptions.join(" · ")}</p>
            </div>

            <DisclaimerBox>{report.disclaimer}</DisclaimerBox>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4">
        <AIInsightPanel
          task="executive_report_summary"
          title="AI Executive Summary"
          context={buildContextForTask("executive_report_summary", data, {
            title: report.title,
            summary: report.narrative[0]?.body,
          })}
        />
      </div>
    </AppShell>
  );
}
