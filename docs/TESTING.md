# Testing

A tool that calls other people vague should be able to say how often it is wrong.

> [!NOTE]
> **The AI model doesn't work on the online version**, so [the live site](https://briefready-six-chi.vercel.app//improvements) can only rerun the rules engine. The AI figures were measured on a laptop on 23 December 2026 and saved.

## Results

| | Target | Rules, dev | Rules, held-out | AI, dev | AI, held-out |
|---|---|---|---|---|---|
| Evidence | 100% | 100% | 100% | 100% | 100% |
| Accuracy | 85% | 96.7% | 73.3% | 87.1% | 76.7% |
| Recall | 90% | 99.3% | 97.1% | 86.3% | 83.8% |

- **Evidence**: Confirmed items whose quote is really in the message.
- **Accuracy**: decisions given the same label as the answer key.
- **Recall**: Missing decisions that were found.

The rules engine was built while looking at the 20 dev requests. The 10 held-out ones came later and nothing was tuned on them. If you quote one number, quote held-out. It's worse, which is how you know it's the useful one.

![Running the rules engine over 30 requests, then the table with every cell](media/eval.gif)

<details>
<summary>More about the AI run</summary>

<br/>

- Ministral 3 8B, one run. Raw output is in `docs/eval-results/`.
- Its favourite mistake on the dev set is calling a missing decision Unclear: 16 of 31 wrong cells.
- Results change a little between runs, even at temperature 0.

</details>

## Label it yourself

**C** is something a developer could act on without asking. **U** is vague, hedged, or can be read two ways. **M** is not mentioned.

Two real cases from the set. Decide first, then open.

> "I want something like Uber but for dog walking."

<details>
<summary>Is the deliverable Confirmed?</summary>

<br/>

**Unclear.** So are the features. "Like Uber" could be an app, a website or a feeling. The other ten decisions are Missing.

</details>

> "Need an online store to sell handmade candles. Shopify preferred. About 20 products at launch. Customers are mostly women 25-40 in India. Not in a rush."

<details>
<summary>Which four are Confirmed, and what about the timeline?</summary>

<br/>

**Confirmed:** deliverable, scope, audience and tech. The timeline is **Unclear**, because "not in a rush" is a mood, not a date. The rest is Missing.

</details>

## The answer key

30 requests × 12 decisions = 360 cells, labelled by hand.

```mermaid
flowchart LR
    S1["sheet 1<br/>21 Dec"] --> C{"compare"}
    S2["sheet 2<br/>22 Dec"] --> C
    S3["sheet 3<br/>23 Dec"] --> C
    C -->|"342 agree"| F["final labels"]
    C -->|"18 differ"| D["settled one by one,<br/>with a reason"]
    D --> F
    F --> K["compared with<br/>the draft key"]
```

I agreed with myself on 342 of 360 cells (95%), with a pairwise kappa of 0.93 to 0.94. That is one person, three times. It proves I'm consistent, not that I'm right.

<details>
<summary>The last check was not blind</summary>

<br/>

The final labels were compared with an earlier draft key. I looked at four cells again and changed three, and I could see the draft while doing it. The final key differs from the draft in 6 cells: c03 style, c13 pages and timeline, c16 tech, h28 content and tech.

The sheets, the disputed cells and the reasons are all in `docs/labelling/`.

</details>

<details>
<summary>Rules for the annoying ones</summary>

<br/>

- Don't infer. "I run a bakery" says nothing about online ordering or the audience.
- "Maybe 4-5 pages" is U. "Around 5 pages" and "5 pages max" are C.
- A date or a duration is C ("by 20 January", "in 6 weeks"). A period without a date is U ("Q2", "by summer", "next week").
- "Like Uber" is U for deliverable and features.
- Mentioning a technology without choosing it is U ("we have a WordPress site but it's slow").
- Leaving it to the developer is M ("open to suggestions on tech").
- Features are C once one concrete feature is named.

</details>

<details>
<summary>Adding cases</summary>

<br/>

1. Add the request to `src/lib/eval/cases.ts` and run `npm run key-sheet` for a blank sheet.
2. Label it from the text alone, without looking at the key or at what an engine said. A second person would be better than me again.
3. `npm run sheet-compare -- a.csv b.csv` lists the cells where sheets differ. Settle those and write down why.
4. `npm run key-compare -- sheet.csv` compares a sheet with the key. Update `cases.ts` by hand and run `npm run eval`.

If you change the prompt, the rules or the word list because of a held-out result, that case isn't held-out anymore. Move it to dev and write a new one.

</details>

## Automated tests

```bash
npm test
npm run typecheck
npm run eval
```

`npm test` needs no internet. The AI is faked there, so those tests cover what we send, how the reply is read, retries, timeouts and the fallback. Whether a model is any good is a question for `npm run eval`. Free providers limit how much you can send; it waits and tries again, and `--resume` continues a run that was cut off.

## Checks by hand

On the live site:

| | Expected |
|---|---|
| Load "Build a modern website quickly." and analyse | Website confirmed, style and timeline unclear, the rest missing |
| Look at the engine choice | Says that the AI isn't available online |
| Hover a highlight, then an item in the brief | The other one lights up |
| Tab to a highlight, press Enter | The brief scrolls to that item |
| Edit a value, change a status, reload | Marked "edited by you", still there after the reload |
| Reorder, delete and add questions, copy top 5 | The first five are copied, numbered |
| Paste `Asdf test please ignore 12345` | Warns that it doesn't look like a request |
| Under 12 or over 6,000 characters | Can't be analysed, with a reason |
| `/improvements`, Run rules engine | 30/30, same figures as above |
| Stress test with the default text, then "real quote" | Blocked by G2, then passes |
| 360 px wide | No sideways scrolling |
| Scroll the home page down and up | The animation plays and reverses |
| Reduced motion switched on | No pinning, blur or movement |
| Paste `<script>alert(1)</script> website` | Shown as text |

In your own copy, with an AI set up: break the API key. The brief should come from the rules engine, with a banner.

The layout was checked in desktop Chrome, including phone-sized windows. Real phones and other browsers are not tested yet.
