import { describe, expect, it } from "vitest";
import { buildChecklist, runGate, topicStatus, verifyEvidence } from "@/lib/gate";
import type { RawAnalysis, RawItem } from "@/lib/schema";
import { locateQuote, normalise, sanitiseInput, validateInput } from "@/lib/text";
import { TOPICS, type Topic } from "@/lib/topics";

const TEXT = "Build a modern website quickly. I'll send the photos. Budget is $500.";

const claim = (
  topic: Topic,
  status: RawItem["status"],
  quote: string | null,
  label: string = topic,
): RawItem => ({
  topic,
  status,
  quote,
  label,
  value: "value",
  reason: "reason",
});

const gate = (items: RawItem[], original = TEXT, rest: Partial<RawAnalysis> = {}) =>
  runGate({ original, raw: { items, vague_terms: [], questions: [], ...rest }, engine: "llm" });

describe("locateQuote", () => {
  it("returns the position in the original", () => {
    expect(locateQuote(TEXT, "modern website")).toEqual({ start: 8, end: 22 });
  });

  it("ignores case, spacing and quote style", () => {
    const text = "I\u2019ll   send the\nPHOTOS";
    expect(locateQuote(text, "i'll send the photos")).toEqual({ start: 0, end: text.length });
  });

  it("keeps positions right after a character that expands", () => {
    const text = "Soon\u2026 a blog";
    const span = locateQuote(text, "a blog")!;
    expect(text.slice(span.start, span.end)).toBe("a blog");
  });

  it.each([
    "build a contemporary website",
    "website modern",
    "the client wants a blog",
    "",
    ". .",
    "$",
    null,
  ])("rejects %j", (quote) => {
    expect(locateQuote(TEXT, quote)).toBeNull();
  });

  it("maps normalised text back to the input", () => {
    expect(normalise("  A  B ")).toEqual({ text: "a b", map: [2, 3, 5] });
  });
});

describe("evidence (G2, G4)", () => {
  it("treats a claim with an invented quote as missing", () => {
    const { items, report } = gate([
      claim("features", "confirmed", "we need a blog with comments", "Blog"),
      claim("deliverable", "confirmed", "website"),
    ]);
    expect(items.find((i) => i.label === "Blog")).toMatchObject({
      status: "missing",
      quote: null,
      value: "",
    });
    expect(report).toMatchObject({
      claimsChecked: 2,
      claimsVerified: 1,
      rawEvidenceRate: 0.5,
      finalEvidenceRate: 1,
    });
  });

  it("does the same for an Unclear claim without a quote", () => {
    const { items } = gate([claim("audience", "unclear", null)]);
    expect(topicStatus(items, "audience")).toBe("missing");
  });

  it("stores the client's own spelling, not the engine's", () => {
    const { items } = gate([claim("budget", "confirmed", "BUDGET IS $500")]);
    expect(items.find((i) => i.topic === "budget")?.quote).toBe("Budget is $500");
  });

  it("removes a quote from a Missing item", () => {
    const { items, report } = gate([claim("hosting_domain", "missing", "website")]);
    expect(items.find((i) => i.topic === "hosting_domain")?.quote).toBeNull();
    expect(report.events.map((e) => e.rule)).toContain("G4-missing-quote");
  });

  it("holds for any mix of real and junk quotes", () => {
    const quotes = [
      "",
      "lorem ipsum",
      "Build a modern website quickly. And more.",
      "WEBSITE",
      "$500",
      "photos",
      null,
      "   ",
    ];
    const statuses = ["confirmed", "unclear", "missing"] as const;
    for (let n = 0; n < 200; n++) {
      const items = TOPICS.flatMap((topic, t) =>
        [0, 1].map((k) =>
          claim(
            topic,
            statuses[(n + t + k) % 3],
            quotes[(n * 7 + t * 3 + k) % quotes.length],
            `${topic} ${k}`,
          ),
        ),
      );
      expect(verifyEvidence(TEXT, gate(items).items).rate).toBe(1);
    }
  });
});

