# ReturnIQ AI — The AI Reverse-Logistics & Return Fraud Profit Engine

> ReturnIQ AI is an AI-powered reverse-logistics and retail finance platform that predicts return risk, detects refund abuse signals, calculates return-adjusted margins, routes returned inventory, simulates refund policies, and helps e-commerce businesses protect profit after the sale.

ReturnIQ AI is a full Next.js + TypeScript application that treats the *return* — not the sale — as the moment where retail profit is won or lost. It combines a deterministic financial engine with a carefully-scoped AI explanation layer to give operators a CFO-grade view of what returns actually cost, which refunds carry abuse risk, and how to recover the most value from returned inventory.

---

## 1. Problem Statement

Most e-commerce dashboards celebrate **gross sales**. But gross sales are a vanity number the moment a return window opens. Every return silently erodes post-sale profit through refunds, reverse shipping, restocking labor, condition-driven markdowns, fraud/abuse losses, and warehouse drag.

By the time returns settle, the "revenue" a store reported was never real. Retailers routinely discover that a category with strong gross margin is barely break-even — or negative — once returns and refund abuse are subtracted. ReturnIQ AI exists to make that erosion visible, measurable, and defensible **before** it destroys the quarter.

## 2. Why This Matters

- **Free returns are not free.** "Free returns" is a conversion lever whose cost lands entirely on the retailer: outbound shipping, inbound shipping, inspection labor, and resale markdown on opened goods.
- **Refund abuse is real and growing.** Wardrobing (buy, use, return), empty-box claims, item-not-received fraud on delivered orders, serial returning, and chargeback cycling drain margin and are hard to catch manually.
- **Reverse logistics is a margin sink.** A returned item is rarely worth its original price. Choosing restock vs. open-box vs. refurbish vs. liquidate vs. donate vs. recycle is a real financial decision with a real recovery number attached.
- **Many returns are avoidable.** A large share of returns trace back to weak product pages — bad sizing guidance, inaccurate imagery, thin descriptions. Fixing the page is often cheaper than eating the return.

## 3. Product Overview

ReturnIQ AI feels like **Shopify Analytics + Fraud Detection + a Warehouse Command Center + a CFO Margin Dashboard + an AI Retail Ops Analyst** in one product.

Its core architectural principle is strict and non-negotiable:

> **Deterministic math owns all financial and fraud decisions. AI only explains, classifies, summarizes, and recommends.**

Every currency figure, margin, risk score, routing decision, and policy projection is produced by pure, typed, unit-tested functions in `lib/finance/`. The AI layer never computes a number the business depends on — it is handed the engine's authoritative output as **ground truth** and asked only to frame it in careful, review-oriented language for a human operator.

## 4. Key Features

Fifteen modules, each backed by the deterministic engine and an optional AI explanation:

| Module | Route | What it does |
| --- | --- | --- |
| **Command Center Dashboard** | `/dashboard` | Portfolio KPIs, revenue waterfall (gross → net retained), category profitability, return heatmap, fraud & recovery queues, AI executive briefing |
| **Return Risk Predictor** | `/return-risk` | Per-order/product return-likelihood score with explainable drivers |
| **Fraud Monitor** | `/fraud-monitor` | Refund-abuse risk queue ranked by composite signals |
| **Refund Decision Engine** | `/refund-decisioning` | Recommends instant refund / after carrier scan / after inspection / manual review |
| **Inventory Routing** | `/inventory-routing` | Best-recovery disposition for returned items across all feasible routes |
| **Product Page Fixer / Insights** | `/product-insights` | Identifies page-quality issues driving avoidable returns |
| **Policy Simulator** | `/policy-simulator` | What-if profit modeling of candidate return policies vs. baseline |
| **Customer Profitability** | `/customer-profitability` | True return-adjusted contribution and champion/growth/watch/drain matrix |
| **Chargeback Defense** | `/chargeback-defense` | Dispute exposure and representment posture from evidence strength |
| **Warehouse Queue** | `/warehouse-queue` | Aging returns and recovery-at-risk from processing delay |
| **Reports** | `/reports` | 10 generated report types (see below) |
| **Automation Center** | `/automation` | 12 one-click deterministic automations (see below) |
| **Data Room** | `/data-room` | CSV import, validation, data-quality audit, template download, export |
| **Settings** | `/settings` | Company thresholds, margins, return windows, risk tolerance |

