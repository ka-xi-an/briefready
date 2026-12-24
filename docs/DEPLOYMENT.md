# The online version

**[Live site](https://briefready-six-chi.vercel.app/)** · [health check](https://briefready-six-chi.vercel.app//api/health)

```mermaid
flowchart LR
    Repo["GitHub"] -->|"push"| V["Vercel"]
    V --> Site["live site<br/>rules engine"]
    Site -.-x|"can't reach it"| L["AI model<br/>on a laptop"]
```

## What runs, what doesn't

| | Online | Own copy with a model |
|---|---|---|
| Workbench, gate, questions, copying | ✓ | ✓ |
| Rules engine | ✓ | ✓ |
| Rerunning the rules on the test set | ✓ | ✓ |
| Saved AI results | ✓ | ✓ |
| **AI model** | **—** | ✓ |

> [!IMPORTANT]
> **The AI model doesn't work online.** It runs through Ollama on a laptop, and Vercel can't call a laptop. The site says so next to the engine choice and doesn't pretend otherwise.

## Publishing it

1. Run `npm run typecheck`, `npm test` and `npm run build`.
2. Push to GitHub. `.env.local` holds an API key and is in `.gitignore`. Check that it stayed behind anyway.
3. Import the repository in Vercel. If `package.json` isn't at the top level, set the root directory.
4. Set no `LLM_` variables. That is what keeps the site on the rules engine.

## Is it alive?

- [ ] [`/api/health`](https://briefready-six-chi.vercel.app//api/health) says `"ok": true`, and `"available": false` for `llm`
- [ ] A demo message gives a brief labelled "Offline rules engine (no AI)"
- [ ] The notice about the AI is visible in the workbench
- [ ] **Run rules engine** on the improvements page finishes 30/30

## Giving it an AI later

<details>
<summary>What it takes</summary>

<br/>

A hosted model with an OpenAI-compatible API. Add `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL` in Vercel and redeploy. The notice disappears and the AI option unlocks, with no change to the code.

Before that:

- Measure it with `npm run eval -- llm`. A model nobody has measured is a rumour.
- Read what the provider does with the text it receives. From then on, client messages leave the server.
- Check the speed. A hosted model gets 45 seconds before the rules engine takes over, and a request gets 60 seconds in total.
- Update these docs.

</details>

`RATE_LIMIT_PER_MINUTE` (default 20) applies per visitor, per server instance.
