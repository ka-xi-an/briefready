import { NextResponse } from "next/server";
import { z } from "zod";
import { analyze } from "@/lib/analyze";
import { LlmError } from "@/lib/engines/llm";
import { CASES } from "@/lib/eval/cases";
import { scoreCase } from "@/lib/eval/metrics";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

const Body = z.object({ caseId: z.string(), engine: z.enum(["rules", "llm"]) });

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

// one case per call, all 30 at once hits the Vercel time limit
export async function POST(req: Request) {
  const limit = rateLimit(`eval:${clientKey(req)}`, 120);
  if (!limit.ok) return fail(429, `Too many requests. Try again in ${limit.retryAfter}s.`);

  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail(400, "Send { caseId, engine }.");
  const { caseId, engine } = body.data;
  const testCase = CASES.find((c) => c.id === caseId);
  if (!testCase) return fail(404, "Unknown test case.");

  try {
    const { analysis, raw } = await analyze(testCase.text, engine);
    // fallback answers don't count as the AI's
    if (analysis.engine !== engine)
      return fail(503, analysis.fallbackReason ?? "The AI engine is unavailable.");
    return NextResponse.json(
      { result: scoreCase(testCase, analysis, raw), provider: analysis.provider, model: analysis.model },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    if (e instanceof LlmError && e.kind === "no-key")
      return fail(503, "The AI model is not available on the online version.");
    console.error("eval-case failed:", (e as Error).name);
    return fail(500, "Evaluation failed.");
  }
}
