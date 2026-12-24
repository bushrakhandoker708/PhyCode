/**
 * "Try to break my solution": after code passes the tests, look for a case where it still fails.
 *
 * This is property-based and metamorphic testing written by hand for each problem, not a language model:
 * - cases at the edges of the stated limits,
 * - random cases inside the limits, from a fixed seed, so the same code always meets the same cases,
 * - pairs of cases tied by a rule that the physics or the algorithm must obey, such as E(m, −v) = E(m, v)
 *   or "the order the cars are listed in does not change the answer",
 * - for a failure, a search for a smaller case that still fails.
 * Every case stays inside the problem's own limits, so a failure is a real mistake, not an unfair input.
 * The reference answers are the same ones the hidden tests use.
 */
import type { Arg, Problem, TestCase, Value } from "./catalog.ts";
import { correct, near } from "./catalog.ts";

export type ProbeKind = "edge" | "random" | "rule";

export interface Probe {
  test: TestCase;
  kind: ProbeKind;
  /** Why this case is worth trying, in plain words. */
  why: string;
  /** For a rule: the index of the case it is compared with, the rule in words, and whether two answers obey it. */
  rule?: { base: number; text: string; holds: (base: Value, here: Value) => boolean };
}

type R = () => number;
function rng(seed: number): R {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const seedOf = (id: string) => id.split("").reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const between = (r: R, lo: number, hi: number, d = 2) => Math.round((lo + r() * (hi - lo)) * 10 ** d) / 10 ** d;
const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const num = (v: Value) => (typeof v === "number" ? v : NaN);
const same = (a: Value, b: Value) =>
  Array.isArray(a) || Array.isArray(b)
    ? Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => near(x, b[i]))
    : near(num(a), num(b));
const times = (k: number) => (a: Value, b: Value) => near(num(b), k * num(a));

interface Spec {
  edges: { args: Arg[]; object?: number; why: string }[];
  random: (r: R) => Arg[] | { args: Arg[]; object: number };
  /** Rules: from a base case, a second case and what must hold between the two answers. */
  rules?: { text: string; make: (args: Arg[]) => Arg[] | null; holds: (base: Value, here: Value) => boolean }[];
  /** Smaller versions of a failing case, all inside the limits. */
  smaller?: (args: Arg[]) => Arg[][];
}

const shuffle = <T,>(r: R, xs: T[]) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const without = <T,>(xs: T[], i: number) => xs.filter((_, k) => k !== i);

/** Rounder versions of the numbers in a case, for a shorter counterexample. */
function rounder(args: Arg[], ok: (a: Arg[]) => boolean): Arg[][] {
  const out: Arg[][] = [];
  args.forEach((a, i) => {
    if (typeof a !== "number") return;
    for (const v of [Math.round(a), Math.round(a * 10) / 10, Math.sign(a) * Math.max(1, Math.round(Math.abs(a) / 2))]) {
      if (v === a) continue;
      const next = [...args];
      next[i] = v;
      if (ok(next)) out.push(next);
    }
  });
  return out;
}

const runs = (pos: number[]) => pos.every((x, i) => i === 0 || x >= pos[i - 1]);