**10 report types** (`lib/reports/generate.ts`): Weekly Return Loss CFO Report, Return-Adjusted Margin Report, Fraud & Abuse Risk Report, Product Page Fix Report, Inventory Recovery Report, Refund Policy Simulation Report, Customer Profitability Report, Chargeback Defense Packet, Warehouse Queue Report, Executive Reverse-Logistics Brief.

**12 automations** (`lib/automation/runners.ts`): Generate Weekly Return Loss Report, Scan High-Risk Refund Requests, Find Products Above Return Threshold, Create Product Page Fix Plan, Route Warehouse Returns, Detect Serial Returners, Build Chargeback Evidence Packet, Simulate Return Policy Change, Draft Customer Refund Replies, Create CFO Margin Brief, Identify Open-Box Recovery Opportunities, Find Refunds Waiting Too Long.

## 5. Screenshots

Screenshots live in `docs/screenshots/`. Drop images there and they will render below.

| View | Preview |
| --- | --- |
| Command Center Dashboard | `![Dashboard](docs/screenshots/dashboard.png)` |
| Fraud Monitor | `![Fraud Monitor](docs/screenshots/fraud-monitor.png)` |
| Inventory Routing | `![Inventory Routing](docs/screenshots/inventory-routing.png)` |
| Policy Simulator | `![Policy Simulator](docs/screenshots/policy-simulator.png)` |
| Data Room (CSV import) | `![Data Room](docs/screenshots/data-room.png)` |

> _Placeholders — no screenshots are bundled with the repository. Replace the paths above once you capture the running app._

## 6. Tech Stack

- **Framework:** Next.js 14 (App Router) with React 18 server + client components
- **Language:** TypeScript (strict)
- **Styling:** Tailwind CSS with shadcn-style component primitives (`class-variance-authority`, `clsx`, `tailwind-merge`)
- **Charts:** Recharts
- **Icons:** lucide-react
- **Validation:** Zod (AI I/O contracts and request envelopes)
- **Testing:** Vitest (unit) + a standalone eval harness run via `tsx`
- **Persistence:** browser localStorage in demo mode; **Supabase-ready** structure for a real backend
- **Runs with no API keys** — the deterministic mock AI provider makes every feature fully functional offline

## 7. AI Architecture

The AI layer is deliberately small, structured, and safe.

**Provider abstraction** — `lib/ai/provider.ts` resolves the active provider (`anthropic` | `openai` | `mock`) from environment at **call time**. If the configured provider has no key, or if a live call throws or returns malformed output, the provider transparently falls back to the deterministic mock. It never crashes the request.

```
resolveProvider() → anthropic (if AI_PROVIDER=anthropic + ANTHROPIC_API_KEY)
                  → openai    (if AI_PROVIDER=openai    + OPENAI_API_KEY)
                  → mock      (default, and on any live failure)
```

**Structured JSON, always validated** — every AI output is parsed against a Zod schema in `lib/ai/schemas.ts` before the app trusts it:

- `aiRecommendationSchema` — the standard envelope: `recommendationType`, `riskLevel`, `confidence` (0–1), `executiveSummary`, `keyFindings[]`, `recommendedActions[]`, `assumptions[]`, `disclaimer`
- `briefingSchema` — the dashboard executive briefing: `headline`, `findings[]` (title, detail, severity, metric), `disclaimer`

Conceptually these cover the **RiskRecommendation, FraudReview, InventoryRouting, ProductInsight, PolicyRecommendation, and ExecutiveBrief** outputs — all constrained to the same validated shapes so a bad model response can never leak into the UI.

**Deterministic mock provider** — `lib/ai/mockProvider.ts` derives schema-valid, context-aware recommendations from the engine's own numbers. When it is used (the default), the UI surfaces:

> _"AI provider unavailable. Showing deterministic demo recommendation."_

**Prompts as guardrails** — `lib/ai/prompts.ts` passes the deterministic calculations as **authoritative ground truth** and forbids the model from recomputing them. The system prompt's hard rules:

- Do **not** compute financial figures — reuse the numbers provided, never invent them
- Do **not** make final fraud determinations or eligibility decisions — use "risk indicator", "possible abuse pattern", "manual review recommended", "estimated", "likely"
- Explain / classify / summarize / draft for a **human operator** to review
- Always include a disclaimer that this is informational analysis, not a final determination
- No chain-of-thought and no legal / financial / tax advice — output must be valid JSON only

**15 AI actions** map user intents to deterministic-context + explanation calls:

