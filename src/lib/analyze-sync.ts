import { runRulesEngine } from "@/lib/engines/rules";
import { runGate } from "@/lib/gate";
import type { Analysis } from "@/lib/schema";

// rules only, so it's safe in the browser
export function analyzeSync(text: string): Analysis {
  const { report: gate, ...brief } = runGate({ original: text, raw: runRulesEngine(text), engine: "rules" });
  return { engine: "rules", ...brief, gate, trace: [], warnings: [], createdAt: new Date(0).toISOString() };
}
