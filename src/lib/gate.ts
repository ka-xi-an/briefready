import { containsVagueTerm, findVagueTerms, VAGUENESS_SENSITIVE } from "@/lib/engines/lexicon";
import { locateQuote } from "@/lib/text";
import { TOPICS, TOPIC_META, type Status, type Topic } from "@/lib/topics";
import type {
  BriefItem,
  ChecklistEntry,
  ClientQuestion,
  GateEvent,
  GateReport,
  Origin,
  RawAnalysis,
  RawItem,
  VagueTerm,
} from "@/lib/schema";

// rule numbers are in docs/ARCHITECTURE.md

const STATUS_RANK: Record<Status, number> = { confirmed: 0, unclear: 1, missing: 2 };
const PRIORITY_RANK = { high: 3, medium: 2, low: 1 } as const;
const SEND_FIRST = 5;

const CONCRETE = /\d|#[0-9a-f]{3,6}\b|https?:\/\/|figma|www\./i;

type DraftItem = Omit<BriefItem, "id">;
type DraftQuestion = Omit<ClientQuestion, "id" | "sendFirst">;

export interface GateInput {
  original: string;
  raw: RawAnalysis;
  engine: "llm" | "rules";
}

export interface GateOutput {
  items: BriefItem[];
  vagueTerms: VagueTerm[];
  questions: ClientQuestion[];
  checklist: ChecklistEntry[];
  report: GateReport;
}

export function runGate({ original, raw, engine }: GateInput): GateOutput {
  const events: GateEvent[] = [];
  const origin: Origin = engine === "llm" ? "model" : "rules";

  const checked = raw.items.map((item) => checkItem(original, item, origin, events));
  const claimsChecked = raw.items.filter((i) => i.status !== "missing").length;
  const claimsVerified = checked.filter((i) => i.span).length;

  const drafts = mergeDuplicates(checked, events);
  const vagueTerms = checkVagueTerms(original, raw, origin, events);
  sweepVagueTerms(original, drafts, vagueTerms, events);
  addUnreportedTopics(drafts, events);

  drafts.sort(
    (a, b) =>
      TOPICS.indexOf(a.topic) - TOPICS.indexOf(b.topic) || STATUS_RANK[a.status] - STATUS_RANK[b.status],
  );
  const items: BriefItem[] = drafts.map((draft, i) => ({ ...draft, id: `i${i + 1}` }));

  const finalClaims = items.filter((i) => i.status !== "missing");
  return {
    items,
    vagueTerms: vagueTerms.sort((a, b) => (a.span?.start ?? 0) - (b.span?.start ?? 0)),
    questions: buildQuestions(raw, items, origin, events),
    checklist: buildChecklist(items),
    report: {
      claimsChecked,
      claimsVerified,
      rawEvidenceRate: claimsChecked ? claimsVerified / claimsChecked : 1,
      finalEvidenceRate: finalClaims.length
        ? finalClaims.filter((i) => i.span).length / finalClaims.length
        : 1,
      events,
    },
  };
}

export function topicStatus(items: { topic: Topic; status: Status }[], topic: Topic): Status {
  let best: Status = "missing";
  for (const item of items) {
    if (item.topic === topic && STATUS_RANK[item.status] < STATUS_RANK[best]) best = item.status;
  }
  return best;
}

