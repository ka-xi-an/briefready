"use client";

import { StatusTag } from "@/components/ui/status-tag";
import type { BriefItem } from "@/lib/schema";
import { STATUSES, TOPICS, TOPIC_META, type Status } from "@/lib/topics";
import { cn } from "@/lib/utils";

export function BriefPanel({
  items,
  activeId,
  onActive,
  onChange,
  onPick,
}: {
  items: BriefItem[];
  activeId: string | null;
  onActive: (id: string | null) => void;
  onChange: (id: string, patch: Partial<BriefItem>) => void;
  onPick: (id: string) => void;
}) {
  const counts = STATUSES.map((s) => ({ s, n: items.filter((i) => i.status === s).length }));
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Summary">
        {counts.map(({ s, n }) => (
          <span key={s} className="flex items-center gap-2 text-sm">
            <StatusTag status={s} small />
            <span className="font-mono text-ink-2">{n}</span>
          </span>
        ))}
        <span className="label ml-auto">Every field is editable</span>
      </div>

      <div className="divide-y divide-rule border-y border-rule">
        {TOPICS.map((t) => {
          const mine = items.filter((i) => i.topic === t);
          if (!mine.length) return null;
          return (
            <section
              key={t}
              aria-label={TOPIC_META[t].label}
              className="grid gap-x-6 py-4 md:grid-cols-[9.5rem_1fr]"
            >
              <h3 className="label pt-2.5">{TOPIC_META[t].label}</h3>
              <div className="space-y-2">
                {mine.map((it) => (
                  <ItemRow
                    key={it.id}
                    item={it}
                    active={activeId === it.id}
                    onActive={onActive}
                    onChange={onChange}
                    onPick={onPick}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ItemRow({
  item,
  active,
  onActive,
  onChange,
  onPick,
}: {
  item: BriefItem;
  active: boolean;
  onActive: (id: string | null) => void;
  onChange: (id: string, patch: Partial<BriefItem>) => void;
  onPick: (id: string) => void;
}) {
  const setStatus = (status: Status) => {
    onChange(item.id, { status, edited: true, origin: item.quote ? item.origin : "user" });
  };
  return (
    <div
      id={`item-${item.id}`}
      className={cn(
        "item -mx-3 px-3 py-2.5 transition-colors",
        item.status === "missing" && "border border-dashed border-bad/40",
      )}
      data-active={active}
      onMouseEnter={() => onActive(item.id)}
      onMouseLeave={() => onActive(null)}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <StatusTag status={item.status} />
        <span className="text-[0.95rem] font-semibold">{item.label}</span>
        {item.edited && (
          <span className="label rounded-[2px] border border-rule px-1.5 py-px">edited by you</span>
        )}
        <label className="ml-auto flex items-center gap-2 text-[0.8rem] text-ink-2">
          <span className="sr-only md:not-sr-only">Status</span>
          <select
            aria-label={`Status of ${item.label}`}
            value={item.status}
            onChange={(e) => setStatus(e.target.value as Status)}
            className="h-8 rounded-[4px] border border-rule bg-sheet px-2 text-[0.82rem] text-ink"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-2 block">
        <span className="sr-only">Value for {item.label}</span>
        <textarea
          value={item.value}
          rows={1}
          placeholder={item.status === "missing" ? "To be confirmed: type the client's answer here" : "Value"}
          onChange={(e) => onChange(item.id, { value: e.target.value, edited: true })}
          onFocus={() => onActive(item.id)}
          className="field-sizing-content w-full resize-none border-b border-transparent bg-transparent py-1 text-[0.95rem] outline-none placeholder:italic placeholder:text-ink-2/70 hover:border-rule focus:border-violet"
        />
      </label>

      {item.quote ? (
        <p className="mt-1 text-[0.85rem] text-ink-2">
          <span className="label mr-2">Client said</span>
          <button
            type="button"
            onClick={() => onPick(item.id)}
            className="font-mono text-[0.82rem] text-ink underline decoration-rule underline-offset-4 hover:decoration-violet"
            title="Show in the original request"
          >
            “{item.quote}”
          </button>
        </p>
      ) : (
        item.status === "missing" && (
          <p className="mt-1 text-[0.85rem] text-ink-2">Not in the request, so it becomes a question.</p>
        )
      )}
      {item.status !== "confirmed" && item.reason && (
        <p className="mt-1 text-[0.85rem] text-ink-2">{item.reason}</p>
      )}
      {item.gateNote && (
        <p className="mt-1.5 flex gap-2 text-[0.8rem] text-ink-2">
          <span className="label shrink-0 pt-px text-violet">Evidence gate</span>
          <span>{item.gateNote}</span>
        </p>
      )}
    </div>
  );
}
