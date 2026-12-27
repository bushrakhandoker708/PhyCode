import type { Problem, TestCase, Value } from "./catalog.ts";
import { followUpFor } from "./followups.ts";

/**
 * The Mistake Laboratory's record of one problem the learner got wrong and later repaired.
 * Everything here comes from the learner's own submissions in this browser. Nothing is invented:
 * a cause is stored only when the check proved it; otherwise it stays null and the page says "not sure why".
 */
export interface CodeMistake {
  /** The problem that was got wrong. */
  id: string;
  /** When the first wrong submission was made (ms since 1970). */
  at: number;
  /** What the check saw, in plain words: an error, a returned value, or a replay's outcome. */
  what: string;
  /** A cause only when the evidence proves it. */
  cause: string | null;
  /** The first failing test, so the replay can be played again. */
  test?: {
    args: TestCase["args"];
    object?: number;
    got: Value | null;
    expected: Value;
  };
  /** Submissions up to and including the one that solved it, and whether a hint or the solution was opened first. */
  tries?: number;
  helped?: boolean;
  repairedAt?: number;
  /** The code of the first wrong submission, and the code that passed. Kept in this browser only. */
  first?: string;
  fixed?: string;
  /** What Phi measured on the first wrong code, and the input it was about. */
  seen?: { says: string; arg: number };
  /** Phi's question after the repair: the right answer and whether the first try was right. */
  check?: { at: number; first: boolean; text: string; said: string };
  /** Each time the follow-up challenge was solved later: when, and whether without hints or the solution. */
  reviews: { at: number; alone: boolean }[];
}

const DAY = 24 * 60 * 60 * 1000;
/** A starting schedule to try out, not a proven best one: the follow-up comes back after 1, then 3, 7 and 14 days. */
export const SCHEDULE_DAYS = [1, 3, 7, 14];

/** Days are counted in the learner's own calendar: "after 1 day" means from the start of tomorrow. */
const startOfDay = (t: number) =>
  new Date(new Date(t).toDateString()).getTime();

/** How many reviews were passed without help. */
export const passedAlone = (m: CodeMistake) =>
  m.reviews.filter((r) => r.alone).length;

/** When the follow-up is next due, or null when the record is not repaired yet or every review is done. */
export function nextDue(m: CodeMistake): number | null {
  if (!m.repairedAt) return null;
  const passed = passedAlone(m);
  if (passed >= SCHEDULE_DAYS.length) return null;
  const last = m.reviews[m.reviews.length - 1];
  // A review solved with help does not move the schedule on; the same step comes back after a day.
  if (last && !last.alone) return startOfDay(last.at) + DAY;
  return startOfDay(last?.at ?? m.repairedAt) + SCHEDULE_DAYS[passed] * DAY;
}

export const isDue = (m: CodeMistake, now = Date.now()) => {
  const due = nextDue(m);
  return due !== null && due <= now;
};

/** Whole days from now until a time, rounded up; 0 means today or earlier. */
export const daysUntil = (t: number, now = Date.now()) =>
  Math.max(0, Math.ceil((t - now) / DAY));

/** The ratio of every wrong number to the right one, when it is the same for all of them. A fact, not a guess at a cause. */
function sameRatio(cases: { got: unknown; expected: Value }[]): number | null {
  const ratios = cases
    .filter(
      (c) =>
        typeof c.got === "number" &&
        typeof c.expected === "number" &&
        c.expected !== 0,
    )
    .map((c) => (c.got as number) / (c.expected as number));
  if (ratios.length < 2 || ratios.length !== cases.length) return null;
  const r = ratios[0];
  if (
    Math.abs(r - 1) < 1e-9 ||
    !ratios.every((x) => Math.abs(x - r) <= 1e-9 * Math.max(1, Math.abs(r)))
  )
    return null;
  return r;
}
const nice = (r: number) =>
  Math.abs(r - Math.round(r)) < 1e-9
    ? String(Math.round(r))
    : Math.abs(1 / r - Math.round(1 / r)) < 1e-9
      ? `1/${Math.round(1 / r)} of`
      : r.toPrecision(3);

