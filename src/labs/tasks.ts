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
  cameras: { id: string; name: string }[];
  /** What the student guesses, for the current settings. */
  guess: { ask: string; unit: string; max: number; step: number };
  /** The result in words, after the try. */
  tell: (run: Run) => string;
  near: string;
  over: string;
  code: string;
  /** The measured numbers of a moment. */
  meters: (run: Run, t: number) => [string, string][];
  /** The result so far, for the scale in the 2D view. */
  gauge?: (run: Run, t: number) => number;
  /** What is a drawing and what is calculated. Shown in the lab. */
  note?: string;
}
const DIRECTOR = { id: "auto", name: "Director" };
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
    cameras: [DIRECTOR, { id: "aim", name: "Aim" }, { id: "follow", name: "Follow" }, { id: "side", name: "Side" }],
    guess: { ask: "Where will it land?", unit: "m", max: 90, step: 0.5 },
    tell: (run) => `It landed at ${n(run.result, 2)} m`,
    near: "short of the target",
    over: "past the target",
    code: "Write the range of the throw. Your answer moves your flag. Then the launcher shows if the flag stands in the right place.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Distance", `${n(f.x)} m`], ["Height", `${n(f.y)} m`], ["Speed now", `${n(f.speed)} m/s`]];
    },
  },
  "kinetic-energy": {
    say: (goal) => `Hit the absorber with ${goal} J of energy.`,
    goals: [288, 900, 450, 1800, 128, 2500],
    range: [50, 9000],
    within: 12,
    tries: 3,
    fixed: {},
    start: { m: 4, v: 6 },
    verb: "Release",
    cameras: [DIRECTOR, { id: "aim", name: "Start" }, { id: "follow", name: "Beside the cart" }, { id: "crash", name: "Absorber" }],
    guess: { ask: "How much energy will it bring?", unit: "J", max: 3000, step: 4 },
    tell: (run) => `It brought ${n(run.result, 1)} J`,
    near: "less than asked",
    over: "more than asked",
    code: "Write the kinetic energy of the cart. Your answer moves your mark on the energy scale. Then the crash shows if it is right.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Speed now", `${n(f.vx)} m/s`], ["Energy given", `${n(f.given, 0)} J`], ["Crushed", `${n(f.crushed * 100)} cm`]];
    },
    gauge: (run, t) => run.at(t).given,
    note: "The absorber pushes back with a steady 5,000 N, so its crushed depth is E ÷ 5,000 N. The shape of the folds is only drawn.",
  },
};
