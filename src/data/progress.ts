export type State = "done" | "partial" | "pending";
export interface Row {
  slide: string;
  item: string;
  state: State;
  note: string;
  where?: { label: string; href?: string };
}

export const GROUPS: { title: string; slideRef: string; rows: Row[] }[] = [
  {
    title: "MVP scope: “In the MVP (Round 2)”",
    slideRef: "Slide 12",
    rows: [
      {
        slide: "12",
        item: "Paste request, keep original visible",
        state: "done",
        note: "Original is shown read-only beside the brief and never altered.",
        where: { label: "Workbench", href: "/" },
      },
      {
        slide: "12",
        item: "Extraction and 3-way classification",
        state: "done",
        note: "Two engines, both measured on all 30 requests: the offline rules engine and an AI model running locally. Accuracy is reported separately under the three improvements.",
        where: { label: "src/lib/engines/" },
      },
      {
        slide: "12",
        item: "Evidence linking to source wording",
        state: "done",
        note: "Each quote is located verbatim in the request; highlights link both ways.",
        where: { label: "src/lib/gate.ts, text.ts" },
      },
      {
        slide: "12",
        item: "Editable brief, checklist, questions",
        state: "done",
        note: "Edit values, change status, reorder/add/delete questions. Edits are marked “edited by you”.",
        where: { label: "Workbench", href: "/" },
      },
      {
        slide: "12",
        item: "Copy to clipboard",
        state: "done",
        note: "Questions (top 5 / all), checklist, whole brief as Markdown.",
      },
      {
        slide: "12",
        item: "Deployed demo",
        state: "done",
        note: "You are looking at it. The online version runs on the rules engine; the AI model does not work here.",
      },
    ],
  },
  {
    title: "Workflow: twelve steps in four stages",
    slideRef: "Slide 7",
    rows: [
      {
        slide: "7",
        item: "1–2  Capture: paste, original stays visible",
        state: "done",
        note: "Includes length limits and input sanitising.",
      },
      {
        slide: "7",
        item: "3–7  Analyse, extract, classify, attach evidence, flag vague terms and open decisions",
        state: "done",
        note: "12 fixed decisions; vague-term lexicon; coverage guard so no decision is silently skipped.",
        where: { label: "Evidence check tab", href: "/" },
      },
      {
        slide: "7",
        item: "8  Validate: schema and quote check",
        state: "done",
        note: "Zod schema + the evidence gate (rules G2–G8). An item without a verifiable quote cannot be Confirmed.",
        where: { label: "Gate stress test", href: "/improvements" },
      },
      {
        slide: "7",
        item: "9–11  Brief, deliverables checklist, prioritised questions",
        state: "done",
        note: "Top five questions are marked “send first”.",
      },
      {
        slide: "7",
        item: "12  Human review: edit, copy; nothing sent automatically",
        state: "done",
        note: "Output is labelled a draft; there are no outbound integrations.",
      },
    ],
  },
  {
    title: "Features and product experience",
    slideRef: "Slide 8",
    rows: [
      {
        slide: "8",
        item: "Confirmed / Unclear / Missing labels with icon + text",
        state: "done",
        note: "Never colour alone.",
      },
      {
        slide: "8",
        item: "Vague-term detection",
        state: "done",
        note: "Lexicon of 9 groups (style, timeline, budget, acceptance, tech, scope, features, audience) with what each leaves undefined.",
      },
      {
        slide: "8",
        item: "Missing-decision identification",
        state: "done",
        note: "All 12 decisions get a verdict.",
      },
      {
        slide: "8",
        item: "Source-phrase highlighting",
        state: "done",
        note: "Hover or tab through marks in the original.",
      },
      {
        slide: "8",
        item: "To-be-confirmed fields",
        state: "done",
        note: "Missing items are editable fields you fill when the client answers.",
      },
    ],
  },
  {
    title: "Technology stack and architecture",
    slideRef: "Slide 10",
    rows: [
      {
        slide: "10",
        item: "Next.js + React, TypeScript, Tailwind, shadcn/ui",
        state: "done",
        note: "Buttons and tabs follow the shadcn/ui pattern, restyled to fit the design.",
      },
      {
        slide: "10",
        item: "Next.js API routes keep the key on the server",
        state: "done",
        note: "/api/analyze, /api/health, /api/eval-case.",
      },
      {
        slide: "10",
        item: "LLM API with JSON-schema output, Zod validation, conservative prompts",
        state: "done",
        note: "Built provider-neutral (OpenAI-compatible) so a free provider can be used. All 30 test requests ran through a local model with valid output.",
      },
      {
        slide: "10",
        item: "Browser state / localStorage, no database",
        state: "done",
        note: "The last brief is restored on return. No server storage.",
      },
      {
        slide: "10",
        item: "Vercel + public GitHub repository",
        state: "done",
        note: "This site, and the repository it is built from.",
      },
      {
        slide: "10",
        item: "“LLM provider and model chosen in Round 2”",
        state: "partial",
        note: "Ministral 3 8B through Ollama: free, and text stays on the machine. It misses two of the three targets and cannot serve this site, so the choice is not final.",
      },
      {
        slide: "10",
        item: "AI engine on the online version",
        state: "pending",
        note: "Needs a hosted model. Until then the site uses the rules engine and says so.",
      },
    ],
  },
  {
    title: "Privacy, security, accessibility",
    slideRef: "Slide 11",
    rows: [
      {
        slide: "11",
        item: "Warn users; disclose text goes to an external AI API",
        state: "done",
        note: "The notice sits beside the Analyse button and changes with the engine.",
      },
      {
        slide: "11",
        item: "No accounts; no server-side storage of requests",
        state: "done",
        note: "Requests are processed in memory and not logged.",
      },
      {
        slide: "11",
        item: "Use API settings that avoid training on submissions",
        state: "pending",
        note: "Depends on the provider chosen; must be checked against its terms before any real client text is used.",
      },
      {
        slide: "11",
        item: "Key in server env only; validate, limit, sanitise input; render as text",
        state: "done",
        note: "Rate limiting is per-instance only.",
      },
      {
        slide: "11",
        item: "Icon + text status, keyboard operation, visible focus, labelled fields",
        state: "done",
        note: "Contrast chosen to WCAG AA; a formal audit is scheduled for Round 3.",
      },
    ],
  },
  {
    title: "Round 2 roadmap and testing",
    slideRef: "Slides 12–13",
    rows: [
      {
        slide: "13",
        item: "Architecture and tech documentation",
        state: "done",
        note: "docs/ARCHITECTURE.md, TECHNICAL_RESOURCES.md.",
      },
      {
        slide: "12",
        item: "20-request test set with hand-labelled key",
        state: "done",
        note: "30 requests (20 dev + 10 held-out). The key is hand-labelled: three label sheets, with the 18 differing cells settled one by one.",
        where: { label: "Improvements", href: "/improvements" },
      },
      {
        slide: "12",
        item: "8–12 freelancer interviews",
        state: "pending",
        note: "Human task: no results have been recorded.",
      },
      {
        slide: "12",
        item: "3–5 testers; initial usability testing",
        state: "pending",
        note: "Feedback template ready in docs/FEEDBACK_TEMPLATE.md. No testing evidence has been collected.",
      },
      { slide: "13", item: "Hands-on competitor test", state: "pending", note: "Human task." },
      { slide: "13", item: "Deployed MVP and public repository", state: "done", note: "See above." },
    ],
  },
  {
    title: "The three measurable improvements",
    slideRef: "Slide 13",
    rows: [
      {
        slide: "13",
        item: "1  Evidence traceability (target 100% of Confirmed)",
        state: "done",
        note: "Mechanism built (gate G2) and measurable. Rules engine 100%; AI engine 100% after the gate, 97.7% before it.",
        where: { label: "Improvements", href: "/improvements" },
      },
      {
        slide: "13",
        item: "2  Classification accuracy (target ≥ 85%)",
        state: "partial",
        note: "Harness built. Below target on held-out requests with both engines: rules 73.3%, AI 76.7%. On the dev set: rules 96.7%, AI 87.1%.",
        where: { label: "Improvements", href: "/improvements" },
      },
      {
        slide: "13",
        item: "3  Missing-decision recall (target ≥ 90%)",
        state: "partial",
        note: "Coverage guard (G6) built. On held-out requests the rules engine meets the target (97.1%); the AI engine does not (83.8%).",
        where: { label: "Improvements", href: "/improvements" },
      },
    ],
  },
];

export const DEVIATIONS = [
  [
    "Offline rules engine",
    "Not in Round 1. Added so the whole workflow can be demonstrated with no API key or internet, and as an honest baseline. It is always labelled “rules”, never “AI”.",
  ],
  [
    "Provider-neutral LLM client",
    "Round 1 left the provider open. Chosen to avoid any paid API: works with free-tier endpoints or a local model.",
  ],
  [
    "Test set 20 → 30 cases",
    "Ten held-out cases were added so the accuracy figure is not measured only on text the engine was built around.",
  ],
  [
    "Evidence gate rules G3, G6–G8",
    "Round 1 specified the schema and quote check. The vague-word downgrade, coverage guard, question guarantee and vague sweep implement improvements 2 and 3 in code.",
  ],
];
