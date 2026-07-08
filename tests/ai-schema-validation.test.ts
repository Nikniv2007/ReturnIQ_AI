import { describe, it, expect } from "vitest";
import {
  RiskRecommendationSchema,
  FraudReviewSchema,
  InventoryRoutingSchema,
  ProductInsightSchema,
  PolicyRecommendationSchema,
  ExecutiveBriefSchema,
  ChargebackPacketSchema,
  DraftSchema,
  aiRecommendationSchema,
  briefingSchema,
  aiRequestSchema,
  aiTaskSchema,
  TASK_SCHEMA,
  DISCLAIMERS,
  type AITask,
} from "@/lib/ai/schemas";
import { mockForTask, mockRecommendation, mockBriefing, MOCK_UNAVAILABLE_NOTICE } from "@/lib/ai/mockProvider";
import { resolveProvider } from "@/lib/ai/provider";
import { getDemoDataset } from "@/lib/data/demoData";

const ALL_TASKS = aiTaskSchema.options as AITask[];

describe("structured AI schemas", () => {
  it("mock output validates against every task schema", () => {
    for (const task of ALL_TASKS) {
      const out = mockForTask(task, { riskLevel: "high" });
      // mockForTask already parses, but re-validate explicitly per task.
      expect(() => TASK_SCHEMA[task].parse(out)).not.toThrow();
    }
  });

  it("RiskRecommendation includes confidence and assumptions", () => {
    const out = RiskRecommendationSchema.parse(mockForTask("return_risk_explanation", { riskLevel: "high" }));
    expect(out.confidence).toBeGreaterThanOrEqual(0);
    expect(out.confidence).toBeLessThanOrEqual(1);
    expect(out.assumptions.length).toBeGreaterThan(0);
    expect(out.recommendedActions.length).toBeGreaterThan(0);
    expect(out.recommendedActions[0]).toHaveProperty("priority");
    expect(out.recommendedActions[0]).toHaveProperty("owner");
  });

  it("InventoryRouting requires a route and recovery value", () => {
    const out = InventoryRoutingSchema.parse(
      mockForTask("inventory_routing_explanation", { recommendedRoute: "restock_open_box", expectedRecoveryValue: 72 }),
    );
    expect(out.recommendedRoute).toBe("restock_open_box");
    expect(out.expectedRecoveryValue).toBe(72);
  });

  it("ProductInsight score stays within 0..100", () => {
    const out = ProductInsightSchema.parse(mockForTask("product_page_fix", { score: 61 }));
    expect(out.productIssueScore).toBeGreaterThanOrEqual(0);
    expect(out.productIssueScore).toBeLessThanOrEqual(100);
  });

  it("PolicyRecommendation and ExecutiveBrief carry disclaimers", () => {
    const policy = PolicyRecommendationSchema.parse(mockForTask("policy_simulation_explanation", {}));
    const brief = ExecutiveBriefSchema.parse(mockForTask("executive_report_summary", { riskLevel: "medium" }));
    expect(policy.disclaimer.length).toBeGreaterThan(0);
    expect(brief.disclaimer.length).toBeGreaterThan(0);
  });

  it("Chargeback packet + draft schemas validate", () => {
    expect(() => ChargebackPacketSchema.parse(mockForTask("chargeback_evidence_packet", {}))).not.toThrow();
    expect(() => DraftSchema.parse(mockForTask("customer_refund_reply_draft", {}))).not.toThrow();
  });

  it("rejects malformed structured output", () => {
    expect(RiskRecommendationSchema.safeParse({ riskLevel: "extreme" }).success).toBe(false);
    expect(InventoryRoutingSchema.safeParse({ recommendedRoute: "teleport" }).success).toBe(false);
  });
});

describe("fraud safety requirements", () => {
  it("fraud review carries the fraud disclaimer and never auto-denies", () => {
    for (const task of ["fraud_pattern_summary", "refund_decision_narrative"] as AITask[]) {
      const out = FraudReviewSchema.parse(mockForTask(task, { riskLevel: "critical" }));
      // Fraud disclaimer must be the canonical, non-accusatory text.
      expect(out.disclaimer).toBe(DISCLAIMERS.fraud);
      expect(out.disclaimer.toLowerCase()).toContain("does not determine that any customer committed fraud");
      // Recommended decision must never be an automatic denial (no "deny" option exists).
      expect(out.recommendedDecision).not.toMatch(/deny/i);
      // Customer-safe language present.
      expect(out.customerSafeLanguage.length).toBeGreaterThan(0);
    }
  });

  it("critical fraud risk escalates to manual review, not auto-approval", () => {
    const out = FraudReviewSchema.parse(mockForTask("fraud_pattern_summary", { riskLevel: "critical" }));
    expect(["manual_review", "escalate", "approve_after_inspection", "request_more_evidence"]).toContain(
      out.recommendedDecision,
    );
  });
});

describe("legacy briefing + recommendation schemas", () => {
  it("mock recommendation matches the legacy recommendation schema", () => {
    const rec = mockRecommendation("fraud_risk", {
      riskLevel: "high",
      topDrivers: [{ label: "Empty-box claim" }, { label: "Chargeback history" }],
      recommendedAction: "Manual review recommended.",
      explanation: "Possible abuse pattern indicator. Not a final fraud determination.",
    });
    expect(() => aiRecommendationSchema.parse(rec)).not.toThrow();
    expect(rec.disclaimer).toBeTruthy();
  });

  it("mock briefing has 3-8 findings and validates", () => {
    const briefing = mockBriefing(getDemoDataset());
    expect(briefingSchema.safeParse(briefing).success).toBe(true);
    expect(briefing.findings.length).toBeGreaterThanOrEqual(3);
    expect(briefing.findings.length).toBeLessThanOrEqual(8);
  });
});

describe("request envelope + provider resolution", () => {
  it("accepts a valid task envelope and rejects unknown tasks", () => {
    expect(aiRequestSchema.safeParse({ task: "return_risk_explanation", context: { score: 40 } }).success).toBe(true);
    expect(aiRequestSchema.safeParse({ task: "nonsense", context: {} }).success).toBe(false);
  });

  it("resolves to mock provider when no key is set", () => {
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENAI_API_KEY;
    process.env.AI_PROVIDER = "";
    expect(resolveProvider()).toBe("mock");
    expect(MOCK_UNAVAILABLE_NOTICE).toContain("deterministic demo recommendation");
  });
});
