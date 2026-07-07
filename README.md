# ReturnIQ AI — The AI Reverse-Logistics & Return Fraud Profit Engine

> ReturnIQ AI is an AI reverse-logistics and retail-finance operating system that protects profit after the sale by predicting return risk, detecting refund abuse indicators, routing returned inventory, and calculating true return-adjusted margins.

A polished, finance-heavy SaaS MVP for e-commerce brands, Shopify stores, marketplace sellers, DTC brands, warehouses, and operations teams. It feels like **Shopify Analytics + a Fraud Detection Platform + a Warehouse Command Center + a CFO Margin Dashboard + an AI Retail Operations Analyst**.

**Core principle:** deterministic calculations and risk scoring power the app. AI explains, classifies, summarizes, drafts, and recommends — it is never the source of financial math or final fraud decisions.

---

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
```

The app runs **fully in demo mode with no API keys**. If no AI key is configured, the UI shows:

> AI provider unavailable. Showing deterministic demo recommendation.

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest unit tests |
| `npm run evals` | Run deterministic engine evals |

---

## What it answers

- Which orders are most likely to be returned?
- Which customers may need manual review before instant refunds?
- Which products have the highest return-adjusted margin loss?
- Should a refund be instant, after carrier scan, after inspection, or manually reviewed?
- Should a returned item be restocked, refurbished, sold open-box, donated, liquidated, recycled, or written off?
- Which product pages cause avoidable returns?
- How much revenue is truly retained after refunds, shipping, restocking, fraud exposure, and resale recovery?
- Which return policy is most profitable by category?
- Which products and customers quietly destroy margin?

---

## Tech stack

- **Next.js (App Router)** + **TypeScript**
- **Tailwind CSS** + shadcn/ui-style components
- **Recharts**, **lucide-react**, **Zod**
- Local/demo mode by default with deterministic seeded data
- **Supabase-ready** structure (not required to run)
- CSV import utilities + mock AI fallback prepared for Part 2
- **Vitest** unit tests + a deterministic evals harness

---

## Architecture

```
app/            Next.js routes (landing, dashboard, 13 modules, /api/ai)
components/     layout, dashboard, charts, and shadcn-style ui primitives
lib/
  types/        single source of truth for the domain model
  finance/      deterministic calculation + risk-scoring engine  ← owns all math
  data/         seeded demo dataset, CSV parser, import templates
  ai/           provider abstraction, deterministic mock, prompts, Zod schemas
  utils/        formatters + numeric validators (divide-by-zero safe)
tests/          Vitest unit tests
evals/          curated engine cases + runner
```

### Separation of concerns

- **`lib/finance/`** is the authority for every number and risk score. Pure, typed, divide-by-zero safe, and unit-tested.
- **`lib/ai/`** only *frames* the engine's numbers. In demo mode it is fully deterministic. Real providers (Anthropic / OpenAI) plug into `lib/ai/provider.ts` in Part 2 — the app never requires them.

---

## Risk language discipline

ReturnIQ AI never labels a customer a confirmed fraudster. All fraud-related output uses careful language: **risk indicator**, **possible abuse pattern**, **manual review recommended**, **estimated**, **likely**, **not a final fraud determination**. Every recommendation carries a disclaimer and requires human review.

---

## Part 1 scope (this build)

Foundation, data models, seeded demo data, deterministic calculation engine, risk scoring, layout system, reusable UI + charts, a fully designed **landing page** and **main dashboard**, and polished shells for all 13 modules wired to the shared data/calculation layer. Interactive workflows for the modules land in Part 2.

---

## Configuration

Copy `.env.example` to `.env.local`. Everything is optional — the app runs without any keys.

```
AI_PROVIDER=mock              # mock | anthropic | openai
ANTHROPIC_API_KEY=            # optional
NEXT_PUBLIC_SUPABASE_URL=     # optional (structure ready)
```

---

## Disclaimer

ReturnIQ AI provides informational business analysis only. It does not make final fraud determinations, legal decisions, financial advice, or customer eligibility decisions. Businesses must review recommendations using their own policies, legal requirements, payment processor rules, and professional judgment.
