import { describe, it, expect } from "vitest";
import { aiRecommendationSchema, briefingSchema, aiRequestSchema } from "@/lib/ai/schemas";
import { mockRecommendation, mockBriefing } from "@/lib/ai/mockProvider";
import { getDemoDataset } from "@/lib/data/demoData";

describe("AI schemas", () => {
  it("mock recommendation matches the recommendation schema", () => {
    const rec = mockRecommendation("fraud_risk", {
      riskLevel: "high",
      topDrivers: [{ label: "Empty-box claim" }, { label: "Chargeback history" }],
      recommendedAction: "Manual review recommended.",
      explanation: "Possible abuse pattern indicator. Not a final fraud determination.",
    });
    expect(() => aiRecommendationSchema.parse(rec)).not.toThrow();
    expect(rec.disclaimer).toBeTruthy();
  });

  it("rejects malformed recommendations", () => {
    const bad = { recommendationType: "fraud_risk", riskLevel: "extreme" };
    expect(aiRecommendationSchema.safeParse(bad).success).toBe(false);
  });

  it("mock briefing matches the briefing schema with 3-8 findings", () => {
    const briefing = mockBriefing(getDemoDataset());
    const parsed = briefingSchema.safeParse(briefing);
    expect(parsed.success).toBe(true);
    expect(briefing.findings.length).toBeGreaterThanOrEqual(3);
    expect(briefing.findings.length).toBeLessThanOrEqual(8);
  });

  it("request schema accepts a valid task envelope", () => {
    const parsed = aiRequestSchema.safeParse({ task: "return_risk", context: { score: 40 } });
    expect(parsed.success).toBe(true);
  });

  it("request schema rejects unknown tasks", () => {
    expect(aiRequestSchema.safeParse({ task: "nonsense", context: {} }).success).toBe(false);
  });
});
