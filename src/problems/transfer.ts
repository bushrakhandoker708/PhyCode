import type { Problem } from "./catalog.ts";
import { META } from "./detective.ts";

/**
 * Phi's question after a repair: the same relationship in a new situation, answered without code.
 * The right answer is worked out from the checked physics. A question is only asked where one input follows a clear power law.
 */
export interface NewQuestion {
  /** The input the question is about. */
  arg: number;
  text: string;
  options: string[];
  right: number;
  /** Shown after a right and after a wrong answer. */
  yes: string;
  no: string;
}
/** How the physics follows one input: 2 for a square, 0.5 for a root, -1 for "twice as much gives half". Null when it is no power law. */
export function powerOf(p: Problem, arg: number): number | null {
  const meta = META[p.id];
  if (!meta) return null;
  const at = (scale: number, others: number) => p.expected({ args: meta.inputs.map(({ from }, i) => (i === arg ? from * scale : from * others)) }) as number;
  const found = [[1, 2, 1], [2, 5, 1], [1, 3, 1.5], [1.5, 4, 0.7]].map(([a, b, others]) => Math.log(at(b, others) / at(a, others)) / Math.log(b / a));
  const e = Math.round(found[0] * 2) / 2;
  return found.every((x) => Math.abs(x - e) < 1e-6) && e !== 0 ? e : null;
}
const size = (x: number) => (Math.abs(x - 1) < 1e-9 ? "It stays the same" : x > 1 ? `${Number(x.toFixed(2))} times as large` : `1/${Number((1 / x).toFixed(2))} as large`);
/** Other things with the same physics, so that the answer cannot be copied from the table. */
const STORY: Record<string, string[]> = {
  "kinetic-energy": ["A cargo ship is loaded until its mass is # times as large.", "A spacecraft becomes # times as fast."],
  "braking-distance": ["A cyclist brakes on the same road, but from # times the speed.", "A tram brakes from the same speed, but with # times the grip."],
  "fall-time": ["A stone falls into a well that is # times as deep."],
};
export function newQuestion(p: Problem, arg: number): NewQuestion | null {
  const e = powerOf(p, arg);
  if (e === null) return null;
  const { inputs, output } = META[p.id];
  const by = Number.isInteger(e) ? 3 : 9, answer = by ** e;
  const others = [by, by * 2, by ** 2, 1 / by, 1 / by ** 2, by ** 0.5, 1].filter((x) => Math.abs(x - answer) > 1e-9 && (Number.isInteger(e) ? x !== by ** 0.5 : true)).slice(0, 3);
  const all = [...others, answer].sort((a, b) => a - b);
  const count = by === 3 ? "three" : "nine";
  const why = e === 2 ? `The ${inputs[arg].name} counts twice: ${by} × ${by} = ${by * by}.` : e === 1 ? `The ${inputs[arg].name} counts once.` : e === -1 ? `The ${inputs[arg].name} is in the bottom of the fraction, once.` : e === -2 ? `The ${inputs[arg].name} is in the bottom of the fraction, and it counts twice.` : e === 0.5 ? `The square root of ${by} is ${by ** 0.5}.` : `The equation uses the ${inputs[arg].name} to the power ${e}.`;
  const story = STORY[p.id]?.[arg] ?? `The ${inputs[arg].name} becomes # times as large.`;
  return {
    arg,
    text: `${story.replace("#", count)} Nothing else changes. What happens to the ${output.name}?`,
    options: all.map(size),
    right: all.indexOf(answer),
    yes: `Yes. ${why}`,
    no: `Not yet. Look at the ${inputs[arg].name} in your repaired line. How often does it count?`,
  };
}
