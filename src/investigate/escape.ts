/**
 * Escape Earth in 10 launches. The learner chooses every launch and decides after it which speeds to cross out.
 * Nothing here corrects a wrong decision: whoever crosses out the answer loses it, and can go back to that moment.
 * Whether a launch escapes comes from the energy of the orbit, as in the mission: one push at the ground, then only gravity.
 */
import { escapes, PLANETS } from "../mission/escape.ts";
import { firstOn, kmsAt, SPEEDS } from "../learn/lessons.ts";

export const ID = "escape-earth";
export const COUNT = SPEEDS;
export const BUDGET = 10;
/** Speed of a place in km/s. Place 0 is 0.02 km/s, and the last place is 20.48 km/s. */
export const speedOf = kmsAt;
export const placeOf = (v: number) => Math.round(v * 50) - 1;
export const SPEED_LIST = Array.from({ length: COUNT }, (_, i) => speedOf(i));
/** The slowest of the speeds that escapes. */
export const ANSWER = firstOn(0);
export const flies = (at: number) => escapes(PLANETS.earth, speedOf(at));

/** What the learner did with the speeds after a launch. */
export type Choice =
  | "keep-all" // nothing is crossed out
  | "slower" // fell back: this one and all slower ones are out
  | "faster" // escaped: all faster ones are out, this one stays
  | "this-too" // escaped: this one is out as well. That can lose the answer.
  | "claim"; // escaped, and the learner says it is the slowest. The next slower one must fall back then.
export type Open = [number, number];
export interface Try {
  at: number;
  ok: boolean;
  before: Open;
  after: Open;
  choice: Choice | null;
}
export interface Hunt {
  tries: Try[];
}
export const START: Hunt = { tries: [] };
export const openOf = ({ tries }: Hunt): Open => tries[tries.length - 1]?.after ?? [0, COUNT - 1];
export const sizeOf = ([low, high]: Open) => Math.max(0, high - low + 1);
export const leftOf = ({ tries }: Hunt) => BUDGET - tries.length;
/** The last launch still waits for a decision. */
export const waits = ({ tries }: Hunt) => tries.length > 0 && tries[tries.length - 1].choice === null;
export const endOf = (hunt: Hunt): "found" | "lost" | "spent" | null => {
  if (waits(hunt)) return null;
  const open = openOf(hunt);
  if (sizeOf(open) <= 1) return open[0] === ANSWER && sizeOf(open) === 1 ? "found" : "lost";
  return leftOf(hunt) <= 0 ? "spent" : null;
};
export function launch(hunt: Hunt, place: number): Hunt {
  if (waits(hunt) || endOf(hunt)) return hunt;
  const [low, high] = openOf(hunt);
  const at = Math.round(Math.min(high, Math.max(low, place)));
  return { tries: [...hunt.tries, { at, ok: flies(at), before: [low, high], after: [low, high], choice: null }] };
}
export const choicesFor = (ok: boolean): Choice[] => (ok ? ["faster", "this-too", "claim"] : ["slower", "keep-all"]);
export function decide(hunt: Hunt, choice: Choice): Hunt {
  if (!waits(hunt)) return hunt;
  const last = hunt.tries[hunt.tries.length - 1];
  if (!choicesFor(last.ok).includes(choice)) return hunt;
  const [low, high] = last.before;
  const after: Open = choice === "slower" ? [last.at + 1, high] : choice === "faster" || choice === "claim" ? [low, last.at] : choice === "this-too" ? [low, last.at - 1] : [low, high];
  return { tries: [...hunt.tries.slice(0, -1), { ...last, after, choice }] };
}
/** Back to the moment before launch number n, counted from 0. With `asked`, back to the decision after it. */
export const rewind = (hunt: Hunt, n: number, asked = false): Hunt => ({
  tries: [...hunt.tries.slice(0, n), ...(asked && hunt.tries[n] ? [{ ...hunt.tries[n], after: hunt.tries[n].before, choice: null }] : [])],
});
/** The launch after which the answer was no longer among the speeds. */
export const lostAt = ({ tries }: Hunt) => {
  const i = tries.findIndex(({ after: [low, high] }) => ANSWER < low || ANSWER > high);
  return i < 0 ? null : i;
};
/** The same right decision was made twice, so the page may do it from now on. */
export const learned = ({ tries }: Hunt) => ({
  slower: tries.filter((t) => t.choice === "slower").length >= 2,
  faster: tries.filter((t) => t.choice === "faster").length >= 2,
});
/** How many speeds were open before the first launch and after each one. */
export const sizes = ({ tries }: Hunt) => [COUNT, ...tries.filter((t) => t.choice).map((t) => sizeOf(t.after))];
/** The same for someone who always launches the middle one. The worst case and this one are equal for a power of two. */
export const IDEAL = Array.from({ length: BUDGET + 1 }, (_, i) => COUNT / 2 ** i);
/** Launches that left about half of the speeds, whichever way they went. */
export const halved = ({ tries }: Hunt) => tries.filter(({ choice, before, at }) => {
  const size = sizeOf(before);
  const slower = at - before[0] + 1;
  return (choice === "slower" || choice === "faster" || choice === "claim") && size > 1 && Math.abs(slower - size / 2) <= Math.max(1, size * 0.1);
}).length;
/** They found the idea themselves when most of their launches cut the range in half. */
export const sawIt = (hunt: Hunt) => halved(hunt) >= 3;
/** Launches that a search which always halves needs at most. */
export const needs = (count: number) => Math.ceil(Math.log2(Math.max(1, count)));
/** Megajoules for every kilogram of the spacecraft. (km/s)² is one megajoule for each kilogram. */
export const energyOf = (v: number) => (v * v) / 2;

