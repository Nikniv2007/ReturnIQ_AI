"use client";

import * as React from "react";
import { PackageSearch, Percent, RotateCcw, Gauge, Wallet } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { ProductReturnHeatmap } from "@/components/charts/ProductReturnHeatmap";
import { ProductInsightPanel, type ProductInsightCluster } from "@/components/operations/ProductInsightPanel";
import { AIRecommendationPanel } from "@/components/ai/AIRecommendationPanel";
import { EmptyState } from "@/components/ui/states";
import { useDataset } from "@/lib/data/store";
import { buildProductLossRanking, buildReturnHeatmap } from "@/lib/finance/portfolio";
import { scoreProductPageIssue } from "@/lib/finance/riskScoring";
import { safeDivide } from "@/lib/utils/validators";
import { formatCurrency, formatPercent, humanize } from "@/lib/utils/formatters";

/** Fix + FAQ playbook keyed by return-reason cluster. */
const REASON_PLAYBOOK: Record<string, { edit: string; faq: string }> = {
  sizing: {
    edit: "Add model measurements, a size comparison chart, and a note if it runs small.",
    faq: "How does the sizing run — should I size up or down?",
  },
  color: {
    edit: "Refresh primary imagery to match true color under neutral lighting.",
    faq: "Is the color true to the photos on my screen?",
  },
  not_as_described: {
    edit: "Rewrite the description to match the delivered product; add materials and dimensions.",
    faq: "What exact materials, finish, and dimensions should I expect?",
  },
  quality: {
    edit: "Add close-up detail shots and set accurate quality and durability expectations.",
    faq: "What is the build quality and expected durability?",
  },
  damage: {
    edit: "Add durability details and reinforce protective-packaging notes.",
    faq: "How is the item packaged to prevent transit damage?",
  },
  compatibility: {
    edit: "Add a compatibility and dimensions table listing supported models.",
    faq: "Which models, sizes, or systems is this compatible with?",
  },
  changed_mind: {
    edit: "Set clearer expectations up front with richer imagery and specs to reduce impulse returns.",
    faq: "What exactly is included in the box?",
  },
  defective: {
    edit: "Add functional detail shots and a quick-start guide to reduce false-defect returns.",
    faq: "How do I set up and test the product on arrival?",
  },
};