const SPECS: Record<string, Spec> = {
  "kinetic-energy": {
    edges: [
      { args: [1200, 0], why: "A car standing still: no energy." },
      { args: [100000, 100], why: "The largest mass and speed allowed." },
      { args: [0.001, -100], why: "A tiny mass moving backwards fast." },
      { args: [3, -0.5], why: "A slow speed below 1 m/s, backwards: squaring makes it smaller." },
    ],
    random: (r) => [between(r, 0.5, 5000), between(r, -100, 100)],
    rules: [
      { text: "Energy does not depend on direction: E(m, −v) = E(m, v).", make: ([m, v]) => [m, -(v as number)], holds: same },
      { text: "Twice the mass, twice the energy: E(2m, v) = 2·E(m, v).", make: ([m, v]) => ((m as number) * 2 <= 100000 ? [(m as number) * 2, v] : null), holds: times(2) },
      { text: "Twice the speed, four times the energy: E(m, 2v) = 4·E(m, v).", make: ([m, v]) => (Math.abs(v as number) * 2 <= 100 ? [m, (v as number) * 2] : null), holds: times(4) },
    ],
    smaller: (a) => rounder(a, ([m, v]) => (m as number) > 0 && Math.abs(v as number) <= 100),
  },
  "braking-distance": {
    edges: [
      { args: [0, 0.7], why: "Already stopped: no distance." },
      { args: [70, 0.05], why: "The fastest car on the most slippery road allowed." },
      { args: [70, 1.2], why: "The fastest car with the best grip." },
      { args: [0.5, 0.8], why: "A walking-pace roll." },
    ],
    random: (r) => [between(r, 1, 70, 1), between(r, 0.05, 1.2)],
    rules: [
      { text: "Twice the speed, four times the distance: d(2v) = 4·d(v), because d = v² / (2μg).", make: ([v, mu]) => ((v as number) * 2 <= 70 ? [(v as number) * 2, mu] : null), holds: times(4) },
      { text: "Twice the grip, half the distance: d(v, 2μ) = d(v, μ) / 2.", make: ([v, mu]) => ((mu as number) * 2 <= 1.2 ? [v, (mu as number) * 2] : null), holds: times(0.5) },
    ],
    smaller: (a) => rounder(a, ([v, mu]) => (v as number) >= 0 && (v as number) <= 70 && (mu as number) >= 0.05 && (mu as number) <= 1.2),
  },
  "fall-time": {
    edges: [
      { args: [0], why: "Dropped from the ground: no time at all." },
      { args: [10000], why: "The highest drop allowed." },
      { args: [0.01], why: "A drop of one centimetre." },
    ],
    random: (r) => [between(r, 0.1, 10000, 1)],
    rules: [{ text: "Four times the height, twice the time: t(4h) = 2·t(h), because t = √(2h / g).", make: ([h]) => ((h as number) * 4 <= 10000 ? [(h as number) * 4] : null), holds: times(2) }],
    smaller: (a) => rounder(a, ([h]) => (h as number) >= 0 && (h as number) <= 10000),
  },
  "clear-the-wall": {
    edges: [
      { args: [10, 100, 5], why: "A wall far too high for a flat throw: no speed is enough, so -1." },
      { args: [200, 0, 45], why: "The farthest wall with no height, at 45°." },
      { args: [1, 0, 85], why: "The nearest wall, thrown almost straight up." },
      { args: [50, 4.37, 5], why: "A wall just under the line of a 5° throw." },
    ],
    random: (r) => [between(r, 1, 200, 1), between(r, 0, 100, 1), between(r, 5, 85, 1)],
    smaller: (a) => rounder(a, ([d, h, g]) => (d as number) >= 1 && (d as number) <= 200 && (h as number) >= 0 && (h as number) <= 100 && (g as number) >= 5 && (g as number) <= 85),
  },
  "latest-brake": {
    edges: [
      { args: [60, 1, 1], why: "Fast and far too close: even braking at once is too late, so -1." },
      { args: [1, 1000, 12], why: "Slow, far away, strong brakes: a long wait is safe." },
      { args: [20, 34, 10], why: "Exactly enough room if braking starts straight after the reaction time: the answer is 0 s, not -1." },
    ],
    random: (r) => [between(r, 1, 60, 1), between(r, 1, 1000, 1), between(r, 1, 12, 1)],
    rules: [
      {
        text: "More room can never make you brake sooner: with D + 50 m, the latest safe moment is at least as late.",
        make: ([v, D, a]) => ((D as number) + 50 <= 1000 ? [v, (D as number) + 50, a] : null),
        holds: (b, h) => num(b) < 0 || num(h) >= num(b) - 1e-9,
      },
    ],
    smaller: (a) => rounder(a, ([v, D, ac]) => (v as number) >= 1 && (v as number) <= 60 && (D as number) >= 1 && (D as number) <= 1000 && (ac as number) >= 1 && (ac as number) <= 12),
  },
  "closest-seeds": {
    edges: [
      { args: [2, 180], why: "Only two seeds, on opposite sides." },
      { args: [200, 0.5], why: "The most seeds, turning almost not at all." },
      { args: [200, 359.5], why: "A turn of almost a full circle." },
    ],
    random: (r) => [int(r, 2, 200), between(r, 1, 359, 3)],
    rules: [{ text: "A turn of θ and of 360° − θ is the same pattern seen in a mirror, so the closest gap is the same.", make: ([n, d]) => [n, 360 - (d as number)], holds: same }],
    smaller: ([n, d]) => [Math.max(2, Math.floor((n as number) / 2)), (n as number) - 1, 2].filter((k) => k >= 2 && k < (n as number)).map((k) => [k, d]),
  },
  "billiard-line": {
    edges: [
      { args: [[0, 1], [0, 0], [1, 1]], why: "Two balls at rest: nothing happens." },
      { args: [[0, 1], [-1, 1], [1, 1]], why: "Two balls moving apart: they never touch." },
      { args: [[0, 1, 2, 3, 4, 5, 6, 7], [3, 0, 0, 0, 0, 0, 0, -3], [1, 1, 1, 1, 1, 1, 1, 1]], why: "Eight balls, hit from both ends at once." },
      { args: [[0, 5], [1, 0], [1, 1000]], why: "A light ball hits a very heavy one and bounces back." },
    ],
    random: (r) => {
      const n = int(r, 2, 8);
      let x = 0;
      const xs = Array.from({ length: n }, () => (x += int(r, 1, 6)));
      return [xs, xs.map(() => between(r, -4, 4, 1)), xs.map(() => int(r, 1, 9))];
    },
    rules: [
      {
        text: "Moving every ball 10 m along the line changes nothing: the final velocities are the same.",
        make: ([x, v, m]) => [(x as number[]).map((p) => p + 10), v, m],
        holds: same,
      },
    ],
    smaller: ([x, v, m]) =>
      (x as number[]).length > 2 ? (x as number[]).map((_, i) => [without(x as number[], i), without(v as number[], i), without(m as number[], i)]) : [],
  },
  "fastest-athlete": {
    edges: [
      { args: [[0, 5], 1], why: "The shortest race: two readings and one window." },
      { args: [[0, 0, 0, 0], 2], why: "A runner who never moves: 0 m/s, not a negative number." },
      { args: [[0, 3, 9, 10, 10, 30], 5], why: "k = len − 1: the only window is the whole race." },
      { args: [[0, 1, 2, 3, 50], 1], why: "The best window is the very last one." },
      { args: [[0, 50, 51, 52, 53], 1], why: "The best window is the very first one." },
    ],
    random: (r) => {
      const n = int(r, 2, 400);
      let x = 0;
      const pos = [0];
      for (let i = 1; i < n; i++) pos.push(Math.round((x += r() < 0.2 ? 0 : r() * 10) * 100) / 100);
      return [pos, int(r, 1, n - 1)];
    },
    rules: [
      { text: "Starting the race 100 m further along changes no speed: shifting every position gives the same answer.", make: ([p, k]) => [(p as number[]).map((x) => x + 100), k], holds: same },
      { text: "Positions measured in half-metres double every speed.", make: ([p, k]) => [(p as number[]).map((x) => x * 2), k], holds: times(2) },
    ],
    smaller: ([p, k]) => {
      const pos = p as number[];
      const out: Arg[][] = [];
      if (pos.length > (k as number) + 1) out.push([pos.slice(1), k], [pos.slice(0, -1), k]);
      if ((k as number) > 1) out.push([pos, (k as number) - 1]);
      return out.filter(([q]) => runs(q as number[]));
    },
  },
  "detect-collision": {
    edges: [
      { args: [[5], [10]], why: "One car on the road: no one to catch, so -1." },
      { args: [[0, 100], [10, 10]], why: "Two cars at the same speed: the gap never closes." },
      { args: [[100000, 0], [1, 60]], why: "The fastest car starts at the back of the longest road, listed last." },
      { args: [[0, 10, 20], [30, 20, 10]], why: "Every car faster than the one ahead: two catches at the same moment." },
    ],
    random: (r) => {
      const n = int(r, 1, 60);
      const xs = shuffle(r, Array.from({ length: 2000 }, (_, i) => i * 50)).slice(0, n);
      return [xs, xs.map(() => int(r, 1, 60))];
    },
    rules: [
      {
        text: "The order the cars are listed in is not the order on the road. Listing them in reverse gives the same answer.",
        make: ([x, v]) => [[...(x as number[])].reverse(), [...(v as number[])].reverse()],
        holds: same,
      },
      {
        text: "Adding 5 m/s to every car changes no gap: the first catch happens at the same time.",
        make: ([x, v]) => ((v as number[]).every((s) => s + 5 <= 60) ? [x, (v as number[]).map((s) => s + 5)] : null),
        holds: same,
      },
    ],
    smaller: ([x, v]) => ((x as number[]).length > 1 ? (x as number[]).map((_, i) => [without(x as number[], i), without(v as number[], i)]) : []),
  },
  "satellite-rescue": {
    edges: [
      { args: [2, []], why: "No links at all: -1." },
      { args: [2, [[1, 0, 384400]]], why: "One link, written from the probe's end: links work both ways." },
      { args: [3, [[0, 1, 400000], [1, 2, 400000], [0, 2, 400000]]], why: "The direct link is shorter than the relay." },
      { args: [4, [[0, 1, 10], [0, 1, 1], [1, 3, 1], [2, 3, 1]]], why: "Two links between the same stations: the shorter one counts." },
    ],
    random: (r) => {
      const n = int(r, 2, 60);
      const links: number[][] = [];
      const m = int(r, 0, 4 * n);
      for (let e = 0; e < m; e++) {
        const a = int(r, 0, n - 1);
        const b = int(r, 0, n - 1);
        if (a !== b) links.push([a, b, int(r, 1, 400000)]);
      }
      return [n, links];
    },
    rules: [
      { text: "A link works both ways, so writing every link from its other end gives the same delay.", make: ([n, l]) => [n, (l as number[][]).map(([a, b, km]) => [b, a, km])], holds: same },
      { text: "The order of the links in the list does not matter.", make: ([n, l]) => [n, [...(l as number[][])].reverse()], holds: same },
    ],
    smaller: ([n, l]) => (l as number[][]).map((_, i) => [n, without(l as number[][], i)]),
  },
  "flooded-station": {
    edges: [
      { args: [[[2]], 0, 0], why: "The control room is the leak: 0 minutes." },
      { args: [[[2, 0, 0, 0, 0, 0, 0, 0, 0, 2]], 0, 5], why: "Two leaks in one corridor: the nearer one decides." },
      { args: [[[2, 1], [1, 0]], 1, 1], why: "Water cannot flow diagonally: -1." },
    ],
    random: (r) => {
      const h = int(r, 1, 25);
      const w = int(r, 1, 25);
      const grid: number[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => (r() < 0.25 ? 1 : 0)));
      grid[int(r, 0, h - 1)][int(r, 0, w - 1)] = 2;
      if (r() < 0.3) grid[int(r, 0, h - 1)][int(r, 0, w - 1)] = 2;
      const rr = int(r, 0, h - 1);
      const cc = int(r, 0, w - 1);
      if (grid[rr][cc] === 1) grid[rr][cc] = 0;
      return [grid, rr, cc];
    },
    rules: [
      {
        text: "Turning the map on its side (rows become columns) does not change how far the water must flow.",
        make: ([g, r, c]) => {
          const grid = g as unknown as number[][];
          return [grid[0].map((_, j) => grid.map((row) => row[j])) as unknown as Arg, c, r];
        },
        holds: same,
      },
      {
        text: "A mirror image of the station floods in the same time.",
        make: ([g, r, c]) => {
          const grid = g as unknown as number[][];
          return [grid.map((row) => [...row].reverse()) as unknown as Arg, r, grid[0].length - 1 - (c as number)];
        },
        holds: same,
      },
    ],
  },
  "fuel-planning": {
    edges: [
      { args: [100, 100, []], why: "Enough fuel at the start: 0 stops." },
      { args: [100, 50, [[50, 50]]], why: "Reaching a depot with exactly 0 kg left still counts." },
      { args: [100, 10, [[20, 100]]], why: "The first depot is out of reach: -1." },
      { args: [100, 10, [[10, 10], [20, 10], [30, 70], [40, 100]]], why: "Many small stops, or one big one later: the fewest stops wins." },
    ],
    random: (r) => {
      const n = int(r, 0, 40);
      let at = 0;
      const stations = Array.from({ length: n }, () => [(at += int(r, 1, 40)), int(r, 1, 80)]);
      return [at + int(r, 1, 60), int(r, 1, 60), stations];
    },
    rules: [
      {
        text: "More fuel at the start can never need more stops.",
        make: ([t, f, s]) => [t, (f as number) + 30, s],
        holds: (b, h) => (num(b) < 0 ? true : num(h) >= 0 && num(h) <= num(b)),
      },
    ],
    smaller: ([t, f, s]) => (s as unknown as number[][]).map((_, i) => [t, f, without(s as unknown as number[][], i) as unknown as Arg]),
  },
  "floating-fluid": {
    edges: [
      { args: [0, 3000, 0.01], object: 0.004, why: "The sample is lighter than almost any fluid: the answer is right at the low end." },
      { args: [0, 3000, 0.01], object: 2999.995, why: "The sample floats only near the top of the range." },
      { args: [1000, 1001, 0.0001], object: 1000.5, why: "A narrow range and a very fine epsilon." },
      { args: [0, 22000, 0.5], object: 19300, why: "Gold: a wide range." },
    ],
    random: (r) => {
      const low = between(r, 0, 5000, 0);
      const high = low + between(r, 1, 15000, 0);
      return { args: [low, high, [1, 0.1, 0.01, 0.001][int(r, 0, 3)]], object: between(r, low + 0.0001, high - 0.0001, 4) };
    },
  },
};

