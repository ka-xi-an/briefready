"use client";

import { useMemo, useRef, useState } from "react";
import { clamp01, ease, Reveal, seg, useMediaQuery, useScrollPaint } from "@/components/motion";
import { StatusTag } from "@/components/ui/status-tag";
import { analyzeSync } from "@/lib/analyze-sync";
import { segmentText } from "@/lib/brief";
import { topicStatus } from "@/lib/gate";
import { TOPIC_META, TOPICS } from "@/lib/topics";
import { cn } from "@/lib/utils";

const EXAMPLE = "Build a modern website quickly.";
const NUMBERS = [
  "None",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "All twelve",
];
const STEPS = ["Capture", "Analyse", "Generate", "Review"];
const TINT = { confirmed: "var(--color-ok-bg)", unclear: "var(--color-warn-bg)" } as const;

function useStory() {
  return useMemo(() => {
    const a = analyzeSync(EXAMPLE);
    const segments = segmentText(EXAMPLE, a.items);
    const words = segments
      .filter((s) => s.status)
      .map((s) => ({ ...s, status: s.status!, topic: a.items.find((i) => i.id === s.ids[0])!.topic }));
    const tiles = TOPICS.map((t) => ({
      topic: t,
      status: topicStatus(a.items, t),
      word: words.findIndex((w) => w.topic === t),
    }));
    const missing = tiles.filter((t) => t.status === "missing").length;
    const questions = a.questions.filter((q) => q.sendFirst);
    const beats = [
      {
        step: 0,
        at: 0,
        title: "It starts with a message.",
        body: "Five words from a client. The original stays on screen, untouched, so every claim can be checked against it.",
      },
      {
        step: 1,
        at: 0.1,
        title: "Mark what they said.",
        body: "Each phrase is Confirmed or Unclear, and tied to the client's exact words. “Website” is a decision. “Modern” is not.",
      },
      {
        step: 1,
        at: 0.5,
        title: `${NUMBERS[missing]} decisions are missing.`,
        body: "Twelve decisions are checked every time. The ones the client never mentioned stay empty. Nothing is guessed.",
      },
      {
        step: 2,
        at: 0.63,
        title: "Every gap becomes a question.",
        body: "Ordered by how much each one blocks the work, and written so you can paste them straight back.",
      },
      {
        step: 3,
        at: 0.86,
        title: "You press send. We don't.",
        body: "Edit anything, then copy it. Nothing goes to the client automatically, and the brief stays a draft until you say so.",
      },
    ];
    return { a, segments, words, tiles, questions, beats };
  }, []);
}

export function Story() {
  // short screens can't fit the pinned version
  const plain = useMediaQuery("(prefers-reduced-motion: reduce), (max-height: 559px)");
  return plain ? <PlainStory /> : <PinnedStory />;
}