// G2, G3, G4
function checkItem(original: string, raw: RawItem, origin: Origin, events: GateEvent[]): DraftItem {
  const { topic, label, status } = raw;
  const item: DraftItem = {
    topic,
    label: label.trim(),
    value: raw.value.trim(),
    status,
    quote: null,
    span: null,
    reason: raw.reason.trim(),
    origin,
  };

  if (status === "missing") {
    if (raw.quote) {
      events.push({
        kind: "dropped",
        itemLabel: label,
        topic,
        rule: "G4-missing-quote",
        detail: "A Missing item cannot cite the request; the quote was removed.",
      });
    }
    return item;
  }

  const span = locateQuote(original, raw.quote);
  if (!span) {
    events.push({
      kind: "downgraded",
      itemLabel: label,
      topic,
      from: status,
      to: "missing",
      rule: "G2-evidence",
      detail: raw.quote
        ? `Quote “${truncate(raw.quote, 70)}” does not appear verbatim in the request.`
        : "No quote was supplied for a claim that needs one.",
    });
    return {
      ...item,
      status: "missing",
      value: "",
      reason: `The engine claimed “${truncate(raw.value, 80)}” (${status}) but could not point to the client's words, so it is treated as not stated.`,
      gateNote: `Downgraded ${status} → missing: quote not found in the request.`,
    };
  }

  const quote = original.slice(span.start, span.end);
  item.quote = quote;
  item.span = span;

  const onlyVague =
    VAGUENESS_SENSITIVE.includes(topic) && containsVagueTerm(quote, topic) && !CONCRETE.test(quote);
  if (status === "confirmed" && onlyVague) {
    events.push({
      kind: "downgraded",
      itemLabel: label,
      topic,
      from: "confirmed",
      to: "unclear",
      rule: "G3-vague-term",
      detail: `“${truncate(quote, 60)}” is a vague term, not a decision.`,
    });
    item.status = "unclear";
    item.gateNote = "Downgraded confirmed → unclear: the only evidence is a vague word.";
  }
  return item;
}

// G5
function mergeDuplicates(items: DraftItem[], events: GateEvent[]): DraftItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const words = (item.quote ?? item.label).toLowerCase().replace(/\s+/g, " ");
    const key = `${item.topic}|${item.status}|${words}`;
    if (!seen.has(key)) {
      seen.add(key);
      return true;
    }
    events.push({
      kind: "dropped",
      itemLabel: item.label,
      topic: item.topic,
      rule: "G5-dedupe",
      detail: "Duplicate item merged.",
    });
    return false;
  });
}

function checkVagueTerms(
  original: string,
  raw: RawAnalysis,
  origin: Origin,
  events: GateEvent[],
): VagueTerm[] {
  const verified: VagueTerm[] = [];
  for (const v of raw.vague_terms) {
    const span = locateQuote(original, v.quote) ?? locateQuote(original, v.term);
    if (!span) {
      events.push({
        kind: "dropped",
        itemLabel: v.term,
        topic: v.topic ?? "style_design",
        rule: "G2-evidence",
        detail: `Vague term “${v.term}” was not found in the request; removed.`,
      });
      continue;
    }
    const words = original.slice(span.start, span.end);
    verified.push({ term: words, quote: words, span, whatIsUndefined: v.what_is_undefined, origin });
  }
  return verified;
}

// G8
function sweepVagueTerms(original: string, items: DraftItem[], vagueTerms: VagueTerm[], events: GateEvent[]) {
  for (const hit of findVagueTerms(original)) {
    const span = { start: hit.start, end: hit.end };
    const words = original.slice(hit.start, hit.end);

    const known = vagueTerms.some((v) => v.span && v.span.start < span.end && span.start < v.span.end);
    if (!known) {
      vagueTerms.push({
        term: words,
        quote: words,
        span,
        whatIsUndefined: hit.undefinedWhat,
        origin: "guard",
      });
      events.push({
        kind: "added",
        itemLabel: hit.term,
        topic: hit.topic,
        rule: "G8-vague-sweep",
        detail: `Vague term “${hit.term}” was found by the lexicon sweep.`,
      });
    }

    // "etc" is not a feature
    if (hit.topic === "features" || topicStatus(items, hit.topic) !== "missing") continue;

    const { label } = TOPIC_META[hit.topic];
    const mentioned: DraftItem = {
      topic: hit.topic,
      label,
      value: `“${words}” (vague)`,
      status: "unclear",
      quote: words,
      span,
      reason: hit.undefinedWhat,
      origin: "guard",
      gateNote: "Added by the vague-term sweep: the request mentions this, but not precisely.",
    };
    const at = items.findIndex((i) => i.topic === hit.topic);
    if (at === -1) items.push(mentioned);
    else items[at] = mentioned;
    events.push({
      kind: "adjusted",
      itemLabel: label,
      topic: hit.topic,
      from: "missing",
      to: "unclear",
      rule: "G8-vague-sweep",
      detail: `“${words}” mentions this decision without defining it.`,
    });
  }
}

