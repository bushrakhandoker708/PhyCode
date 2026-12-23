import type { Env } from "../learn/expr.ts";
import { equationById, type Equation, type Variable } from "../learn/equations.ts";
import type { Run } from "./physics.ts";

export interface Guess {
  ask: string;
  unit: string;
  min?: number;
  max: number;
  step: number;
  /** One word for the small screen, and for the answer. */
  name?: string;
  /** What is guessed, when it is not the result of the equation. */
  of?: (run: Run) => number;
}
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
  guess: Guess;
  /** A second thing to guess. */
  guess2?: Guess;
  /** Other sizes for the variables of the equation, where the world needs them. */
  vars?: Variable[];
  /** What the world has beyond the equation. */
  more?: Variable[];
  /** The result in words, after the try. */
  tell: (run: Run) => string;
  near: string;
  over: string;
  code: string;
  /** The measured numbers of a moment. */
  meters: (run: Run, t: number) => [string, string][];
  /** The result so far, for the scale in the 2D view. */
  gauge?: (run: Run, t: number) => number;
  /** The result has no place in the world, so a small scale shows it. */
  scale?: boolean;
  /** Credit that a licence asks for, shown in Lab. */
  credit?: { text: string; href: string };
  /** What is a drawing and what is calculated. Shown in the lab. */
  note?: string;
}
const DIRECTOR = { id: "auto", name: "Director" };
const n = (x: number, places = 1) => x.toFixed(places);
/** Without needless zeros, and with enough places for a small number: 288, 72.5, 0.125. */
const short = (x: number) => String(Number(x.toFixed(Math.abs(x) < 10 ? 3 : 1)));

