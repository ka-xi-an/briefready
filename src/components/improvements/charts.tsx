import { StatusTag } from "@/components/ui/status-tag";
import type { Summary } from "@/lib/eval/metrics";
import type { Status } from "@/lib/topics";
import { cn, pct } from "@/lib/utils";

export function MeterRow({
  label,
  value,
  target,
  muted,
}: {
  label: string;
  value: number;
  target: number;
  muted?: boolean;
}) {
  const ok = value >= target;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <p className={cn("text-[0.9rem]", muted && "text-ink-2")}>{label}</p>
        <p className="shrink-0 font-mono text-sm">
          <span className="text-xl font-semibold">{pct(value)}</span>{" "}
          <span className="text-ink-2">/ target {pct(target)}</span>
        </p>
      </div>
      <div
        className="relative mt-1.5 h-3 bg-paper-2"
        role="img"
        aria-label={`${pct(value)} against a target of ${pct(target)}`}
      >
        <div
          className={cn("grow h-full", muted ? "bg-ink-2/60" : ok ? "bg-ok" : "bg-warn")}
          style={{ width: `${Math.min(100, value * 100)}%` }}
        />
        <div
          className="absolute -top-1 h-5 w-[3px] bg-ink"
          style={{ left: `calc(${target * 100}% - 3px)` }}
        />
      </div>
      {!muted && (
        <p className={cn("mt-1 text-[0.85rem] font-semibold", ok ? "text-ok" : "text-warn")}>
          {ok ? "✓ meets target" : "! below target"}
        </p>
      )}
    </div>
  );
}

export function SplitRows({
  label,
  all,
  dev,
  held,
  target,
}: {
  label: string;
  all: number;
  dev: number;
  held: number;
  target: number;
}) {
  return (
    <div className="space-y-3">
      <p className="text-[0.9rem] font-semibold">{label}</p>
      <MeterRow label="All 30 cases" value={all} target={target} />
      <MeterRow label="Dev set (20): engine was built looking at these" value={dev} target={target} muted />
      <MeterRow label="Held-out set (10): not tuned on" value={held} target={target} />
    </div>
  );
}

export function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-[4px] bg-sheet p-4">
      <p className="label">{label}</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
      {note && <p className="mt-1 text-[0.84rem] leading-snug text-ink-2">{note}</p>}
    </div>
  );
}

export function Confusion({ summary }: { summary: Summary }) {
  const S: Status[] = ["confirmed", "unclear", "missing"];
  return (
    <div className="overflow-x-auto">
      <p className="label mb-2">Confusion matrix: rows = answer key, columns = engine</p>
      <table className="w-full min-w-[26rem] border-collapse text-center text-sm">
        <thead>
          <tr>
            <th className="p-2" />
            {S.map((s) => (
              <th key={s} className="p-2">
                <StatusTag status={s} small />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {S.map((a) => (
            <tr key={a}>
              <th className="p-2 text-left">
                <StatusTag status={a} small />
              </th>
              {S.map((b) => (
                <td
                  key={b}
                  className={cn(
                    "border border-rule p-2 font-mono",
                    a === b
                      ? "bg-paper-2 font-semibold"
                      : summary.accuracy.confusion[a][b] > 0
                        ? "bg-bad-bg text-bad"
                        : "text-ink-2",
                  )}
                >
                  {summary.accuracy.confusion[a][b]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
