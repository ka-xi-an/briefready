import type { BriefItem, ChecklistEntry, ClientQuestion } from "@/lib/schema";
import { STATUS_META, TOPICS, type Status } from "@/lib/topics";

export interface Segment {
  text: string;
  start: number;
  ids: string[];
  status: Exclude<Status, "missing"> | null;
}

export function segmentText(text: string, items: Pick<BriefItem, "id" | "status" | "span">[]): Segment[] {
  const quotes = items.flatMap((i) =>
    i.status !== "missing" && i.span ? [{ id: i.id, status: i.status, ...i.span }] : [],
  );
  const cuts = [...new Set([0, text.length, ...quotes.flatMap((q) => [q.start, q.end])])].sort(
    (a, b) => a - b,
  );

  return cuts.slice(1).map((end, i) => {
    const start = cuts[i];
    const here = quotes.filter((q) => q.start <= start && q.end >= end);
    // unclear wins on overlap
    const status = here.find((q) => q.status === "unclear")?.status ?? here[0]?.status ?? null;
    return { text: text.slice(start, end), start, ids: here.map((q) => q.id), status };
  });
}

export function questionsToText(questions: ClientQuestion[]): string {
  if (!questions.length) return "";
  const lines = questions.map((q, i) => `${i + 1}. ${q.text.trim()}`);
  return `Hi! Before I start, a few quick questions so I build exactly what you need:\n\n${lines.join("\n")}\n\nThanks!`;
}

export function checklistToText(list: ChecklistEntry[]): string {
  return list
    .map((c) => (c.state === "stated" ? `[x] ${c.label}` : `[ ] ${c.label}${c.note ? `  (${c.note})` : ""}`))
    .join("\n");
}

export function briefToMarkdown(
  original: string,
  items: BriefItem[],
  questions: ClientQuestion[],
  checklist: ChecklistEntry[],
  meta: { engine: string },
): string {
  const lines = [
    "# Project brief (DRAFT for review)",
    "",
    `> Prepared with BriefReady · ${meta.engine}. This is a draft. Items marked Unclear or Missing are NOT agreed requirements.`,
    "",
    "## Original request",
    "",
    ...original.split("\n").map((l) => `> ${l}`),
    "",
    "## Brief",
    "",
  ];
  for (const item of TOPICS.flatMap((t) => items.filter((i) => i.topic === t))) {
    const { icon, label } = STATUS_META[item.status];
    lines.push(`- **${item.label}** [${icon} ${label.toUpperCase()}]${item.value ? `: ${item.value}` : ""}`);
    if (item.quote) lines.push(`  - Client said: “${item.quote}”`);
    if (item.status !== "confirmed") lines.push(`  - ${item.reason}`);
    if (item.edited) lines.push("  - (edited by the freelancer)");
  }
  lines.push("", "## Deliverables checklist", "");
  for (const c of checklist) {
    lines.push(c.state === "stated" ? `- [x] ${c.label}` : `- [ ] ${c.label}${c.note ? ` (${c.note})` : ""}`);
  }
  lines.push("", "## Questions for the client", "");
  questions.forEach((q, i) => lines.push(`${i + 1}. ${q.text}${q.sendFirst ? " **(send first)**" : ""}`));
  lines.push("");
  return lines.join("\n");
}
