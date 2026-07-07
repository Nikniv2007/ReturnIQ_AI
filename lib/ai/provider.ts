/**
 * AI provider abstraction. Resolves the configured provider from env at call
 * time. If no key is present (the default), it returns the deterministic mock
 * and flags `usedFallback` so the UI can display the unavailable notice.
 *
 * Real providers (Anthropic / OpenAI) are stubbed with the correct call shape
 * for Part 2 — the app never requires them to run.
 */

import type { RecommendationType } from "@/lib/types";
import {
  aiRecommendationSchema,
  type AIRecommendationPayload,
} from "@/lib/ai/schemas";
import { mockRecommendation, MOCK_UNAVAILABLE_NOTICE } from "@/lib/ai/mockProvider";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/lib/ai/prompts";

export interface AIResult {
  payload: AIRecommendationPayload;
  usedFallback: boolean;
  notice?: string;
  provider: "mock" | "anthropic" | "openai";
}

function resolveProvider(): "mock" | "anthropic" | "openai" {
  const configured = (process.env.AI_PROVIDER ?? "mock").toLowerCase();
  if (configured === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (configured === "openai" && process.env.OPENAI_API_KEY) return "openai";
  return "mock";
}

export async function getRecommendation(
  task: RecommendationType,
  context: Record<string, unknown>,
): Promise<AIResult> {
  const provider = resolveProvider();

  if (provider === "mock") {
    return {
      payload: mockRecommendation(task, context),
      usedFallback: true,
      notice: MOCK_UNAVAILABLE_NOTICE,
      provider: "mock",
    };
  }

  try {
    const raw = await callRealProvider(provider, task, context);
    const payload = aiRecommendationSchema.parse(raw);
    return { payload, usedFallback: false, provider };
  } catch {
    // Any failure (network, malformed output) → deterministic fallback.
    return {
      payload: mockRecommendation(task, context),
      usedFallback: true,
      notice: MOCK_UNAVAILABLE_NOTICE,
      provider: "mock",
    };
  }
}

/**
 * Real-provider call shape. Intentionally minimal and unused in demo mode.
 * Wire the actual SDK here in Part 2; the prompt contract is already defined.
 */
async function callRealProvider(
  provider: "anthropic" | "openai",
  task: RecommendationType,
  context: Record<string, unknown>,
): Promise<unknown> {
  const system = SYSTEM_PROMPT;
  const user = buildUserPrompt(task, context);
  // Placeholder: no network call in Part 1. Throw to trigger deterministic
  // fallback until the SDK is wired up.
  void provider;
  void system;
  void user;
  throw new Error("Real AI provider not wired in Part 1");
}