function PinnedStory() {
  const { segments, words, tiles, questions, beats } = useStory();
  const root = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState(0);
  const paths = useRef<{ x0: number; y0: number; s0: number; x1: number; y1: number }[]>([]);
  const drop = useRef(0);

  const all = <T extends HTMLElement>(sel: string) =>
    Array.from(root.current?.querySelectorAll<T>(sel) ?? []);
  const flag = (el: HTMLElement, name: string, on: boolean) => {
    const v = on ? "true" : "false";
    if (el.dataset[name] !== v) el.dataset[name] = v;
  };

  const paint = (p: number) => {
    if (!bubble.current || !board.current) return;
    const wordEls = all("[data-word]");
    wordEls.forEach((el, i) => {
      const m = ease(seg(p, 0.1 + i * 0.045, 0.15 + i * 0.045));
      el.style.setProperty("--m", m.toFixed(3));
      flag(el, "tagged", m > 0.9);
      flag(el, "gone", p > 0.385 + i * 0.035);
    });
    const up = ease(seg(p, 0.27, 0.35));
    const leave = ease(seg(p, 0.62, 0.69));
    bubble.current.style.transform = `translateY(${((1 - up) * drop.current - leave * 60).toFixed(1)}px) scale(${(1 - up * 0.5).toFixed(3)})`;
    bubble.current.style.opacity = String(1 - leave);
    const show = ease(seg(p, 0.29, 0.37));
    board.current.style.transform = `translate(${(-leave * 14).toFixed(2)}%, ${((1 - show) * 70).toFixed(1)}px) scale(${(1 - leave * 0.14).toFixed(3)})`;
    board.current.style.opacity = String(show * (1 - leave));
    const landed: boolean[] = [];
    all("[data-flyer]").forEach((el, i) => {
      const a = 0.385 + i * 0.035;
      const raw = seg(p, a, a + 0.07);
      const t = ease(raw);
      const w = paths.current[i];
      landed[i] = raw > 0.97;
      if (!w) return;
      const s = w.s0 + (1 - w.s0) * t;
      el.style.transform = `translate(${(w.x0 + (w.x1 - w.x0) * t).toFixed(1)}px, ${(w.y0 + (w.y1 - w.y0) * t - Math.sin(Math.PI * t) * 46).toFixed(1)}px) scale(${s.toFixed(3)}) rotate(${(Math.sin(Math.PI * t) * (i % 2 ? 7 : -7)).toFixed(1)}deg)`;
      el.style.opacity = raw > 0 ? "1" : "0";
    });
    let gap = 0;
    all("[data-tile]").forEach((el, i) => {
      const t = tiles[i];
      const on = t.word >= 0 ? landed[t.word] : p > 0.51 + gap++ * 0.009;
      const v = on ? t.status : "none";
      if (el.dataset.status !== v) el.dataset.status = v;
      flag(el, "hit", t.word >= 0 && on && p < 0.5);
    });
    all("[data-q]").forEach((el, i) => flag(el, "on", p > 0.66 + i * 0.032));
    all("[data-stamp]").forEach((el) => flag(el, "on", p > 0.89));
    all("[data-step]").forEach((el, i) => {
      const from = [0, 0.1, 0.63, 0.86][i];
      const to = [0.1, 0.63, 0.86, 1][i];
      el.style.transform = `scaleX(${seg(p, from, to).toFixed(3)})`;
    });
    let b = 0;
    beats.forEach((x, i) => {
      if (p >= x.at) b = i;
    });
    setBeat(b);
  };

  const measure = () => {
    if (!scene.current || !bubble.current || !board.current) return;
    drop.current = Math.max(0, (scene.current.offsetHeight - bubble.current.offsetHeight) / 2 - 24);
    board.current.style.top = `${Math.round(bubble.current.offsetHeight * 0.5 + 16)}px`;
    paint(0.38);
    const origin = board.current.getBoundingClientRect();
    const flyers = all("[data-flyer]");
    paths.current = all("[data-word]").map((el, i) => {
      const from = el.getBoundingClientRect();
      const land = board.current!.querySelector(`[data-land="${i}"]`)?.getBoundingClientRect();
      const own = flyers[i];
      return {
        x0: from.left - origin.left,
        y0: from.top - origin.top,
        s0: from.height / own.offsetHeight,
        x1: (land?.left ?? 0) - origin.left,
        y1: (land?.top ?? 0) - origin.top,
      };
    });
  };

  useScrollPaint(
    root,
    (el) => {
      const r = el.getBoundingClientRect();
      return clamp01(-r.top / (r.height - window.innerHeight));
    },
    paint,
    measure,
  );

  const step = beats[beat].step;
  return (
    <section
      ref={root}
      id="story"
      aria-labelledby="story-h"
      className="story no-print h-[640vh]"
      data-tone={step === 2 ? "violet" : step === 3 ? "ink" : "paper"}
    >
      <h2 id="story-h" className="sr-only">
        How a request becomes a brief
      </h2>
      <div className="sticky top-0 mx-auto grid h-svh max-w-[1240px] grid-rows-[auto_1fr] gap-x-14 gap-y-4 overflow-clip px-5 pb-6 pt-21 md:px-8 lg:grid-cols-[21rem_1fr] lg:grid-rows-1 lg:items-center lg:pb-10">
        <div>
          <ol className="grid grid-cols-4 gap-2 lg:mb-10" aria-label="Stages">
            {STEPS.map((s, i) => (
              <li key={s} aria-current={i === step ? "step" : undefined}>
                <span className="block h-1 overflow-clip bg-current/20">
                  <span
                    data-step
                    className="block h-full origin-left bg-current"
                    style={{ transform: "scaleX(0)" }}
                  />
                </span>
                <span
                  className={cn(
                    "mt-1.5 block text-[0.78rem] font-semibold transition-opacity",
                    i === step ? "opacity-100" : "opacity-70",
                  )}
                >
                  {s}
                </span>
              </li>
            ))}
          </ol>
          <div className="relative mt-4 h-36 lg:mt-0 lg:h-80">
            {beats.map((b, i) => (
              <div key={b.title} className="beat absolute inset-x-0 top-0" data-on={i === beat}>
                <h3 className="font-display text-[1.65rem] leading-[1.02] lg:text-[2.9rem]">{b.title}</h3>
                <p className="mt-2 text-[0.95rem] leading-snug lg:mt-5 lg:text-[1.06rem] lg:leading-relaxed">
                  {b.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div ref={scene} aria-hidden className="relative h-full min-h-0 lg:h-[min(76vh,42rem)]">
          <div
            ref={bubble}
            className="bubble absolute left-0 top-0 z-10 w-fit origin-top-left px-6 pb-9 pt-2 text-ink lg:px-9 lg:pb-16 lg:pt-7"
          >
            <p className="text-[1.7rem] font-semibold leading-[2.3] lg:whitespace-nowrap lg:text-[clamp(2.2rem,3.4vw,3.15rem)] lg:leading-[1.3] tracking-[-0.03em]">
              {segments.map((s) => {
                const i = words.findIndex((w) => w.start === s.start);
                if (i < 0) return <span key={s.start}>{s.text}</span>;
                return (
                  <span
                    key={s.start}
                    data-word
                    className="story-word"
                    style={{ ["--mark" as string]: TINT[words[i].status] }}
                  >
                    <span>{s.text}</span>
                    <StatusTag status={words[i].status} small className="story-tag tracking-normal" />
                  </span>
                );
              })}
            </p>
          </div>

          <div ref={board} className="absolute z-20 inset-x-0 bottom-0 opacity-0">
            <div className="grid h-full grid-cols-3 grid-rows-4 gap-2 lg:grid-cols-4 lg:grid-rows-3 lg:gap-3">
              {tiles.map((t) => (
                <div key={t.topic} data-tile data-status="none" className="tile relative p-2 lg:p-4">
                  <p className="text-[0.78rem] font-semibold leading-tight lg:text-[0.98rem]">
                    {TOPIC_META[t.topic].label}
                  </p>
                  {t.word >= 0 ? (
                    <span
                      data-land={t.word}
                      className="absolute bottom-2 left-2 h-7 w-4 lg:bottom-4 lg:left-4 lg:h-9"
                    />
                  ) : (
                    <p className="tile-empty absolute bottom-2 left-2 text-[0.78rem] lg:bottom-4 lg:left-4 lg:text-[0.95rem]">
                      Not said
                    </p>
                  )}
                </div>
              ))}
            </div>
            {words.map((w) => (
              <span
                key={w.start}
                data-flyer
                className="absolute left-0 top-0 h-7 origin-top-left rounded-[3px] px-1.5 text-[0.95rem] font-semibold leading-7 text-ink opacity-0 will-change-transform lg:h-9 lg:px-2 lg:text-[1.3rem] lg:leading-9"
                style={{ background: TINT[w.status] }}
              >
                {w.text}
              </span>
            ))}
          </div>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-end justify-center gap-2.5 lg:gap-3.5">
            {questions.map((q, i) => (
              <p
                key={q.id}
                data-q
                className="story-q bubble bubble-mine max-w-[34rem] px-5 py-3 text-[0.95rem] leading-snug text-ink lg:px-6 lg:py-4 lg:text-[1.12rem]"
                style={{ marginRight: `${(i % 3) * 1.6}rem` }}
              >
                {q.text}
              </p>
            ))}
            <p
              data-stamp
              className="stamp absolute bottom-[6%] left-0 rounded-[6px] border-4 border-sun bg-ink px-5 py-2 font-display text-[1.7rem] text-sun lg:text-[3.2rem]"
            >
              Draft
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function PlainStory() {
  const { tiles, words, questions, beats } = useStory();
  return (
    <section
      id="story"
      aria-labelledby="story-h"
      className="no-print mx-auto max-w-[1240px] px-5 py-20 md:px-8"
    >
      <h2 id="story-h" className="max-w-3xl font-display text-4xl leading-none">
        How a request becomes a brief
      </h2>
      <p className="bubble mt-8 w-fit px-6 py-4 text-2xl font-semibold">{EXAMPLE}</p>
      <div className="mt-12 space-y-14">
        {beats.map((b, i) => (
          <Reveal key={b.title} className="grid gap-6 border-t border-ink pt-5 lg:grid-cols-[21rem_1fr]">
            <div>
              <p className="label">{STEPS[b.step]}</p>
              <h3 className="mt-1 font-display text-2xl leading-tight">{b.title}</h3>
              <p className="mt-2">{b.body}</p>
            </div>
            {i === 1 && (
              <ul className="space-y-2">
                {words.map((w) => (
                  <li key={w.start} className="flex items-center gap-3">
                    <StatusTag status={w.status} /> <span className="font-semibold">“{w.text}”</span>{" "}
                    <span className="text-ink-2">{TOPIC_META[w.topic].label}</span>
                  </li>
                ))}
              </ul>
            )}
            {i === 2 && (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {tiles.map((t) => (
                  <li key={t.topic} data-status={t.status} className="tile p-3 text-[0.9rem] font-semibold">
                    {TOPIC_META[t.topic].label}
                    <span className="block font-normal">
                      {t.word >= 0 ? `“${words[t.word].text}”` : "Not said"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {i === 3 && (
              <ol className="list-decimal space-y-2 pl-5">
                {questions.map((q) => (
                  <li key={q.id}>{q.text}</li>
                ))}
              </ol>
            )}
          </Reveal>
        ))}
      </div>
    </section>
  );
}
