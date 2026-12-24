import { useEffect, useRef, useState } from "react";
import llmBaseline from "@/data/baseline-llm.json";
import rulesBaseline from "@/data/baseline-rules.json";
import { CASES } from "@/lib/eval/cases";
import type { CaseResult } from "@/lib/eval/metrics";

export type EngineId = "rules" | "llm";

export interface Run {
  engine: EngineId;
  source: "snapshot" | "live";
  ranAt: string;
  provider?: string;
  model?: string;
  results: CaseResult[];
}

interface CaseReply {
  result?: CaseResult;
  provider?: string;
  model?: string;
  error?: string;
}

const SNAPSHOTS: Record<EngineId, Run> = {
  rules: {
    engine: "rules",
    source: "snapshot",
    ranAt: rulesBaseline.generatedAt,
    results: rulesBaseline.results as CaseResult[],
  },
  llm: {
    engine: "llm",
    source: "snapshot",
    ranAt: llmBaseline.generatedAt,
    provider: llmBaseline.provider,
    model: llmBaseline.model,
    results: llmBaseline.results as CaseResult[],
  },
};

// bump the version when the answer key changes
const storageKey = (engine: EngineId) => `briefready.eval.v2.${engine}`;

const MAX_ATTEMPTS = 5;
const RETRY_MS = 20_000;

export function useEvalRuns() {
  const [runs, setRuns] = useState(SNAPSHOTS);
  const [progress, setProgress] = useState<{ engine: EngineId; done: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState<string | null>(null);
  const stopped = useRef(false);

  useEffect(() => {
    for (const engine of ["rules", "llm"] as const) {
      try {
        const saved = localStorage.getItem(storageKey(engine));
        if (saved) setRuns((r) => ({ ...r, [engine]: JSON.parse(saved) }));
      } catch {}
    }
  }, []);

  async function requestScore(engine: EngineId, caseId: string) {
    for (let attempt = 1; ; attempt++) {
      const res = await fetch("/api/eval-case", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId, engine }),
      });
      const reply: CaseReply = await res.json().catch(() => ({}));
      if (res.ok && reply.result) return { ...reply, result: reply.result };

      const limited = res.status === 429 || /rate-limit/i.test(reply.error ?? "");
      if (!limited || attempt === MAX_ATTEMPTS || stopped.current)
        throw new Error(reply.error ?? "request failed");
      setWaiting(
        `The provider is limiting requests. Trying ${caseId} again in 20 s (attempt ${attempt} of ${MAX_ATTEMPTS}).`,
      );
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
      setWaiting(null);
      if (stopped.current) throw new Error("stopped while waiting");
    }
  }

  async function start(engine: EngineId): Promise<boolean> {
    stopped.current = false;
    setError(null);
    setProgress({ engine, done: 0 });

    const run: Run = { engine, source: "live", ranAt: "", results: [] };
    for (const c of CASES) {
      if (stopped.current) break;
      try {
        const { result, provider, model } = await requestScore(engine, c.id);
        run.results.push(result);
        Object.assign(run, { provider, model });
        setProgress({ engine, done: run.results.length });
      } catch (e) {
        const scored = `${run.results.length} of ${CASES.length} cases were scored.`;
        setError(`Stopped at ${c.id} (${c.title}): ${(e as Error).message}. ${scored}`);
        break;
      }
    }
    setProgress(null);
    if (!run.results.length) return false;

    run.ranAt = new Date().toISOString();
    setRuns((r) => ({ ...r, [engine]: run }));
    try {
      localStorage.setItem(storageKey(engine), JSON.stringify(run));
    } catch {}
    return true;
  }

  const stop = () => {
    stopped.current = true;
  };
  return { runs, progress, error, waiting, start, stop };
}
