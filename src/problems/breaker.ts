/**
 * "Try to break my solution": after code passes the tests, look for a case where it still fails.
 *
 * This is property-based and metamorphic testing written by hand for each problem, not a language model:
 * - cases at the edges of the stated limits,
 * - random cases inside the limits, from a fixed seed, so the same code always meets the same cases,
 * - pairs of cases tied by a rule that the physics or the algorithm must obey, such as E(m, −v) = E(m, v)
 *   or "the order the cars are listed in does not change the answer",
 * - cases taken from the learner's own code: the numbers it compares with, and fractions when it rounds,
 * - cases on both sides of the point where the right answer becomes "impossible",
 * - for a failure, a search for the smallest case that still fails, and for the values around it that fail too.
 * Every case stays inside the problem's own limits, so a failure is a real mistake, not an unfair input.
 * The reference answers are the same ones the hidden tests use.
 */
import type { Arg, Problem, TestCase, Value } from "./catalog.ts";
import { correct, near } from "./catalog.ts";

export type ProbeKind = "edge" | "random" | "rule" | "switch" | "code";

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
  /** Smaller versions of a failing case. Every one of them is checked against the limits. */
  smaller?: (args: Arg[]) => Arg[][];
  /** The lowest and highest value of each input, when all inputs are single numbers. */
  range?: [number, number][];
  /** Inputs that count things, by place. */
  whole?: number[];
  /** Whether a case keeps every promise of the problem. */
  inside?: (args: Arg[], object?: number) => boolean;
}
const every = (xs: number[], ok: (x: number, i: number) => boolean) => xs.every(ok);

const shuffle = <T,>(r: R, xs: T[]) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const without = <T,>(xs: T[], i: number) => xs.filter((_, k) => k !== i);

const runs = (pos: number[]) => pos.every((x, i) => i === 0 || x >= pos[i - 1]);

