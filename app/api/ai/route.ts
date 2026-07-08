import { NextResponse } from "next/server";
import { aiRequestSchema } from "@/lib/ai/schemas";
import { runAITask, resolveProvider } from "@/lib/ai/provider";

/**
 * POST /api/ai
 * Body: { task, entityId?, context } (see aiRequestSchema)
 *
 * Runs the requested AI task via the configured provider, validates the output
 * against the task's Zod schema, and falls back to the deterministic mock (with
 * a notice) whenever no key is configured or a live call fails. Never throws a
 * raw error to the client.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = aiRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.flatten() }, { status: 422 });
  }

  try {
    const { task, context } = parsed.data;
    const result = await runAITask(task, context);
    return NextResponse.json(result, { status: 200 });
  } catch {
    // Defensive: runAITask already falls back internally, but never leak stacks.
    return NextResponse.json(
      { error: "AI task failed", notice: "AI provider unavailable. Showing deterministic demo recommendation." },
      { status: 200 },
    );
  }
}

export async function GET() {
  return NextResponse.json({
    service: "ReturnIQ AI task endpoint",
    method: "POST",
    provider: resolveProvider(),
    note: "Runs in deterministic demo mode without an API key.",
  });
}
