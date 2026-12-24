"use client";

import { useEffect, useState } from "react";
import { TOPIC_META, TOPICS } from "@/lib/topics";

export function Waiting({ local, ai }: { local: boolean; ai: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mt-6">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-display text-2xl" role="status">
          Reading for twelve decisions
        </span>
        <span className="font-mono text-sm text-ink-2" aria-hidden>
          {seconds} s
        </span>
      </p>
      {ai && (
        <p className="mt-1 text-[0.92rem] text-ink-2">
          {local
            ? "The model is running on your own machine. It usually takes around 40 seconds."
            : "Waiting for the AI service. If it fails, the offline rules take over and the page tells you."}
        </p>
      )}
      <ul aria-hidden className="mt-4 flex flex-wrap gap-1.5">
        {TOPICS.map((t, i) => (
          <li
            key={t}
            className="tile waiting-tile px-2.5 py-1 text-[0.82rem] font-semibold"
            style={{ ["--d" as string]: `${i * 300}ms` }}
          >
            {TOPIC_META[t].label}
          </li>
        ))}
      </ul>
    </div>
  );
}
