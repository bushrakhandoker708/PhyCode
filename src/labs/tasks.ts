import { show, type Env } from "../learn/expr.ts";
import { equationById, type Equation, type Variable } from "../learn/equations.ts";
import { orbit, type Run } from "./physics.ts";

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
  /** Numbers that follow from the goal while playing. */
  fix?: (goal: number) => Env;
  /** What the student's own result sets in the world, in code mode. */
  coded?: (value: number) => Env;
  /** False when the student broke the rule of the challenge, and what to say then. */
  rule?: { fair: (values: Env) => boolean; say: string };
  /** How far off, in words, where the plain number says little. */
  miss?: (result: number, goal: number) => string;
  /** The time says nothing in this world. */
  timeless?: boolean;
  /** A shorter unit. */
  unit?: string;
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
  /** `open`: the answer may be shown before the run, as in free play. */
  meters: (run: Run, t: number, open?: boolean) => [string, string][];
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

const SPACE = { text: "Planet and star pictures: Solar System Scope, CC BY 4.0, changed. Spacecraft: NASA", href: "https://www.solarsystemscope.com/textures/" };
const whole = (x: number) => Math.round(x).toLocaleString("en");
const BODIES = { m1: 5.97e24, m2: 7e22, r: 3.84e8 };
/** The pull at the start of the attraction challenge. */
export const FIRST_PULL = (6.674e-11 * BODIES.m1 * BODIES.m2) / BODIES.r ** 2;
const times = (x: number) => ({ 0.25: "a quarter as strong", 0.5: "half as strong", 2: "twice as strong", 3: "three times as strong", 4: "four times as strong" })[Number(x.toPrecision(3))] ?? `${short(x)} times as strong`;