const CAR = { text: "Car: Khronos Car Concept, CC BY 4.0, changed", href: "https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept" };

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
    tell: (run) => `It brought ${short(run.result)} J`,
    near: "less than asked",
    over: "more than asked",
    code: "Write the kinetic energy of the cart. Your answer moves your mark on the energy scale. Then the crash shows if it is right.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Speed now", `${n(f.vx)} m/s`], ["Energy given", `${n(f.given, 0)} J`], ["Crushed", `${n(f.crushed * 100)} cm`]];
    },
    gauge: (run, t) => run.at(t).given,
    note: "Crushed depth = E ÷ 5,000 N. The folds are only drawn.",
  },
  momentum: {
    say: (goal) => `Send the white ball in with ${goal} kg m/s of momentum.`,
    goals: [0.3, 0.6, -0.4, 1.2, 0.9, -0.75],
    range: [-2.5, 2.5],
    within: 0.005,
    tries: 3,
    fixed: { m2: 0.2, u2: 0, e: 1 },
    start: { m: 0.2, v: 1, m2: 0.2, u2: 0, e: 1 },
    vars: [
      { id: "m", symbol: "m", name: "White ball", unit: "kg", min: 0.1, max: 0.9, step: 0.05, start: 0.2 },
      { id: "v", symbol: "v", name: "Its velocity", unit: "m/s", min: -3, max: 3, step: 0.1, start: 1 },
    ],
    more: [
      { id: "m2", symbol: "m₂", name: "Red ball", unit: "kg", min: 0.1, max: 0.9, step: 0.05, start: 0.2 },
      { id: "u2", symbol: "v₂", name: "Red velocity", unit: "m/s", min: -2, max: 2, step: 0.1, start: 0 },
      { id: "e", symbol: "e", name: "Bounce", unit: "", min: 0, max: 1, step: 0.05, start: 1 },
    ],
    verb: "Shoot",
    cameras: [DIRECTOR, { id: "aim", name: "Cue" }, { id: "side", name: "Side" }, { id: "above", name: "Above" }],
    guess: { ask: "White after the hit?", unit: "m/s", min: -3, max: 5, step: 0.1, name: "White", of: (run) => run.at(run.length).vx },
    guess2: { ask: "Red after the hit?", unit: "m/s", min: -5, max: 5, step: 0.1, name: "Red", of: (run) => run.at(run.length).v2 },
    tell: (run) => {
      const f = run.at(run.length);
      return `White ${short(f.vx)} m/s, red ${short(f.v2)} m/s`;
    },
    near: "too little",
    over: "too much",
    code: "Write the momentum of the white ball. Your answer moves your mark on the scale. Then the hit shows how the two balls share it.",
    meters: (run, t) => {
      // At rest the page does not work the momentum out for the student.
      const f = run.at(t);
      const p = (x: number) => (t > 0 ? n(Math.abs(x) < 5e-4 ? 0 : x, 2) : "?");
      return [["White", p(f.p1)], ["Red", p(f.p2)], ["Together", `${p(f.p1 + f.p2)} kg·m/s`]];
    },
    gauge: (run, t) => (t > 0 ? run.result : 0),
    scale: true,
    note: "Bounce 1 loses no energy. No friction and no spin in this model.",
  },
  "second-law": {
    say: (goal) => `The winch pulls with 60 N. Load the platform so that it speeds up at ${goal} m/s².`,
    goals: [3, 5, 2, 6, 1.5, 4],
    range: [1.2, 60],
    within: 0.05,
    tries: 3,
    fixed: { F: 60 },
    start: { F: 60, m: 8 },
    verb: "Pull",
    cameras: [DIRECTOR, { id: "start", name: "Start" }, { id: "follow", name: "Beside it" }, { id: "above", name: "Above" }, { id: "marks", name: "Side" }],
    guess: { ask: "What will the acceleration be?", unit: "m/s²", max: 20, step: 0.1 },
    tell: (run) => `It speeds up at ${short(run.result)} m/s²`,
    near: "too little",
    over: "too much",
    code: "Write the acceleration of the platform. Your answer moves your mark on the scale. Then the winch pulls, and you see if it is right.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Force", `${n(f.force, 0)} N`], ["Speed now", `${n(f.vx)} m/s`], ["Distance", `${n(f.x)} m`]];
    },
    // Before the pull there is no acceleration to read, and the page must not give the answer away.
    gauge: (run, t) => (t > 0 ? run.result : 0),
    scale: true,
    note: "One mark every 0.25 s. No friction in this model.",
  },
  velocity: {
    say: (goal) => `Drive exactly ${goal} m/s when 6 seconds are over.`,
    goals: [17, 26, 8, 32, 11],
    range: [2, 42],
    within: 0.3,
    tries: 3,
    fixed: { t: 6 },
    start: { u: 5, a: 1, t: 6 },
    verb: "Drive",
    cameras: [DIRECTOR, { id: "chase", name: "Behind" }, { id: "side", name: "Side" }, { id: "above", name: "Above" }],
    guess: { ask: "What will the speed be?", unit: "m/s", min: -20, max: 45, step: 0.2 },
    tell: (run) => `The car ends at ${n(run.result, 1)} m/s`,
    near: "too slow",
    over: "too fast",
    code: "Write the final velocity of the car. Your answer moves your mark on the speed scale. Then the car drives, and you see if it is right.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Velocity now", `${n(f.vx)} m/s`], ["Position", `${n(f.x)} m`]];
    },
    gauge: (run, t) => run.at(t).vx,
    scale: true,
    credit: CAR,
  },
  displacement: {
    say: (goal) => (goal < 0 ? `After 5 seconds the car must be ${-goal} m behind the start.` : `After 5 seconds the car must be at the line, ${goal} m ahead.`),
    goals: [45, 25, 70, -10, 90],
    range: [-45, 145],
    within: 1,
    tries: 3,
    fixed: { t: 5 },
    start: { u: 4, a: 1, t: 5 },
    verb: "Drive",
    cameras: [DIRECTOR, { id: "chase", name: "Behind" }, { id: "side", name: "Side" }, { id: "above", name: "Above" }],
    guess: { ask: "Where will it be?", unit: "m", min: -50, max: 150, step: 0.5 },
    tell: (run) => `The car is at ${n(run.result, 2)} m`,
    near: "before the line",
    over: "past the line",
    code: "Write the displacement of the car. Your answer moves your flag along the road. Then the car drives, and you see if it stands in the right place.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Displacement", `${n(f.x)} m`], ["Distance driven", `${n(f.travelled)} m`], ["Velocity now", `${n(f.vx)} m/s`]];
    },
    gauge: (run, t) => run.at(t).x,
    credit: CAR,
  },
};

/** The equation as its world uses it. */
export const labEquation = (id: string): Equation => {
  const equation = equationById(id)!;
  const vars = TASKS[id]?.vars;
  return vars ? { ...equation, vars, points: equation.points.map(([m, v]) => [m / 10, v]) } : equation;
};
/** All sliders of a world: those of the equation, then its own. */
export const dialsOf = (id: string): Variable[] => [...labEquation(id).vars, ...(TASKS[id]?.more ?? [])];
