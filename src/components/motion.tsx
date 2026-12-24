"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

export function useScrollPaint(
  ref: RefObject<HTMLElement | null>,
  read: (el: HTMLElement) => number,
  paint: (p: number) => void,
  setup?: () => void,
) {
  const fns = useRef({ read, paint, setup });
  useEffect(() => {
    fns.current = { read, paint, setup };
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    let now = fns.current.read(el);
    const tick = () => {
      const goal = fns.current.read(el);
      now += (goal - now) * 0.16;
      if (Math.abs(goal - now) < 0.0004) now = goal;
      fns.current.paint(now);
      frame = now === goal ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const remeasure = () => {
      fns.current.setup?.();
      now = fns.current.read(el);
      fns.current.paint(now);
    };
    remeasure();
    document.fonts?.ready.then(remeasure);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", remeasure);
    };
  }, [ref]);
}

export function Reveal({
  children,
  className,
  delay = 0,
  plain,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  plain?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.classList.add("in");
        io.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={cn(!plain && "reveal", className)}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
