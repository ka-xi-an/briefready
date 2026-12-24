# Parts list

```mermaid
mindmap
  root((BriefReady))
    Online
      Next.js 16
      React 19
      TypeScript
      Zod 4
      Tailwind CSS 4
      Rules engine
    Laptop only
      Ollama
      Ministral 3 8B
    Workshop
      Vitest
      tsx
      Prettier
```

## AI models

**None of these run on the online version.** The live site uses the rules engine, which is pattern matching and not AI.

| | Status |
|---|---|
| Ministral 3 8B through Ollama (`ollama/Modelfile`) | Measured on all 30 test requests, on a laptop |
| Groq, `openai/gpt-oss-20b` | Supported and the default in the code. It wouldn't authenticate for me, so not tested |
| OpenRouter `:free` models | Supported, not evaluated |

Nothing was trained or fine-tuned.

## Libraries

| | |
|---|---|
| Next.js 16, React 19, TypeScript | the site and its API routes |
| Zod 4 | validation, and the JSON schema sent to the model |
| Tailwind CSS 4 | styling |
| Radix Tabs, class-variance-authority, clsx, tailwind-merge | shadcn/ui-style components in `components/ui` |
| Vitest, tsx, Prettier | tests, scripts, formatting |

Fonts: Archivo and JetBrains Mono, from Google Fonts. The movement is CSS and one scroll hook (`components/motion.tsx`). No animation library was harmed.

## Data

- 30 test requests with an answer key (`src/lib/eval/cases.ts`), made up for this project. No real client messages.
- A list of vague words and what each leaves open (`src/lib/engines/lexicon.ts`), made for this project too.

<details>
<summary>Sources behind the problem statement</summary>

<br/>

NaPiRE, PMI Pulse, McKinsey/Oxford and Reddit threads, cited in the Round 1 deck. The software uses no data from them.

</details>

## Pictures

The logo (`public/briefready-*.svg`) and the GIFs in `docs/media/` were made for this project; the GIFs are recordings of the app. `public/icon.png` and `banished-god-lockup.png` are the team's own. No page template was used.

## Services

GitHub for the code, Vercel for the site. No analytics, accounts, database or messaging integrations.