// G6
function addUnreportedTopics(items: DraftItem[], events: GateEvent[]) {
  for (const topic of TOPICS) {
    if (items.some((i) => i.topic === topic)) continue;
    const { label } = TOPIC_META[topic];
    items.push({
      topic,
      label,
      value: "",
      status: "missing",
      quote: null,
      span: null,
      reason: "The request does not mention this.",
      origin: "guard",
      gateNote: "Added by the coverage guard: the engine did not report on this decision.",
    });
    events.push({
      kind: "added",
      itemLabel: label,
      topic,
      to: "missing",
      rule: "G6-coverage",
      detail: "The engine did not report on this decision; it is recorded as Missing.",
    });
  }
}

// G7
function buildQuestions(
  raw: RawAnalysis,
  items: BriefItem[],
  origin: Origin,
  events: GateEvent[],
): ClientQuestion[] {
  const questions: DraftQuestion[] = [];
  const seen = new Set<string>();
  const add = (q: DraftQuestion) => {
    const key = q.text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    if (seen.has(key)) return;
    seen.add(key);
    questions.push(q);
  };

  for (const q of raw.questions)
    add({ topic: q.topic, text: q.question.trim(), priority: q.priority, origin });

  for (const topic of TOPICS) {
    const status = topicStatus(items, topic);
    if (status === "confirmed" || questions.some((q) => q.topic === topic)) continue;
    const meta = TOPIC_META[topic];
    const vague = items.find((i) => i.topic === topic && i.status === "unclear");
    add({
      topic,
      text: vague ? meta.clarify(vague.quote ?? undefined) : meta.question,
      priority: "medium",
      origin: "guard",
    });
    events.push({
      kind: "added",
      itemLabel: meta.label,
      topic,
      rule: "G7-questions",
      detail: `No question was asked about this ${status} decision; a standard one was added.`,
    });
  }

  return questions
    .map((q) => {
      const status = topicStatus(items, q.topic);
      const floor = minimumPriority(q.topic, status);
      const priority = PRIORITY_RANK[q.priority] >= PRIORITY_RANK[floor] ? q.priority : floor;
      const settled = status === "confirmed" ? 500 : 0;
      return {
        q: { ...q, priority },
        score: PRIORITY_RANK[priority] * 1000 + TOPIC_META[q.topic].weight - settled,
      };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ q }, i) => ({ ...q, id: `q${i + 1}`, sendFirst: i < SEND_FIRST }));
}

function minimumPriority(topic: Topic, status: Status): ClientQuestion["priority"] {
  const { core, weight } = TOPIC_META[topic];
  if (status === "confirmed") return "low";
  if (core) return "high";
  if (status === "unclear") return weight >= 70 ? "high" : "medium";
  return weight >= 70 ? "medium" : "low";
}

export function buildChecklist(items: BriefItem[]): ChecklistEntry[] {
  const list: ChecklistEntry[] = [];
  for (const topic of TOPICS) {
    const { label } = TOPIC_META[topic];
    const confirmed = items.filter((i) => i.topic === topic && i.status === "confirmed");
    const open = items.filter((i) => i.topic === topic && i.status !== "confirmed");

    for (const item of confirmed) {
      list.push({ id: `c-${item.id}`, label: item.value || item.label, state: "stated", topic, note: label });
    }

    const covered = topic === "features" && confirmed.length > 0 && open.every((i) => i.status === "missing");
    if (!open.length || covered) continue;

    const [first] = open;
    list.push({
      id: `t-${first.id}`,
      label: `${label}: to be confirmed`,
      state: "tbc",
      topic,
      note: first.status === "unclear" && first.quote ? `Client said “${first.quote}”` : "Not in the request",
    });
  }
  return list;
}

export function verifyEvidence(original: string, items: Pick<BriefItem, "status" | "quote">[]) {
  const claims = items.filter((i) => i.status !== "missing");
  const verified = claims.filter((i) => locateQuote(original, i.quote)).length;
  return { claims: claims.length, verified, rate: claims.length ? verified / claims.length : 1 };
}

function truncate(s: string, max: number) {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}
