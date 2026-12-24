import type { Analysis } from "@/lib/schema";
import { cn } from "@/lib/utils";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function EvidencePanel({ analysis }: { analysis: Analysis }) {
  const g = analysis.gate;
  const changes = (rule: string) => g.events.filter((e) => e.rule.startsWith(rule)).length;
  return (
    <div className="space-y-8">
      <div className="grid gap-px border border-rule bg-rule sm:grid-cols-3">
        <Stat
          label="Claims checked"
          value={String(g.claimsChecked)}
          note="Confirmed + Unclear items the engine produced"
        />
        <Stat
          label="Quotes found verbatim"
          value={`${g.claimsVerified} / ${g.claimsChecked}`}
          note={`Engine's own accuracy before the gate: ${pct(g.rawEvidenceRate)}`}
        />
        <Stat
          label="In the final brief"
          value={pct(g.finalEvidenceRate)}
          note="Every Confirmed and Unclear item has a checked quote"
          strong
        />
      </div>

      <div>
        <h3 className="label mb-3">What the evidence gate changed ({g.events.length})</h3>
        {g.events.length === 0 ? (
          <p className="text-sm text-ink-2">
            Nothing: the engine&apos;s output already satisfied every rule.
          </p>
        ) : (
          <ul className="space-y-2">
            {g.events.map((e, i) => (
              <li key={i} className="flex gap-3 text-[0.88rem]">
                <span className="label w-28 shrink-0 pt-0.5 text-violet">{e.rule.replace("-", " · ")}</span>
                <span>
                  <strong className="font-semibold">{e.itemLabel}</strong>
                  {e.from && e.to && (
                    <span className="text-ink-2">
                      {" "}
                      {e.from} → {e.to}
                    </span>
                  )}
                  : <span className="text-ink-2">{e.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[0.8rem] text-ink-2">
          Rules: {changes("G2")} evidence · {changes("G3")} vague-word · {changes("G6")} coverage ·{" "}
          {changes("G7")} questions · {changes("G8")} vague-sweep.{" "}
          <a className="underline underline-offset-4" href="/improvements">
            See the stress test
          </a>
          .
        </p>
      </div>

      {analysis.vagueTerms.length > 0 && (
        <div>
          <h3 className="label mb-3">Vague terms found ({analysis.vagueTerms.length})</h3>
          <ul className="grid gap-x-8 gap-y-2 md:grid-cols-2">
            {analysis.vagueTerms.map((v, i) => (
              <li key={i} className="text-[0.88rem]">
                <span className="font-mono text-warn">“{v.term}”</span>{" "}
                <span className="text-ink-2">{v.whatIsUndefined}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="label mb-3">Pipeline trace</h3>
        <ol className="font-mono text-[0.8rem]">
          {analysis.trace.map((s, i) => (
            <li key={i} className="flex gap-4 border-b border-rule py-1.5">
              <span className="w-16 text-right text-ink-2">{s.ms} ms</span>
              <span>{s.step}</span>
              {s.note && <span className="text-ink-2">{s.note}</span>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  note,
  strong,
}: {
  label: string;
  value: string;
  note: string;
  strong?: boolean;
}) {
  return (
    <div className={cn("bg-sheet p-4", strong && "bg-paper-2")}>
      <p className="label">{label}</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
      <p className="mt-1 text-[0.78rem] text-ink-2">{note}</p>
    </div>
  );
}
