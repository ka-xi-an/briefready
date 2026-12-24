import { STATUS_META, type Status } from "@/lib/topics";
import { cn } from "@/lib/utils";

const styles: Record<Status, string> = {
  confirmed: "text-ok bg-ok-bg border-ok/40",
  unclear: "text-warn bg-warn-bg border-warn/40",
  missing: "text-bad bg-bad-bg border-bad/40 border-dashed",
};

export function StatusTag({
  status,
  className,
  small,
}: {
  status: Status;
  className?: string;
  small?: boolean;
}) {
  const m = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border font-semibold",
        small ? "px-1.5 py-px text-[0.75rem] leading-snug" : "px-2 py-0.5 text-[0.82rem] leading-snug",
        styles[status],
        className,
      )}
    >
      <span aria-hidden className="text-[0.9em] leading-none">
        {m.icon}
      </span>
      {m.label}
    </span>
  );
}
