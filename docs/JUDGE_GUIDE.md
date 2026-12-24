# The three-minute tour

Everything here happens on **[the live site](https://briefready-six-chi.vercel.app/)**. Nothing to install.

> [!IMPORTANT]
> **The AI model doesn't work on the online version.** The site runs on the rules engine, which is not AI, and labels it that way. The AI was measured on a laptop, and those results are saved on the improvements page.

## Minute one: take a message apart

- [ ] Scroll down the [home page](https://briefready-six-chi.vercel.app/) once. A five-word request is dismantled in front of you.
- [ ] In the [workbench](https://briefready-six-chi.vercel.app//#capture), load "The slide-2 example" and press **Analyse request**.
- [ ] Hover over **modern**. The item it supports lights up, and it isn't Confirmed.
- [ ] Open **Questions** and press **Copy top 5**.
- [ ] Edit something and reload. Still there, and only in your browser.

![Loading a demo message, analysing it, hovering over the highlights and copying the questions](media/workbench.gif)

## Minute two: try to fool it

Open [Improvements](https://briefready-six-chi.vercel.app//improvements) (**Results** on a phone) and find "Try to sneak a hallucination past the gate".

- [ ] Send the default claim. Its quote is invented, so it is blocked.
- [ ] Try the vague-word preset. Downgraded.
- [ ] Try the real quote. It passes.
- [ ] Now write your own.

![An invented quote is blocked, a vague word is downgraded, a real quote passes](media/gate.gif)

## Minute three: check my numbers

- [ ] Press **Run rules engine**. It scores 30 requests while you watch.
- [ ] Look at the **held-out** row. The engine was built around the dev requests, so the dev score flatters it.
- [ ] Switch to **AI model** for the saved results.
- [ ] Scroll to the table at the bottom. Every wrong cell has a red box. I left them in.

![Running the rules engine over 30 requests, then the table with every cell](media/eval.gif)

## What isn't there

<details>
<summary>The list, so you don't have to look for it</summary>

<br/>

- No AI on the online version.
- Neither engine meets all three targets on held-out requests.
- No freelancer interviews, user tests or competitor test yet.

The [progress page](https://briefready-six-chi.vercel.app//progress) puts every Round 1 promise next to where it stands.

</details>
