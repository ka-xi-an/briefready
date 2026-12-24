"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCopy } from "@/components/ui/toast";
import { questionsToText } from "@/lib/brief";
import type { ClientQuestion } from "@/lib/schema";
import { TOPIC_META } from "@/lib/topics";

const PRIORITY_LABEL = { high: "High", medium: "Medium", low: "Low" } as const;

export function QuestionsPanel({
  questions,
  onChange,
}: {
  questions: ClientQuestion[];
  onChange: (q: ClientQuestion[]) => void;
}) {
  const copy = useCopy();
  const [draft, setDraft] = useState("");
  const renumber = (qs: ClientQuestion[]) => qs.map((q, i) => ({ ...q, sendFirst: i < 5 }));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= questions.length) return;
    const next = [...questions];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(renumber(next));
  };
  const add = () => {
    const t = draft.trim();
    if (t.length < 5) return;
    onChange(
      renumber([
        ...questions,
        {
          id: `u${Date.now()}`,
          topic: "features",
          text: t,
          priority: "medium",
          origin: "user",
          sendFirst: false,
        },
      ]),
    );
    setDraft("");
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-ink-2">
          Ordered by how much each blocks development. The first five are the ones to send first.
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => copy(questionsToText(questions.slice(0, 5)), "Top 5 questions")}
        >
          Copy top 5
        </Button>
        <Button
          size="sm"
          onClick={() => copy(questionsToText(questions), `All ${questions.length} questions`)}
        >
          Copy all
        </Button>
      </div>

      <ol className="border-y border-rule">
        {questions.map((q, i) => (
          <li
            key={q.id}
            className="grid grid-cols-[2rem_1fr_auto] items-start gap-x-3 border-b border-rule py-3 last:border-b-0"
          >
            <span className="pt-1.5 font-mono text-sm text-ink-2">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <label className="block">
                <span className="sr-only">Question {i + 1}</span>
                <textarea
                  value={q.text}
                  rows={1}
                  onChange={(e) =>
                    onChange(questions.map((x) => (x.id === q.id ? { ...x, text: e.target.value } : x)))
                  }
                  className="field-sizing-content w-full resize-none border-b border-transparent bg-transparent py-1 text-[0.95rem] outline-none hover:border-rule focus:border-violet"
                />
              </label>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[0.78rem] text-ink-2">
                <span className="label">{TOPIC_META[q.topic].label}</span>
                <span className="label">{PRIORITY_LABEL[q.priority]} priority</span>
                {q.sendFirst && (
                  <span className="label rounded-[2px] bg-ink px-1.5 py-px text-white">Send first</span>
                )}
              </p>
            </div>
            <div className="flex">
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Move question ${i + 1} up`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                ↑
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Move question ${i + 1} down`}
                disabled={i === questions.length - 1}
                onClick={() => move(i, 1)}
              >
                ↓
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Delete question ${i + 1}`}
                onClick={() => onChange(renumber(questions.filter((x) => x.id !== q.id)))}
              >
                ✕
              </Button>
            </div>
          </li>
        ))}
        {questions.length === 0 && (
          <li className="py-6 text-sm text-ink-2">No questions left. Add one below if you need it.</li>
        )}
      </ol>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label className="flex-1">
          <span className="sr-only">Add your own question</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add your own question…"
            className="h-9 w-full rounded-[4px] border border-rule bg-sheet px-3 text-[0.92rem] outline-none focus:border-violet"
          />
        </label>
        <Button type="submit" size="sm" variant="outline" className="h-9" disabled={draft.trim().length < 5}>
          Add
        </Button>
      </form>
    </div>
  );
}
