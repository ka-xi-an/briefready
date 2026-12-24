"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#capture", label: "Workbench", short: "Workbench" },
  { href: "/improvements", label: "Improvements", short: "Results" },
  { href: "/progress", label: "Round 1 to 2", short: "Progress" },
];

export function Header() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 24);
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${room > 0 ? window.scrollY / room : 0})`;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [path]);

  const onSun = path === "/" && !scrolled;
  return (
    <header
      className={cn(
        "no-print sticky top-0 z-40 transition-colors duration-300",
        onSun ? "bg-sun" : "bg-sheet",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-5 md:px-8">
        <Link href="/" className="logo-link flex items-center gap-2.5" aria-label="BriefReady home">
          <Logo className="h-9 w-auto" />
          <span className="font-display text-[1.2rem] max-[430px]:sr-only">BriefReady</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 text-[0.92rem] font-semibold md:gap-2">
          {LINKS.map((l) => {
            const active = path === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-[4px] px-2.5 py-1.5 transition-colors md:px-3",
                  active ? "bg-ink text-white" : "hover:bg-ink/10",
                )}
              >
                <span className="sm:hidden">{l.short}</span>
                <span className="hidden sm:inline">{l.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <span
        ref={bar}
        aria-hidden
        className="absolute inset-x-0 bottom-0 block h-[3px] origin-left bg-violet"
        style={{ transform: "scaleX(0)" }}
      />
    </header>
  );
}
