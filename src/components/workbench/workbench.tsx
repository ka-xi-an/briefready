"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnnotatedText } from "@/components/workbench/annotated-text";
import { DecisionBoard } from "@/components/workbench/decision-board";
import { scrollBehavior } from "@/components/motion";
import { BriefPanel } from "@/components/workbench/brief-panel";
import { ChecklistPanel } from "@/components/workbench/checklist-panel";
import { EvidencePanel } from "@/components/workbench/evidence-panel";
import { QuestionsPanel } from "@/components/workbench/questions-panel";
import { EnginePicker, PrivacyNote } from "@/components/workbench/engine-picker";
import { useCopy, useToast } from "@/components/ui/toast";
import { useLlmStatus } from "@/components/use-llm-status";
import { Waiting } from "@/components/workbench/waiting";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { EngineChoice } from "@/lib/analyze";
import { briefToMarkdown } from "@/lib/brief";
import { buildChecklist } from "@/lib/gate";
import type { Analysis, BriefItem, ClientQuestion } from "@/lib/schema";
import { SAMPLE_EVENT, SAMPLES } from "@/lib/samples";
import { INPUT_LIMITS } from "@/lib/text";
import { cn } from "@/lib/utils";

type Phase = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string };

const STORE = "briefready.v1";

export function Workbench() {
  const toast = useToast();
  const copy = useCopy();
  const llm = useLlmStatus();
  const [text, setText] = useState("");
  const [engine, setEngine] = useState<EngineChoice>("auto");
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [analysed, setAnalysed] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [tab, setTab] = useState("brief");
  const [restored, setRestored] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "{}");
      if (typeof saved.text === "string") setText(saved.text);
      if (saved.engine) setEngine(saved.engine);
      if (saved.analysis && typeof saved.analysed === "string") {
        setAnalysis(saved.analysis);
        setAnalysed(saved.analysed);
      }
    } catch {}
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return; // don't wipe the saved brief
    try {
      localStorage.setItem(STORE, JSON.stringify({ text, engine, analysis, analysed }));
    } catch {}
  }, [text, engine, analysis, analysed, restored]);

  useEffect(() => {
    const loadSample = (e: Event) => {
      const s = SAMPLES.find((x) => x.id === (e as CustomEvent<string>).detail);
      if (!s) return;
      document.getElementById("capture")?.scrollIntoView();
      if (busy.current) {
        toast("Still analysing the last request.");
        return;
      }
      setText(s.text);
      inputRef.current?.focus({ preventScroll: true });
      toast(`Loaded sample: ${s.title}`);
    };
    window.addEventListener(SAMPLE_EVENT, loadSample);
    return () => window.removeEventListener(SAMPLE_EVENT, loadSample);
  }, [toast]);

  useEffect(() => {
    if (llm && !llm.available && engine === "llm") setEngine("auto");
  }, [llm, engine]);

  const run = async () => {
    setPhase({ kind: "loading" });
    busy.current = true;
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, engine }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPhase({ kind: "error", message: data.error ?? `Request failed (${res.status}).` });
        return;
      }
      setAnalysis(data.analysis);
      setAnalysed(data.text);
      setActiveId(null);
      setTab("brief");
      setPhase({ kind: "idle" });
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
        headingRef.current?.focus({ preventScroll: true });
      });
    } catch {
      setPhase({
        kind: "error",
        message: "Could not reach the server. Check your connection and try again.",
      });
    } finally {
      busy.current = false;
    }
  };

  const patchItem = (id: string, patch: Partial<BriefItem>) =>
    setAnalysis((a) => (a ? { ...a, items: a.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) } : a));
  const setQuestions = (questions: ClientQuestion[]) => setAnalysis((a) => (a ? { ...a, questions } : a));

  const checklist = useMemo(() => (analysis ? buildChecklist(analysis.items) : []), [analysis]);

  const pick = (id: string) => {
    setActiveId(id);
    setTab("brief");
    requestAnimationFrame(() =>
      document.getElementById(`item-${id}`)?.scrollIntoView({ behavior: scrollBehavior(), block: "center" }),
    );
  };

  const reset = () => {
    setAnalysis(null);
    setAnalysed("");
    setText("");
    setPhase({ kind: "idle" });
    toast("Cleared. Nothing was stored on the server.");
    document.getElementById("capture")?.scrollIntoView({ behavior: scrollBehavior() });
    inputRef.current?.focus({ preventScroll: true });
  };

  const len = text.trim().length;
  const tooShort = len < INPUT_LIMITS.min;
  const tooLong = len > INPUT_LIMITS.max;
  const loading = phase.kind === "loading";
  const usesAi = Boolean(llm?.available) && engine !== "rules";
  const stale = analysis && analysed !== text.trim();
  const engineLabel =
    analysis?.engine === "llm"
      ? `AI · ${analysis.provider} · ${analysis.model}`
      : "Offline rules engine (no AI)";
  let hint = "";
  if (tooShort && len > 0) hint = `Needs at least ${INPUT_LIMITS.min} characters.`;
  else if (tooLong) hint = "Too long: shorten it to fit the limit.";
  else if (stale) hint = "The text changed since the last analysis.";

  return (
    <>
      <section id="capture" aria-labelledby="capture-h" className="no-print scroll-mt-28">
        <h2 id="capture-h" className="font-display text-[clamp(2.6rem,7vw,6rem)] leading-[0.92]">
          Paste what they sent.
        </h2>

        <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-12">
          <div>
            <div className="bubble overflow-clip border-2 border-ink transition-colors focus-within:border-violet">
              <label htmlFor="request" className="sr-only">
                Client request
              </label>
              <textarea
                ref={inputRef}
                id="request"
                value={text}
                readOnly={loading}
                onChange={(e) => setText(e.target.value)}
                rows={7}
                maxLength={INPUT_LIMITS.max + 500}
                placeholder={
                  "A WhatsApp message, an email, an Upwork brief. Typos and all.\n\n“Build a modern website quickly.”"
                }
                className="block min-h-56 w-full resize-y bg-transparent px-6 pb-2 pt-6 text-[1.25rem] leading-relaxed outline-none placeholder:text-ink-2/80 md:px-8 md:pt-7 md:text-[1.4rem]"
              />
              {loading && <div aria-hidden className="scan pointer-events-none absolute inset-0" />}
              <p
                className={cn(
                  "px-6 pb-4 text-right font-mono text-xs md:px-8",
                  tooLong ? "text-bad" : "text-ink-2",
                )}
              >
                {len.toLocaleString("en-US")} / {INPUT_LIMITS.max.toLocaleString("en-US")}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="label mr-1">Demo text</span>
              {SAMPLES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setText(c.text);
                    toast(`Loaded sample: ${c.title}`);
                  }}
                  className="rounded-full rounded-bl-[3px] bg-paper-2 px-3.5 py-1.5 text-[0.86rem] font-semibold transition-colors hover:bg-ink hover:text-white disabled:opacity-50"
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <EnginePicker value={engine} onChange={setEngine} llm={llm} disabled={loading} />
            <PrivacyNote id="privacy" usesAi={usesAi} llm={llm} />
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
          <Button
            onClick={run}
            disabled={tooShort || tooLong || loading}
            aria-describedby="privacy"
            className="h-14 min-w-56 bg-violet px-8 text-[1.1rem] hover:bg-ink"
          >
            {loading ? "Analysing…" : stale ? "Analyse again" : "Analyse request"}
          </Button>
          {analysis && !loading && (
            <Button variant="ghost" onClick={reset}>
              Start a new brief
            </Button>
          )}
          <p className="text-[0.9rem] text-ink-2" aria-live="polite">
            {hint}
          </p>
        </div>

        {loading && <Waiting ai={usesAi} local={llm?.local ?? false} />}

        {phase.kind === "error" && (
          <p role="alert" className="mt-5 rounded-[4px] bg-bad-bg px-4 py-3 text-bad">
            <strong className="font-semibold">Couldn&apos;t analyse. </strong>
            {phase.message}
          </p>
        )}
      </section>

      {analysis && (
        <section
          ref={resultsRef}
          id="results"
          aria-labelledby="results-h"
          className="mt-24 scroll-mt-20 md:mt-32"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2
              id="results-h"
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-[clamp(2.4rem,6vw,5rem)] leading-[0.95] outline-none"
            >
              Your draft brief
            </h2>
            <p
              className={cn(
                "rounded-[4px] px-3 py-1.5 text-[0.85rem] font-semibold",
                analysis.engine === "llm" ? "bg-violet text-white" : "bg-ink text-white",
              )}
            >
              {engineLabel}
            </p>
          </div>

          {analysis.warnings.map((w, i) => (
            <p key={i} role="status" className="mb-4 rounded-[4px] bg-warn-bg px-4 py-3 text-warn">
              {w}
            </p>
          ))}
          {stale && (
            <p role="status" className="mb-4 rounded-[4px] bg-paper-2 px-4 py-3">
              The text above has changed. This brief still reflects the request below. Re-analyse to update
              it.
            </p>
          )}

          <DecisionBoard key={analysis.createdAt} items={analysis.items} onPick={pick} />

          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="lg:sticky lg:top-20 lg:self-start">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[1.05rem] font-bold">What they said</h3>
                <span className="label flex gap-3">
                  <span className="text-ok">✓ confirmed</span>
                  <span className="text-warn">? unclear</span>
                </span>
              </div>
              <div className="bubble max-h-[70vh] overflow-auto px-6 py-5 md:px-7 md:py-6">
                <AnnotatedText
                  text={analysed}
                  items={analysis.items}
                  activeId={activeId}
                  onActive={setActiveId}
                  onPick={pick}
                />
              </div>
              <p className="mt-3 text-[0.8rem] text-ink-2">
                The original, unchanged. Every Confirmed or Unclear item points at words you can see here.
                Hover or tab through the marks.
              </p>
            </div>

            <div className="min-w-0 rounded-[4px] bg-sheet p-5 md:p-7">
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList aria-label="Brief sections">
                  <TabsTrigger value="brief">Brief</TabsTrigger>
                  <TabsTrigger value="checklist">Checklist</TabsTrigger>
                  <TabsTrigger value="questions">
                    Questions{" "}
                    <span className="rounded-full bg-ink px-1.5 font-mono text-[0.72rem] text-white">
                      {analysis.questions.length}
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="evidence">Evidence check</TabsTrigger>
                </TabsList>
                <TabsContent value="brief">
                  <BriefPanel
                    items={analysis.items}
                    activeId={activeId}
                    onActive={setActiveId}
                    onChange={patchItem}
                    onPick={pick}
                  />
                  <div className="mt-6 flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() =>
                        copy(
                          briefToMarkdown(analysed, analysis.items, analysis.questions, checklist, {
                            engine: engineLabel,
                          }),
                          "Brief",
                        )
                      }
                    >
                      Copy brief (Markdown)
                    </Button>
                    <Button variant="ghost" onClick={() => window.print()}>
                      Print / save as PDF
                    </Button>
                  </div>
                </TabsContent>
                <TabsContent value="checklist">
                  <ChecklistPanel list={checklist} />
                </TabsContent>
                <TabsContent value="questions">
                  <QuestionsPanel questions={analysis.questions} onChange={setQuestions} />
                </TabsContent>
                <TabsContent value="evidence">
                  <EvidencePanel analysis={analysis} />
                </TabsContent>
              </Tabs>
              <p className="mt-8 border-t border-rule pt-3 text-[0.8rem] text-ink-2">
                AI output is a draft. Nothing is sent to anyone automatically; you review, edit and copy it
                yourself.
              </p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
