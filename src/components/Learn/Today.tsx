import Link from "next/link";
import React, { useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { PANEL } from "@/components/Learn/LearnFrame";
import { story } from "@/components/Learn/Discoveries";
import { helped, isDue, useDiscoveries } from "@/learn/discoveries";
import { SEED_WORDS, seeds, today, type Seed, type SeedState } from "@/learn/today";
import { problem } from "@/problems/catalog";
import { homeNudge, isDue as mistakeDue } from "@/problems/mistakes";
import { useProblems } from "@/problems/store";

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** How each state is drawn: an empty ring, an outline, amber, gold, or gold with a bright ring. */
const LOOK: Record<SeedState, { fill: string; ring: string }> = {
  unexplored: { fill: "text-transparent", ring: "text-line" },
  attempted: { fill: "text-transparent", ring: "text-link" },
  helped: { fill: "text-amber", ring: "text-amber" },
  alone: { fill: "text-action", ring: "text-action" },
  due: { fill: "text-action", ring: "text-ink" },
};

function Head({ list, pick, at }: { list: Seed[]; pick: (i: number) => void; at: number }) {
  const size = 220;
  const c = size / 2;
  const step = Math.min(30, 90 / Math.sqrt(Math.max(list.length, 1)));
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-56 w-56 shrink-0" aria-hidden="true">
      <circle cx={c} cy={c} r={c - 6} className="text-elevated" fill="currentColor" />
      {list.map((s, i) => {
        const r = step * Math.sqrt(i + 0.6);
        const a = i * GOLDEN;
        const x = c + r * Math.cos(a);
        const y = c + r * Math.sin(a);
        const look = LOOK[s.state];
        return (
          <g key={s.id} onClick={() => pick(i)} className="cursor-pointer">
            <circle cx={x} cy={y} r={11} className={look.fill} fill="currentColor" />
            <circle cx={x} cy={y} r={11} className={look.ring} fill="none" stroke="currentColor" strokeWidth={s.state === "due" ? 3 : 2} strokeDasharray={s.state === "unexplored" ? "3 3" : undefined} />
            {i === at && <circle cx={x} cy={y} r={16} className="text-link" fill="none" stroke="currentColor" strokeWidth={1.5} />}
          </g>
        );
      })}
    </svg>
  );
}

/** The Journal's daily return: what to do today and why, and a sunflower whose seeds are the learner's own records. */
export default function Today() {
  const found = useDiscoveries();
  const store = useProblems();
  const [at, setAt] = useState(0);
  if (!found.ready || !store.ready) return null;
  const now = Date.now();
  const name = (id: string) => problem(id)?.title;
  const mistakes = Object.values(store.data.mistakes ?? {});
  const items = today(found.list, { now, due: (d) => isDue(d, now), title: name, nudge: homeNudge(store.data.mistakes, name, now) });
  const all = seeds(
    found.list,
    mistakes.map((m) => ({ id: m.id, title: name(m.id) ?? m.id, what: m.what, repaired: Boolean(m.repairedAt), helped: Boolean(m.helped), due: mistakeDue(m, now) })),
    { due: (d) => isDue(d, now), story, helped },
  );
  const chosen = all[Math.min(at, all.length - 1)];
  return (
    <section id="today" className={`${PANEL} mb-8 scroll-mt-28 lg:p-8`} aria-labelledby="today-title" data-testid="today">
      <h2 id="today-title" className="text-4xl">
        Today
      </h2>
      {items.length ? (
        <ol className="mt-4 grid gap-4 md:grid-cols-3" data-testid="today-items">
          {items.map((t, i) => (
            <li key={t.kind} className="flex flex-col rounded-lg border border-line p-4" data-testid="today-item" data-kind={t.kind}>
              <p className="text-sm font-semibold uppercase tracking-wider text-link">{t.heading}</p>
              <h3 className="mt-1 font-heading text-2xl">{t.title}</h3>
              <p className="mt-2 flex-1 text-lg" data-testid="today-why">
                {t.why}
              </p>
              <Link href={t.href} className={`${i === 0 ? primaryAction : secondaryAction} mt-3`} data-testid="today-go">
                {t.label} →
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-lg" data-testid="today-none">
          Nothing is waiting today. Every investigation is finished and no follow-up is due yet.
        </p>
      )}
      <p className="mt-3 text-sm text-muted">Chosen only from what you did in this browser: an investigation you left, an idea that is due to come back, one you have not tried.</p>

      <h3 className="mt-8 text-3xl">Your seeds</h3>
      <p className="mt-1 max-w-prose text-muted">One seed for each investigation and each mistake PhyCode remembers. A seed changes only when you do something.</p>
      <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start">
        <Head list={all} pick={setAt} at={Math.min(at, all.length - 1)} />
        <div className="min-w-0 flex-1">
          <ul className="flex flex-wrap gap-2" data-testid="seeds">
            {all.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setAt(i)}
                  aria-pressed={s === chosen}
                  className={`min-h-[44px] rounded border px-3 text-left ${s === chosen ? "border-action text-link" : "border-line"}`}
                  data-testid="seed"
                  data-id={s.id}
                  data-state={s.state}
                >
                  {s.title} <span className="text-sm text-muted">· {SEED_WORDS[s.state]}</span>
                </button>
              </li>
            ))}
          </ul>
          {chosen && (
            <div className="mt-4 rounded-lg border border-line p-4" data-testid="seed-story" aria-live="polite">
              <p className="font-heading text-2xl">{chosen.title}</p>
              {chosen.story.length ? chosen.story.map((line) => <p key={line} className="mt-1 text-lg">{line}</p>) : <p className="mt-1 text-lg">You have not explored this yet.</p>}
              <Link href={chosen.href} className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-link underline">
                {chosen.state === "unexplored" ? "Explore it" : "Open it again"}
              </Link>
            </div>
          )}
          <p className="mt-3 text-sm text-muted">Dashed ring: not explored. Outline: started. Amber: finished with help. Gold: finished on your own. Gold with a dark ring: due to come back today.</p>
        </div>
      </div>
    </section>
  );
}
