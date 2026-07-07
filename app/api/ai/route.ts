import { NextResponse } from "next/server";
import { aiRequestSchema } from "@/lib/ai/schemas";
import { getRecommendation } from "@/lib/ai/provider";

/**
 * POST /api/ai
 * Body: { task, entityId?, context } (see aiRequestSchema)
 * Returns a schema-valid recommendation. Falls back to the deterministic mock
 * provider (with a notice) whenever no AI key is configured or the model fails.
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
    return NextResponse.json(
      { error: "Invalid request", issues: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const { task, context } = parsed.data;
  const result = await getRecommendation(task, context);

  return NextResponse.json(result, { status: 200 });
}

export async function GET() {
  return NextResponse.json({
    service: "ReturnIQ AI recommendation endpoint",
    method: "POST",
    note: "Runs in deterministic demo mode without an API key.",
  });
}
