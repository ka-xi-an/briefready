import { describe, expect, it } from "vitest";
import { analyze } from "@/lib/analyze";
import { runRulesEngine } from "@/lib/engines/rules";
import { CASES } from "@/lib/eval/cases";
import { topicStatus } from "@/lib/gate";
import { locateQuote } from "@/lib/text";
import type { Topic } from "@/lib/topics";

const status = (text: string, topic: Topic) => topicStatus(runRulesEngine(text).items, topic);

describe("rules engine", () => {
  it("reads the example from the Round 1 deck the way slide 8 does", async () => {
    const { analysis } = await analyze("Build a modern website quickly.", "rules");
    const found = (topic: Topic) => topicStatus(analysis.items, topic);
    expect(found("deliverable")).toBe("confirmed");
    expect(found("style_design")).toBe("unclear");
    expect(found("timeline")).toBe("unclear");
    for (const topic of ["pages_scope", "content", "acceptance"] as const)
      expect(found(topic)).toBe("missing");
  });

  it("only quotes text that is in the request", () => {
    for (const { id, text } of CASES) {
      for (const item of runRulesEngine(text).items) {
        if (item.status !== "missing")
          expect(locateQuote(text, item.quote), `${id}: ${item.quote}`).not.toBeNull();
      }
    }
  });

  it("finds nothing in text that is not a request, and says so", async () => {
    const { analysis } = await analyze("Asdf test please ignore 12345", "rules");
    expect(analysis.items.every((i) => i.status === "missing")).toBe(true);
    expect(analysis.warnings[0]).toMatch(/does not look like a project request/);
  });

  it.each([
    ["Need it by 12 March 2027.", "confirmed"],
    ["Launch before the 3rd of May please.", "confirmed"],
    ["Deliver within three weeks.", "confirmed"],
    ["Maybe 3 weeks?", "unclear"],
    ["By 12 March if possible.", "unclear"],
    ["ASAP!", "unclear"],
    ["I sell cakes.", "missing"],
  ])("timeline: %s is %s", (text, expected) => {
    expect(status(text, "timeline")).toBe(expected);
  });

  it.each([
    ["Budget ₹40,000", "confirmed"],
    ["around 5 lakhs", "confirmed"],
    ["something cheap", "unclear"],
    ["How much would it cost?", "missing"],
  ])("budget: %s is %s", (text, expected) => {
    expect(status(text, "budget")).toBe(expected);
  });

  // known bug
  it("cannot tell having a logo from wanting one", () => {
    expect(status("We already have a logo.", "deliverable")).toBe("confirmed");
  });
});