export default function ProductInsightsPage() {
  const { data } = useDataset();

  const ranking = React.useMemo(() => buildProductLossRanking(data), [data]);
  const heatmap = React.useMemo(() => buildReturnHeatmap(data, 8), [data]);

  // Default to the worst-loss SKU.
  const [selectedId, setSelectedId] = React.useState<string>(
    () => ranking[0]?.productId ?? data.products[0]?.id ?? "",
  );

  const product =
    data.products.find((p) => p.id === selectedId) ??
    data.products.find((p) => p.id === ranking[0]?.productId) ??
    data.products[0];

  const view = React.useMemo(() => {
    if (!product) return null;

    // Cluster this product's returns by reason category.
    const productReturns = data.returnRequests.filter((r) => r.productId === product.id);
    const totalReturns = productReturns.length;
    const byCategory = new Map<string, number>();
    for (const r of productReturns) {
      byCategory.set(r.reasonCategory, (byCategory.get(r.reasonCategory) ?? 0) + 1);
    }
    const clusters: ProductInsightCluster[] = [...byCategory.entries()]
      .map(([category, count]) => ({ category, count, share: safeDivide(count, totalReturns) }))
      .sort((a, b) => b.count - a.count);
    const dominantShare = clusters[0]?.share ?? 0;

    // Review signals for this product.
    const reviews = data.reviews.filter((rv) => rv.productId === product.id);
    const reviewCount = reviews.length;
    const negRate = safeDivide(reviews.filter((rv) => rv.sentiment === "negative").length, reviewCount);
    const sizingRate = safeDivide(reviews.filter((rv) => rv.mentionsSizing).length, reviewCount);
    const colorRate = safeDivide(reviews.filter((rv) => rv.mentionsColor).length, reviewCount);
    const descRate = safeDivide(
      reviews.filter((rv) => rv.mentionsDescriptionMismatch).length,
      reviewCount,
    );
    const qualityRate = safeDivide(reviews.filter((rv) => rv.mentionsQuality).length, reviewCount);

    const issue = scoreProductPageIssue({
      returnReasonClusterFrequency: dominantShare,
      reviewSentimentNegativeRate: negRate,
      sizingComplaintRate: sizingRate,
      colorMismatchRate: colorRate,
      descriptionMismatchRate: descRate,
      qualityComplaintRate: qualityRate,
      imageAccuracyScore: product.imageAccuracyScore,
      missingDimensions: product.descriptionQualityScore < 60,
      missingCompatibility: (byCategory.get("compatibility") ?? 0) > 0,
      weakSizeGuide: !product.sizeGuideAvailable,
    });

    // Suggested edits + FAQs from the dominant clusters, plus page-quality gaps.
    const suggestedEdits: string[] = [];
    const suggestedFaqs: string[] = [];
    for (const c of clusters.filter((x) => x.count > 0).slice(0, 3)) {
      const play = REASON_PLAYBOOK[c.category];
      if (play) {
        if (!suggestedEdits.includes(play.edit)) suggestedEdits.push(play.edit);
        if (!suggestedFaqs.includes(play.faq)) suggestedFaqs.push(play.faq);
      }
    }
    if (!product.sizeGuideAvailable) {
      suggestedEdits.push("Publish a detailed size guide with garment or product measurements.");
    }
    if (product.imageAccuracyScore < 65) {
      suggestedEdits.push("Recapture primary images to reflect true color and fit.");
    }
    if (suggestedEdits.length === 0) {
      suggestedEdits.push("Add richer imagery and more detailed specifications.");
    }
    if (suggestedFaqs.length === 0) {
      suggestedFaqs.push("What should I know before buying to avoid a return?");
    }

    // Estimated avoidable loss = share of this SKU's return loss the page fixes could recover.
    const lossRow = ranking.find((l) => l.productId === product.id);
    const estimatedLoss = Math.max(0, lossRow?.estimatedLoss ?? 0);
    const estAvoidable = Math.round(estimatedLoss * (issue.score / 100));

    const topCat = clusters[0];
    const headline = topCat
      ? `${Math.round(topCat.share * 100)}% of ${product.name} returns cite ${humanize(
          topCat.category,
        ).toLowerCase()}. ${suggestedEdits[0]}`
      : `${product.name} has minimal returns; the product page is performing well.`;

    return {
      clusters,
      totalReturns,
      issue,
      suggestedEdits,
      suggestedFaqs,
      estAvoidable,
      headline,
    };
  }, [product, data.returnRequests, data.reviews, ranking]);

  if (!product || !view) {
    return (
      <AppShell>
        <PageHeader
          title="Product Page Fixer & Insights"
          description="Find the product-page issues driving avoidable returns."
          icon={PackageSearch}
        />
        <div className="mt-6">
          <EmptyState title="No products available" message="Import a catalog to analyze product-page issues." />
        </div>
      </AppShell>
    );
  }

  const productOptions = data.products.map((p) => ({
    value: p.id,
    label: `${p.name} · ${p.category}`,
  }));

  return (
    <AppShell>
      <PageHeader
        title="Product Page Fixer & Insights"
        description="Cluster return reasons per SKU, score product-page issues, and generate the fixes most likely to cut avoidable returns."
        icon={PackageSearch}
        actions={
          <div className="w-72">
            <Select
              options={productOptions}
              value={product.id}
              onChange={(e) => setSelectedId(e.target.value)}
              aria-label="Select product"
            />
          </div>
        }
      />

      {/* Metric cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Return rate"
          value={formatPercent(product.historicalReturnRate)}
          icon={Percent}
          accent="amber"
          sublabel={`Target ${formatPercent(product.targetReturnRate)}`}
        />
        <MetricCard
          label="Returns analyzed"
          value={String(view.totalReturns)}
          icon={RotateCcw}
          accent="electric"
        />
        <MetricCard
          label="Page-quality score"
          value={`${Math.round(product.productPageQualityScore)}/100`}
          icon={Gauge}
          accent={product.productPageQualityScore < 62 ? "danger" : "emerald"}
        />
        <MetricCard
          label="Est. avoidable loss"
          value={formatCurrency(view.estAvoidable)}
          icon={Wallet}
          accent="danger"
          sublabel="Recoverable via page fixes"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* Left: heatmap + cluster panel */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Product return heatmap</CardTitle>
              <CardDescription>Return frequency by reason across the highest-return SKUs.</CardDescription>
            </CardHeader>
            <CardContent>
              <ProductReturnHeatmap rows={heatmap} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Return-reason clusters — {product.name}</CardTitle>
              <CardDescription>Where this SKU&apos;s returns concentrate.</CardDescription>
            </CardHeader>
            <CardContent>
              {view.clusters.filter((c) => c.count > 0).length === 0 ? (
                <EmptyState title="No returns yet" message="This product has no recorded returns." />
              ) : (
                <div className="space-y-2">
                  {view.clusters
                    .filter((c) => c.count > 0)
                    .map((c) => (
                      <div key={c.category} className="flex items-center gap-3">
                        <span className="w-36 shrink-0 truncate text-xs text-ink-secondary">
                          {humanize(c.category)}
                        </span>
                        <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
                          <div
                            className="h-full rounded-full bg-electric"
                            style={{ width: `${Math.round(c.share * 100)}%` }}
                          />
                        </div>
                        <span className="tabular w-24 shrink-0 text-right text-xs text-ink-primary">
                          {c.count} · {formatPercent(c.share)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: insight panel + AI recommendation */}
        <div className="space-y-4">
          <ProductInsightPanel
            product={product}
            clusters={view.clusters}
            issue={view.issue}
            suggestedEdits={view.suggestedEdits}
            suggestedFaqs={view.suggestedFaqs}
          />
          <AIRecommendationPanel
            rec={{
              title: "Product-page fix plan",
              riskLevel: view.issue.riskLevel,
              confidence: 0.68,
              summary: view.headline,
              findings: [
                ...view.clusters
                  .filter((c) => c.count > 0)
                  .slice(0, 3)
                  .map((c) => `${humanize(c.category)}: ${c.count} returns (${formatPercent(c.share)})`),
                `Image accuracy ${Math.round(product.imageAccuracyScore)}/100`,
                `Description quality ${Math.round(product.descriptionQualityScore)}/100`,
              ],
              actions: view.suggestedEdits,
              assumptions: [
                "Avoidable-return estimate assumes page fixes address the dominant return-reason cluster.",
                "Signals blend return-reason clusters with review-mention rates.",
              ],
              disclaimer:
                "Estimates of avoidable-return potential. Validate with A/B tests before large catalog changes.",
            }}
          />
        </div>
      </div>
    </AppShell>
  );
}