/**
 * The record of a first wrong submission. `story` is the replay's own sentence when one was computed (the braking problem),
 * `error` the interpreter's plain explanation, and `constant` whether code analysis showed the inputs are never used.
 */
export function recordOf(
  p: Problem,
  failing: { test: TestCase; got?: unknown; error?: string }[],
  expected: (t: TestCase) => Value,
  extra: { story?: string; error?: string; constant?: boolean; at: number },
): CodeMistake {
  const first = failing[0];
  const exp = first ? expected(first.test) : 0;
  let what: string;
  let cause: string | null = null;
  if (extra.error) {
    what = "Python stopped with an error before returning an answer.";
    cause = extra.error;
  } else if (extra.story) {
    what = extra.story;
  } else if (first) {
    what = `On one test the function returned ${show(first.got)}; the right answer was ${show(exp)}.`;
  } else what = "A test did not pass.";
  if (!extra.error) {
    if (extra.constant)
      cause = "The function returned a fixed number and never used its inputs.";
    else {
      const r = sameRatio(
        failing.map((c) => ({ got: c.got, expected: expected(c.test) })),
      );
      if (r !== null)
        cause = `Every wrong answer was exactly ${nice(r)} times the right one, so one factor in the formula is off.`;
    }
  }
  return {
    id: p.id,
    at: extra.at,
    what,
    cause,
    test: first
      ? {
          args: first.test.args,
          object: first.test.object,
          got:
            typeof first.got === "number" || Array.isArray(first.got)
              ? (first.got as Value)
              : null,
          expected: exp,
        }
      : undefined,
    reviews: [],
  };
}

function show(v: unknown): string {
  if (v === null || v === undefined) return "nothing (None)";
  if (typeof v === "number")
    return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(6)));
  return JSON.stringify(v);
}

/** Only problems with a follow-up challenge get a record, because only they can come back as something new. */
export const remembers = (p: Problem) =>
  !p.followUpOf && Boolean(followUpFor(p.id));

/** What the Journal remembers in words. Every part was measured or done by the learner. Null until the code is repaired. */
export function remembered(m: CodeMistake): string | null {
  if (!m.seen || !m.repairedAt) return null;
  const then = !m.check ? "" : m.check.first ? ` Then you answered a new question right on the first try: ${m.check.said}.` : ` A new question took you more than one try. The answer was: ${m.check.said}.`;
  return `On your first submission: "${m.seen.says}" You repaired it on attempt ${m.tries ?? "?"}${m.helped ? ", with help" : ", without hints or the solution"}.${then}`;
}

/** The argument names of the signature, zipped with a test's numbers, for the 3D world that plays it. */
export const inputsOf = (p: Problem, t: { args: TestCase["args"] }) => {
  const names =
    /\((.*)\)/
      .exec(p.signature)?.[1]
      .split(",")
      .map((n) => n.trim()) ?? [];
  return Object.fromEntries(
    names
      .map((n, i) => [n, t.args[i]])
      .filter(([, v]) => typeof v === "number"),
  ) as Record<string, number>;
};

/** The first one or two sentences of a record's "what went wrong", for a short line. */
const opening = (what: string) =>
  (what.match(/[\s\S]*?[.!?](?=\s|$)/g) ?? [what])
    .slice(0, 2)
    .map((x) => x.trim())
    .join(" ");
export const whenSaid = (t: number, now: number) => {
  const day = (x: number) => new Date(x).toDateString();
  if (day(t) === day(now)) return "Today";
  if (day(t) === day(now - 24 * 60 * 60 * 1000)) return "Yesterday";
  return `On ${new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`;
};

/**
 * The one next step for a returning learner, built only from their own records, or null when there is none.
 * `title` gives a problem's title by id. The home page shows `text` with one button, `label`, to `href`.
 */