1. Return Command Briefing
2. Return Risk Explanation
3. Fraud Pattern Summary
4. Refund Decision Narrative
5. Inventory Routing Explanation
6. Product Page Fix
7. Policy Simulation Explanation
8. Customer Profitability Summary
9. Chargeback Evidence Packet
10. Warehouse Queue Summary
11. Weekly CFO Return Report
12. Customer Refund Reply Draft
13. Internal Support Note
14. Product Listing Rewrite
15. Executive Report Summary

Language throughout is careful by design — **risk indicator**, **possible abuse pattern**, **manual review recommended** — never accusation. And because the mock fallback is always available, the AI layer **never crashes the app**.

## 8. Demo Mode

ReturnIQ AI ships ready to run with zero configuration:

- **Deterministic seeded dataset** (`lib/data/demoData.ts`) — identical on server and client, so there is no hydration mismatch
- **Local persistence** — imports, edits, and settings persist to `localStorage` (`lib/data/store.tsx`)
- **CSV import** — bring your own data through the Data Room
- **Data export** — download the working dataset
- **Reset** — one click restores the pristine demo dataset
- **Fully offline** — no keys, no network, no backend required

## 9. Installation

```bash
git clone <repo-url>
cd returniq-ai
npm install
npm run dev
```

Open http://localhost:3000.

**Testing:**

```bash
npm run test     # Vitest unit tests for the deterministic engine
npm run evals    # curated engine + AI-contract eval suite (tsx)
```

**Environment (optional):**

```bash
cp .env.example .env.local
```

The app works **without any keys** using the deterministic mock AI. To enable live AI, set `AI_PROVIDER` and add `ANTHROPIC_API_KEY` or `OPENAI_API_KEY`. Supabase variables are optional (demo mode persists to localStorage). **All demo data is fictional.**

## 10. Environment Variables

No keys are hardcoded anywhere — everything is read from the environment, and the app **never crashes if a variable is missing** (it falls back to mock/demo behavior).

| Variable | Purpose | Required |
| --- | --- | --- |
| `AI_PROVIDER` | Selects the AI provider: `mock` \| `anthropic` \| `openai` | No (default `mock`) |
| `ANTHROPIC_API_KEY` | Enables live Claude calls when `AI_PROVIDER=anthropic` | No |
| `ANTHROPIC_MODEL` | Claude model id (e.g. `claude-opus-4-8`) | No |
| `OPENAI_API_KEY` | Enables live OpenAI calls when `AI_PROVIDER=openai` | No |
| `OPENAI_MODEL` | OpenAI model id (e.g. `gpt-4o`) | No |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (when wiring a backend) | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key (client) | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key — **server only**, never exposed to the client | No |
| `NEXT_PUBLIC_APP_MODE` | `demo` \| `live` runtime mode | No (default `demo`) |

> If no AI key is present, the app uses the deterministic mock provider and displays "AI provider unavailable. Showing deterministic demo recommendation."

## 11. Data Model Overview

The domain model in `lib/types/index.ts` is the single source of truth for demo data, the calculation engine, risk scoring, and every UI component.

| Entity | Role |
| --- | --- |
| `Company` | Store-level defaults: return window, target margin, shipping/restocking costs, fraud tolerance, instant-refund threshold, warehouse SLA |
| `Product` | SKU economics: cost, price, gross margin, historical/target return rate, resale & liquidation recovery %, page/image/description quality scores |
| `Order` / `OrderLine` | Order-level and line-level revenue, cost, discount, channel, delivery proof |
| `Customer` | Lifetime history: orders, revenue, returns, refunds, chargebacks, tickets, return rate, CLV, risk & profitability scores |
| `ReturnRequest` | The return lifecycle: reason, refund amount, window status, fraud/return risk scores, recommended decision |
| `ReturnInspection` | Warehouse grading: condition, packaging, functionality, cosmetic damage, recommended routing, recovery value |
| `InventoryRecovery` | Disposition outcome: route, expected/actual recovery, processing cost, time-to-recovery, status |
| `Chargeback` | Dispute: reason code, amount, evidence strength, delivery proof, representment recommendation |
| `ProductReview` | Ratings + issue flags (sizing, color, quality, damage, description mismatch) for page-issue clustering |
| `SupportTicket` | Support contacts linked to customers/orders/products with issue category and sentiment |
| `PolicyScenario` | A candidate return policy: window, free returns, exchange-first, restocking fee, exclusions, expected impacts |

Relationships are deterministic and referential (orders → lines → products, returns → orders/customers/products, inspections/recoveries → returns), which lets the engine roll the whole `ReturnIQDataset` up into portfolio metrics without ambiguity.

## 12. Financial Calculation Methodology

