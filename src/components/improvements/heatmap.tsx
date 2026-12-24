import { CASES, parseKey } from "@/lib/eval/cases";
import type { CaseResult } from "@/lib/eval/metrics";
import { STATUS_META, TOPICS, TOPIC_META, type Status } from "@/lib/topics";
import { cn } from "@/lib/utils";

const LETTER: Record<Status, string> = { confirmed: "C", unclear: "U", missing: "M" };

export function Heatmap({ results }: { results: CaseResult[] }) {
  const byId = new Map(results.map((r) => [r.caseId, r]));
  return (
    <section aria-labelledby="heat-h" className="mt-28 border-t-4 border-ink pt-6">
      <h2 id="heat-h" className="font-display text-[2.3rem] leading-none">
        Every cell, every case
      </h2>
      <p className="mt-2 max-w-2xl text-[0.9rem] text-ink-2">
        Plain cell = engine agrees with the key. A boxed cell shows{" "}
        <span className="font-mono">key→engine</span>. C = Confirmed, U = Unclear, M = Missing.
      </p>
      <div className="mt-5 overflow-x-auto">
        <table className="min-w-[56rem] border-collapse text-[0.78rem]">
          <thead>
            <tr>
              <th className="p-1.5 text-left font-normal">
                <span className="label">Case</span>
              </th>
              {TOPICS.map((t) => (
                <th key={t} className="p-1.5 text-center align-bottom">
                  <span className="label [writing-mode:vertical-rl] rotate-180">{TOPIC_META[t].label}</span>
                </th>
              ))}
              <th className="p-1.5 text-right">
                <span className="label">Match</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {CASES.map((c) => {
              const r = byId.get(c.id);
              const key = r?.expected ?? parseKey(c.key);
              const hits = r ? TOPICS.filter((t) => r.expected[t] === r.predicted[t]).length : 0;
              return (
                <tr
                  key={c.id}
                  className={cn("border-t border-rule", c.split === "heldout" && "bg-paper-2/60")}
                >
                  <th scope="row" className="p-1.5 text-left font-normal">
                    <span className="font-mono text-ink-2">{c.id}</span>{" "}
                    <span className="whitespace-nowrap">{c.title}</span>
                    {c.split === "heldout" && <span className="label ml-2 text-violet">held-out</span>}
                  </th>
                  {TOPICS.map((t) => {
                    const exp = key[t];
                    const pred = r?.predicted[t];
                    const ok = pred === exp;
                    return (
                      <td
                        key={t}
                        className="p-0.5 text-center"
                        title={`${TOPIC_META[t].label}: key ${STATUS_META[exp].label}${pred ? `, engine ${STATUS_META[pred].label}` : ""}`}
                      >
                        {!r ? (
                          <span className="text-ink-2/40">·</span>
                        ) : ok ? (
                          <span className="inline-block w-6 font-mono text-ink-2">{LETTER[exp]}</span>
                        ) : (
                          <span className="inline-block border border-bad bg-bad-bg px-1 font-mono text-bad">
                            {LETTER[exp]}→{LETTER[pred!]}
                          </span>
                        )}
                      </td>
                    );
                  })}
                  <td className="p-1.5 text-right font-mono">{r ? `${hits}/12` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
