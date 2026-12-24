import { topicStatus, verifyEvidence } from "@/lib/gate";
import type { Analysis, RawAnalysis } from "@/lib/schema";
import { CORE_TOPICS, TOPICS, type Status, type Topic } from "@/lib/topics";
import { parseKey, type EvalCase } from "@/lib/eval/cases";

// slide 13
export const TARGETS = { evidence: 1, accuracy: 0.85, recall: 0.9 } as const;

export interface CaseResult {
  caseId: string;
  engine: "llm" | "rules";
  expected: Record<Topic, Status>;
  predicted: Record<Topic, Status>;
  rawPredicted: Record<Topic, Status | null>;
  confirmedChecked: number;
  confirmedVerifiedRaw: number;
  confirmedFinalTotal: number;
  confirmedVerifiedFinal: number;
  ms: number;
}

export function scoreCase(c: EvalCase, analysis: Analysis, raw: RawAnalysis): CaseResult {
  const predicted = {} as CaseResult["predicted"];
  const rawPredicted = {} as CaseResult["rawPredicted"];
  for (const topic of TOPICS) {
    predicted[topic] = topicStatus(analysis.items, topic);
    rawPredicted[topic] = raw.items.some((i) => i.topic === topic) ? topicStatus(raw.items, topic) : null;
  }

  const isConfirmed = (i: { status: Status }) => i.status === "confirmed";
  const before = verifyEvidence(c.text, raw.items.filter(isConfirmed));
  const after = verifyEvidence(c.text, analysis.items.filter(isConfirmed));

  return {
    caseId: c.id,
    engine: analysis.engine,
    expected: parseKey(c.key),
    predicted,
    rawPredicted,
    confirmedChecked: before.claims,
    confirmedVerifiedRaw: before.verified,
    confirmedFinalTotal: after.claims,
    confirmedVerifiedFinal: after.verified,
    ms: analysis.trace.find((s) => s.step === "Total")?.ms ?? 0,
  };
}

type Confusion = Record<Status, Record<Status, number>>;

export interface Summary {
  engine: "llm" | "rules";
  cases: number;
  evidence: {
    finalRate: number;
    rawRate: number;
    confirmedRawCount: number;
    confirmedFinalCount: number;
  };
  accuracy: {
    final: number;
    raw: number;
    cells: number;
    confirmedPrecision: number;
    falseConfirms: number;
    // [expected][predicted]
    confusion: Confusion;
  };
  recall: {
    final: number;
    raw: number;
    gaps: number;
    core: number;
    coreGaps: number;
  };
  avgMs: number;
}

export function summarise(results: CaseResult[], engine: "llm" | "rules"): Summary {
  const cells = results.flatMap((r) =>
    TOPICS.map((topic) => ({
      topic,
      key: r.expected[topic],
      final: r.predicted[topic],
      raw: r.rawPredicted[topic],
    })),
  );
  const total = (
    field:
      "confirmedChecked" | "confirmedVerifiedRaw" | "confirmedFinalTotal" | "confirmedVerifiedFinal" | "ms",
  ) => results.reduce((sum, r) => sum + r[field], 0);

  const gaps = cells.filter((c) => c.key === "missing");
  const coreGaps = gaps.filter((c) => CORE_TOPICS.includes(c.topic));
  const calledConfirmed = cells.filter((c) => c.final === "confirmed");

  const confusion: Confusion = {
    confirmed: { confirmed: 0, unclear: 0, missing: 0 },
    unclear: { confirmed: 0, unclear: 0, missing: 0 },
    missing: { confirmed: 0, unclear: 0, missing: 0 },
  };
  for (const c of cells) confusion[c.key][c.final]++;

  return {
    engine,
    cases: results.length,
    evidence: {
      finalRate: ratio(total("confirmedVerifiedFinal"), total("confirmedFinalTotal")),
      rawRate: ratio(total("confirmedVerifiedRaw"), total("confirmedChecked")),
      confirmedRawCount: total("confirmedChecked"),
      confirmedFinalCount: total("confirmedFinalTotal"),
    },
    accuracy: {
      final: share(cells, (c) => c.final === c.key),
      raw: share(cells, (c) => c.raw === c.key),
      cells: cells.length,
      confirmedPrecision: share(calledConfirmed, (c) => c.key === "confirmed"),
      falseConfirms: calledConfirmed.filter((c) => c.key !== "confirmed").length,
      confusion,
    },
    recall: {
      final: share(gaps, (c) => c.final === "missing"),
      raw: share(gaps, (c) => c.raw === "missing"),
      gaps: gaps.length,
      core: share(coreGaps, (c) => c.final === "missing"),
      coreGaps: coreGaps.length,
    },
    avgMs: results.length ? Math.round(total("ms") / results.length) : 0,
  };
}

const ratio = (part: number, whole: number) => (whole === 0 ? 1 : part / whole);

function share<T>(list: T[], test: (item: T) => boolean) {
  return ratio(list.filter(test).length, list.length);
}
