"use client";

import { useRef } from "react";
import { clamp01, useMediaQuery, useScrollPaint } from "@/components/motion";
import { VAGUE_LEXICON } from "@/lib/engines/lexicon";
import { TOPIC_META } from "@/lib/topics";

const WORDS = ["modern", "ASAP", "cheap", "a few pages", "bug-free"].flatMap((word) => {
  const hit = VAGUE_LEXICON.find((v) => v.re.test(word));
  return hit
    ? [
        {
          word,
          topic: TOPIC_META[hit.topic].label,
          hides: hit.undefinedWhat,
          ask: TOPIC_META[hit.topic].clarify(word),
        },
      ]
    : [];
});

export function FocusReel() {
  const ref = useRef<HTMLElement>(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  useScrollPaint(
    ref,
    () => window.scrollY,
    () => {
      const mid = window.innerHeight * 0.52;
      ref.current?.querySelectorAll<HTMLElement>("[data-row]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        const away = Math.abs(r.top + r.height / 2 - mid) / (window.innerHeight * 0.42);
        el.style.setProperty("--f", still ? "1" : clamp01(1.35 - away * 1.35).toFixed(3));
      });
    },
  );

  return (
    <section ref={ref} aria-labelledby="reel-h" className="no-print overflow-x-clip py-28 md:py-40">
      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        <h2 id="reel-h" className="max-w-3xl font-display text-[clamp(2rem,4.6vw,3.9rem)] leading-[1]">
          Some words sound like answers. Look closer.
        </h2>
        <ul className="mt-[12vh]">
          {WORDS.map((w) => (
            <li
              key={w.word}
              data-row
              className="grid items-center gap-x-10 gap-y-3 py-[7vh] md:grid-cols-[1.5fr_1fr]"
            >
              <p className="focus-word whitespace-nowrap font-display text-[clamp(3.1rem,7.8vw,7rem)] leading-none">
                {w.word}
              </p>
              <div className="focus-note max-w-sm">
                <p className="font-semibold text-warn">{w.hides}</p>
                <p className="bubble bubble-mine mt-3 bg-violet px-5 py-3.5 text-white">{w.ask}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
