import { ShieldAlert } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { FraudRiskQueue } from "@/components/dashboard/FraudRiskQueue";
import { getDemoDataset } from "@/lib/data/demoData";
import { buildFraudQueue, computePortfolioMetrics } from "@/lib/finance/portfolio";
import { formatCompactCurrency, formatNumber } from "@/lib/utils/formatters";

export default function FraudMonitorPage() {
  const data = getDemoDataset();
  const m = computePortfolioMetrics(data);
  const queue = buildFraudQueue(data, 10);
  const critical = data.returnRequests.filter((r) => r.fraudRiskScore >= 76).length;
  const high = data.returnRequests.filter((r) => r.fraudRiskScore >= 56 && r.fraudRiskScore < 76).length;

  return (
    <ModuleShell
      title="Refund Fraud Monitor"
      description="Surface possible refund-abuse indicators across returns. Risk indicators only — never a final fraud determination."
      icon={ShieldAlert}
      metrics={[
        { label: "Est. fraud exposure", value: formatCompactCurrency(m.fraudExposure), accent: "danger" },
        { label: "Critical-risk returns", value: formatNumber(critical), accent: "danger" },
        { label: "High-risk returns", value: formatNumber(high), accent: "amber" },
        { label: "Customers flagged", value: formatNumber(m.customersFlagged), accent: "amber" },
      ]}
      capabilities={[
        { title: "Abuse pattern signals", description: "Empty-box, not-received, wardrobing, serial returns, and delivery-proof mismatch." },
        { title: "Composite scoring", description: "Weighted, explainable 0–100 fraud-risk score per return." },
        { title: "Review posture", description: "Recommends hold-for-inspection or manual review before refund." },
        { title: "Careful language", description: "Everything framed as possible indicators, not accusations." },
      ]}
      disclaimer="These are risk indicators, not fraud determinations. Human review is required before any action."
    >
      <FraudRiskQueue items={queue} />
    </ModuleShell>
  );
}
