import { Reveal } from "@/components/motion";
import { TARGETS, type Summary } from "@/lib/eval/metrics";
import { cn, pct } from "@/lib/utils";

export function Scoreboard({ rules, ai }: { rules: Summary; ai: Summary | null }) {
  const rows = [
    {
      name: "Evidence traceability",
      target: TARGETS.evidence,
      rules: rules.evidence.finalRate,
      ai: ai?.evidence.finalRate,
    },
    {
      name: "Classification accuracy",
      target: TARGETS.accuracy,
      rules: rules.accuracy.final,
      ai: ai?.accuracy.final,
    },
    {
      name: "Missing-decision recall",
      target: TARGETS.recall,
      rules: rules.recall.final,
      ai: ai?.recall.final,
    },
  ];
  return (
    <section aria-labelledby="score-h" className="mt-14 rounded-[4px] bg-ink p-5 text-white md:p-9">
      <h2 id="score-h" className="font-display text-[clamp(1.5rem,3.2vw,2.5rem)] leading-tight">
        On requests neither engine was tuned on
      </h2>
      <p className="mt-2 max-w-2xl text-white/80">
        Ten held-out requests, 120 decisions. The yellow line is the Round 1 target. On accuracy, one decision
        is worth 0.8 points, so small gaps mean little.
      </p>
      <Reveal plain className="mt-9 grid gap-x-10 gap-y-10 md:grid-cols-3">
        {rows.map((r, i) => (
          <div key={r.name}>
            <h3 className="text-[1.1rem] font-bold">{r.name}</h3>
            <p className="text-[0.9rem] text-white/80">Target {pct(r.target)}</p>
            <Bar who="Rules" value={r.rules} target={r.target} cls="bg-white" delay={i * 140} />
            {r.ai !== undefined && (
              <Bar who="AI model" value={r.ai} target={r.target} cls="bg-[#a78bff]" delay={i * 140 + 120} />
            )}
          </div>
        ))}
      </Reveal>
    </section>
  );
}

function Bar({
  who,
  value,
  target,
  cls,
  delay,
}: {
  who: string;
  value: number;
  target: number;
  cls: string;
  delay: number;
}) {
  const ok = value >= target;
  return (
    <div className="mt-5">
      <p className="flex items-baseline justify-between gap-2">
        <span className="text-[0.95rem]">
          {who}{" "}
          <span className={cn("ml-1 text-[0.85rem]", ok ? "text-[#8fe3b5]" : "text-sun")}>
            {ok ? "✓ meets it" : "! below it"}
          </span>
        </span>
        <span className="font-display text-[1.7rem] leading-none">{pct(value)}</span>
      </p>
      <div className="relative mt-2 h-4 bg-white/15">
        <div
          className={cn("grow h-full", cls)}
          style={{ width: `${value * 100}%`, ["--d" as string]: `${delay}ms` }}
        />
        <div
          className="absolute -inset-y-1 w-[3px] bg-sun"
          style={{ left: `calc(${target * 100}% - 3px)` }}
        />
      </div>
    </div>
  );
}
