"use client";

import { useRef } from "react";
import { useMediaQuery, useScrollPaint } from "@/components/motion";
import { SAMPLE_EVENT, SAMPLES } from "@/lib/samples";
import { cn } from "@/lib/utils";

const PLACE = [
  { cls: "lg:mt-24", speed: 0.5 },
  { cls: "lg:mt-6", speed: 0.9 },
  { cls: "hidden sm:block lg:mt-28", speed: 0.35 },
  { cls: "hidden lg:block lg:mt-0", speed: 1.1 },
];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  useScrollPaint(
    ref,
    () => window.scrollY,
    (y) => {
      if (still || y > window.innerHeight * 1.3) return;
      ref.current?.querySelectorAll<HTMLElement>("[data-speed]").forEach((el) => {
        el.style.transform = `translateY(${(-y * 0.32 * Number(el.dataset.speed)).toFixed(1)}px)`;
      });
    },
  );

  return (
    <section ref={ref} className="no-print relative -mt-16 overflow-clip bg-sun pt-16">
      <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-[1400px] flex-col px-5 pt-8 md:px-8 md:pt-10">
        <h1 className="font-display text-[clamp(2.4rem,8.3vw,7.7rem)] leading-[0.93]">
          <span className="rise block">
            Turn <span className="vague">vague</span> requests
          </span>
          <span className="rise block" style={{ ["--d" as string]: "110ms" }}>
            into crystal-clear
          </span>
          <span className="rise block" style={{ ["--d" as string]: "220ms" }}>
            briefs.
          </span>
        </h1>

        <div className="mt-7 grid gap-6 md:-mt-[3.4vw] md:ml-auto md:w-[min(46%,34rem)]">
          <p className="rise text-[1.08rem] leading-relaxed" style={{ ["--d" as string]: "380ms" }}>
            Paste what the client sent. BriefReady separates what they said, quoted and checkable, from what
            is still unknown. Then it writes the questions to send back.
          </p>
          <p
            className="rise flex flex-wrap items-center gap-x-6 gap-y-3"
            style={{ ["--d" as string]: "460ms" }}
          >
            <a
              href="#capture"
              className="inline-flex h-13 items-center rounded-[4px] bg-ink px-7 text-[1.05rem] font-semibold text-white transition-colors hover:bg-violet"
            >
              Paste a request
            </a>
            <a
              href="#story"
              className="font-semibold underline decoration-2 underline-offset-[6px] hover:decoration-violet"
            >
              Watch one get taken apart
            </a>
          </p>
        </div>

        <div className="mt-auto pt-10">
          <p className="mb-3 text-[0.85rem] font-semibold">Demo messages. Pick one to load it.</p>
          <ul className="-mb-6 grid items-start gap-4 sm:grid-cols-3 lg:h-64 lg:grid-cols-4">
            {SAMPLES.slice(0, 4).map((s, i) => (
              <li
                key={s.id}
                data-speed={PLACE[i].speed}
                className={cn("will-change-transform", PLACE[i].cls)}
              >
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent(SAMPLE_EVENT, { detail: s.id }))}
                  className="bubble pop block w-full p-5 pb-6 text-left transition-colors hover:bg-ink hover:text-white"
                  style={{ ["--d" as string]: `${700 + i * 260}ms` }}
                >
                  <span className="line-clamp-4 text-[1rem] leading-snug">{s.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