export function homeNudge(
  mistakes: Record<string, CodeMistake> | undefined,
  title: (id: string) => string | undefined,
  now = Date.now(),
): Recommendation | null {
  const list = Object.values(mistakes ?? {});
  const open = list.filter((m) => !m.repairedAt).sort((a, b) => b.at - a.at)[0];
  const due = list
    .filter((m) => isDue(m, now))
    .sort((a, b) => (nextDue(a) ?? 0) - (nextDue(b) ?? 0))[0];
  if (due) {
    const next = followUpFor(due.id);
    if (!next) return null;
    const repaired = due.helped
      ? `You repaired it on attempt ${due.tries ?? "?"}, after opening a hint or the solution.`
      : `You repaired it on your own, on attempt ${due.tries ?? "?"}.`;
    return {
      kind: "due",
      text: `${whenSaid(due.at, now)}, in ${title(due.id) ?? "a problem"}. ${opening(due.what)} ${repaired} Can you solve a new one alone?`,
      label: "Start the follow-up",
      href: `/solve/${next.id}?fresh=1`,
      target: next.id,
    };
  }
  if (open)
    return {
      kind: "repair",
      text: `${title(open.id) ?? "A problem"} still has a failing test. ${opening(open.what)}`,
      label: "Repair it",
      href: `/solve/${open.id}`,
      target: open.id,
    };
  const soon = list
    .filter((m) => nextDue(m) !== null)
    .sort((a, b) => (nextDue(a) ?? 0) - (nextDue(b) ?? 0))[0];
  if (soon) {
    const next = followUpFor(soon.id);
    const at = nextDue(soon)!;
    if (!next) return null;
    return {
      kind: "soon",
      text: `${reason(soon.id, next.id, soon.helped ?? false, true, title)} It comes back on ${new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}, and you can try it now.`,
      label: "Try an independent challenge",
      href: `/solve/${next.id}?fresh=1`,
      target: next.id,
    };
  }
  return null;
}

/** What the follow-up asks, after "Can you use the same idea …". */
const PITCH: Record<string, string> = {
  "safe-speed": "for the highest safe speed",
  "sprint-energy": "for the energy of a sprinter",
  "smallest-speeds": "to find the smallest speed that is enough",
};
/** What the learner wrote in the first problem, in a few words. */
const SUBJECT: Record<string, string> = {
  "latest-brake": "your braking code",
  "braking-distance": "your braking code",
  "kinetic-energy": "your energy code",
  "escape-from-earth": "your escape-speed search",
  "clear-the-wall": "your search",
};

/** Why the follow-up is next, from the record: "You repaired your braking code without hints. Can you use the same idea …?" */
function reason(
  id: string,
  followUp: string,
  helped: boolean,
  repaired: boolean,
  title: (id: string) => string | undefined,
) {
  const did = repaired
    ? `You repaired ${SUBJECT[id] ?? "your code"}`
    : `You solved ${title(id) ?? "it"}`;
  return `${did} ${helped ? "after opening a hint or the solution" : "without hints"}. Can you use the same idea ${PITCH[followUp] ?? "in a new situation"}?`;
}

export interface Recommendation {
  kind: "follow-up" | "repair" | "due" | "soon";
  text: string;
  label: string;
  href: string;
  /** The problem the step opens. */
  target: string;
}

/**
 * The one next step, the same on the win panel, the home page, the Journal and in Phi.
 * `after` is a problem just solved: its follow-up comes first while that is not solved yet. Otherwise the home-page rule decides.
 * Every sentence comes from the learner's own records. Null when they give no reason for a step.
 */
export function recommend(
  data: {
    solved: string[];
    mistakes?: Record<string, CodeMistake>;
    helped?: Record<string, boolean>;
    alone?: Record<string, boolean>;
  },
  title: (id: string) => string | undefined,
  now = Date.now(),
  after?: string,
): Recommendation | null {
  const next = after ? followUpFor(after) : undefined;
  if (after && next && !data.solved.includes(next.id)) {
    const record = data.mistakes?.[after];
    const helped = record
      ? Boolean(record.helped)
      : (data.helped?.[after] ?? false);
    return {
      kind: "follow-up",
      text: reason(after, next.id, helped, Boolean(record), title),
      label: "Try an independent challenge",
      href: `/solve/${next.id}?fresh=1`,
      target: next.id,
    };
  }
  return homeNudge(data.mistakes, title, now);
}
