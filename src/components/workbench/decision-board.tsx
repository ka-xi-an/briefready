import { topicStatus } from "@/lib/gate";
import type { BriefItem } from "@/lib/schema";
import { STATUS_META, STATUSES, TOPIC_META, TOPICS } from "@/lib/topics";

export function DecisionBoard({ items, onPick }: { items: BriefItem[]; onPick: (id: string) => void }) {
  const tiles = TOPICS.map((topic) => {
    const status = topicStatus(items, topic);
    return { topic, status, item: items.find((i) => i.topic === topic && i.status === status) };
  });
  const count = (s: (typeof STATUSES)[number]) => tiles.filter((x) => x.status === s).length;
  return (
    <div className="no-print mb-12">
      <p className="mb-4 font-display text-[clamp(1.5rem,3.2vw,2.5rem)] leading-tight">
        <span className="text-ok">{count("confirmed")} confirmed</span>,{" "}
        <span className="text-warn">{count("unclear")} unclear</span>,{" "}
        <span className="text-bad">{count("missing")} missing</span>.
      </p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map(({ topic, status, item }, i) => (
          <li key={topic} className="pop" style={{ ["--d" as string]: `${i * 45}ms` }}>
            <button
              type="button"
              disabled={!item}
              onClick={() => item && onPick(item.id)}
              data-status={status}
              className="tile flex h-full min-h-24 w-full flex-col justify-between gap-2 p-3 text-left enabled:hover:-translate-y-1"
            >
              <span className="text-[0.9rem] font-semibold leading-tight">{TOPIC_META[topic].label}</span>
              <span className="line-clamp-2 text-[0.82rem] leading-snug">
                <span aria-hidden>{STATUS_META[status].icon} </span>
                {status !== "missing" && <span className="sr-only">{STATUS_META[status].label}. </span>}
                {status !== "missing" && item?.quote
                  ? `“${item.quote}”`
                  : (status !== "missing" && item?.value) || STATUS_META[status].label}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