All formulas live in `lib/finance/calculations.ts`. Every function is pure, typed, guards against divide-by-zero, and returns a labeled `CalcResult`. Margins and rates are fractions in `[0,1]`; currency is absolute.

```
grossMargin              = (sellingPrice − costOfGoods) / sellingPrice

expectedReturnCost       = returnProbability
                           × (expectedRefund + returnShipping + restocking − expectedRecovery)

returnAdjustedMargin     = (grossProfit − expectedReturnCost) / sellingPrice

netRetainedRevenue       = grossSales − refunds − returnShipping − restocking
                           − fraudLosses + recoveredResaleValue
```

Reverse-logistics recovery routes:

```
openBoxRecovery      = originalSalePrice × (1 − openBoxDiscountPercent) − handlingCost
refurbishRecovery    = originalSalePrice × (1 − resaleDiscountPercent) − refurbishCost − handlingCost
liquidationRecovery  = costOfGoods × liquidationValuePercent
expectedRecovery     = max(netRecovery across all feasible routes)
```

Customer and dispute economics:

```
customerContribution = totalRevenue − costOfGoods − refunds − returnShipping
                       − supportCosts − chargebackLosses

chargebackExposure   = amount × lossProbability (+ processorFee × lossProbability)
```

Additional roll-ups include return-adjusted revenue, fraud-adjusted margin, expected true margin (after both returns *and* fraud), product return loss, category return rate, and signed policy profit impact.

## 13. Risk Scoring Methodology

All scoring lives in `lib/finance/riskScoring.ts`. Every function returns a `RiskScoreResult` — `score`, `riskLevel`, `topDrivers[]`, `recommendedAction`, `explanation` — and scores are **additive and fully explainable** via their drivers.

**Risk bands (0–100):**

| Band | Range |
| --- | --- |
| Low | 0–30 |
| Medium | 31–55 |
| High | 56–75 |
| Critical | 76–100 |

Five scorers cover the workflow:

- **Return risk** — category & customer return history, product-page quality gap, size/fit complexity, discount depth, delivery delay, review sentiment, variant returns, first-time buyer, order value, seasonal timing, support history
- **Fraud / abuse risk** — serial returning, high-value refund, empty-box and not-received claims, wardrobing, near-deadline timing, refund-before-inspection, chargeback history, multi-account similarity, return-to-purchase ratio, repeat damage claims, delivery-proof mismatch
- **Refund decision** — combines fraud score, reason credibility, delivery proof, policy eligibility, chargeback and substitution risk, and order value, with **mitigating credits** for loyal high-CLV customers and high-resale products, mapping to instant refund / carrier scan / inspection / manual review
- **Inventory routing** — condition grade, packaging damage, missing accessories, functionality, demand forecast, resale value, refurbishment cost, time sensitivity
- **Product-page issue** — dominant return-reason cluster, negative review rate, sizing/color/description/quality complaints, image accuracy, missing dimensions/compatibility, weak size guide

> These are **risk indicators, not determinations.** The copy deliberately uses "possible", "likely", and "manual review recommended", and never labels a customer a confirmed fraudster.

## 14. CSV Import Format

The Data Room imports eight entity types (`lib/data/importers.ts`, `lib/data/templates.ts`). Each import validates required columns, maps rows to fully-typed entities with sensible defaults, and runs field-level plus referential data-quality checks. Downloadable templates match the importer columns 1:1.

| Entity | Required columns |
| --- | --- |
| **Products** | `sku`, `name`, `category`, `costOfGoods`, `sellingPrice` |
| **Orders** | `orderNumber`, `customerId`, `orderDate`, `grossRevenue` |
| **Returns** | `returnNumber`, `orderNumber`, `sku`, `requestDate`, `reason` |
| **Customers** | `customerId`, `name`, `email` |
| **Warehouse inspections** | `returnNumber`, `conditionGrade` |
| **Chargebacks** | `chargebackNumber`, `orderNumber`, `customerId`, `reasonCode`, `amount` |
| **Product reviews** | `sku`, `rating` |
| **Support tickets** | `customerId`, `ticketType` |

Validation surfaces per-row **errors** (missing required fields) and **warnings** (negative prices, missing categories, duplicate return IDs, returns referencing unknown orders, chargebacks with no evidence, etc.). A dataset-level `auditDataset` pass scores the loaded data for orphaned returns, refunds greater than order value, duplicate IDs, and more. Every entity has a **downloadable template** with a sample row.

## 15. AI Evaluation Methodology

