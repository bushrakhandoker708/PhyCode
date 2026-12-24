import { energy, PUSH, pushRun } from "../labs/push.ts";

/**
 * Can a lighter car hit harder than a heavy one? Two cars push plates that push back equally strongly, and the pushed
 * distance is the energy. Then the learner changes the speed alone, finds the square, and repairs the program.
 */
export const ID = "car-and-truck";
export interface Car {
  m: number;
  v: number;
}
export const ms = (kmh: number) => kmh / 3.6;
export const HEAVY: Car = { m: 2000, v: ms(30) };
export const FAST: Car = { m: 1000, v: ms(60) };
/** The one that is changed alone. */
export const BASE: Car = { m: 1000, v: 10 };
export const kj = (joules: number) => `${Number((joules / 1000).toFixed(1)).toLocaleString("en")} kJ`;
export const farOf = (c: Car) => energy(c.m, c.v) / PUSH;
/** At this speed the light car pushes exactly as far as the heavy one: √2 times as fast. */
export const TIE = 30 * Math.SQRT2;
export const TIE_WITHIN = 1;
export const ties = (kmh: number) => Math.abs(kmh - TIE) <= TIE_WITHIN;

/* The program */
export const FN = "kinetic_energy";
export const STARTER = `def kinetic_energy(m, v):
    return m * v**2
`;
export const SOLUTION = `def kinetic_energy(m, v):
    return 0.5 * m * v**2
`;
export const HINTS = [
  "Compare the two columns. By what does the right one differ from the left one, on every line?",
  "While the car slows evenly to a stop, how fast is it on average? The whole starting speed, or only a part of it?",
];
/** The speeds of the table come first, then masses and speeds that the page did not show, also backwards. */
export const TESTS: Car[] = [BASE, { m: 1000, v: 20 }, { m: 1000, v: 30 }, { m: 2000, v: 10 }, { m: 4, v: 2 }, { m: 750, v: 0 }, { m: 1200, v: -15 }];
const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-6);
export interface Out {
  result?: unknown;
  error?: string;
  line?: number;
}
const SLIPS: { clue: string; of: (m: number, v: number) => number }[] = [
  { clue: "Your energy is twice too large, every time. Which part of the equation is missing?", of: (m, v) => m * v * v },
  { clue: "Your code says: twice the speed, twice the energy. Look at the pushed distances. Is that what the car did?", of: (m, v) => 0.5 * m * v },
  { clue: "Your code says: twice the speed, twice the energy. Look at the pushed distances. Is that what the car did?", of: (m, v) => m * v },
  { clue: "Your code squares the half and the mass too. What exactly belongs under the square?", of: (m, v) => (0.5 * m * v) ** 2 },
  { clue: "Your code squares the mass. What did the car do when only the mass was doubled?", of: (m, v) => 0.5 * m * m * v },
];
export type Verdict = { kind: "error"; text: string; line?: number } | { kind: "none"; text: string } | { kind: "wrong"; text: string; clue?: string; test: number; got: number } | { kind: "right"; text: string };
export function judge(outs: Out[], error?: string, line?: number): Verdict {
  const bad = outs.find((o) => o.error);
  const said = error ?? bad?.error;
  if (said || !outs.length) return { kind: "error", text: said ? (/time limit|TimeLimit/i.test(said) ? "Your program never stops." : said) : "Python did not answer. Run it again.", line: line ?? bad?.line };
  for (let test = 0; test < TESTS.length; test++) {
    const { m, v } = TESTS[test];
    const [got, want] = [outs[test]?.result, energy(m, v)];
    if (typeof got !== "number" || !Number.isFinite(got)) return { kind: "none", text: "Your function gave no number back." };
    if (close(got, want)) continue;
    const clue = SLIPS.find((s) => TESTS.every((t, i) => typeof outs[i]?.result === "number" && close(outs[i].result as number, s.of(t.m, t.v))))?.clue;
    const text = v < 0 ? `Right for the first ${test}. But at ${v} m/s, so backwards, your code gives ${kj(got)}, and the car really has ${kj(want)}.` : `${m.toLocaleString("en")} kg at ${v} m/s: your code says ${Number(got.toFixed(1)).toLocaleString("en")} J. The car really has ${want.toLocaleString("en")} J.`;
    return { kind: "wrong", test, got, clue, text };
  }
  return { kind: "right", text: `Right for all ${TESTS.length} cars, also for one that stands and one that drives backwards.` };
}

/* Somewhere else: a spacecraft that gets faster */
export const MORE_FN = "energy_to_add";
export const MORE_STARTER = `def energy_to_add(m, v1, v2):
    # a spacecraft of m kg flies at v1 and shall fly at v2, both in m/s
    # how many joules must be added?

    return 0
`;
export const MORE_SOLUTION = `def energy_to_add(m, v1, v2):
    return 0.5 * m * v2**2 - 0.5 * m * v1**2
`;
export const MORES: [number, number, number][] = [[500, 3000, 6000], [500, 0, 3000], [1200, 100, 300], [80, 7000, 7100]];
export const added = (m: number, v1: number, v2: number) => energy(m, v2) - energy(m, v1);
export const judgeMore = (got: unknown, args: [number, number, number]) => typeof got === "number" && close(got, added(...args));
/** What a slip in the last problem means, in words. */
export function moreClue(got: unknown, [m, v1, v2]: [number, number, number]) {
  if (typeof got !== "number") return "Your function gave no number back.";
  if (close(got, energy(m, v2))) return "That is all the energy it has afterwards. Some of it was there before.";
  if (close(got, energy(m, v2 - v1))) return "You squared the difference of the speeds. Work out both energies first, and then take one from the other.";
  return "Compare the energy after with the energy before.";
}
export { energy, PUSH, pushRun };
