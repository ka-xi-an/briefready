import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AnnotatedText } from "@/components/workbench/annotated-text";
import { BriefPanel } from "@/components/workbench/brief-panel";
import { ChecklistPanel } from "@/components/workbench/checklist-panel";
import { EvidencePanel } from "@/components/workbench/evidence-panel";
import { QuestionsPanel } from "@/components/workbench/questions-panel";
import { analyzeSync } from "@/lib/analyze-sync";
import { briefToMarkdown, checklistToText, questionsToText, segmentText } from "@/lib/brief";
import { rateLimit } from "@/lib/rate-limit";

const TEXT = "Build a modern website quickly. Budget is $500.";
const analysis = analyzeSync(TEXT);
const noop = () => {};

describe("segmentText", () => {
  const quote = (id: string, status: "confirmed" | "unclear" | "missing", start: number, end: number) => ({
    id,
    status,
    span: { start, end },
  });

  it("splits overlapping quotes and lets Unclear win where they meet", () => {
    const segments = segmentText("abcdefgh", [quote("a", "confirmed", 0, 5), quote("b", "unclear", 3, 8)]);
    expect(segments.map((s) => [s.text, s.status, s.ids])).toEqual([
      ["abc", "confirmed", ["a"]],
      ["de", "unclear", ["a", "b"]],
      ["fgh", "unclear", ["b"]],
    ]);
  });

  it("leaves text alone when there is nothing to mark", () => {
    expect(segmentText("abc", [])).toEqual([{ text: "abc", start: 0, ids: [], status: null }]);
    expect(segmentText("abc", [quote("a", "missing", 0, 2)])).toHaveLength(1);
  });

  it("never loses a character of the request", () => {
    expect(
      segmentText(TEXT, analysis.items)
        .map((s) => s.text)
        .join(""),
    ).toBe(TEXT);
  });
});

describe("copying", () => {
  it("marks the brief as a draft and quotes the client", () => {
    const md = briefToMarkdown(TEXT, analysis.items, analysis.questions, analysis.checklist, {
      engine: "test",
    });
    expect(md).toContain("# Project brief (DRAFT for review)");
    expect(md).toContain(`> ${TEXT}`);
    expect(md).toContain("Client said: “modern”");
    expect(md).toContain("[— MISSING]");
  });

  it("numbers the questions and copies nothing when there are none", () => {
    expect(questionsToText(analysis.questions.slice(0, 2))).toMatch(/\n\n1\. .+\n2\. .+\n\nThanks!$/);
    expect(questionsToText([])).toBe("");
  });

  it("ticks only what the client stated", () => {
    const lines = checklistToText(analysis.checklist).split("\n");
    expect(lines).toContain("[x] Website");
    expect(lines.find((l) => l.includes("Timeline"))).toMatch(/^\[ \] .*quickly/);
  });
});

describe("panels", () => {
  it("shows the request unchanged under the highlights", () => {
    const html = renderToString(
      <AnnotatedText text={TEXT} items={analysis.items} activeId={null} onActive={noop} onPick={noop} />,
    );
    expect(html).toContain('data-status="unclear"');
    expect(html.replace(/<[^>]+>/g, "")).toBe(TEXT);
  });

  it("renders with a real analysis", () => {
    const brief = renderToString(
      <BriefPanel items={analysis.items} activeId={null} onActive={noop} onChange={noop} onPick={noop} />,
    );
    for (const word of ["Confirmed", "Unclear", "Missing"]) expect(brief).toContain(word);
    expect(renderToString(<ChecklistPanel list={analysis.checklist} />)).toContain("to be confirmed");
    expect(renderToString(<QuestionsPanel questions={analysis.questions} onChange={noop} />)).toContain(
      "Send first",
    );
    expect(renderToString(<EvidencePanel analysis={analysis} />)).toContain("Quotes found verbatim");
  });
});

it("limits each client separately", () => {
  expect([1, 2, 3].map(() => rateLimit("a", 2).ok)).toEqual([true, true, false]);
  expect(rateLimit("a", 2).retryAfter).toBeGreaterThan(0);
  expect(rateLimit("b", 2).ok).toBe(true);
});