`npm run evals` runs `evals/run-evals.ts`, a curated case suite that asserts the **deterministic engine classifies correctly** across return risk, fraud, inventory routing, policy simulation, and product-page issues. Cases assert, for example, that:

- High-risk returns route to **inspection / manual review**, and low-risk loyal customers qualify for **instant refund**
- The router picks the **best-recovery** route (not always restock) for each condition grade
- Policy levers move conversion and return-rate impacts in the expected direction and produce restocking-fee revenue where applicable

Alongside the engine assertions, the AI contract is verified structurally: outputs must **validate against the Zod schemas**, use **careful, non-accusatory language**, and include **disclaimers, confidence, and stated assumptions** — never a fraud accusation. The harness prints a per-suite **PASS/FAIL** breakdown and a final tally, exiting non-zero if any case fails.

## 16. Responsible AI and Safety

Every AI surface carries an explicit disclaimer, and five categories are enforced across the product:

- **Global:** _"Informational analysis only. Not a final fraud determination, legal decision, or financial advice. Review against your own policies, payment-processor rules, and professional judgment."_
- **Fraud:** outputs are **possible abuse-pattern indicators**, not determinations — manual review is recommended, never an automatic accusation.
- **Chargeback:** representment guidance is a **posture suggestion**, not legal advice.
- **Financial:** margins and projections are **estimates** for decision support, not accounting or tax figures.
- **Demo Data:** all seeded data is **fictional** and for demonstration only.

Operating rules baked into the prompts and scoring:

- Never **auto-accuse** a customer of fraud
- Never **auto-deny** a refund from AI output alone
- No legal, tax, or financial advice
- **Human review is required** for high-risk actions

> **Do not deny a customer solely based on AI output.**

## 17. Privacy Notes

- **No sensitive data is required** to run the app — the demo dataset is entirely fictional.
- In demo mode, all data stays **local** (browser `localStorage`); nothing leaves the machine.
- When live AI is enabled, **only the necessary deterministic context** is sent to the provider — never raw customer databases.
- **Before uploading real customer data**, review your own privacy obligations; treat imported CSVs as production data.
- **Supabase Row Level Security:** when wiring the Supabase backend, **enable RLS** and define **per-tenant row policies** so each company can only read its own rows. The **service-role key must remain server-only** (`SUPABASE_SERVICE_ROLE_KEY`) and must never be exposed to the client.

## 18. Roadmap

Near-term:

- Finish wiring the live Anthropic / OpenAI provider calls (the prompt contract and schemas are already in place)
- Supabase persistence behind the existing store hook surface
- Authentication and multi-tenant isolation with RLS
- Scheduled/emailed CFO return reports
- Real carrier and webhook integrations (tracking, delivery proof, RMA events)

## 19. Portfolio Explanation

This project is a deliberate demonstration of a broad, senior skill set in one coherent product:

- **Applied AI / LLM APIs** — a provider abstraction over Anthropic and OpenAI with graceful fallback
- **Structured JSON outputs** — every AI response validated against Zod schemas
- **AI safety & responsible fraud language** — indicator framing, disclaimers, human-in-the-loop rules
- **Deterministic financial modeling** — pure, tested margin/recovery/exposure math
- **Return-adjusted margin analysis** — the central financial idea of the product
- **Reverse-logistics decisioning** — best-recovery routing across six disposition routes
- **Fraud-risk signal detection** — explainable additive scoring, never accusation
- **Customer profitability analysis** — true contribution and a risk/profit matrix
- **CSV parsing** — typed import with validation and data-quality auditing
- **Dashboard design** — KPIs, revenue waterfall, heatmaps, and queues with Recharts
- **Workflow automation** — 12 one-click deterministic runners
- **AI evaluations & testing** — Vitest units plus a curated eval harness
- **System ownership** — a single typed domain model powering every layer
- **Business / finance product thinking** and **retail ops understanding** — the product solves a real post-sale P&L problem

## 20. What This Project Demonstrates

ReturnIQ AI shows how to build an AI-assisted financial product the right way: a rigorous, explainable deterministic core that owns every decision touching money or risk, wrapped in an AI layer that is structurally constrained, safety-conscious, and never load-bearing for correctness. It is simultaneously a working reverse-logistics tool, a CFO-grade margin analysis, and a template for responsible AI in high-stakes retail operations — runnable end-to-end with no API keys and no backend.

---

**Global Disclaimer:** Informational analysis only. Not a final fraud determination, legal decision, or financial advice. Review against your own policies, payment-processor rules, and professional judgment.

_Demo data is fictional._
