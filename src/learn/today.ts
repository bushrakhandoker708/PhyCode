/**
 * What a returning learner could do today, worked out only from what they did: an investigation they left unfinished,
 * an earlier mistake whose follow-up is due, and an investigation they have not tried. Each item says why it was chosen.
 * No scores, no streaks, no invented progress. Pure functions, so the Journal, the home page and the tests share them.
 */
import type { Discovery } from "./discoveries";

/** The three investigation pages, in the order a newcomer meets them. */
export const INVESTIGATION_PAGES = [
  { id: "escape-earth", title: "Escape Earth in 10 launches", href: "/investigate/escape-earth", asks: "Can you find the slowest escape speed in ten launches?" },
  { id: "stop-the-car", title: "Can you stop before the barrier?", href: "/investigate/stop-the-car", asks: "Why did the car crash when the calculation said it would stop?" },
  { id: "car-and-truck", title: "Can a lighter car hit harder than a heavy one?", href: "/investigate/car-and-truck", asks: "Which matters more for a crash, mass or speed?" },
] as const;

export type TodayKind = "resume" | "revisit" | "new";
export interface TodayItem {
  kind: TodayKind;
  /** Short heading, for example "Carry on". */
  heading: string;
  title: string;
  href: string;
  /** Why this was chosen, from the learner's own record. */
  why: string;
  label: string;
}

/** The Mistake Laboratory's own next step (homeNudge in src/problems/mistakes.ts), passed in so this file stays free of the problem catalogue. */
export interface Nudge {
  kind: "follow-up" | "due" | "repair" | "soon";
  text: string;
  label: string;
  href: string;
  /** The problem it opens. */
  target?: string;
}

const DAY = 86_400_000;
const start = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
export function whenDone(t: number, now: number): string {
  const days = Math.round((start(now) - start(t)) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return `on ${new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`;
}
const sentence = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`);
const plain = (title: string) => title.replace(/^(Follow-up|Return journey): /, "");

/**
 * Up to three things for today, at most one of each kind, in this order: carry on, come back to an earlier idea, try something new.
 * `due(d)` says whether a discovery's follow-up is due (isDue from discoveries.ts); `title(id)` names a problem.
 */
export function today(
  list: Discovery[],
  opts: { now: number; due: (d: Discovery) => boolean; title: (problemId: string) => string | undefined; nudge?: Nudge | null },
): TodayItem[] {
  const { now, due, title, nudge } = opts;
  const out: TodayItem[] = [];

  const open = list.filter((d) => !d.finished).sort((a, b) => b.updated - a.updated)[0];
  if (open) {
    const said = open.prediction ? ` You predicted ${open.prediction.said}${open.observed ? "" : ", and the experiment is still waiting"}.` : "";
    const saw = open.observed ? ` ${sentence(open.observed.charAt(0).toUpperCase() + open.observed.slice(1))}` : "";
    out.push({
      kind: "resume",
      heading: "Carry on",
      title: open.title,
      href: open.href,
      why: `You started this ${whenDone(open.started, now)} and stopped before the end.${said}${saw}`.replace(/\.\./g, "."),
      label: "Carry on where you stopped",
    });
  }

  const back = list.filter((d) => d.finished && d.next && due(d)).sort((a, b) => (a.finished ?? 0) - (b.finished ?? 0))[0];
  if (back && back.next) {
    const how = back.mistake?.fixed ? `Your first code ${back.mistake.what}, and you repaired it.` : back.prediction && !back.prediction.right ? `You predicted ${back.prediction.said}, and the experiment showed otherwise.` : "You finished it.";
    out.push({
      kind: "revisit",
      heading: "Come back to an idea",
      title: plain(title(back.next) ?? back.title),
      href: `/solve/${back.next}?fresh=1`,
      why: `${whenDone(back.finished!, now).replace(/^./, (c) => c.toUpperCase())}, in "${back.title}": ${how} The same idea comes back in a new problem to see if it stayed. Can you solve it without help?`,
      label: "Try it alone",
    });
  } else if (nudge && (nudge.kind === "due" || nudge.kind === "repair")) {
    out.push({ kind: "revisit", heading: nudge.kind === "due" ? "Come back to an idea" : "Repair a mistake", title: plain((nudge.target && title(nudge.target)) || nudge.label), href: nudge.href, why: nudge.text, label: nudge.label });
  }

  const tried = new Set(list.map((d) => d.id));
  const fresh = INVESTIGATION_PAGES.find((i) => !tried.has(i.id));
  if (fresh)
    out.push({
      kind: "new",
      heading: "Discover something new",
      title: fresh.title,
      href: fresh.href,
      why: list.length ? `You have not tried this investigation yet. ${fresh.asks}` : fresh.asks,
      label: "Start",
    });
  return out;
}

/** One seed of the Journal's sunflower: one investigation or one remembered mistake, in the state the record shows. */
export type SeedState = "unexplored" | "attempted" | "helped" | "alone" | "due";
export interface Seed {
  id: string;
  title: string;
  href: string;
  state: SeedState;
  /** What the record says, sentence by sentence. Empty for an unexplored seed. */
  story: string[];
}

/** A remembered coding mistake, reduced to what a seed needs (CodeMistake in src/problems/mistakes.ts). */
export interface MistakeSeed {
  id: string;
  title: string;
  /** What the check saw, in plain words (CodeMistake.what). */
  what: string;
  repaired: boolean;
  helped: boolean;
  due: boolean;
}

export function seeds(list: Discovery[], mistakes: MistakeSeed[], opts: { due: (d: Discovery) => boolean; story: (d: Discovery) => string[]; helped: (d: Discovery) => boolean }): Seed[] {
  const found = new Map(list.map((d) => [d.id, d]));
  const out: Seed[] = INVESTIGATION_PAGES.map((i) => {
    const d = found.get(i.id);
    if (!d) return { id: i.id, title: i.title, href: i.href, state: "unexplored" as const, story: [] };
    const state: SeedState = opts.due(d) ? "due" : !d.finished ? "attempted" : opts.helped(d) ? "helped" : "alone";
    return { id: i.id, title: d.title, href: d.href, state, story: opts.story(d) };
  });
  for (const m of mistakes)
    out.push({
      id: `mistake:${m.id}`,
      title: m.title,
      href: `/solve/${m.id}`,
      state: m.due ? "due" : !m.repaired ? "attempted" : m.helped ? "helped" : "alone",
      story: [...(m.what.match(/[\s\S]*?[.!?](?=\s|$)/g) ?? [sentence(m.what)]).slice(0, 2).map((x) => x.trim()), m.repaired ? (m.helped ? "You repaired it with help." : "You repaired it on your own.") : "It is not repaired yet."],
    });
  return out;
}

export const SEED_WORDS: Record<SeedState, string> = {
  unexplored: "not explored yet",
  attempted: "started, not finished",
  helped: "finished with help",
  alone: "finished on your own",
  due: "due to come back today",
};