const within = (range: [number, number][]) => (r: R) => range.map(([lo, hi]) => between(r, lo, hi));
const SPECS: Record<string, Spec> = {
  "sprint-energy": {
    range: [[30, 150], [9, 30]],
    edges: [{ args: [30, 30], why: "The lightest and slowest sprinter allowed." }, { args: [150, 9], why: "The heaviest and fastest sprinter allowed." }],
    random: within([[30, 150], [9, 30]]),
    rules: [{ text: "Twice the time is half the speed, so a quarter of the energy: E(m, 2t) = E(m, t) / 4.", make: ([m, s]) => ((s as number) * 2 <= 30 ? [m, (s as number) * 2] : null), holds: times(0.25) }],
  },
  "safe-speed": {
    range: [[1, 500], [1, 12]],
    edges: [{ args: [1, 12], why: "Danger one metre ahead, with the best brakes." }, { args: [500, 1], why: "A long way to go, with weak brakes." }],
    random: within([[1, 500], [1, 12]]),
    rules: [{ text: "More room can never make the safe speed lower.", make: ([D, a]) => ((D as number) + 10 <= 500 ? [(D as number) + 10, a] : null), holds: (b, h) => num(h) >= num(b) }],
  },
  "wet-road": {
    range: [[1, 50], [1, 1000], [1, 12], [0.3, 1]],
    edges: [{ args: [50, 1, 1, 0.3], why: "Fast, far too close and slippery: -1." }, { args: [1, 1000, 12, 1], why: "Slow, far away and dry: a long wait is safe." }],
    random: within([[1, 50], [1, 1000], [1, 12], [0.3, 1]]),
    rules: [{ text: "Less grip can never give you more time.", make: ([v, D, a, grip]) => ((grip as number) / 2 >= 0.3 ? [v, D, a, (grip as number) / 2] : null), holds: (b, h) => num(h) <= num(b) + 1e-9 }],
  },
  "thousand-cars": {
    inside: ([v, D, a]) => (v as number[]).length >= 1 && every(v as number[], (s) => s >= 0 && s <= 60) && (D as number) >= 1 && (D as number) <= 500 && (a as number) >= 1 && (a as number) <= 12,
    edges: [
      { args: [[60], 1, 1], why: "One car, and it cannot stop: position 0." },
      { args: [[0, 0], 1, 1], why: "Cars that stand still are safe: -1." },
      { args: [[5, 60, 60], 40, 6], why: "Two unsafe cars: the first one counts." },
      { args: [[5, 6, 60], 40, 6], why: "Only the last car is unsafe." },
    ],
    random: (r) => [Array.from({ length: int(r, 1, 40) }, () => between(r, 0, 60, 1)), between(r, 1, 500, 0), between(r, 1, 12, 1)],
    smaller: ([v, D, a]) => (v as number[]).map((_, i) => [without(v as number[], i), D, a]),
  },
  "kinetic-energy": {
    range: [[0.001, 100000], [-100, 100]],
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
  },
  "braking-distance": {
    range: [[0, 70], [0.05, 1.2]],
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
  },
  "fall-time": {
    range: [[0, 10000]],
    edges: [
      { args: [0], why: "Dropped from the ground: no time at all." },
      { args: [10000], why: "The highest drop allowed." },
      { args: [0.01], why: "A drop of one centimetre." },
    ],
    random: (r) => [between(r, 0.1, 10000, 1)],
    rules: [{ text: "Four times the height, twice the time: t(4h) = 2·t(h), because t = √(2h / g).", make: ([h]) => ((h as number) * 4 <= 10000 ? [(h as number) * 4] : null), holds: times(2) }],
  },
  "clear-the-wall": {
    range: [[1, 200], [0, 100], [5, 85]],
    edges: [
      { args: [10, 100, 5], why: "A wall far too high for a flat throw: no speed is enough, so -1." },
      { args: [200, 0, 45], why: "The farthest wall with no height, at 45°." },
      { args: [1, 0, 85], why: "The nearest wall, thrown almost straight up." },
      { args: [50, 4.37, 5], why: "A wall just under the line of a 5° throw." },
    ],
    random: (r) => [between(r, 1, 200, 1), between(r, 0, 100, 1), between(r, 5, 85, 1)],
  },
  "latest-brake": {
    range: [[1, 60], [1, 1000], [1, 12]],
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
  },
  "closest-seeds": {
    range: [[2, 200], [0.5, 359.5]],
    whole: [0],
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
    inside: ([x, v, m]) => (x as number[]).length >= 2 && every(x as number[], (p, i) => i === 0 || p > (x as number[])[i - 1]) && every(m as number[], (k) => k > 0) && (v as number[]).length === (x as number[]).length,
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
    inside: ([p, k]) => (p as number[]).length > (k as number) && (k as number) >= 1 && Number.isInteger(k) && runs(p as number[]) && (p as number[])[0] >= 0,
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
    inside: ([x, v]) => (x as number[]).length >= 1 && new Set(x as number[]).size === (x as number[]).length && every(x as number[], (p) => p >= 0 && p <= 100000) && every(v as number[], (s) => s >= 1 && s <= 60),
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
    inside: ([n, l]) => (n as number) >= 2 && Number.isInteger(n) && (l as number[][]).every(([a, b, km]) => a !== b && Math.max(a, b) < (n as number) && km >= 1),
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
    smaller: ([n, l]) => {
      const [stations, links] = [n as number, l as number[][]];
      const out: Arg[][] = links.map((_, i) => [n, without(links, i)]);
      // A station that no link uses can go, and the later ones move up.
      for (let s = 1; s < stations - 1; s++) if (!links.some(([a, b]) => a === s || b === s)) out.push([stations - 1, links.map(([a, b, km]) => [a > s ? a - 1 : a, b > s ? b - 1 : b, km])]);
      for (const km of [1, 10]) links.forEach((link, i) => link[2] !== km && out.push([n, links.map((other, k) => (k === i ? [link[0], link[1], km] : other))]));
      return out;
    },
  },
  "flooded-station": {
    inside: ([g, r, c]) => { const grid = g as number[][]; return grid.length > 0 && grid[0].length > 0 && grid.some((row) => row.includes(2)) && [0, 2].includes(grid[r as number]?.[c as number]); },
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
    smaller: ([g, r, c]) => {
      const [grid, row, col] = [g as number[][], r as number, c as number];
      const out: Arg[][] = [];
      grid.forEach((_, i) => i !== row && out.push([without(grid, i), i < row ? row - 1 : row, col]));
      grid[0].forEach((_, j) => j !== col && out.push([grid.map((line) => without(line, j)), row, j < col ? col - 1 : col]));
      grid.forEach((line, i) => line.forEach((cell, j) => cell && out.push([grid.map((other, a) => (a === i ? other.map((x, b) => (b === j ? 0 : x)) : other)), row, col])));
      return out;
    },
  },
  "fuel-planning": {
    inside: ([t, f, s]) => (t as number) >= 1 && (f as number) >= 1 && (s as number[][]).every(([at, kg], i, all) => at > (all[i - 1]?.[0] ?? 0) && at < (t as number) && kg >= 1),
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
    inside: ([low, high, eps], object) => (low as number) >= 0 && (low as number) < object! && object! < (high as number) && (eps as number) > 0,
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

const allowed = (p: Problem, { args, object }: TestCase) => {
  const { range, whole = [], inside } = SPECS[p.id];
  if (range && !args.every((x, i) => typeof x === "number" && x >= range[i][0] && x <= range[i][1] && (!whole.includes(i) || Number.isInteger(x)))) return false;
  return inside ? inside(args, object) : true;
};
/**
 * A case is only fair when the right answer does not hang on the last digits: at the exact point where stopping becomes impossible, two
 * right programs may differ by rounding. The cases written by hand are kept, because their numbers were checked.
 */
function fair(p: Problem, test: TestCase): boolean {
  const { range, whole = [] } = SPECS[p.id];
  const want = p.expected(test);
  if (!range || typeof want !== "number") return true;
  return test.args.every((x, i) => typeof x !== "number" || whole.includes(i) || [1 - 1e-9, 1 + 1e-9].every((k) => {
    const near = p.expected({ ...test, args: test.args.map((y, j) => (i === j ? x * k : y)) });
    return typeof near === "number" && (near === -1) === (want === -1);
  }));
}
const tidy = (x: number, d = 2) => Number(x.toFixed(d));

/** Cases just before and just after the right answer turns into "impossible", found by halving with the reference. */
function switches(p: Problem, bases: TestCase[]): Probe[] {
  const range = SPECS[p.id].range;
  if (!range) return [];
  const out: Probe[] = [];
  const none = (args: Arg[]) => p.expected({ args }) === -1;
  for (const { args } of bases) {
    if (out.length >= 12) break;
    range.forEach(([lo, hi], i) => {
      const at = (x: number) => args.map((y, j) => (i === j ? x : y));
      let [a, b] = [lo, hi];
      if (none(at(a)) === none(at(b))) return;
      const start = none(at(a));
      for (let k = 0; k < 30; k++) none(at((a + b) / 2)) === start ? (a = (a + b) / 2) : (b = (a + b) / 2);
      for (const x of [Math.floor(a * 100) / 100, Math.ceil(b * 100) / 100]) {
        const test = { args: at(tidy(x)) };
        if (allowed(p, test) && fair(p, test)) out.push({ test, kind: "switch", why: none(test.args) ? "Just past the point where it becomes impossible: -1." : "Only just possible." });
      }
    });
  }
  return out;
}

/** Cases taken from the learner's code: on, below and above every number it uses, and fractions when it rounds. */
function fromCode(p: Problem, source: string, bases: TestCase[]): Probe[] {
  const { range } = SPECS[p.id];
  if (!range || !bases.length) return [];
  const code = source.replace(/#.*/g, "").replace(/("""|''')[\s\S]*?\1|"[^"\n]*"|'[^'\n]*'/g, "");
  const seen = Array.from(new Set((code.match(/(?<![\w.])\d+(\.\d+)?/g) ?? []).map(Number))).filter((x) => x > 2 && x !== 9.81).slice(0, 8);
  const rounds = /\/\/|\bint\s*\(|\bround\s*\(/.test(code);
  const out: Probe[] = [];
  const add = (base: TestCase, i: number, x: number, why: string) => {
    const test = { ...base, args: base.args.map((y, j) => (i === j ? tidy(x, 3) : y)) };
    if (allowed(p, test) && fair(p, test)) out.push({ test, kind: "code", why });
  };
  range.forEach((_, i) => {
    bases.slice(0, 3).forEach((base) => {
      for (const c of seen) for (const x of [c, c * 0.98, c * 1.02]) add(base, i, x, `Your code uses the number ${c}, so Phi tried values on it and close to it.`);
      if (rounds) add(base, i, Math.floor(base.args[i] as number) + 0.6, "Your code rounds, so Phi tried a value that is not whole.");
    });
  });
  return out;
}

/** The cases to try. The same problem and the same code always meet the same cases. */
export function probes(p: Problem, randomCount = 24, source = ""): Probe[] {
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
  const ordinary = p.examples.map(({ args, object }) => ({ args, object }));
  const random = out.filter(({ kind }) => kind === "random").map(({ test }) => test);
  return [...out, ...switches(p, [...ordinary, ...random]), ...(source ? fromCode(p, source, [...ordinary, ...random]) : [])];
}

/** What the cases looked at, in plain words, with how many there were. */
export function covered(list: Probe[]): { name: string; count: number }[] {
  const has = (test: TestCase, ok: (x: number) => boolean) => test.args.some((x) => typeof x === "number" && ok(x));
  const names: [string, (q: Probe) => boolean][] = [
    ["zero values", ({ kind, test }) => kind !== "rule" && has(test, (x) => x === 0)],
    ["the ends of the limits", ({ kind }) => kind === "edge"],
    ["fractions", ({ kind, test }) => kind !== "rule" && has(test, (x) => !Number.isInteger(x))],
    ["just possible and just impossible", ({ kind }) => kind === "switch"],
    ["numbers from your own code", ({ kind }) => kind === "code"],
    ["random cases", ({ kind }) => kind === "random"],
    ["rules that physics must obey", ({ kind }) => kind === "rule"],
  ];
  return names.map(([name, is]) => ({ name, count: list.filter(is).length })).filter(({ count }) => count);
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
  | { kind: "held"; tried: number; covered: { name: string; count: number }[] }
  | { kind: "broken"; tried: number; found: Broken; smallest: Wrong; borders: Border[] }
  | { kind: "stopped"; tried: number; error: string };

/** One case with a wrong answer. */
export interface Wrong {
  test: TestCase;
  got: Value | null | undefined;
  error?: string;
  want: Value;
}
/** One input is changed and the others stay: the program was wrong at every value tried from `from` to `to`. */
export interface Border {
  arg: number;
  from: number;
  to: number;
  /** Whether the wrong values reach the end of the limits on that side. */
  open: [boolean, boolean];
}
export type Runner = (tests: TestCase[]) => Promise<Result[] | null>;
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

/** Simpler numbers to try in place of one number. */
const simpler = (x: number) => [0, 1, Math.abs(x), Math.round(x), tidy(x, 1), Math.round(x / 2), Math.sign(x) * 10 ** Math.floor(Math.log10(Math.abs(x) || 1)), Math.round(x / 10) * 10].filter((y) => y !== x && Number.isFinite(y));

/** Smaller cases to try for a wrong answer, inside the limits. */
export function smallerCases(p: Problem, test: TestCase): TestCase[] {
  const out = [...(SPECS[p.id]?.smaller?.(test.args) ?? [])];
  test.args.forEach((arg, i) => {
    const put = (x: Arg) => out.push(test.args.map((y, j) => (i === j ? x : y)));
    if (typeof arg === "number") simpler(arg).forEach(put);
    else if (arg.length <= 6) arg.forEach((x, k) => typeof x === "number" && simpler(x).forEach((y) => put((arg as number[]).map((z, j) => (j === k ? y : z)))));
  });
  const size = sizeOf(test);
  const seen = new Set<string>();
  return out
    .map((args) => ({ args, object: test.object }))
    .filter((t) => {
      const key = JSON.stringify(t.args);
      if (seen.has(key) || sizeOf(t) >= size || !allowed(p, t) || !fair(p, t)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => sizeOf(a) - sizeOf(b))
    .slice(0, 80);
}

/** How big a case looks: fewer and rounder numbers first, then smaller ones, and nothing below zero when it can be avoided. */
export const sizeOf = (t: TestCase): number => {
  const flat = (t.args as unknown[]).flat(3) as number[];
  return JSON.stringify(t.args).length + flat.reduce((sum, x) => sum + Math.log10(1 + Math.abs(x)) / 10 + (x < 0 ? 1 : 0), 0) / flat.length;
};

/** From a wrong case to the smallest one that is still wrong. It runs the program again for every step. */
export async function shrink(p: Problem, first: Wrong, run: Runner): Promise<Wrong> {
  let at = first;
  for (let round = 0; round < 25; round++) {
    const next = smallerCases(p, at.test);
    if (!next.length) break;
    const res = await run(next);
    if (!res) break;
    const k = next.findIndex((t, i) => res[i] && (res[i].error || !correct(p, res[i].result, t)));
    if (k < 0) break;
    at = { test: next[k], got: res[k].result, error: res[k].error, want: p.expected(next[k]) };
  }
  return at;
}

/**
 * Around the smallest wrong case: for which values of one input does the program stay wrong? A range is only given when whole numbers and
 * fractions inside it are all wrong and the values next to it are right. Empty when it is wrong everywhere or here and there.
 */
export async function borders(p: Problem, { test }: Wrong, run: Runner): Promise<Border[]> {
  const { range, whole = [] } = SPECS[p.id];
  const all: Border[] = [];
  if (!range) return all;
  const N = 40;
  for (let arg = 0; arg < range.length; arg++) {
    if (whole.includes(arg)) continue;
    const here = test.args[arg] as number;
    const wrong = async (xs: number[]) => {
      const tests = xs.map((x) => ({ ...test, args: test.args.map((y, j) => (j === arg ? x : y)) }));
      const res = await run(tests);
      return tests.map((t, i) => !res || Boolean(res[i]?.error) || !correct(p, res[i]?.result, t));
    };
    const [lo, hi] = range[arg];
    const xs = Array.from(new Set([...Array.from({ length: N + 1 }, (_, i) => tidy(lo + ((hi - lo) * i) / N, 3)), here])).sort((a, b) => a - b);
    const bad = await wrong(xs);
    let [i, j] = [xs.indexOf(here), xs.indexOf(here)];
    while (i > 0 && bad[i - 1]) i--;
    while (j < xs.length - 1 && bad[j + 1]) j++;
    if (i === 0 && j === xs.length - 1) continue;
    // Look closer at both ends, twice: the value where right turns into wrong lies between two neighbours.
    const edge = async (right: number, off: number) => {
      for (let round = 0; round < 2; round++) {
        const steps = Array.from({ length: 21 }, (_, k) => tidy(right + ((off - right) * k) / 20, 4));
        const res = await wrong(steps);
        // Counted from the wrong end, so that every value kept was tried and wrong.
        let k = 20;
        while (k > 1 && res[k - 1]) k--;
        [right, off] = [steps[k - 1], steps[k]];
      }
      return off;
    };
    const from = i === 0 ? xs[0] : await edge(xs[i - 1], xs[i]);
    const to = j === xs.length - 1 ? xs[j] : await edge(xs[j + 1], xs[j]);
    if (to <= from) continue;
    const inside = Array.from({ length: 24 }, (_, k) => from + ((to - from) * ((k * 0.618034) % 1)));
    const outside = Array.from({ length: 24 }, (_, k) => lo + ((hi - lo) * ((k * 0.618034) % 1))).filter((x) => x < from - (hi - lo) / 100 || x > to + (hi - lo) / 100);
    const sample = [...inside, ...inside.map(Math.round).filter((x) => x >= from && x <= to)].map((x) => tidy(x, 4));
    if ((await wrong(sample)).every(Boolean) && (!outside.length || !(await wrong(outside.map((x) => tidy(x, 4)))).some(Boolean)))
      all.push({ arg, from, to, open: [i === 0, j === xs.length - 1] });
  }
  return all;
}

/** The wrong answer inside a finding: a broken rule always has one, because the right answers obey it. */
export function wrongOf(p: Problem, { probe, got, error, want, base }: Broken): Wrong {
  return base && !correct(p, base.got, base.test) ? { test: base.test, got: base.got, want: p.expected(base.test) } : { test: probe.test, got, error, want };
}
