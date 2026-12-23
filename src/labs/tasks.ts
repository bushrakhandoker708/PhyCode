import type { Env } from "../learn/expr.ts";
import type { Run } from "./physics.ts";

/** The short challenge of each world. The answer is never written here: a try is judged with the result of its run. */
export interface Task {
  /** One line. */
  say: (goal: number) => string;
  /** Goals to play, in order. A link can bring its own. */
  goals: number[];
  range: [number, number];
  within: number;
  tries: number;
  /** The numbers that stay fixed while playing. */
  fixed: Env;
  start: Env;
  verb: string;
  /** What the student guesses, for the current settings. */
  guess: { ask: string; unit: string; max: number; step: number };
  /** The result in words, after the try. */
  tell: (run: Run) => string;
  near: string;
  over: string;
  code: string;
  /** The measured numbers of a moment. */
  meters: (run: Run, t: number) => [string, string][];
}
const n = (x: number, places = 1) => x.toFixed(places);

export const TASKS: Record<string, Task> = {
  projectile: {
    say: (goal) => `Land the ball on the target, ${goal} m away.`,
    goals: [32, 24, 45, 18, 56, 38],
    range: [8, 120],
    within: 1.5,
    tries: 3,
    fixed: { g: 9.8 },
    start: { v: 14, angle: 30, g: 9.8 },
    verb: "Launch",
    guess: { ask: "Where will it land?", unit: "m", max: 90, step: 0.5 },
    tell: (run) => `It landed at ${n(run.result, 2)} m`,
    near: "short of the target",
    over: "past the target",
    code: "Write the range of the throw. Your answer moves your flag. Then the launcher shows if the flag stands in the right place.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Distance", `${n(f.x)} m`], ["Height", `${n(f.y)} m`], ["Speed", `${n(f.speed)} m/s`]];
    },
  },
};
