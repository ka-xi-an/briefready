import { Reveal } from "@/components/motion";
import type { Metadata } from "next";
import Link from "next/link";
import { DEVIATIONS, GROUPS, type State } from "@/data/progress";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Round 1 → Round 2 progress · BriefReady" };

const BADGE: Record<State, { icon: string; text: string; cls: string }> = {
  done: { icon: "✓", text: "Done", cls: "text-ok bg-ok-bg border-ok/40" },
  partial: { icon: "◐", text: "Partial", cls: "text-warn bg-warn-bg border-warn/40" },
  pending: { icon: "○", text: "Pending", cls: "text-bad bg-bad-bg border-bad/40 border-dashed" },
};

export default function ProgressPage() {
  const all = GROUPS.flatMap((g) => g.rows);
  const n = (s: State) => all.filter((r) => r.state === s).length;
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-8 pt-10 md:px-8 md:pt-16">
      <h1 className="rise max-w-5xl font-display text-[clamp(2.6rem,7.4vw,6.4rem)] leading-[0.93]">
        What we said we&apos;d build, and where it stands.
      </h1>
      <p className="rise mt-6 max-w-2xl text-[1.08rem]" style={{ ["--d" as string]: "140ms" }}>
        Every row traces to a slide in the Round 1 deck. Items needing people (interviews, user testing) or a
        public account (publishing) are marked Pending, not Done.
      </p>

      <nav aria-label="Every commitment, in order" className="mt-12">
        <ol className="grid grid-cols-9 gap-1.5 sm:grid-cols-12 lg:grid-cols-18">
          {all.map((r, i) => (
            <li key={r.item} className="pop" style={{ ["--d" as string]: `${i * 22}ms` }}>
              <a
                href={`#r${i}`}
                title={`${BADGE[r.state].text}: ${r.item}`}
                className={cn(
                  "flex h-11 items-center justify-center rounded-[4px] border-2 font-bold transition-transform hover:-translate-y-1",
                  BADGE[r.state].cls,
                )}
              >
                <span aria-hidden>{BADGE[r.state].icon}</span>
                <span className="sr-only">
                  {BADGE[r.state].text}: {r.item}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
        {(["done", "partial", "pending"] as const).map((s) => (
          <p key={s} className="flex items-center gap-3">
            <Badge s={s} /> <span className="font-display text-4xl">{n(s)}</span>
          </p>
        ))}
        <p className="self-center text-ink-2">of {all.length} commitments</p>
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} className="mt-20" aria-label={g.title}>
          <Reveal>
            <div className="flex items-baseline justify-between gap-4 border-b-4 border-ink pb-3">
              <h2 className="font-display text-[1.8rem] leading-tight">{g.title}</h2>
              <span className="label">{g.slideRef}</span>
            </div>
            <ul>
              {g.rows.map((r) => (
                <li
                  key={r.item}
                  id={`r${all.indexOf(r)}`}
                  className="grid gap-x-6 gap-y-1 border-b border-rule py-3.5 target:bg-sun md:grid-cols-[7rem_minmax(0,1.1fr)_minmax(0,1.4fr)]"
                >
                  <Badge s={r.state} />
                  <p className="font-semibold">
                    <span className="label mr-2 font-normal">S{r.slide}</span>
                    {r.item}
                  </p>
                  <p className="text-[0.9rem] text-ink-2">
                    {r.note}{" "}
                    {r.where &&
                      (r.where.href ? (
                        <Link
                          href={r.where.href}
                          className="whitespace-nowrap text-ink underline decoration-rule underline-offset-4 hover:decoration-violet"
                        >
                          {r.where.label} →
                        </Link>
                      ) : (
                        <span className="font-mono text-[0.78rem]">{r.where.label}</span>
                      ))}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
      ))}

      <section className="mt-16" aria-labelledby="dev-h">
        <h2 id="dev-h" className="border-b-4 border-ink pb-3 font-display text-[1.8rem] leading-tight">
          Deviations from the Round 1 plan
        </h2>
        <dl>
          {DEVIATIONS.map(([k, v]) => (
            <div key={k} className="grid gap-x-6 border-b border-rule py-3 md:grid-cols-[16rem_1fr]">
              <dt className="font-semibold">{k}</dt>
              <dd className="text-[0.92rem] text-ink-2">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function Badge({ s }: { s: State }) {
  const b = BADGE[s];
  return (
    <span
      className={cn(
        "inline-flex h-fit w-fit items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[0.82rem] font-semibold",
        b.cls,
      )}
    >
      <span aria-hidden>{b.icon}</span>
      {b.text}
    </span>
  );
}
