"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Reveal } from "@/components/motion";
import { Confusion, Fact, MeterRow, SplitRows } from "@/components/improvements/charts";
import { Heatmap } from "@/components/improvements/heatmap";
import { Scoreboard } from "@/components/improvements/scoreboard";
import { StressTest } from "@/components/improvements/stress-test";
import { useEvalRuns, type EngineId, type Run } from "@/components/improvements/use-eval-runs";
import { Button } from "@/components/ui/button";
import { useLlmStatus } from "@/components/use-llm-status";
import { CASES } from "@/lib/eval/cases";
import { summarise, TARGETS } from "@/lib/eval/metrics";
import { cn, pct } from "@/lib/utils";

const HELD_OUT = CASES.filter((c) => c.split === "heldout").length;

function summaries({ engine, results }: Run) {
  const split = (name: "dev" | "heldout") =>
    results.filter((r) => CASES.find((c) => c.id === r.caseId)?.split === name);
  return {
    all: summarise(results, engine),
    dev: summarise(split("dev"), engine),
    held: summarise(split("heldout"), engine),
  };
}

export function Improvements() {
  const llm = useLlmStatus();
  const { runs, progress, error, waiting, start, stop } = useEvalRuns();
  const [view, setView] = useState<EngineId>("rules");

  const scores = useMemo(() => ({ rules: summaries(runs.rules), llm: summaries(runs.llm) }), [runs]);
  const current = runs[view];
  const { all, dev, held } = scores[view];
  const run = async (engine: EngineId) => {
    if (await start(engine)) setView(engine);
  };

  // partial runs stay off the scoreboard
  const complete = (engine: EngineId) =>
    scores[engine].held.cases === HELD_OUT ? scores[engine].held : null;
  const rulesScore = complete("rules");

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-8 pt-10 md:px-8 md:pt-16">
      <h1 className="rise max-w-5xl font-display text-[clamp(2.6rem,7.4vw,6.4rem)] leading-[0.93]">
        Three promises, measured in the open.
      </h1>
      <p className="rise mt-6 max-w-2xl text-[1.08rem]" style={{ ["--d" as string]: "140ms" }}>
        Round 1 promised three targets for Round 3, with baselines set in Round 2. This page runs the
        30-request test set through the real pipeline and scores it against the answer key. Press Run to
        reproduce every number.
      </p>

      {rulesScore && <Scoreboard rules={rulesScore} ai={complete("llm")} />}

      <div className="mt-6 grid gap-4 rounded-[4px] bg-sheet p-5 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="font-bold">Details for</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Engine results to show">
            {(["rules", "llm"] as const).map((e) => (
              <button
                key={e}
                type="button"
                aria-pressed={view === e}
                onClick={() => setView(e)}
                className={cn(
                  "rounded-[4px] border-2 px-3.5 py-1.5 text-[0.95rem] font-semibold transition-colors",
                  view === e ? "border-ink bg-ink text-white" : "border-rule text-ink hover:border-ink",
                )}
              >
                {e === "rules" ? "Offline rules engine" : "AI model"}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[0.82rem] text-ink-2">
            {current.engine === "rules"
              ? "Offline rules engine"
              : `AI · ${current.provider} · ${current.model}`}{" "}
            ·{" "}
            {current.source === "snapshot" ? "committed snapshot from `npm run eval`" : "run in this browser"}{" "}
            · {new Date(current.ranAt).toLocaleString()} · {current.results.length}/{CASES.length} cases
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => run("rules")} disabled={!!progress} variant="outline">
            Run rules engine
          </Button>
          <Button onClick={() => run("llm")} disabled={!!progress || !llm?.available} title={llm?.reason}>
            Run AI model
          </Button>
          {progress && (
            <Button variant="ghost" onClick={stop}>
              Stop
            </Button>
          )}
        </div>
        {llm && !llm.available && (
          <p className="text-[0.8rem] text-ink-2 md:col-span-2">
            The AI model doesn&apos;t work on the online version, so it can&apos;t be rerun here. Its results
            were measured on a laptop and saved.
          </p>
        )}
        {progress && (
          <div className="md:col-span-2" role="status" aria-live="polite">
            <div className="h-1.5 w-full bg-paper-2">
              <div
                className="h-full bg-violet transition-[width] duration-200"
                style={{ width: `${(progress.done / CASES.length) * 100}%` }}
              />
            </div>
            <p className="mt-1 font-mono text-xs text-ink-2">
              Running {progress.engine === "rules" ? "rules engine" : "AI model"}: {progress.done} /{" "}
              {CASES.length}
            </p>
          </div>
        )}
        {waiting && (
          <p
            role="status"
            className="rounded-[4px] bg-warn-bg px-4 py-3 text-[0.88rem] text-warn md:col-span-2"
          >
            {waiting}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-[4px] bg-bad-bg px-4 py-3 text-[0.88rem] text-bad md:col-span-2">
            {error}
          </p>
        )}
      </div>

      {current.results.length < CASES.length && (
        <p className="mt-4 rounded-[4px] bg-warn-bg px-4 py-3 text-[0.88rem] text-warn">
          Partial run: only {current.results.length} of {CASES.length} cases are scored, so these numbers are
          incomplete.
        </p>
      )}

      <Improvement
        n={1}
        title="Evidence traceability"
        what="Every Confirmed or Unclear item links to an exact source quote."
        why="Users and judges can verify claims."
        how="Automatic quote check on the test set. Target: 100% of Confirmed items."
        slide="Original quote check: a quote must appear in the request word for word (ignoring only case, spacing and curly quotes)."
      >
        <MeterRow
          label="Confirmed items with a verified quote, final brief"
          value={all.evidence.finalRate}
          target={TARGETS.evidence}
        />
        <MeterRow
          label="Same check on the engine's raw output, before the gate (the baseline)"
          value={all.evidence.rawRate}
          target={TARGETS.evidence}
          muted
        />
        <p className="text-[0.85rem] text-ink-2">
          {current.engine === "rules"
            ? "The rules engine copies quotes straight from the text, so its raw rate is trivially 100%. The gate matters for the AI engine, which can paraphrase or invent quotes. Switch to the AI model above to see what it stopped."
            : `Before the gate, ${Math.round(all.evidence.confirmedRawCount * (1 - all.evidence.rawRate))} of the model's ${all.evidence.confirmedRawCount} Confirmed items had a quote that is not in the request. The gate kept those out of the final brief as Confirmed.`}
        </p>
        <StressTest />
      </Improvement>

      <Improvement
        n={2}
        title="Classification accuracy"
        what="Labels match a manual answer key."
        why="Wrong labels break trust."
        how="Agreement with the hand-labelled test set. Target: 85% or better."
        slide="One cell = one decision in one request (30 × 12 = 360)."
      >
        <SplitRows
          label="Overall"
          all={all.accuracy.final}
          dev={dev.accuracy.final}
          held={held.accuracy.final}
          target={TARGETS.accuracy}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Fact label="Raw engine, before gate" value={pct(all.accuracy.raw)} />
          <Fact
            label="Confirmed precision"
            value={pct(all.accuracy.confirmedPrecision)}
            note="Of items called Confirmed, how many the key agrees are Confirmed"
          />
          <Fact
            label="False confirms"
            value={String(all.accuracy.falseConfirms)}
            note="Called Confirmed, but the key says Unclear or Missing: the failure that matters most"
          />
        </div>
        <Confusion summary={all} />
        <p className="rounded-[4px] bg-warn-bg px-5 py-4 text-[0.92rem]">
          <strong className="text-ink">Read this carefully.</strong> The answer key is hand-labelled from
          three label sheets, with the 18 cells where they differed settled one by one (docs/TESTING.md). The
          rules engine was written while looking at the 20 &quot;dev&quot; cases, so its dev score is
          optimistic. The 10 &quot;held-out&quot; cases were written and labelled afterwards and the rules
          were not changed for them: that is the honest figure for text the engine hasn&apos;t seen.
        </p>
      </Improvement>

      <Improvement
        n={3}
        title="Missing-decision recall"
        what="Detect absent decisions: pages, content, deadline, acceptance."
        why="Gaps cause rework."
        how="Share of hand-marked gaps found. Target: 90% or better."
        slide={`${all.recall.gaps} gaps are marked Missing in the key across ${all.cases} requests.`}
      >
        <SplitRows
          label="All 12 decisions"
          all={all.recall.final}
          dev={dev.recall.final}
          held={held.recall.final}
          target={TARGETS.recall}
        />
        <SplitRows
          label="The four named in Round 1: pages, content, timeline, acceptance"
          all={all.recall.core}
          dev={dev.recall.core}
          held={held.recall.core}
          target={TARGETS.recall}
        />
        <p className="text-[0.85rem] text-ink-2">
          The coverage guard (rule G6) guarantees every decision gets a verdict. A gap can still be wrong: if
          the engine mislabels a mentioned decision as Missing, that shows up in accuracy, not here.
        </p>
      </Improvement>

      <Heatmap results={current.results} />
    </div>
  );
}

function Improvement({
  n,
  title,
  what,
  why,
  how,
  slide,
  children,
}: {
  n: number;
  title: string;
  what: string;
  why: string;
  how: string;
  slide: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`imp-${n}`}
      className="mt-28 grid gap-8 border-t-4 border-ink pt-6 lg:grid-cols-[19rem_1fr] lg:gap-12"
    >
      <div className="lg:sticky lg:top-24 lg:self-start">
        <h2 id={`imp-${n}`} className="font-display text-[2.3rem] leading-[1]">
          {n}. {title}
        </h2>
        <dl className="mt-4 space-y-3 text-[0.88rem]">
          <div>
            <dt className="label">What</dt>
            <dd>{what}</dd>
          </div>
          <div>
            <dt className="label">Why</dt>
            <dd>{why}</dd>
          </div>
          <div>
            <dt className="label">How</dt>
            <dd>{how}</dd>
          </div>
        </dl>
        <p className="mt-4 text-[0.78rem] text-ink-2">{slide}</p>
      </div>
      <Reveal plain className="min-w-0 space-y-6">
        {children}
      </Reveal>
    </section>
  );
}
