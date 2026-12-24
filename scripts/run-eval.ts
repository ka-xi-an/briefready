// npm run eval -- [rules|llm] [--resume]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { analyze } from "../src/lib/analyze";
import { llmAvailable, llmConfig, providerName, SYSTEM_PROMPT } from "../src/lib/engines/llm";
import { CASES, type EvalCase } from "../src/lib/eval/cases";
import { scoreCase, summarise, TARGETS, type CaseResult } from "../src/lib/eval/metrics";
import { TOPICS } from "../src/lib/topics";
import { pct } from "../src/lib/utils";

type Engine = "rules" | "llm";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

// the llm run takes 20 min, so save after every case
const PROGRESS = path.join("node_modules", ".cache", "briefready-eval-llm.json");
const fingerprint = createHash("sha256")
  .update(JSON.stringify([llmConfig().baseUrl, llmConfig().model, SYSTEM_PROMPT, CASES]))
  .digest("hex");

function loadProgress(): CaseResult[] {
  if (!existsSync(PROGRESS)) return [];
  const saved = JSON.parse(readFileSync(PROGRESS, "utf8")) as { fingerprint: string; results: CaseResult[] };
  if (saved.fingerprint === fingerprint) return saved.results;
  console.log("  Saved progress belongs to a different model, prompt or answer key. Starting again.");
  return [];
}

function writeJson(file: string, data: unknown) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2));
}

async function score(c: EvalCase, engine: Engine): Promise<CaseResult> {
  for (let attempt = 1; ; attempt++) {
    const { analysis, raw } = await analyze(c.text, engine);
    if (analysis.engine === engine) return scoreCase(c, analysis, raw);
    const reason = analysis.fallbackReason ?? "engine fell back";
    if (attempt > 5 || !reason.includes("rate-limit")) throw new Error(reason);
    process.stdout.write("(rate-limited, waiting 20 s) ");
    await new Promise((resolve) => setTimeout(resolve, 20_000));
  }
}

async function scoreAll(engine: Engine, resume: boolean) {
  const saved = engine === "llm" && resume ? loadProgress() : [];
  const results = [...saved];
  const failed: string[] = [];

  for (const c of CASES) {
    process.stdout.write(`  ${c.id} ${c.title.padEnd(34)}`);
    if (saved.some((r) => r.caseId === c.id)) {
      console.log("(saved earlier)");
      continue;
    }
    try {
      const result = await score(c, engine);
      results.push(result);
      if (engine === "llm") writeJson(PROGRESS, { fingerprint, results });
      const wrong = TOPICS.filter((t) => result.expected[t] !== result.predicted[t]).length;
      const time = engine === "llm" ? `  ${Math.round(result.ms / 1000)} s` : "";
      console.log((wrong ? `${wrong} wrong` : "ok") + time);
    } catch (e) {
      failed.push(c.id);
      console.log(`FAILED: ${(e as Error).message}`);
    }
  }

  const order = CASES.map((c) => c.id);
  results.sort((a, b) => order.indexOf(a.caseId) - order.indexOf(b.caseId));
  return { results, failed };
}

function print(label: string, results: CaseResult[], engine: Engine) {
  if (!results.length) return;
  const { evidence, accuracy, recall, cases } = summarise(results, engine);
  const line = (name: string, value: number, target: number, rest: string) =>
    console.log(
      `  ${name.padEnd(26)}${pct(value).padStart(6)}  ${value >= target ? "meets" : "below"} ${pct(target)}   ${rest}`,
    );

  console.log(`\n  ${label}: ${cases} cases, ${accuracy.cells} cells`);
  line(
    "Evidence traceability",
    evidence.finalRate,
    TARGETS.evidence,
    `before the gate ${pct(evidence.rawRate)}`,
  );
  line(
    "Classification accuracy",
    accuracy.final,
    TARGETS.accuracy,
    `before the gate ${pct(accuracy.raw)}, false confirms ${accuracy.falseConfirms}`,
  );
  line(
    "Missing-decision recall",
    recall.final,
    TARGETS.recall,
    `before the gate ${pct(recall.raw)}, core four ${pct(recall.core)}`,
  );
}

async function evaluate(engine: Engine, resume: boolean) {
  console.log(`Engine: ${engine}`);
  const { results, failed } = await scoreAll(engine, resume);
  if (!results.length) return;

  const split = (name: EvalCase["split"]) =>
    results.filter((r) => CASES.find((c) => c.id === r.caseId)?.split === name);
  print("All cases", results, engine);
  print("Dev set", split("dev"), engine);
  print("Held-out set", split("heldout"), engine);

  const generatedAt = new Date().toISOString();
  const source = engine === "llm" ? { provider: providerName(), model: llmConfig().model } : {};
  const file = path.join("docs", "eval-results", `${engine}-${generatedAt.replace(/[:.]/g, "-")}.json`);
  writeJson(file, {
    generatedAt,
    engine,
    ...source,
    failed,
    summary: summarise(results, engine),
    summaryDev: summarise(split("dev"), engine),
    summaryHeldout: summarise(split("heldout"), engine),
    results,
  });
  console.log(`\n  Saved ${file}`);

  if (failed.length) {
    console.log(`  Incomplete: ${failed.join(", ")} failed and are not in these figures.`);
    return;
  }
  writeJson(path.join("src", "data", `baseline-${engine}.json`), { generatedAt, engine, ...source, results });
  if (engine === "llm") rmSync(PROGRESS, { force: true });
}

async function main() {
  const [arg] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const engines: Engine[] =
    arg === "rules" || arg === "llm" ? [arg] : llmAvailable() ? ["rules", "llm"] : ["rules"];
  for (const engine of engines) await evaluate(engine, process.argv.includes("--resume"));
}

main();
