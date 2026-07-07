import Link from "next/link";
import {
  Boxes,
  ArrowRight,
  TrendingDown,
  ShieldAlert,
  Banknote,
  ScanBarcode,
  PackageSearch,
  SlidersHorizontal,
  Users,
  Gavel,
  Warehouse,
  FileBarChart,
  Check,
  LineChart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { computePortfolioMetrics } from "@/lib/finance/portfolio";
import { getDemoDataset } from "@/lib/data/demoData";
import { formatCompactCurrency, formatPercent } from "@/lib/utils/formatters";

const problems = [
  "Sales revenue is misleading if returns are ignored.",
  "Free returns can destroy profit in high-risk categories.",
  "Some customers may abuse refund policies.",
  "Warehouse teams need better return-routing decisions.",
  "Returned products lose value if handled too slowly.",
  "Product-page issues create avoidable returns.",
  "Refund workflows treat loyal customers and risky accounts the same.",
  "Many businesses don't know their true retained revenue.",
];

const features = [
  { icon: TrendingDown, title: "Return Risk Predictor", desc: "Predict which orders are most likely to be returned before they ship." },
  { icon: ShieldAlert, title: "Refund Fraud Monitor", desc: "Surface possible refund-abuse indicators — never a final determination." },
  { icon: Banknote, title: "Instant Refund Decision Engine", desc: "Route each refund: instant, after scan, after inspection, or manual review." },
  { icon: ScanBarcode, title: "Returned Inventory Routing AI", desc: "Restock, open-box, refurbish, liquidate, donate, recycle, or dispose." },
  { icon: PackageSearch, title: "Product Page Fixer", desc: "Find the page issues driving avoidable sizing and description returns." },
  { icon: SlidersHorizontal, title: "Return Policy Simulator", desc: "Model the profit impact of policy changes by category." },
  { icon: Users, title: "Customer Profitability Engine", desc: "See true return-adjusted contribution per customer." },
  { icon: Gavel, title: "Chargeback Defense Builder", desc: "Estimate win probability and assemble representment evidence." },
  { icon: Warehouse, title: "Warehouse Reverse-Logistics Queue", desc: "Inspect, grade, and dispose returned inventory within SLA." },
  { icon: FileBarChart, title: "Weekly CFO Return Loss Report", desc: "Board-ready return economics and net retained revenue." },
];

export default function LandingPage() {
  const data = getDemoDataset();
  const m = computePortfolioMetrics(data);

  const stats = [
    { label: "Gross sales analyzed", value: formatCompactCurrency(m.totalSales) },
    { label: "Net retained revenue", value: formatCompactCurrency(m.netRetainedRevenue) },
    { label: "Return rate", value: formatPercent(m.returnRate) },
    { label: "Fraud exposure flagged", value: formatCompactCurrency(m.fraudExposure) },
  ];

  return (
    <div className="min-h-screen bg-surface-base">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-surface-border bg-surface-base/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-electric/15 ring-1 ring-electric/30">
              <Boxes className="h-4.5 w-4.5 text-electric" />
            </div>
            <span className="text-sm font-semibold text-ink-primary">ReturnIQ AI</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/reports">
              <Button variant="ghost" size="sm">
                Sample CFO Report
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="sm">
                Open Command Center <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-surface-border">
        <div className="pointer-events-none absolute inset-0 bg-grid-faint [background-size:40px_40px] opacity-40" />
        <div className="relative mx-auto max-w-6xl px-6 py-20 text-center">
          <Badge variant="violet" className="mb-5">
            <LineChart className="h-3 w-3" /> Deterministic engine · AI explains, math decides
          </Badge>
          <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight text-ink-primary sm:text-6xl">
            ReturnIQ AI
          </h1>
          <p className="mx-auto mt-3 max-w-3xl text-lg font-medium text-electric sm:text-xl">
            The AI Reverse-Logistics &amp; Return Fraud Profit Engine
          </p>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary">
            ReturnIQ AI helps e-commerce and retail businesses predict returns, detect refund abuse
            indicators, route returned inventory, analyze return-adjusted margins, simulate return
            policies, and protect profit after the sale.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/dashboard">
              <Button size="lg">
                Open Return Command Center <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="secondary">
                Run Demo Store
              </Button>
            </Link>
            <Link href="/reports">
              <Button size="lg" variant="outline">
                View Sample CFO Report
              </Button>
            </Link>
          </div>

          {/* Live demo stats */}
          <div className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="card p-4 text-left">
                <p className="tabular text-2xl font-semibold text-ink-primary">{s.value}</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-ink-muted">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
            Revenue lies. Retained revenue tells the truth.
          </h2>
          <p className="mt-3 text-ink-secondary">
            Returns, refunds, fraud, and reverse-logistics quietly erode margin after the sale. Most
            teams never see the real number.
          </p>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {problems.map((p) => (
            <div
              key={p}
              className="flex items-start gap-3 rounded-lg border border-surface-border bg-surface-card p-4"
            >
              <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-danger/10">
                <TrendingDown className="h-3 w-3 text-danger" />
              </div>
              <p className="text-sm text-ink-secondary">{p}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-surface-border bg-surface-raised/40">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
              One operating system for profit after the sale
            </h2>
            <p className="mt-3 text-ink-secondary">
              Ten modules on a shared deterministic data and calculation layer.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="card group p-5 transition-colors hover:border-electric/30"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-electric/10 ring-1 ring-electric/20 transition-colors group-hover:bg-electric/15">
                    <Icon className="h-4.5 w-4.5 text-electric" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-ink-primary">{f.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Principle */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="card-raised flex flex-col items-start gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <h3 className="text-lg font-semibold text-ink-primary">
              Deterministic math decides. AI explains.
            </h3>
            <p className="mt-2 text-sm text-ink-secondary">
              Every financial figure and risk score is computed by a deterministic engine. AI only
              summarizes, classifies, and drafts recommendations for a human to review — never the
              source of financial math or final fraud decisions.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Risk indicator, not accusation", "Estimated & likely", "Manual review recommended", "Not a final determination"].map(
                (chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1 rounded-full border border-surface-border bg-surface-hover px-2.5 py-1 text-[11px] text-ink-secondary"
                  >
                    <Check className="h-3 w-3 text-emerald" /> {chip}
                  </span>
                ),
              )}
            </div>
          </div>
          <Link href="/dashboard" className="shrink-0">
            <Button size="lg">
              Explore the demo <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-surface-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-electric/15 ring-1 ring-electric/30">
              <Boxes className="h-4 w-4 text-electric" />
            </div>
            <span className="text-sm font-semibold text-ink-primary">ReturnIQ AI</span>
          </div>
          <p className="mt-4 max-w-4xl text-xs leading-relaxed text-ink-muted">
            ReturnIQ AI provides informational business analysis only. It does not make final fraud
            determinations, legal decisions, financial advice, or customer eligibility decisions.
            Businesses must review recommendations using their own policies, legal requirements,
            payment processor rules, and professional judgment.
          </p>
          <p className="mt-6 text-[11px] text-ink-faint">
            © {new Date().getFullYear()} ReturnIQ AI · Demo build · Deterministic local data
          </p>
        </div>
      </footer>
    </div>
  );
}
