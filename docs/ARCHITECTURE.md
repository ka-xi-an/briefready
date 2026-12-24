# How it works

An engine reads the message and makes claims. The gate assumes the engine is lying and checks.

```mermaid
flowchart LR
    M["client's message"] --> API["/api/analyze"]
    API --> R["rules engine<br/>(live site)"]
    API -.->|"own copy only"| A["AI model"]
    R --> C["claims"]
    A -.-> C
    C --> G{"gate"}
    G -->|"quote is real"| B["brief"]
    G -->|"quote is not"| Q["question for the client"]
    style G fill:#ffd43a,stroke:#12131a,color:#12131a
    style A stroke-dasharray: 5 5
```

A weak engine can make the brief less useful. It can't put words in the client's mouth.

> [!NOTE]
> The dashed path is switched off on the online version. **The AI model doesn't work there**, because the one I used runs on my laptop. Everything else on this page is what the live site does.

## The gate

Plain code in `lib/gate.ts`, with no model in it. The rule numbers show up on the site under **Evidence check**.

| Rule | |
|---|---|
| G2 | A Confirmed or Unclear item needs a quote that is in the message. Case, spacing and quote style may differ, the words may not. Otherwise it becomes Missing. |
| G3 | A Confirmed item resting only on a vague word ("modern", "ASAP") becomes Unclear. |
| G4 | Missing items can't have a quote. |
| G5 | Duplicates are merged. |
| G6 | A decision the engine skipped is added as Missing. |
| G7 | Every open decision gets a question. The five that block the most work are marked to send first. |
| G8 | Vague words the engine overlooked are added, and turn a Missing decision into Unclear. |

Before any of that, an AI reply has to pass a Zod schema.

![The stress test: an invented quote is blocked, a vague word is downgraded, a real quote passes](media/gate.gif)

Feed it something false yourself on the [stress test](https://briefready-six-chi.vercel.app//improvements).

<details>
<summary><b>Quiz:</b> what gets past the gate?</summary>

<br/>

Meaning. The gate proves that a quote exists, not that the engine understood it. Paste "We already have a logo." and the rules engine reports a logo to be delivered, with a perfectly genuine quote. That kind of mistake shows up in the accuracy score.

</details>

## The engines

<details open>
<summary><b>Rules</b>: what the live site runs</summary>

<br/>

`lib/engines/rules.ts`: regular expressions and the word list in `lexicon.ts`. No key, no AI service, and the same answer every time. It has no sense of context, which it never hides, because it has no idea.

</details>

<details>
<summary><b>AI</b>: only in a copy you run yourself</summary>

<br/>

`lib/engines/llm.ts` talks to any OpenAI-compatible endpoint. It asks for output matching a JSON schema generated from the Zod schema. Some free models don't support that, so on a 400 or 422 it switches to plain JSON mode with the schema in the prompt. A reply that doesn't validate gets one more try with its errors shown.

If the AI fails, the rules engine answers and the page says so. Rules output is never labelled as AI.

</details>

## What happens to a message online

```mermaid
sequenceDiagram
    participant You as your browser
    participant S as server
    You->>S: the message
    S->>S: check length, strip control characters
    S->>S: rules engine, then gate
    S-->>You: the brief
    Note over S: keeps nothing, logs nothing from the message
    Note over You: last brief saved in localStorage
```

## Why it is built like this

- **Twelve fixed decisions** (`lib/topics.ts`). You can't notice an absence without a list of what should be present.
- **An OpenAI-compatible API**, not one company's SDK. Free providers and local models all speak it, so the online version can get a hosted model later by changing settings only.
- **One test case per request** on the improvements page. No request hits the hosting time limit, and you can watch it work.

## Limits

- No AI on the online version.
- English only.
- The word list is small and misses vague terms from specific trades.
- Rate limiting is in memory, per server instance. It stops an accident, not an attacker.