export const canBreak = (p: Problem) => Boolean(SPECS[p.id]);

/** The cases to try, the same every time for the same problem. */
export function probes(p: Problem, randomCount = 24): Probe[] {
  const spec = SPECS[p.id];
  if (!spec) return [];
  const r = rng(seedOf(p.id));
  const out: Probe[] = spec.edges.map((e) => ({ test: { args: e.args, object: e.object }, kind: "edge", why: e.why }));
  for (let i = 0; i < randomCount; i++) {
    const made = spec.random(r);
    const test = Array.isArray(made) ? { args: made } : made;
    out.push({ test, kind: "random", why: "A random case inside the limits." });
  }
  const bases = out.length;
  for (const rule of spec.rules ?? [])
    for (let i = 0; i < bases; i++) {
      const args = rule.make(out[i].test.args);
      if (args) out.push({ test: { args, object: out[i].test.object }, kind: "rule", why: rule.text, rule: { base: i, text: rule.text, holds: rule.holds } });
    }
  return out;
}

export interface Broken {
  probe: Probe;
  got: Value | null | undefined;
  error?: string;
  /** The right answer, from the same reference the hidden tests use. */
  want: Value;
  /** For a broken rule: the case it was compared with and the answer the code gave there. */
  base?: { test: TestCase; got: Value };
}