export function restore(saved: unknown): Hunt {
  const list = (saved as { tries?: unknown } | null)?.tries;
  if (!Array.isArray(list)) return START;
  let hunt = START;
  for (const item of list.slice(0, BUDGET)) {
    if (!Number.isInteger(item?.at)) return hunt;
    hunt = launch(hunt, item.at);
    if (item.choice) hunt = decide(hunt, item.choice);
  }
  return hunt;
}
export const pack = (hunt: Hunt) => ({ tries: hunt.tries.map(({ at, choice }) => ({ at, choice })) });

/* The program */
export const FN = "first_escape";
export const STARTER = `def first_escape(speeds):
    low = 0
    high = len(speeds) - 1

    while low < high:
        mid = (low + high) // 2

        if escapes(speeds[mid]):
            pass  # it escaped: move one end
        else:
            pass  # it fell back: move one end

    return speeds[low]
`;
export const SOLUTION = `def first_escape(speeds):
    low = 0
    high = len(speeds) - 1

    while low < high:
        mid = (low + high) // 2

        if escapes(speeds[mid]):
            high = mid
        else:
            low = mid + 1

    return speeds[low]
`;
export const BROKEN = SOLUTION.replace("high = mid\n", "high = mid - 1\n");
export const HINTS = [
  "Think of your own launches. After one that escaped, which speeds did you keep? And after one that fell back?",
  "mid is the speed you just launched. low and high are the two ends of what is left.",
  "If it escaped, it can still be the answer. So high may move to mid, but not past it.",
];
/** More than one launch for every speed means that the search does not stop. */
export const MOST = COUNT + 60;
export interface Run {
  result?: unknown;
  error?: string;
  line?: number;
  status?: string;
  calls?: { v: number; ok: boolean; state: number }[];
  states?: { line: number; vars: Record<string, number | string> }[];
}
type World = "earth" | "moon" | "mars";
const firstIn = (planet: World, speeds: number[]) => speeds.findIndex((v) => escapes(PLANETS[planet], v));
/** The learner's own search first, and then lists the page did not show. Each one has a speed that escapes. */
export const CASES: { planet: World; speeds: number[]; say: string }[] = [
  { planet: "earth", speeds: SPEED_LIST, say: "the 1,024 speeds you had" },
  { planet: "moon", speeds: SPEED_LIST, say: "the same speeds, launched from the Moon" },
  { planet: "mars", speeds: SPEED_LIST.slice(0, 700), say: "700 speeds, launched from Mars" },
  { planet: "earth", speeds: [11, 11.1, 11.2], say: "three speeds, and only the last one escapes" },
  { planet: "moon", speeds: [3, 4, 5, 6, 7], say: "five speeds that all escape the Moon" },
  { planet: "earth", speeds: [12], say: "a list with one speed" },
];
export const args = () => CASES.map((c, i) => ({ planet: c.planet, args: [c.speeds], trace: i === 0 }));

export type Verdict =
  | { kind: "error"; text: string; line?: number }
  | { kind: "endless"; text: string; line?: number }
  | { kind: "none"; text: string }
  | { kind: "falls" | "wasteful"; v: number; text: string; lost: number | null }
  | { kind: "slow"; v: number; text: string }
  | { kind: "other"; v: number; text: string; test: number }
  | { kind: "right"; v: number; text: string };