export const TASKS: Record<string, Task> = {
  pressure: {
    say: (goal) => `Lower the probe to where the water presses ${whole(goal)} Pa harder than at the top.`,
    goals: [49000, 19600, 68600, 29400, 88200],
    range: [5000, 97000],
    within: 490,
    tries: 3,
    fixed: { rho: 1000, g: 9.8 },
    start: { rho: 1000, g: 9.8, h: 2 },
    verb: "Lower it",
    cameras: [DIRECTOR, { id: "aim", name: "Probe" }, { id: "above", name: "Whole depth" }],
    guess: { ask: "Extra pressure down there?", unit: "Pa", max: 100000, step: 100 },
    tell: (run) => `The gauge shows ${whole(run.result)} Pa`,
    near: "too little",
    over: "too much",
    code: "Write the extra pressure at the depth h. Your answer moves your mark on the scale. Then the probe goes down and measures.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Depth", `${n(-f.y, 1)} m`], ["Extra pressure", `${whole(f.p)} Pa`], ["With the air above", `${whole(f.p + 101325)} Pa`]];
    },
    gauge: (run, t) => run.at(t).p,
    scale: true,
    note: "Still water, the same density all the way down. The air above adds 101,325 Pa.",
  },
  buoyancy: {
    say: (goal) => `The cannon pulls down with ${whole(goal)} N. Fill the bag so that it neither rises nor sinks.`,
    goals: [4900, 6860, 3920, 7840, 5880],
    range: [2000, 9000],
    within: 45,
    tries: 3,
    fixed: { rho: 1000, g: 9.8, W: 4900 },
    fix: (goal) => ({ rho: 1000, g: 9.8, W: goal }),
    start: { rho: 1000, g: 9.8, V: 0.3, W: 4900 },
    more: [{ id: "W", symbol: "W", name: "Weight in water", unit: "N", min: 1000, max: 9000, step: 20, start: 4900 }],
    verb: "Let go",
    cameras: [DIRECTOR, { id: "aim", name: "Cannon" }, { id: "above", name: "Whole depth" }],
    guess: { ask: "Push of the bag upwards?", unit: "N", max: 10000, step: 50 },
    tell: (run) => `${Math.abs(run.result - run.values.W) < 45 ? "It floats" : run.result > run.values.W ? "It rises" : "It sinks"}. The push is ${whole(run.result)} N`,
    near: "too little",
    over: "too much",
    code: "Write the push of the water on the bag. Your answer moves your mark on the scale. Then the cannon is let go.",
    meters: (run, t, open) => {
      const f = run.at(t);
      return [["Push up", t > 0 || open ? `${whole(f.push)} N` : "?"], ["Pull down", `${whole(run.values.W)} N`], ["Speed", `${n(f.vy, 2)} m/s`]];
    },
    gauge: (run, t) => (t > 0 ? run.result : 0),
    scale: true,
    note: "The pull is what is left of the cannon's weight in water. The bag keeps its size, and the drag of the water is simplified.",
  },
  "orbital-speed": {
    say: (goal) => `The satellite flies at ${whole(goal)} m/s. Put it where that makes a circle around the Earth.`,
    goals: [5000, 6500, 4000, 7500, 3500, 5500],
    range: [3100, 7800],
    within: 30,
    tries: 3,
    fixed: { M: 5.97e24, u: 5000 },
    fix: (goal) => ({ M: 5.97e24, u: goal }),
    coded: (value) => ({ u: Math.min(2e4, Math.max(0, value)) }),
    start: { M: 5.97e24, r: 1e7, u: 5000 },
    more: [{ id: "u", symbol: "u", name: "Starting speed", unit: "m/s", min: 0, max: 14000, step: 50, start: 5000 }],
    verb: "Start",
    cameras: [DIRECTOR, { id: "aim", name: "Satellite" }, { id: "above", name: "Above" }],
    guess: { ask: "Which speed makes a circle there?", unit: "m/s", min: 2500, max: 8500, step: 50 },
    tell: (run) => {
      const { fate } = orbit(6.674e-11 * run.values.M, run.values.r, run.values.u);
      const what = { circle: "It goes round in a circle", ellipse: "It goes round, but not in a circle", far: "It goes very far out", crash: "It hits the ground", escape: "It leaves the Earth for ever" }[fate];
      return `${what}. A circle here needs ${whole(run.result)} m/s`;
    },
    near: "less than it had",
    over: "more than it had",
    code: "Write the speed of a circular orbit. Your answer is the starting speed of the satellite. If it is right, the path closes into a circle.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["Distance", `${whole(f.d / 1000)} km`], ["Speed now", `${whole(f.speed)} m/s`]];
    },
    gauge: (run, t) => (t >= run.length ? run.result : 0),
    note: "The satellite is drawn much too large. No air and no Moon in this model.",
    credit: SPACE,
  },
  gravity: {
    say: (goal) => `Park the craft where gravity is ${({ 4: "a quarter as strong as", 9: "a ninth as strong as", 16: "a sixteenth as strong as" })[Number((1 / goal).toFixed(1))] ?? `${short(goal)} times as strong as`} on the ground.`,
    goals: [0.25, 0.1111, 0.64, 0.0625, 0.4444],
    range: [0.06, 0.9],
    within: 0.002,
    tries: 3,
    fixed: {},
    start: { r: 1.5 },
    verb: "Fly there",
    cameras: [DIRECTOR, { id: "aim", name: "Craft" }, { id: "above", name: "Above" }],
    guess: { ask: "How strong is gravity there?", unit: "×", max: 1, step: 0.01 },
    unit: "×",
    timeless: true,
    miss: (_, goal) => `It should be ${short(goal)}.`,
    tell: (run) => `Gravity there is ${short(run.result)} of the ground's`,
    near: "too weak",
    over: "too strong",
    code: "Write how strong gravity is at the distance r. Your answer moves your mark on the scale. Then the craft flies there and measures.",
    meters: (run, t) => {
      const f = run.at(t);
      return [["From the centre", `${n(f.x, 2)} radii`], ["1 kg weighs", t > 0 ? `${n(3.71 * f.pull, 2)} N` : "3.71 N"]];
    },
    gauge: (run, t) => (t > 0 ? run.at(t).pull : 1),
    scale: true,
    note: "The craft is drawn much too large. Its engine holds it still.",
    credit: SPACE,
  },
  attraction: {
    say: (goal) => `Make the Earth and the Moon pull ${times(goal / FIRST_PULL)}. Change only one thing.`,
    goals: [2, 0.5, 4, 0.25, 3].map((k) => k * FIRST_PULL),
    range: [0.2 * FIRST_PULL, 8 * FIRST_PULL],
    within: 0.02 * FIRST_PULL,
    tries: 3,
    fixed: {},
    start: BODIES,
    rule: { fair: (values) => Object.entries(BODIES).filter(([id, x]) => Math.abs(values[id] / x - 1) > 1e-9).length < 2, say: "But more than one thing was changed." },
    miss: (result, goal) => `It should be ${short(goal / FIRST_PULL)}.`,
    verb: "Let go",
    cameras: [DIRECTOR, { id: "aim", name: "Moon" }, { id: "above", name: "Above" }],
    guess: { ask: "The pull will be", unit: "×", max: 10, step: 0.05, of: (run) => run.result / FIRST_PULL },
    tell: (run) => `The pull is ${short(run.result / FIRST_PULL)} times the first one, the same on both`,
    near: "too weak",
    over: "too strong",
    code: "Write the pull between the two bodies. Your answer moves your mark on the scale. Then both arrows show the true pull.",
    meters: (run, t, open) => [["Pull on the Earth", t > 0 || open ? `${show(Number(run.result.toPrecision(3)))} N` : "?"], ["Pull on the Moon", t > 0 || open ? `${show(Number(run.result.toPrecision(3)))} N` : "?"]],
    gauge: (run, t) => (t > 0 ? run.result : 0),
    scale: true,
    note: "The distance is true to scale. The two bodies are drawn 8 times too large.",
    credit: SPACE,
  },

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
    say: (goal) => `Make the cart hit with exactly ${goal} J.`,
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
    say: (goal) => `Shoot the white ball with a momentum of ${goal} kg m/s.`,
    goals: [0.3, 0.6, 0.45, 1.2, 0.9, 0.75],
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
    meters: (run, t, open) => {
      // At rest the page does not work the momentum out for the student.
      const f = run.at(t);
      const p = (x: number) => (t > 0 || open ? n(Math.abs(x) < 5e-4 ? 0 : x, 2) : "?");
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
      // The force stands at the rope, and it never changes.
      return [["Speed now", `${n(f.vx)} m/s`], ["Distance", `${n(f.x)} m`]];
    },
    // Before the pull there is no acceleration to read, and the page must not give the answer away.
    gauge: (run, t) => (t > 0 ? run.result : 0),
    scale: true,
    note: "One mark every 0.25 s. No friction in this model. The hit at the stop is drawn.",
  },
  velocity: {
    say: (goal) => `Be at ${goal} m/s after 6 seconds.`,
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
    say: (goal) => (goal < 0 ? `After 5 seconds, be at the line ${-goal} m behind the start.` : `After 5 seconds, be at the line ${goal} m ahead.`),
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

/** Worlds that open on their experiment page, in the order a new student meets them. */
export const JOINED = ["kinetic-energy", "velocity", "displacement", "second-law", "momentum", "projectile", "gravity", "attraction", "orbital-speed", "pressure", "buoyancy"];

/** The equation as its world uses it. */
export const labEquation = (id: string): Equation => {
  const equation = equationById(id)!;
  const vars = TASKS[id]?.vars;
  return vars ? { ...equation, vars, points: equation.points.map(([m, v]) => [m / 10, v]) } : equation;
};
/** All sliders of a world: those of the equation, then its own. */
export const dialsOf = (id: string): Variable[] => [...labEquation(id).vars, ...(TASKS[id]?.more ?? [])];
