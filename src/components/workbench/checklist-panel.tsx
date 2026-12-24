"use client";

import { Button } from "@/components/ui/button";
import { useCopy } from "@/components/ui/toast";
import { checklistToText } from "@/lib/brief";
import type { ChecklistEntry } from "@/lib/schema";
import { cn } from "@/lib/utils";

export function ChecklistPanel({ list }: { list: ChecklistEntry[] }) {
  const copy = useCopy();
  const stated = list.filter((c) => c.state === "stated").length;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <p className="text-sm text-ink-2">
          <span className="font-mono text-ink">{stated}</span> stated by the client ·{" "}
          <span className="font-mono text-ink">{list.length - stated}</span> to be confirmed
        </p>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          onClick={() => copy(checklistToText(list), "Checklist")}
        >
          Copy checklist
        </Button>
      </div>
      <ul className="border-y border-rule">
        {list.map((c) => (
          <li key={c.id} className="flex items-start gap-3 border-b border-rule py-2.5 last:border-b-0">
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border font-mono text-xs",
                c.state === "stated" ? "border-ok bg-ok-bg text-ok" : "border-dashed border-bad text-bad",
              )}
            >
              {c.state === "stated" ? "✓" : "—"}
            </span>
            <div>
              <p className="text-[0.95rem]">
                <span className="sr-only">{c.state === "stated" ? "Stated: " : "To be confirmed: "}</span>
                {c.label}
              </p>
              {c.note && <p className="text-[0.8rem] text-ink-2">{c.note}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