describe("vague words (G3, G8)", () => {
  it("does not accept a vague word as a decision", () => {
    const { items, report } = gate([claim("style_design", "confirmed", "modern")]);
    expect(topicStatus(items, "style_design")).toBe("unclear");
    expect(report.events.map((e) => e.rule)).toContain("G3-vague-term");
  });

  it("accepts it next to something concrete", () => {
    const text = "We need it soon, by 12 March 2027.";
    const { items } = gate([claim("timeline", "confirmed", "soon, by 12 March 2027")], text);
    expect(topicStatus(items, "timeline")).toBe("confirmed");
  });

  it("notices vague words the engine passed over", () => {
    const { items, vagueTerms } = gate([claim("timeline", "missing", null)]);
    expect(topicStatus(items, "timeline")).toBe("unclear");
    expect(items.filter((i) => i.topic === "timeline")).toHaveLength(1);
    expect(vagueTerms.map((v) => v.term)).toEqual(["modern", "quickly"]);
  });

  it("lists a vague term once when both the engine and the sweep find it", () => {
    const { vagueTerms } = gate([], TEXT, {
      vague_terms: [
        { term: "quickly", quote: "quickly", what_is_undefined: "No date" },
        { term: "scalable", quote: "scalable", what_is_undefined: "Not in the text" },
      ],
    });
    expect(vagueTerms.map((v) => [v.term, v.origin])).toEqual([
      ["modern", "guard"],
      ["quickly", "model"],
    ]);
  });

  it("reads 'modern technology' as a remark about the stack", () => {
    const { items } = gate([], "Use modern technology for the app.");
    expect(topicStatus(items, "tech_platform")).toBe("unclear");
    expect(topicStatus(items, "style_design")).toBe("missing");
  });
});

describe("coverage and questions (G5, G6, G7)", () => {
  it("gives a verdict on all twelve decisions even if the engine says nothing", () => {
    const { items } = gate([], "Please make me a thing for my company.");
    expect(items.map((i) => i.topic)).toEqual([...TOPICS]);
  });

  it("merges items that say the same thing", () => {
    const { items } = gate([
      claim("budget", "confirmed", "$500"),
      claim("budget", "confirmed", "$500", "Money"),
    ]);
    expect(items.filter((i) => i.topic === "budget")).toHaveLength(1);
  });

  it("asks about everything open, and marks five to send first", () => {
    const { items, questions } = gate([claim("budget", "confirmed", "$500")]);
    const open = TOPICS.filter((t) => topicStatus(items, t) !== "confirmed");
    expect(new Set(questions.map((q) => q.topic))).toEqual(new Set(open));
    expect(questions.map((q) => q.sendFirst)).toEqual(questions.map((_, i) => i < 5));
  });

  it("raises a priority the engine set too low, and drops repeated questions", () => {
    const ask = { topic: "timeline" as const, question: "When do you need it?", priority: "low" as const };
    const { questions } = gate([], TEXT, { questions: [ask, { ...ask, question: "when do you need it" }] });
    const timeline = questions.filter((q) => q.topic === "timeline");
    expect(timeline).toHaveLength(1);
    expect(timeline[0].priority).toBe("high");
  });

  it("ranks the four core gaps above the rest", () => {
    const { questions } = gate([], "Please make me a thing for my company.");
    const high = questions.filter((q) => q.priority === "high").map((q) => q.topic);
    expect(high).toEqual(["timeline", "acceptance", "content", "pages_scope"]);
  });

  it("does not list features as open once some are agreed", () => {
    const { items } = gate([
      claim("features", "confirmed", "photos", "Gallery"),
      claim("features", "missing", null, "Login"),
    ]);
    expect(
      buildChecklist(items)
        .filter((c) => c.topic === "features")
        .map((c) => c.state),
    ).toEqual(["stated"]);
  });
});

describe("input", () => {
  it("strips control and text-direction characters", () => {
    expect(sanitiseInput(" a\u0000b\u202Ec\r\nd ")).toBe("abc\nd");
  });

  it("enforces the length limits at the edges", () => {
    expect(validateInput("x".repeat(11))).toMatch(/too short/);
    expect(validateInput("x".repeat(12))).toBeNull();
    expect(validateInput("x".repeat(6000))).toBeNull();
    expect(validateInput("x".repeat(6001))).toMatch(/too long \(6,001/);
  });
});
