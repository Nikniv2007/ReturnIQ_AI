/**
 * AI provider abstraction. Resolves the provider from env at call time. With no
 * key (the default) it returns deterministic mock output flagged as a fallback.
 * With a key it calls the provider's REST API (no SDK dependency), validates the
 * JSON against the task's Zod schema, and falls back to mock on ANY failure.
 *
 * This module never throws and never crashes when a key is missing.
 */

import { aiTaskSchema, TASK_SCHEMA, type AITask } from "@/lib/ai/schemas";
import { mockForTask, MOCK_UNAVAILABLE_NOTICE } from "@/lib/ai/mockProvider";
import { SYSTEM_PROMPT, buildUserPrompt, SCHEMA_HINTS } from "@/lib/ai/prompts";

export type ProviderName = "mock" | "anthropic" | "openai";

export interface AITaskResult<T = unknown> {
  data: T;
  provider: ProviderName;
  usedFallback: boolean;
  notice?: string;
}

export function resolveProvider(): ProviderName {
  const configured = (process.env.AI_PROVIDER ?? "").toLowerCase();
  const hasAnthropic = !!process.env.ANTHROPIC_API_KEY;
  const hasOpenAI = !!process.env.OPENAI_API_KEY;

  if (configured === "anthropic" && hasAnthropic) return "anthropic";
  if (configured === "openai" && hasOpenAI) return "openai";
  // Auto-detect when AI_PROVIDER is unset.
  if (!configured) {
    if (hasAnthropic) return "anthropic";
    if (hasOpenAI) return "openai";
  }
  return "mock";
}

/** Run an AI task: live provider if configured, otherwise deterministic mock. */
export async function runAITask(task: AITask, context: Record<string, unknown>): Promise<AITaskResult> {
  const provider = resolveProvider();

  if (provider === "mock") {
    return { data: mockForTask(task, context), provider: "mock", usedFallback: true, notice: MOCK_UNAVAILABLE_NOTICE };
  }

  try {
    const raw = provider === "anthropic" ? await callAnthropic(task, context) : await callOpenAI(task, context);
    const json = extractJson(raw);
    const parsed = TASK_SCHEMA[task].parse(json);
    return { data: parsed, provider, usedFallback: false };
  } catch {
    // Network error, malformed output, or schema mismatch → deterministic fallback.
    return { data: mockForTask(task, context), provider: "mock", usedFallback: true, notice: MOCK_UNAVAILABLE_NOTICE };
  }
}

/* -------------------------------------------------------------------------- */
/* Live providers (REST; no SDK). Only reached when a key is present.         */
/* -------------------------------------------------------------------------- */

async function callAnthropic(task: AITask, context: Record<string, unknown>): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY!;
  const model = process.env.ANTHROPIC_MODEL ?? "claude-opus-4-8";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        max_tokens: 1500,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildUserPrompt(task, context, SCHEMA_HINTS[task]) }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}`);
    const body = (await res.json()) as { content?: { type: string; text?: string }[] };
    return body.content?.map((b) => b.text ?? "").join("") ?? "";
  } finally {
    clearTimeout(timeout);
  }
}

async function callOpenAI(task: AITask, context: Record<string, unknown>): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY!;
  const model = process.env.OPENAI_MODEL ?? "gpt-4o";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserPrompt(task, context, SCHEMA_HINTS[task]) },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}`);
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return body.choices?.[0]?.message?.content ?? "";
  } finally {
    clearTimeout(timeout);
  }
}

/** Extract the first JSON object from a model response (handles code fences). */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object in response");
  return JSON.parse(candidate.slice(start, end + 1));
}

export { aiTaskSchema };
