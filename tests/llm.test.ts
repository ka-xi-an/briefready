import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyze } from "@/lib/analyze";
import { buildUserMessage, providerName, runLlmEngine, SYSTEM_PROMPT } from "@/lib/engines/llm";
import { topicStatus } from "@/lib/gate";

const REQUEST = "Build a modern website quickly. Budget is $500.";

const answer = {
  items: [
    {
      topic: "deliverable",
      label: "Deliverable",
      value: "Website",
      status: "confirmed",
      quote: "website",
      reason: "Named",
    },
    {
      topic: "style_design",
      label: "Style",
      value: "Modern",
      status: "confirmed",
      quote: "modern",
      reason: "Stated",
    },
    {
      topic: "budget",
      label: "Budget",
      value: "$500",
      status: "confirmed",
      quote: "Budget is $500",
      reason: "Stated",
    },
    {
      topic: "features",
      label: "Feature: blog",
      value: "Blog",
      status: "confirmed",
      quote: "a blog",
      reason: "Made up",
    },
  ],
  vague_terms: [{ term: "quickly", quote: "quickly", what_is_undefined: "No date" }],
  questions: [{ topic: "timeline", question: "What date must the site go live?", priority: "high" }],
};

const says = (content: unknown) => ({
  body: {
    choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }],
  },
});

function fakeProvider(...replies: { status?: number; body: unknown }[]) {
  const calls: { url: string; headers: Record<string, string>; body: any }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({
      url,
      headers: init.headers as Record<string, string>,
      body: JSON.parse(init.body as string),
    });
    const { status = 200, body } = replies[Math.min(calls.length, replies.length) - 1];
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  }) as typeof fetch;
  return { calls, options: { fetchImpl, apiKey: "k-test", model: "m", baseUrl: "https://example.test/v1" } };
}

beforeEach(() => {
  vi.stubEnv("LLM_API_KEY", "");
  vi.stubEnv("LLM_BASE_URL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("the request", () => {
  it("asks for JSON matching our schema and wraps the client's text as data", async () => {
    const { calls, options } = fakeProvider(says(answer));
    await runLlmEngine(REQUEST, options);
    const [{ url, headers, body }] = calls;
    expect(url).toBe("https://example.test/v1/chat/completions");
    expect(headers.authorization).toBe("Bearer k-test");
    expect(body.response_format.type).toBe("json_schema");
    expect(Object.keys(body.response_format.json_schema.schema.properties)).toEqual([
      "items",
      "vague_terms",
      "questions",
    ]);
    expect(body.messages).toEqual([
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserMessage(REQUEST) },
    ]);
  });

  it("sends no Authorization header without a key", async () => {
    const { calls, options } = fakeProvider(says(answer));
    await runLlmEngine(REQUEST, { ...options, apiKey: "", baseUrl: "http://localhost:11434/v1" });
    expect(calls[0].headers).not.toHaveProperty("authorization");
  });

  it("puts the schema in the prompt when the provider rejects json_schema", async () => {
    const { calls, options } = fakeProvider(
      { status: 400, body: { error: { message: "unsupported" } } },
      says(answer),
    );
    const { raw } = await runLlmEngine(REQUEST, options);
    expect(calls).toHaveLength(2);
    expect(calls[1].body.response_format.type).toBe("json_object");
    expect(calls[1].body.messages[0].content).toMatch(/JSON Schema/);
    expect(raw.items).toHaveLength(4);
  });

  it("needs a key or a base URL", async () => {
    await expect(runLlmEngine(REQUEST)).rejects.toMatchObject({ kind: "no-key" });
  });
});

