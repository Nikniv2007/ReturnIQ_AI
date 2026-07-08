"use client";

import * as React from "react";
import { PackageSearch, PencilLine, HelpCircle, AlertTriangle } from "lucide-react";
import type { Product, RiskScoreResult } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RiskMeter } from "@/components/dashboard/RiskMeter";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { humanize, formatPercent } from "@/lib/utils/formatters";

export interface ProductInsightCluster {
  category: string;
  count: number;
  share: number; // fraction 0..1
}

export interface ProductInsightPanelProps {
  product: Product;
  clusters: ProductInsightCluster[];
  issue: RiskScoreResult;
  suggestedEdits: string[];
  suggestedFaqs: string[];
}

/** Warning labels derived from the product's own page-quality signals. */
function deriveWarnings(product: Product): string[] {
  const warnings: string[] = [];
  if (product.descriptionQualityScore < 65) {
    warnings.push("Description gap — details are thin or unclear versus the delivered product.");
  }
  if (product.imageAccuracyScore < 65) {
    warnings.push("Image mismatch — photos may not reflect true color, texture, or fit.");
  }
  if (!product.sizeGuideAvailable) {
    warnings.push("No size guide published for a fit-sensitive product.");
  }
  if (product.productPageQualityScore < 62) {
    warnings.push("Overall page quality is below target.");
  }
  return warnings;
}

export function ProductInsightPanel({
  product,
  clusters,
  issue,
  suggestedEdits,
  suggestedFaqs,
}: ProductInsightPanelProps) {
  const warnings = deriveWarnings(product);
  const topClusters = clusters.filter((c) => c.count > 0).slice(0, 6);

  return (
    <Card raised>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-electric/15 ring-1 ring-electric/30">
              <PackageSearch className="h-4 w-4 text-electric" />
            </div>
            <div>
              <CardTitle>{product.name}</CardTitle>
              <CardDescription>
                {product.category} · SKU {product.sku}
              </CardDescription>
            </div>
          </div>
          <RiskBadge level={issue.riskLevel} score={issue.score} showScore />
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Page-issue score */}
        <div>
          <RiskMeter score={issue.score} label="Product-page issue score" />
          <p className="mt-2 text-sm text-ink-secondary">{issue.explanation}</p>
          <p className="mt-1 text-sm font-medium text-ink-primary">{issue.recommendedAction}</p>
        </div>

        {/* Return-reason clusters */}
        {topClusters.length > 0 && (
          <div>
            <p className="stat-label mb-2">Return-reason clusters</p>
            <div className="space-y-1.5">
              {topClusters.map((c) => (
                <div key={c.category} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 truncate text-xs text-ink-secondary">
                    {humanize(c.category)}
                  </span>
                  <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className="h-full rounded-full bg-electric"
                      style={{ width: `${Math.round(c.share * 100)}%` }}
                    />
                  </div>
                  <span className="tabular w-12 shrink-0 text-right text-xs font-semibold text-ink-primary">
                    {formatPercent(c.share)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Warnings */}
        {warnings.length > 0 && (
          <div>
            <p className="stat-label mb-2 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber" />
              Warning labels
            </p>
            <ul className="space-y-1.5">
              {warnings.map((w) => (
                <li
                  key={w}
                  className="flex gap-2 rounded-lg border border-amber/25 bg-amber/5 px-3 py-1.5 text-xs text-ink-secondary"
                >
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
                  {w}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Suggested edits */}
        {suggestedEdits.length > 0 && (
          <div>
            <p className="stat-label mb-2 flex items-center gap-1.5">
              <PencilLine className="h-3.5 w-3.5 text-electric" />
              Suggested product-page edits
            </p>
            <ul className="space-y-1.5">
              {suggestedEdits.map((e) => (
                <li key={e} className="flex gap-2 text-sm text-ink-secondary">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-electric" />
                  {e}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Suggested FAQs */}
        {suggestedFaqs.length > 0 && (
          <div>
            <p className="stat-label mb-2 flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5 text-violet" />
              Suggested FAQs
            </p>
            <ul className="space-y-1.5">
              {suggestedFaqs.map((q) => (
                <li key={q} className="flex gap-2 text-sm text-ink-secondary">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet" />
                  {q}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
