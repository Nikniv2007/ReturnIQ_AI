import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard, type MetricCardProps } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DisclaimerBox } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";

export interface ModulePreviewBlock {
  title: string;
  description: string;
}

/**
 * Polished shell for modules whose full logic ships in Part 2. It renders real
 * metric cards from the data layer plus a preview of what the module delivers —
 * never a bare "coming soon" screen.
 */
export function ModuleShell({
  title,
  description,
  icon,
  metrics,
  capabilities,
  previewTitle = "Module capabilities",
  children,
  disclaimer,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  metrics: MetricCardProps[];
  capabilities: ModulePreviewBlock[];
  previewTitle?: string;
  children?: React.ReactNode;
  disclaimer?: string;
}) {
  return (
    <AppShell>
      <PageHeader
        title={title}
        description={description}
        icon={icon}
        actions={
          <Badge variant="electric">
            <Sparkles className="h-3 w-3" /> Powered by deterministic engine
          </Badge>
        }
      />

      {metrics.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {metrics.map((m) => (
            <MetricCard key={m.label} {...m} />
          ))}
        </div>
      )}

      {children && <div className="mt-6">{children}</div>}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{previewTitle}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {capabilities.map((c) => (
              <div
                key={c.title}
                className="rounded-lg border border-surface-border bg-surface-raised/50 p-3"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald" />
                  <p className="text-sm font-medium text-ink-primary">{c.title}</p>
                </div>
                <p className="mt-1 pl-6 text-xs text-ink-secondary">{c.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Implementation status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-ink-secondary">
            <div className="flex items-center justify-between">
              <span>Data model</span>
              <Badge variant="emerald">Ready</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Calculation engine</span>
              <Badge variant="emerald">Ready</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Risk scoring</span>
              <Badge variant="emerald">Ready</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Interactive workflows</span>
              <Badge variant="amber">Part 2</Badge>
            </div>
            <p className="pt-1 text-xs text-ink-muted">
              This module is wired to the shared data and calculation layer. Interactive workflows
              land in the next build.
            </p>
          </CardContent>
        </Card>
      </div>

      {disclaimer && <DisclaimerBox className="mt-6">{disclaimer}</DisclaimerBox>}
    </AppShell>
  );
}
