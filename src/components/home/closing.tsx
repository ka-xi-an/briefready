"use client";

import { useRef } from "react";
import { clamp01, seg, useMediaQuery, useScrollPaint } from "@/components/motion";

const LINE = "If the client didn't say it, the brief won't pretend they did.";

export function Closing() {
  const ref = useRef<HTMLElement>(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const words = LINE.split(" ");
  useScrollPaint(
    ref,
    (el) => {
      const r = el.getBoundingClientRect();
      return clamp01((window.innerHeight * 0.92 - r.top) / (window.innerHeight * 0.8));
    },
    (p) => {
      ref.current?.querySelectorAll<HTMLElement>("[data-w]").forEach((el, i) => {
        el.style.opacity = still
          ? "1"
          : (0.16 + 0.84 * seg(p, (i / words.length) * 0.8, (i / words.length) * 0.8 + 0.2)).toFixed(3);
      });
    },
  );
  return (
    <section ref={ref} className="no-print mt-32 bg-sun">
      <div className="mx-auto max-w-[1400px] px-5 py-24 md:px-8 md:py-36">
        <p className="font-display text-[clamp(2.6rem,8.4vw,7.8rem)] leading-[0.94]">
          {words.map((w, i) => (
            <span key={i} data-w>
              {w}{" "}
            </span>
          ))}
        </p>
        <a
          href="#capture"
          className="mt-12 inline-flex h-13 items-center rounded-[4px] bg-ink px-7 text-[1.05rem] font-semibold text-white transition-colors hover:bg-violet"
        >
          Try it on your own message
        </a>
      </div>
    </section>
  );
}
