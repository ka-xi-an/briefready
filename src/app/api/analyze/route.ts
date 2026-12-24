import { NextResponse } from "next/server";
import { analyze } from "@/lib/analyze";
import { LlmError } from "@/lib/engines/llm";
import { clientKey, limitPerMinute, rateLimit } from "@/lib/rate-limit";
import { AnalyzeRequestSchema } from "@/lib/schema";
import { sanitiseInput, validateInput } from "@/lib/text";

export const maxDuration = 60;

const noStore = { "Cache-Control": "no-store" };

function fail(status: number, error: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ error }, { status, headers: { ...noStore, ...headers } });
}

export async function POST(req: Request) {
  const limit = rateLimit(clientKey(req), limitPerMinute());
  if (!limit.ok) {
    return fail(429, `Too many requests. Try again in ${limit.retryAfter}s.`, {
      "Retry-After": String(limit.retryAfter),
    });
  }

  const body = AnalyzeRequestSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail(400, 'Send JSON like { "text": "…", "engine": "auto" }.');

  const text = sanitiseInput(body.data.text);
  const problem = validateInput(text);
  if (problem) return fail(400, problem);

  try {
    const { analysis } = await analyze(text, body.data.engine);
    return NextResponse.json({ analysis, text }, { headers: noStore });
  } catch (e) {
    if (e instanceof LlmError && e.kind === "no-key") {
      return fail(503, "The AI model is not available on the online version. Choose “Offline rules”.");
    }
    // don't log client text
    console.error("analyze failed:", (e as Error).name);
    return fail(500, "Something went wrong while analysing. Please try again.");
  }
}
