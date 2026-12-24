"use client";

import { useMemo } from "react";
import { segmentText } from "@/lib/brief";
import type { BriefItem } from "@/lib/schema";

export function AnnotatedText({
  text,
  items,
  activeId,
  onActive,
  onPick,
}: {
  text: string;
  items: BriefItem[];
  activeId: string | null;
  onActive: (id: string | null) => void;
  onPick: (id: string) => void;
}) {
  const segs = useMemo(() => segmentText(text, items), [text, items]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  return (
    <p
      className="whitespace-pre-wrap break-words text-[1.15rem] font-medium leading-[1.75] md:text-[1.3rem]"
      data-testid="original-text"
    >
      {segs.map((s) => {
        if (!s.status) return <span key={s.start}>{s.text}</span>;
        const first = byId.get(s.ids[0]);
        const label = s.ids
          .map((id) => byId.get(id)?.label)
          .filter(Boolean)
          .join("; ");
        return (
          <mark
            key={s.start}
            className="hl"
            data-status={s.status}
            data-space={s.text.trim() ? undefined : "true"}
            data-active={activeId !== null && s.ids.includes(activeId) ? "true" : "false"}
            tabIndex={0}
            role="button"
            aria-label={`${s.status === "confirmed" ? "Confirmed" : "Unclear"}: ${label}. Quote: ${s.text}`}
            onMouseEnter={() => onActive(s.ids[0])}
            onMouseLeave={() => onActive(null)}
            onFocus={() => onActive(s.ids[0])}
            onBlur={() => onActive(null)}
            onClick={() => first && onPick(first.id)}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && first) {
                e.preventDefault();
                onPick(first.id);
              }
            }}
          >
            {s.text}
          </mark>
        );
      })}
    </p>
  );
}