describe("the reply", () => {
  const json = JSON.stringify(answer);

  it.each([
    ["a code fence", "```json\n" + json + "\n```"],
    ["chatter around it", `Sure, here you go: ${json} Hope that helps!`],
  ])("reads JSON with %s", async (_, content) => {
    const { calls, options } = fakeProvider(says(content));
    expect((await runLlmEngine(REQUEST, options)).raw.items).toHaveLength(4);
    expect(calls).toHaveLength(1);
  });

  it("shows the model its mistake and tries once more", async () => {
    const { calls, options } = fakeProvider(says({ items: "nope" }), says(answer));
    expect((await runLlmEngine(REQUEST, options)).raw.items).toHaveLength(4);
    expect(calls[1].body.messages.at(-1).content).toMatch(/failed validation: items/);
  });

  it("gives up after the second bad reply", async () => {
    const { calls, options } = fakeProvider(says("I cannot do that."));
    await expect(runLlmEngine(REQUEST, options)).rejects.toMatchObject({ kind: "schema" });
    expect(calls).toHaveLength(2);
  });

  it("does not retry a refusal", async () => {
    const { calls, options } = fakeProvider({ body: { choices: [{ message: { refusal: "No." } }] } });
    await expect(runLlmEngine(REQUEST, options)).rejects.toMatchObject({ kind: "refusal" });
    expect(calls).toHaveLength(1);
  });

  it("copes with an error page that is not JSON", async () => {
    const { options } = fakeProvider({ status: 502, body: "<html>Bad gateway</html>" });
    await expect(runLlmEngine(REQUEST, options)).rejects.toMatchObject({ kind: "http", status: 502 });
  });
});

describe("timeouts", () => {
  const onAbort = (init: RequestInit) =>
    new Promise<never>((_, reject) =>
      init.signal!.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))),
    );
  const { options } = fakeProvider(says(answer));

  it("calls it a timeout even if the reply had started to arrive", async () => {
    vi.useFakeTimers();
    const fetchImpl = (async (_: string, init: RequestInit) => ({
      ok: true,
      json: () => onAbort(init),
    })) as unknown as typeof fetch;
    const result = expect(runLlmEngine(REQUEST, { ...options, fetchImpl })).rejects.toMatchObject({
      kind: "timeout",
    });
    await vi.advanceTimersByTimeAsync(46_000);
    await result;
  });

  it("gives a local model three minutes", async () => {
    vi.useFakeTimers();
    let settled = false;
    const fetchImpl = ((_: string, init: RequestInit) => onAbort(init)) as unknown as typeof fetch;
    const call = runLlmEngine(REQUEST, { ...options, fetchImpl, baseUrl: "http://localhost:11434/v1" });
    const result = expect(call.finally(() => (settled = true))).rejects.toMatchObject({ kind: "timeout" });
    await vi.advanceTimersByTimeAsync(170_000);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(11_000);
    await result;
  });
});

describe("analyze", () => {
  it("does not pass on an invented quote or a vague confirmation", async () => {
    const { options } = fakeProvider(says(answer));
    const { analysis } = await analyze(REQUEST, "llm", options);
    expect(analysis.engine).toBe("llm");
    expect(analysis.items.find((i) => i.label === "Feature: blog")).toMatchObject({
      status: "missing",
      quote: null,
      value: "",
    });
    expect(topicStatus(analysis.items, "style_design")).toBe("unclear");
    expect(topicStatus(analysis.items, "budget")).toBe("confirmed");
    expect(analysis.gate).toMatchObject({ claimsChecked: 4, claimsVerified: 3, finalEvidenceRate: 1 });
  });

  it.each([
    [429, /rate-limiting/],
    [401, /key was rejected/],
    [500, /returned an error \(500\)/],
  ])("answers with the rules engine on HTTP %i, and says why", async (status, reason) => {
    const { options } = fakeProvider({ status, body: { error: { message: "secret detail" } } });
    const { analysis } = await analyze(REQUEST, "llm", options);
    expect(analysis.engine).toBe("rules");
    expect(analysis.fallbackReason).toMatch(reason);
    expect(analysis.warnings[0]).toMatch(/AI engine unavailable/);
    expect(JSON.stringify(analysis)).not.toContain("secret detail");
  });

  it("uses the rules engine quietly when no AI is configured", async () => {
    const { analysis } = await analyze(REQUEST);
    expect(analysis).toMatchObject({ engine: "rules", warnings: [], fallbackReason: undefined });
  });
});

it("names the provider from its address", () => {
  expect(providerName("https://api.groq.com/openai/v1")).toBe("Groq");
  expect(providerName("http://127.0.0.1:11434/v1")).toBe("Local model");
  expect(providerName("https://llm.example.com/v1")).toBe("llm.example.com");
  expect(providerName("not a url")).toBe("custom endpoint");
});