export type Verdict =
  | { kind: "held"; tried: number; edges: number; random: number; rules: number }
  | { kind: "broken"; tried: number; found: Broken; smaller?: { test: TestCase; got: Value | null | undefined; error?: string; want: Value } }
  | { kind: "stopped"; tried: number; error: string };

type Result = { result?: Value | null; error?: string };

/**
 * Judges the answers to every probe and keeps the smallest failure, because a short case is the easiest to reason about.
 * A failure is a wrong answer, or a pair of answers that breaks a rule.
 */
export function judge(p: Problem, list: Probe[], results: Result[]): Broken | null {
  let best: Broken | null = null;
  let bestSize = Infinity;
  const keep = (b: Broken, size: number) => {
    if (size < bestSize) (best = b), (bestSize = size);
  };
  for (let i = 0; i < list.length; i++) {
    const probe = list[i];
    const res = results[i] ?? {};
    const want = p.expected(probe.test);
    if (probe.rule) {
      const b = results[probe.rule.base];
      const baseTest = list[probe.rule.base].test;
      if (b && !b.error && b.result != null && res.result != null && !res.error && !probe.rule.holds(b.result, res.result))
        keep({ probe, got: res.result, want, base: { test: baseTest, got: b.result } }, sizeOf(baseTest) + sizeOf(probe.test));
    }
    if (res.error || !correct(p, res.result, probe.test)) keep({ probe, got: res.result, error: res.error, want }, sizeOf(probe.test));
  }
  return best;
}

/** Smaller cases to try for a wrong answer, inside the limits. */
export function smallerCases(p: Problem, test: TestCase): TestCase[] {
  const spec = SPECS[p.id];
  return (spec?.smaller?.(test.args) ?? []).slice(0, 40).map((args) => ({ args, object: test.object }));
}

/** How big a case looks: shorter lists and rounder numbers are easier to think about. */
export const sizeOf = (t: TestCase): number => JSON.stringify(t.args).length;