/** The first state in which the answer is no longer between low and high. */
export function lostIn(run: Run, answer = ANSWER): { state: number; call: number } | null {
  const states = run.states ?? [];
  const state = states.findIndex(({ vars: { low, high } }) => typeof low === "number" && typeof high === "number" && (answer < low || answer > high));
  if (state < 0) return null;
  const call = (run.calls ?? []).filter((c) => c.state < state).length - 1;
  return { state, call };
}
const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
export function judge(runs: Run[], error?: string, line?: number): Verdict {
  const run = runs[0];
  const said = error ?? run?.error;
  if (said || !run) {
    const at = line ?? run?.line;
    if (/does not stop|time limit|TimeLimit/i.test(said ?? "")) return { kind: "endless", text: "Your program never stops launching. On some path neither low nor high moves, so the same speeds stay open for ever.", line: at };
    return { kind: "error", text: said ?? "Python did not answer. Run it again.", line: at };
  }
  const v = run.result;
  if (typeof v !== "number") return { kind: "none", text: "Your function gave nothing back. Return one of the speeds." };
  const best = speedOf(ANSWER);
  const count = run.calls?.length ?? 0;
  const lost = lostIn(run);
  if (!escapes(PLANETS.earth, v)) return { kind: "falls", v, lost: lost?.state ?? null, text: `Your code chose ${v.toFixed(2)} km/s. That spacecraft falls back to Earth.` };
  if (!same(v, best)) return { kind: "wasteful", v, lost: lost?.state ?? null, text: `Your code chose ${v.toFixed(2)} km/s. It escapes, but a slower one on the list does too. This launch needs ${(energyOf(v) - energyOf(best)).toFixed(1)} MJ more for every kilogram.` };
  for (let i = 1; i < CASES.length; i++) {
    const { planet, speeds, say } = CASES[i];
    const want = speeds[firstIn(planet, speeds)];
    const r = runs[i];
    if (typeof r?.result !== "number" || !same(r.result, want))
      return { kind: "other", v, test: i, text: `Right for Earth. But for ${say} it ${r?.error ? (/does not stop|time limit/i.test(r.error) ? "never stops" : `breaks: ${r.error}`) : `gives ${typeof r?.result === "number" ? `${r.result.toFixed(2)} km/s` : "nothing"}, and the slowest that escapes is ${want.toFixed(2)} km/s`}.` };
  }
  if (count > BUDGET) return { kind: "slow", v, text: `Right speed: ${v.toFixed(2)} km/s. But your code launched ${count.toLocaleString("en")} spacecraft, and you only have ${BUDGET}.` };
  return { kind: "right", v, text: `Your code found ${v.toFixed(2)} km/s with ${count} launches, and it is right on ${CASES.length - 1} lists it had never seen.` };
}

/* One wrong line */
export const ROW = 8;
/** Eight speeds of which the one at `first` is the slowest that escapes the Earth. */
export const rowFor = (first: number) => Array.from({ length: ROW }, (_, i) => speedOf(ANSWER + i - first));
export const REASONS = [
  { text: "It should start at 1 and not at 0", right: false, why: "Then the first speed could never be the answer. Look at a list where the program fails: which launch escaped just before?" },
  { text: "A speed that escaped is thrown away, and it can be the answer", right: true, why: "high = mid keeps the successful speed among the candidates. That is what stops the search from skipping the slowest one." },
  { text: "It stops one launch too early", right: false, why: "One more launch does not help: the answer is already gone. When did it leave the list?" },
];

/* The same idea somewhere else */
export const PLACES: { id: string; text: string; works: boolean; why: string }[] = [
  { id: "power", text: "The lowest power with which a crane lifts a load", works: true, why: "If one power is enough, every higher one is too. So one test decides about half of them." },
  { id: "chain", text: "The first broken lamp in a chain, when every lamp behind it stays dark", works: true, why: "Lit, lit, lit, dark, dark: the change happens once. Look at the middle lamp." },
  { id: "warm", text: "The warmest day of last year, from a list by date", works: false, why: "Temperatures go up and down. One warm day says nothing about the days before or after it." },
  { id: "million", text: "One number in a sorted list of a million", works: true, why: "In a sorted list one look tells you which half to forget. 20 looks are enough, because 2 multiplied by itself 20 times is more than a million." },
];
const G = 9.81;
/** Height of a ball thrown at 45 degrees, when it arrives at a wall d metres away. */
export const heightAt = (v: number, d: number) => d - (G * d * d) / (v * v);
export const wallSpeed = (d: number, h: number) => Math.sqrt((G * d * d) / (d - h));
export const WALL_FN = "wall_speed";
export const WALL_STARTER = `def wall_speed(d, h):
    # height at the wall: d - 9.81 * d ** 2 / v ** 2
    # the answer is between 1 and 100 m/s

    return 0
`;
export const WALL_SOLUTION = `def wall_speed(d, h):
    low = 1
    high = 100
    while high - low > 0.001:
        v = (low + high) / 2
        if d - 9.81 * d ** 2 / v ** 2 >= h:
            high = v
        else:
            low = v
    return high
`;
export const WALLS: [number, number][] = [[20, 5], [30, 20], [10, 1], [50, 10], [40, 0]];
export const WITHIN = 0.01;
export const judgeWall = (got: unknown, [d, h]: [number, number]) => typeof got === "number" && got >= wallSpeed(d, h) - 1e-6 && got <= wallSpeed(d, h) + WITHIN;
