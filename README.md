![A client writes "Build a modern website quickly." BriefReady finds one decision confirmed, two unclear and nine missing, then asks for the exact date.](docs/media/banner.svg)

# BriefReady

**[Open the live site](https://briefready-six-chi.vercel.app/)** · [3-minute tour](docs/JUDGE_GUIDE.md) · [How it works](docs/ARCHITECTURE.md) · [Test results](docs/TESTING.md)

"Build a modern website quickly." Five words, one decision, nine holes. Somebody will quote a price for that today.

BriefReady takes a client's message apart before anyone builds the wrong thing. It checks twelve decisions and gives each one a verdict:

| | |
|---|---|
| ✓ **Confirmed** | The client said it. Here is the quote. |
| ? **Unclear** | They said something. "Modern" is not a decision. |
| — **Missing** | They never said it. It becomes a question to send back. |

One rule holds the thing together: if the client didn't say it, the brief won't pretend they did. Every quote is looked up in the original message, word for word. No match, no "Confirmed".

![Scrolling through the home page: three words are marked, fly to their decisions, and nine empty decisions become questions](docs/media/story.gif)

> [!IMPORTANT]
> **The AI model does not work on the online version.** It ran on my laptop, and a website can't reach my laptop. The live site uses the rules engine: pattern matching, no AI, same answer every time. The AI's saved results are on the [improvements page](https://briefready-six-chi.vercel.app//improvements).

## Try it

1. Open [the workbench](https://briefready-six-chi.vercel.app//#capture) and load a demo message, or paste a real one with the names removed.
2. Press **Analyse request**.
3. Hover over a highlighted word to see what it proves.
4. Copy the top five questions. Send them. Wait for the client to discover they had no deadline either.

![Loading a demo message, analysing it, hovering over the highlights and copying the top five questions](docs/media/workbench.gif)

No account and no database. The last brief stays in your browser until you press "Start a new brief".

## Does it work?

Partly. There are 30 made-up requests and an answer key I labelled by hand. These are the ten held-out ones, which neither engine was tuned on:

| | Target | Rules (live site) | AI (my laptop) |
|---|---|---|---|
| Confirmed items with a real quote | 100% | 100% | 100% (97.9% before the check) |
| Decisions classified correctly | 85% | 73.3% | 76.7% |
| Missing decisions found | 90% | 97.1% | 83.8% |

Neither engine reaches all three targets. The AI is Ministral 3 8B, about 40 seconds per request on an RTX 4070 laptop GPU, and its lead in accuracy is four decisions out of 120. That is noise wearing a lab coat.

You can check this instead of believing it: press **Run rules engine** on the [improvements page](https://briefready-six-chi.vercel.app//improvements).

## Guess before you click

The client wrote: *"Build a modern website quickly. I'll send the photos. Budget is $500."*

An engine claims each of these is **Confirmed**. What does the brief show?

<details>
<summary>Budget, with the quote "the budget is $500"</summary>

**Missing.** The client wrote "Budget is $500". There is no "the" in front of it, so the quote is not real. One invented word is enough.

</details>

<details>
<summary>Style, with the quote "modern website"</summary>

**Unclear.** The quote is real, but all it proves is that the client likes the word "modern".

</details>

<details>
<summary>Content, with the quote "I'll send the photos"</summary>

**Confirmed.** A real quote that says who does what.

</details>

Try your own on the [stress test](https://briefready-six-chi.vercel.app//improvements). Proof that I'm wrong gets priority.

## Run your own copy, AI included

<details>
<summary>Setup</summary>

```bash
npm install
npm run dev
```

It prints the address to open. This much runs the same rules engine as the live site.

For the AI model, copy `.env.example` to `.env.local` and fill in one of these. All have a free option.

| | `LLM_BASE_URL` | `LLM_MODEL` |
|---|---|---|
| Ollama, on your computer | `http://127.0.0.1:11434/v1` | `briefready-ministral` |
| Groq | `https://api.groq.com/openai/v1` | `openai/gpt-oss-20b` |
| OpenRouter | `https://openrouter.ai/api/v1` | any model ending in `:free` |

Groq and OpenRouter also need `LLM_API_KEY`. Ollama is the one I measured. Install it from [ollama.com](https://ollama.com), then run once:

```bash
ollama pull ministral-3:8b
ollama create briefready-ministral -f ollama/Modelfile
```

That is a 6 GB download and needs about 6.5 GB of free GPU memory. The second command gives the model a larger context window; the default is too small for a full answer. Restart the dev server after editing `.env.local`.

On Windows, `npx` breaks if the folder path contains `&`. The npm scripts don't.

</details>

<details>
<summary>Commands</summary>

| | |
|---|---|
| `npm test` | unit tests, no network |
| `npm run typecheck` | types |
| `npm run format` | Prettier |
| `npm run eval` | score the test set; add `-- rules` or `-- llm` for one engine |
| `npm run key-sheet`, `sheet-compare`, `key-compare` | labelling tools |

</details>

<details>
<summary>Where things are</summary>

```
src/lib/gate.ts       the quote check and the other rules every brief has to pass
src/lib/engines/      the AI client, the rules engine, the list of vague words
src/lib/eval/         test requests, answer key, metrics
src/components/       home, workbench, improvements
scripts/              evaluation and labelling
```

</details>

---

Round 2 entry for CodeWarriors India 2026. [Team Banished God](docs/TEAM.md), a team of one. What was promised in Round 1 and where it stands: [progress](https://briefready-six-chi.vercel.app//progress).
