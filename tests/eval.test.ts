import { describe, expect, it } from "vitest";
import { CASES, parseKey } from "@/lib/eval/cases";
import { summarise, type CaseResult } from "@/lib/eval/metrics";
import { agreement } from "../scripts/agreement";
import { parseCsv, toCsv } from "../scripts/csv";

function result(key: string, predicted: string, extra: Partial<CaseResult> = {}): CaseResult {
  return {
    caseId: "x",
    engine: "rules",
    expected: parseKey(key),
    predicted: parseKey(predicted),
    rawPredicted: parseKey(predicted),
    confirmedChecked: 0,
    confirmedVerifiedRaw: 0,
    confirmedFinalTotal: 0,
    confirmedVerifiedFinal: 0,
    ms: 0,
    ...extra,
  };
}

describe("test set", () => {
  it("has 20 dev and 10 held-out cases with valid keys", () => {
    expect(CASES.filter((c) => c.split === "dev")).toHaveLength(20);
    expect(CASES.filter((c) => c.split === "heldout")).toHaveLength(10);
    expect(new Set(CASES.map((c) => c.id)).size).toBe(30);
    for (const c of CASES) expect(() => parseKey(c.key), c.id).not.toThrow();
  });

  it("rejects malformed keys", () => {
    expect(() => parseKey("CUM")).toThrow(/12 characters/);
    expect(() => parseKey("CCCCCCCCCCCX")).toThrow(/"X"/);
  });
});

describe("summarise", () => {
  it("scores a perfect run as perfect", () => {
    const s = summarise([result("CUMCUMCUMCUM", "CUMCUMCUMCUM")], "rules");
    expect([s.accuracy.final, s.recall.final, s.accuracy.confirmedPrecision]).toEqual([1, 1, 1]);
  });

  it("counts a wrong Confirmed against accuracy, precision and recall", () => {
    const { accuracy, recall } = summarise([result("MMCCCCCCCCCC", "CMCCCCCCCCCC")], "rules");
    expect(accuracy.final).toBeCloseTo(11 / 12);
    expect(accuracy.falseConfirms).toBe(1);
    expect(accuracy.confirmedPrecision).toBeCloseTo(10 / 11);
    expect(accuracy.confusion.missing).toEqual({ confirmed: 1, unclear: 0, missing: 1 });
    expect(recall).toMatchObject({ gaps: 2, final: 0.5 });
  });

  it("counts a decision the engine skipped as wrong before the gate", () => {
    const r = result("MCCCCCCCCCCC", "MCCCCCCCCCCC");
    r.rawPredicted.deliverable = null;
    const s = summarise([r], "llm");
    expect(s.accuracy.final).toBe(1);
    expect(s.accuracy.raw).toBeCloseTo(11 / 12);
    expect(s.recall).toMatchObject({ final: 1, raw: 0 });
  });

  it("weighs evidence by item, not by case", () => {
    const key = "CCCCCCCCCCCC";
    const s = summarise(
      [
        result(key, key, { confirmedChecked: 9, confirmedVerifiedRaw: 9 }),
        result(key, key, { confirmedChecked: 1, confirmedVerifiedRaw: 0 }),
      ],
      "llm",
    );
    expect(s.evidence.rawRate).toBeCloseTo(0.9);
  });

  it("survives an empty run", () => {
    expect(summarise([], "llm")).toMatchObject({ cases: 0, avgMs: 0 });
  });
});

describe("label sheets", () => {
  it("reads quotes, commas, line breaks and a BOM", () => {
    const csv = '\uFEFFid,text\r\n1,"a, b"\r\n2,"say ""hi"""\r\n3,"two\r\nlines"\r\n,\r\n4,last';
    expect(parseCsv(csv)).toEqual([
      ["id", "text"],
      ["1", "a, b"],
      ["2", 'say "hi"'],
      ["3", "two\nlines"],
      ["4", "last"],
    ]);
  });

  it("reads back what it writes", () => {
    const rows = [["id", "text"], ...CASES.map((c) => [c.id, c.text]), ["x", '"quoted", ₹500\nnext line']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });

  it("corrects agreement for chance", () => {
    const pairs = (s: string) => s.split(" ").map((p) => [p[0], p[1]] as [string, string]);
    expect(agreement(pairs("CC UU MM"))).toEqual({ observed: 1, kappa: 1 });
    expect(agreement(pairs("CC CU UC UU"))).toEqual({ observed: 0.5, kappa: 0 });
  });
});
