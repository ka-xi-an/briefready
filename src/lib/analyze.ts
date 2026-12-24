import { LlmError, llmAvailable, runLlmEngine, type LlmOptions } from "@/lib/engines/llm";
import { runRulesEngine } from "@/lib/engines/rules";
import { runGate } from "@/lib/gate";
import type { Analysis, RawAnalysis, TraceStep } from "@/lib/schema";

export type EngineChoice = "auto" | "llm" | "rules";

export interface AnalyzeResult {
  analysis: Analysis;
  raw: RawAnalysis;
}

export async function analyze(
  text: string,
  choice: EngineChoice = "auto",
  llmOptions?: LlmOptions,
): Promise<AnalyzeResult> {
  const started = performance.now();
  const trace: TraceStep[] = [];
  const warnings: string[] = [];
  let ai: Awaited<ReturnType<typeof runLlmEngine>> | undefined;
  let fallbackReason: string | undefined;

  if (choice === "llm" || (choice === "auto" && llmAvailable())) {
    const t = performance.now();
    try {
      ai = await runLlmEngine(text, llmOptions);
      trace.push({ step: "LLM call + schema check", ms: since(t), note: `${ai.provider} · ${ai.model}` });
    } catch (e) {
      if (!(e instanceof LlmError) || e.kind === "no-key") throw e;
      trace.push({ step: "LLM call failed", ms: since(t), note: e.kind });
      fallbackReason = explain(e);
      warnings.push(`AI engine unavailable: ${fallbackReason} Showing the offline rules engine instead.`);
    }
  }

  let raw = ai?.raw;
  if (!raw) {
    const t = performance.now();
    raw = runRulesEngine(text);
    trace.push({ step: "Rules engine", ms: since(t), note: "no AI, no network" });
  }

  const engine = ai ? "llm" : "rules";
  const t = performance.now();
  const { report: gate, ...brief } = runGate({ original: text, raw, engine });
  const changes = gate.events.length;
  trace.push({
    step: "Evidence gate",
    ms: since(t),
    note: `${changes} adjustment${changes === 1 ? "" : "s"}`,
  });

  if (brief.items.every((i) => i.status === "missing")) {
    warnings.push(
      "This does not look like a project request: nothing in it could be matched to a requirement. Check that you pasted the client's message.",
    );
  }

  trace.push({ step: "Total", ms: since(started) });
  const analysis: Analysis = {
    engine,
    model: ai?.model,
    provider: ai?.provider,
    fallbackReason,
    ...brief,
    gate,
    trace,
    warnings,
    createdAt: new Date().toISOString(),
  };
  return { analysis, raw };
}

function explain({ kind, status }: LlmError): string {
  switch (kind) {
    case "timeout":
      return "the AI request timed out.";
    case "network":
      return "the AI service could not be reached.";
    case "refusal":
      return "the model declined to analyse this text.";
    case "schema":
      return "the model returned output that did not match the required format.";
    default:
      if (status === 401 || status === 403) return "the API key was rejected.";
      if (status === 429) return "the AI service is rate-limiting requests.";
      return `the AI service returned an error (${status ?? "unknown"}).`;
  }
}

const since = (t: number) => Math.round(performance.now() - t);
