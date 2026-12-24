"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusTag } from "@/components/ui/status-tag";
import { runGate } from "@/lib/gate";
import type { RawAnalysis } from "@/lib/schema";
import { TOPICS, TOPIC_META, type Topic } from "@/lib/topics";

const EXAMPLE = "Build a modern website quickly. I'll send the photos. Budget is $500.";

export function StressTest() {
  const [text, setText] = useState(EXAMPLE);
  const [topic, setTopic] = useState<Topic>("features");
  const [status, setStatus] = useState<"confirmed" | "unclear">("confirmed");
  const [value, setValue] = useState("Blog with comments");
  const [quote, setQuote] = useState("we need a blog with comments");
  const [out, setOut] = useState<ReturnType<typeof runGate> | null>(null);

  const send = () => {
    const raw: RawAnalysis = {
      items: [
        {
          topic,
          label: `Injected: ${TOPIC_META[topic].label}`,
          value,
          status,
          quote: quote || null,
          reason: "Synthetic item you injected.",
        },
      ],
      vague_terms: [],
      questions: [],
    };
    setOut(runGate({ original: text, raw, engine: "llm" }));
  };
  const claim = (topic: Topic, value: string, quote: string) => {
    setTopic(topic);
    setStatus("confirmed");
    setValue(value);
    setQuote(quote);
  };
  const injected = out?.items.find((i) => i.label.startsWith("Injected:"));
  const dropped = out?.report.events.find((e) => e.rule === "G2-evidence" || e.rule === "G3-vague-term");

  return (
    <div className="rounded-[4px] bg-violet-soft p-5 md:p-7">
      <h3 className="font-display text-[1.7rem] leading-tight">Try to sneak a hallucination past the gate</h3>
      <p className="mt-1 max-w-xl text-[0.88rem] text-ink-2">
        This hands the gate a claim you invent, exactly as a model that paraphrased or fabricated a quote
        would. It is a synthetic test of the checking code, not model output. Try a quote that is in the
        request, then one that is not.
      </p>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Field label="Client request (the evidence)">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className="w-full rounded-[4px] border border-rule bg-sheet p-2 text-sm outline-none focus:border-violet"
          />
        </Field>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Decision">
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as Topic)}
                className="h-9 w-full rounded-[4px] border border-rule bg-sheet px-2 text-sm"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {TOPIC_META[t].label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Claimed status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "confirmed" | "unclear")}
                className="h-9 w-full rounded-[4px] border border-rule bg-sheet px-2 text-sm"
              >
                <option value="confirmed">Confirmed</option>
                <option value="unclear">Unclear</option>
              </select>
            </Field>
          </div>
          <Field label="Claimed value">
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-9 w-full rounded-[4px] border border-rule bg-sheet px-2 text-sm outline-none focus:border-violet"
            />
          </Field>
          <Field label="“Quote” the model supposedly copied">
            <input
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="h-9 w-full rounded-[4px] border border-rule bg-sheet px-2 font-mono text-sm outline-none focus:border-violet"
            />
          </Field>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={send}>Send through the gate →</Button>
        <Button variant="ghost" onClick={() => claim("style_design", "Modern look", "modern")}>
          Preset: vague word as evidence
        </Button>
        <Button variant="ghost" onClick={() => claim("budget", "$500", "Budget is $500")}>
          Preset: real quote
        </Button>
      </div>

      {out && injected && (
        <div
          className="mt-5 grid gap-4 border-t border-rule pt-4 md:grid-cols-2"
          role="status"
          aria-live="polite"
        >
          <div>
            <p className="label">Engine claimed</p>
            <p className="mt-1 flex items-center gap-2">
              <StatusTag status={status} /> <span className="text-sm">{value}</span>
            </p>
            <p className="mt-1 font-mono text-[0.8rem] text-ink-2">“{quote || "(no quote)"}”</p>
          </div>
          <div>
            <p className="label">Brief shows</p>
            <p className="mt-1 flex items-center gap-2">
              <StatusTag status={injected.status} />
              <span className="text-sm">
                {injected.status === "missing" ? "treated as not stated" : injected.value}
              </span>
            </p>
            {injected.quote && (
              <p className="mt-1 font-mono text-[0.8rem] text-ink-2">
                verified: “{injected.quote}” at characters {injected.span?.start}–{injected.span?.end}
              </p>
            )}
          </div>
          <p className="text-[0.88rem] md:col-span-2">
            {dropped ? (
              <>
                <strong className="text-bad">Blocked by {dropped.rule}.</strong> {dropped.detail}
              </>
            ) : (
              <strong className="text-ok">
                Passed: the quote is in the request, word for word, and is not merely a vague word.
              </strong>
            )}
          </p>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label mb-1 block">{label}</span>
      {children}
    </label>
  );
}
