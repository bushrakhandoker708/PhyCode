import { equationById, type ConceptId, type Equation, type Variable } from "./equations.ts";
import { PLANETS, threshold } from "../mission/escape.ts";
import type { Question } from "./questions.ts";

/** Seven stages, the same in every lesson. A learner may skip any of them. */
export const STAGES = [
  { id: "discover", name: "Discover", goal: "Watch something surprising." },
  { id: "predict", name: "Predict", goal: "Say what you expect, before you see it." },
  { id: "visualise", name: "Visualise", goal: "Change one thing at a time and see what it does." },
  { id: "understand", name: "Understand", goal: "Build the equation, one small step at a time." },
  { id: "implement", name: "Implement", goal: "Follow the Python line by line. Then write it yourself." },
  { id: "investigate", name: "Investigate", goal: "Find a test that shows the mistake." },
  { id: "master", name: "Master", goal: "Solve something new, alone." },
] as const;
export type StageId = (typeof STAGES)[number]["id"];

export type Value = number | number[];
export type Knob = Pick<Variable, "id" | "symbol" | "name" | "unit" | "min" | "max" | "step" | "start">;
/** One function to write. The law is the only source of right answers: pictures, tests and Python are all compared with it. */
export interface Task {
  fn: string;
  say: string;
  knobs: Knob[];
  /** What Python is given. Without it, the knobs themselves. */
  give?: (knobs: number[]) => Value[];
  law: (knobs: number[]) => number;
  unit: string;
  /** Largest difference that still counts as right. Without it, one part in a million. */
  within?: number;
  starter: string;
  solution: string;
  tests: number[][];
  hints: string[];
}
export interface Bug {
  title: string;
  code: string;
  /** Here the wrong program happens to be right. */
  start: number[];
  knobs?: Knob[];
  ask: string;
  reasons: string[];
  right: number;
  why: string;
}
/** One moment of the story that builds the equation. The picture, the maths, the numbers and the Python all follow it. */
export interface Line {
  say: string;
  /** Seconds the moment lasts. */
  secs: number;
  python?: string;
}
/** A step of a proof on paper. */
export interface Proof {
  say: string;
  left?: string;
  right?: string;
}
export interface Lesson {
  id: string;
  title: string;
  question: string;
  minutes: number;
  concept?: ConceptId;
  /** The problem in PhyCode that uses the same idea. */
  problem: { id: string; title: string };
  discover: { title: string; say: string[] };
  predict: { text: string; options: string[]; right: number; why: string };
  visualise: { say: string; goals: { text: string; done: (knobs: number[]) => boolean }[]; found: string };
  /** The numbers of the Visualise and Understand pictures. */
  knobs: Knob[];
  lines: Line[];
  proof?: { title: string; steps: Proof[] };
  equation: Equation;
  assumptions: string[];
  walk: string[];
  task: Task;
  bugs: Bug[];
  questions: Question[];
  master: Task & { title: string };
  summary: string[];
  references: { name: string; href: string; for: string }[];
}

const k = (id: string, symbol: string, name: string, unit: string, min: number, max: number, step: number, start: number): Knob => ({ id, symbol, name, unit, min, max, step, start });
const n = (x: number, digits = 1) => Number(x.toFixed(digits)).toLocaleString("en-US");
const q = (id: string, concept: ConceptId, text: string, options: string[], right: number, why: string): Question => ({ id, concept, text, options, right, why });

/* Kinetic energy */
/** One gold block in the pictures. */
export const BLOCK = 50000;
export const energyOf = (m: number, v: number) => 0.5 * m * v * v;
/** Each crumple block takes in one BLOCK of energy while it is pressed flat, over one metre, always with the same force. */
export const crushOf = (m: number, v: number) => energyOf(m, v) / BLOCK;
/** Metres pressed flat, s seconds after the touch. */
export const crushAfter = (m: number, v: number, s: number) => {
  const a = BLOCK / m;
  const t = Math.min(Math.max(0, s), v / a);
  return v * t - (a * t * t) / 2;
};

/* Braking: v in m/s, t the reaction time, a the slowing. */
export const stoppingDistance = (v: number, t: number, a: number) => v * t + (v * v) / (2 * a);
/** How fast the car still is after D metres. */
export const speedAt = (v: number, t: number, a: number, D: number) => (D <= v * t ? v : Math.sqrt(Math.max(0, v * v - 2 * a * (D - v * t))));
/** Where the car is, s seconds after the driver sees the barrier. */
export const roadAfter = (v: number, t: number, a: number, s: number) => {
  const b = Math.min(Math.max(0, s - t), v / a);
  return v * Math.min(s, t) + v * b - (a * b * b) / 2;
};
/** The whole road: waiting, reacting, braking. */
export const roadParts = (v: number, wait: number, react: number, a: number) => [v * wait, v * react, (v * v) / (2 * a)] as const;
export const roadNeeded = (v: number, wait: number, react: number, a: number) => roadParts(v, wait, react, a).reduce((x, y) => x + y, 0);
/** The barrier in the pictures, metres from the start. */
export const BARRIER = 60;
export const timeToStop = (v: number, t: number, a: number) => t + v / a;

/* Binary search: 0 falls back, 1 escapes. */
export const boxes = (count: number, first: number): number[] => Array.from({ length: count }, (_, i) => (i >= first ? 1 : 0));
/** The same number of escapes in no order at all, always the same mixture. */
export const mixed = (count: number, first: number) => {
  const out = boxes(count, first);
  let seed = 7;
  for (let i = count - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
/** 1,024 launch speeds, 0.02 km/s apart. Place 0 is 0.02 km/s and the last place is 20.48 km/s. */
export const SPEEDS = 1024;
export const kmsAt = (place: number) => (place + 1) / 50;
export const WORLDS = [
  { id: "earth", name: "Earth" },
  { id: "mars", name: "Mars" },
  { id: "moon", name: "The Moon" },
] as const;
/** The place of the slowest of these speeds that escapes, from the same physics as the rocket mission. */
export const firstOn = (world: number) => Math.ceil(threshold(PLANETS[WORLDS[world].id]) * 50 - 1e-9) - 1;
/** Every step of the search that always tries the middle. */
export function halving(list: number[]) {
  let [low, high] = [0, list.length - 1];
  const steps: { middle: number; escapes: boolean; low: number; high: number }[] = [];
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const escapes = list[middle] === 1;
    if (escapes) high = middle;
    else low = middle + 1;
    steps.push({ middle, escapes, low, high });
  }
  return { steps, found: low };
}
/** A spring that gets stiffer: the force for a stretch of x centimetres. */
export const springForce = (x: number) => 3 * x + 2 * x ** 3;
const stretchFor = (F: number) => {
  let [low, high] = [0, 10];
  for (let i = 0; i < 60; i++) {
    const x = (low + high) / 2;
    if (springForce(x) < F) low = x;
    else high = x;
  }
  return high;
};

const mass = k("m", "m", "Mass", "kg", 500, 3000, 500, 1000);
const speed = k("v", "v", "Speed", "m/s", 0, 40, 5, 10);
const roadSpeed = k("v", "v", "Speed", "m/s", 5, 30, 1, 20);
const waiting = k("t_wait", "t_wait", "Waiting", "s", 0, 2, 0.25, 0.5);
const reaction = k("t_react", "t_react", "Reaction time", "s", 0, 2, 0.5, 1);
const brakes = k("a", "a", "Slowing", "m/s²", 2, 10, 1, 8);
const count = k("count", "n", "Number of speeds", "", 2, 32, 1, 16);
const first = k("first", "", "The first speed that escapes", "", 0, 31, 1, 9);
const pick = ([size, at]: number[]): Value[] => [boxes(size, Math.min(size - 1, at))];
const pickLaw = ([size, at]: number[]) => Math.min(size - 1, at);

const openstax = (name: string, path: string, why: string) => ({ name: `OpenStax, University Physics Volume 1, ${name}`, href: `https://openstax.org/books/university-physics-volume-1/pages/${path}`, for: why });

export const LESSONS: Lesson[] = [
  {
    id: "kinetic-energy", title: "Energy of motion", question: "Why is a fast car so much harder to stop?", minutes: 15, concept: "energy", problem: { id: "kinetic-energy", title: "Energy of a moving car" },
    discover: {
      title: "Two cars. Which carries more energy?",
      say: ["Both cars weigh 1,000 kg. The blue one drives at 10 m/s, the gold one at 20 m/s. In front of each stands the same row of blocks.", "Every block takes the same energy to press flat: 50,000 joules. So the flat blocks count the energy for us."],
    },
    predict: { text: "The slow car presses 1 block flat. How many does the fast car press flat?", options: ["2 blocks", "4 blocks", "8 blocks"], right: 1, why: "Twice the speed gives 2 × 2 = 4 times the energy: 200,000 joules and not 100,000." },
    visualise: {
      say: "The blue car always drives at 10 m/s. Change the speed of the gold car. Each block is 50,000 joules, the unit of energy.",
      goals: [
        ...[10, 20, 30, 40].map((v) => ({ text: `${v} m/s, 1,000 kg`, done: ([m, now]: number[]) => now === v && m === 1000 })),
        { text: "Twice the mass, any speed", done: ([m, now]) => m === 2000 && now > 0 },
      ],
      found: "2 times the speed: 4 times the energy. 3 times: 9. 4 times: 16. The blocks always make a square. Twice the mass only makes twice the energy.",
    },
    knobs: [mass, speed],
    lines: [
      { say: "A 1 kg ball moves at 2 metres per second. Draw its speed as a line, 2 long.", secs: 4, python: "v" },
      { say: "Lay the line down once for every metre per second. It fills a square: speed times speed, 4 tiles.", secs: 5, python: "v ** 2" },
      { say: "Now double the speed. The square gets twice as wide and also twice as high. Four copies of the first one fit in it.", secs: 6, python: "v ** 2" },
      { say: "Back to 2 metres per second, but with 4 kg. Every kilogram brings its own square.", secs: 5, python: "m * v ** 2" },
      { say: "The ball did not start at full speed. While it was pushed, its speed grew evenly from 0. On average it had half. So only the gold half of every square counts.", secs: 7, python: "0.5 * m * v ** 2" },
      { say: "Each whole tile is 1 joule. 16 tiles, and half of them: 8 joules. This is the equation, and Python says it in the same order.", secs: 5, python: "return 0.5 * m * v ** 2" },
    ],
    proof: {
      title: "Where does the half come from? The proof on paper",
      steps: [
        { say: "Push a body from rest with a steady force, until it has the speed v after t seconds. It gains v / t every second, and a heavier body needs more force.", left: "F", right: "m * v / t" },
        { say: "It starts at 0 and ends at v. On average it moves with half of v.", left: "d", right: "1 / 2 * v * t" },
        { say: "The energy you give is the force times the distance.", left: "E", right: "F * d" },
        { say: "Put both lines in. The time is once below and once above the line, so it cancels.", left: "E", right: "m * v / t * (1 / 2 * v * t)" },
        { say: "This is what is left, for a hard push and for a gentle one.", left: "E", right: "1 / 2 * m * v**2" },
      ],
    },
    equation: { ...equationById("kinetic-energy")!, vars: [mass, speed] },
    assumptions: ["The speed is far below the speed of light.", "The small extra energy in the turning wheels is left out.", "All of the energy goes into the blocks, and every block pushes back with the same force. In a real crash the car bends too."],
    walk: ["The function gets two numbers: the mass in kilograms and the speed in metres per second.", "First the square: the speed multiplied by itself. ** means “to the power of”.", "Then half of the mass times that square.", "Give the result back. It is in joules."],
    task: {
      fn: "kinetic_energy", say: "Return the kinetic energy in joules.", knobs: [mass, speed], law: ([m, v]) => energyOf(m, v), unit: "J",
      starter: "def kinetic_energy(m, v):\n    # m in kilograms, v in metres per second\n    return 0\n",
      solution: "def kinetic_energy(m, v):\n    square = v ** 2\n    energy = 0.5 * m * square\n    return energy\n",
      tests: [[1000, 10], [1000, 20], [1000, 0], [2000, 15], [500, 40]],
      hints: ["Which number is multiplied by itself?", "In Python, v ** 2 is the speed squared.", "Half × mass × speed squared: write 0.5 for the half."],
    },
    bugs: [
      { title: "It works at 2 m/s", code: "def kinetic_energy(m, v):\n    return 0.5 * m * v * 2\n", knobs: [mass, k("v", "v", "Speed", "m/s", 0, 40, 1, 2)], start: [1000, 2], ask: "What is wrong with the program?", reasons: ["It forgets the mass", "It doubles the speed and does not square it", "It forgets the half"], right: 1, why: "v * 2 and v ** 2 are equal at v = 2, and also at 0. Nowhere else. One right test does not prove a program." },
      { title: "It works for 1 kg", code: "def kinetic_energy(m, v):\n    return 0.5 * (m * v) ** 2\n", knobs: [k("m", "m", "Mass", "kg", 1, 10, 1, 1), k("v", "v", "Speed", "m/s", 0, 40, 1, 3)], start: [1, 3], ask: "What is wrong with the program?", reasons: ["The square also catches the mass", "The speed is not squared", "The half should be 2"], right: 0, why: "The brackets make it square m and v together. At 1 kg nobody notices, because 1 × 1 is still 1." },
    ],
    questions: [
      q("lesson-train", "energy", "A train slows down from 30 m/s to 15 m/s. How much of its kinetic energy is gone?", ["One quarter", "One half", "Three quarters"], 2, "Half the speed keeps only ½ × ½ = ¼ of the energy. So ¾ went into the brakes, whatever the train weighs."),
      q("lesson-rock", "energy", "A 1 kg rock from space moves at 20,000 m/s. A 1,000 kg car drives at 20 m/s. Which carries more energy?", ["The car", "They are equal", "The rock, 1,000 times as much"], 2, "The rock has 1,000 times less mass, but it is 1,000 times faster. 1,000² / 1,000 = 1,000."),
    ],
    master: {
      title: "How fast was the asteroid?", fn: "impact_speed", say: "An asteroid of m kilograms hit the ground and gave off E joules. Assume that all of it was its energy of motion. Return its speed in metres per second.",
      knobs: [k("E", "E", "Energy", "J", 0, 2e12, 1e10, 2e11), k("m", "m", "Mass", "kg", 100, 10000, 100, 1000)], law: ([E, m]) => Math.sqrt((2 * E) / m), unit: "m/s",
      starter: "def impact_speed(E, m):\n    # sqrt(x) is ready to use\n    return 0\n", solution: "def impact_speed(E, m):\n    return sqrt(2 * E / m)\n",
      tests: [[2e11, 1000], [0, 500], [8e11, 1000], [4.5e12, 10000], [50, 100]], hints: ["You know E and m, and you want v. Turn the equation round.", "v² = 2E / m. The opposite of a square is a square root."],
    },
    summary: ["A moving body carries energy: half its mass times its speed squared.", "Twice the speed is four times the energy. Twice the mass is only twice.", "The half comes from the average speed while it is pushed.", "One test can agree by luck. Test other numbers too."],
    references: [openstax("7.2 Kinetic Energy", "7-2-kinetic-energy", "The definition, with worked examples"), openstax("7.3 Work-Energy Theorem", "7-3-work-energy-theorem", "Why a force over a distance gives this energy")],
  },
  {
    id: "braking", title: "Stopping a car", question: "Why can a little more speed make so much difference?", minutes: 15, concept: "acceleration", problem: { id: "latest-brake", title: "Emergency braking: the last safe moment" },
    discover: {
      title: "When is the last moment you can decide to brake?",
      say: ["The car drives at 20 m/s. That is 72 km/h. A barrier stands 60 metres ahead.", "The driver needs 1 second to react. Then the brakes take 8 m/s off the speed in every second."],
    },
    predict: { text: "How far before the barrier must the driver decide, at the latest?", options: ["25 metres before it", "45 metres before it", "55 metres before it"], right: 1, why: "In the second of reacting the car drives on for 20 metres. Then the brakes need 25 metres. 20 + 25 = 45." },
    visualise: {
      say: "Blue is the road while the driver waits, gold while the driver reacts, red while the car brakes. Change one thing at a time.",
      goals: [
        { text: "10 m/s, then look at the red part", done: ([v]) => v === 10 },
        { text: "20 m/s, twice as fast", done: ([v]) => v === 20 },
        { text: "Look at a phone: a reaction of 2 s", done: ([, , t]) => t === 2 },
        { text: "A wet road: slowing 4 m/s²", done: ([, , , a]) => a === 4 },
        { text: "Stop less than 1 metre before the barrier", done: ([v, w, t, a]) => roadNeeded(v, w, t, a) <= BARRIER && roadNeeded(v, w, t, a) > BARRIER - 1 },
      ],
      found: "Twice the speed doubles the blue and the gold part, but makes the red part four times as long. A slow reaction only stretches gold. A wet road only stretches red.",
    },
    knobs: [roadSpeed, waiting, reaction, brakes],
    lines: [
      { say: "This graph shows the speed at every moment. The road below shows where the car is. The area under the line is the road: speed times time.", secs: 5 },
      { say: "The driver waits. The speed stays the same, so the area is a box, v high and t_wait wide.", secs: 4, python: "waiting = v * t_wait" },
      { say: "The driver has decided and reacts. The foot is not on the brake yet, and the car drives on. Another box.", secs: 5, python: "reacting = v * t_react" },
      { say: "The brakes work. The speed falls evenly to 0, and that takes v / a seconds. The area is a triangle, half of a box. The speed is in its height and in its width: that is the square.", secs: 8, python: "braking = v ** 2 / (2 * a)" },
      { say: "Three areas, three pieces of road, three terms. Add them, and you know if the car stops in time.", secs: 5, python: "return waiting + reacting + braking" },
    ],
    equation: {
      id: "braking", title: "Road needed to stop", left: "D", result: "Road needed", unit: "m", fn: "road_needed", python: "v * t_wait + v * t_react + v**2 / (2 * a)", vars: [roadSpeed, waiting, reaction, brakes], concept: "acceleration", keywords: "", about: "", look: "",
      assumptions: [], mistakes: [], example: { values: { v: 20, t_wait: 0.5, t_react: 1, a: 8 }, story: "" }, points: [[20, 0.5, 1, 8], [20, 0.75, 1, 8], [10, 0, 2, 2]], scene: "track",
    },
    assumptions: ["The car slows down by the same amount in every second.", "The road is flat and straight.", "Real drivers and roads differ. This is a model for learning, not advice for driving."],
    walk: ["The function gets the speed, two times and how fast the car slows down.", "While the driver waits, the car drives at full speed.", "While the driver reacts, it still does.", "While it brakes: the speed squared, divided by the whole of 2 × a. The brackets matter.", "The three parts together are the road the car needs."],
    task: {
      fn: "road_needed", say: "Return the whole road in metres, from now until the car stands still.", knobs: [roadSpeed, waiting, reaction, brakes], law: ([v, w, t, a]) => roadNeeded(v, w, t, a), unit: "m",
      starter: "def road_needed(v, t_wait, t_react, a):\n    # v in m/s, times in seconds, a in m/s every second\n    return 0\n",
      solution: "def road_needed(v, t_wait, t_react, a):\n    waiting = v * t_wait\n    reacting = v * t_react\n    braking = v ** 2 / (2 * a)\n    return waiting + reacting + braking\n",
      tests: [[20, 0.5, 1, 8], [20, 0.75, 1, 8], [10, 0, 0.5, 4], [30, 2, 2, 5], [5, 1, 0, 10]],
      hints: ["There are three parts. In which of them is the speed still full?", "Waiting: v * t_wait. Reacting: v * t_react.", "Braking: v ** 2 / (2 * a). Keep the brackets."],
    },
    bugs: [
      { title: "It works when nobody brakes hard", code: "def road_needed(v, t_wait, t_react, a):\n    return v * t_wait + v * t_react + v ** 2 / 2 * a\n", knobs: [roadSpeed, waiting, reaction, k("a", "a", "Slowing", "m/s²", 1, 10, 1, 1)], start: [10, 0.5, 1, 1], ask: "What is wrong with the program?", reasons: ["The reaction is missing", "It multiplies by a, when it should divide by it", "The speed should not be squared"], right: 1, why: "Python goes from left to right: it divides by 2 and then multiplies by a. Stronger brakes would give a longer road. Brackets keep 2 * a together. At a = 1 nobody notices." },
      { title: "It works for a perfect driver", code: "def road_needed(v, t_wait, t_react, a):\n    return v * t_wait + v ** 2 / (2 * a)\n", start: [14, 0.5, 0, 8], ask: "What is wrong with the program?", reasons: ["The brackets are wrong", "It forgets the road while the driver reacts", "It should double the speed"], right: 1, why: "With a reaction time of 0 the missing part is 0 too. No real driver has that." },
    ],
    questions: [
      q("lesson-wet", "acceleration", "On a wet road the car slows down only half as fast. What happens to the stopping distance?", ["All of it doubles", "Only the braking part doubles", "Nothing changes"], 1, "a is only in v² / (2a). The road while reacting, v × t, stays the same."),
      q("lesson-reaction", "acceleration", "A driver needs 1 s to react, from 10 m/s and from 20 m/s. Compare the road that is used only for reacting.", ["The same", "Twice as long at 20 m/s", "Four times as long at 20 m/s"], 1, "The reacting part is v × t. The speed is in it once, so twice the speed is twice the road."),
    ],
    master: {
      title: "The train and the red signal", fn: "speed_at_signal", say: "A train drives at v metres per second. The driver sees a red signal D metres ahead, reacts for t seconds, and then slows down by a. Return the speed at the signal in m/s. Return 0 if the train stops before it.",
      knobs: [k("v", "v", "Speed", "m/s", 5, 60, 5, 40), k("t", "t", "Reaction time", "s", 0, 5, 1, 2), k("a", "a", "Slowing", "m/s²", 0.5, 2, 0.5, 1), k("D", "D", "Distance to the signal", "m", 0, 2000, 50, 500)], law: ([v, t, a, D]) => speedAt(v, t, a, D), unit: "m/s",
      starter: "def speed_at_signal(v, t, a, D):\n    # sqrt(x) is ready to use\n    return 0\n",
      solution: "def speed_at_signal(v, t, a, D):\n    if D <= v * t:\n        return v\n    left = v ** 2 - 2 * a * (D - v * t)\n    if left < 0:\n        return 0\n    return sqrt(left)\n",
      tests: [[40, 2, 1, 500], [40, 2, 1, 2000], [40, 2, 1, 50], [60, 3, 0.5, 1000], [20, 0, 2, 100]], hints: ["Three things can happen: the signal comes while the driver reacts, while the train brakes, or after it stopped.", "Braking for x metres takes 2 × a × x away from the speed squared."],
    },
    summary: ["The road has three parts: waiting, reacting and braking.", "Waiting and reacting grow with the speed. Braking grows with the speed squared.", "The area under a speed graph is the distance.", "Test numbers that are not 0 and not 1. Those two hide mistakes."],
    references: [openstax("3.4 Motion with Constant Acceleration", "3-4-motion-with-constant-acceleration", "Stopping distance on dry and wet roads, with reaction time")],
  },
  {
    id: "binary-search", title: "Binary search", question: "How do you find one speed out of 1,024 with only ten launches?", minutes: 15, problem: { id: "escape-from-earth", title: "Escape from Earth" },
    discover: {
      title: "1,024 speeds. Which is the slowest that escapes?",
      say: ["Every square is one launch speed, from 0.02 to 20.48 km/s. Slow rockets fall back to Earth. Fast ones escape.", "This team tries one speed after another. Watch the counter. Each launch costs a rocket."],
    },
    predict: { text: "With the best plan, how many launches are enough for 1,024 speeds?", options: ["10", "100", "512"], right: 0, why: "Launch the middle speed, and half of the speeds are out. 1,024 can be halved ten times until one is left." },
    visualise: {
      say: "Both teams look for the slowest speed that escapes. On the left they try one after another. On the right they always launch the middle one that is left.",
      goals: [
        { text: "Let both teams finish on Earth", done: ([world, mix, done]) => world === 0 && mix === 0 && done === 1 },
        { text: "Launch from Mars or the Moon", done: ([world, mix, done]) => world > 0 && mix === 0 && done === 1 },
        { text: "Mix the speeds, and see what the right team says", done: ([, mix, done]) => mix === 1 && done === 1 },
      ],
      found: "The middle plan always needs 10 launches here. But it only works in order: when one speed escapes, every faster one must escape too. In a mixture it can give a wrong answer.",
    },
    knobs: [k("world", "", "Planet", "", 0, 2, 1, 0), k("mix", "", "Mixed", "", 0, 1, 1, 0)],
    lines: [
      { say: "16 speeds, from slow to fast. We know that the fastest one escapes. Any of the 16 can be the slowest that does. low and high mark both ends.", secs: 6, python: "2,3" },
      { say: "Launch the middle one. It falls back. Every slower rocket falls back too, so 8 speeds are out. low moves past the middle.", secs: 7, python: "5,6,9" },
      { say: "Launch the new middle. It escapes. Every faster one does too, so they are out. But this one can still be the answer: high stays on it.", secs: 7, python: "5,6,7" },
      { say: "Again it escapes, and again it stays.", secs: 5, python: "5,6,7" },
      { say: "This one falls back. low and high meet. One speed is left, and it is the answer.", secs: 6, python: "5,6,9" },
      { say: "16, 8, 4, 2, 1. Four launches for 16 speeds, because 2 × 2 × 2 × 2 = 16. One after another it would have taken 10.", secs: 6, python: "10" },
    ],
    equation: {
      id: "binary-search", title: "Speeds left after k launches", left: "R", result: "Speeds that are left", unit: "", fn: "left_after", python: "n / 2**k", vars: [k("n", "n", "Speeds at the start", "", 1, 1048576, 1, 1024), k("k", "k", "Launches so far", "", 0, 20, 1, 3)], concept: "functions", keywords: "", about: "", look: "",
      assumptions: [], mistakes: [], example: { values: { n: 1024, k: 3 }, story: "" }, points: [[1024, 0], [1024, 3], [1024, 10]], scene: "track",
    },
    assumptions: ["The speeds are in order, from slow to fast.", "If one speed escapes, every faster one does too. Without this, half of the speeds can not be thrown away.", "The fastest speed does escape. If we did not know that, “none of them” would be a 17th answer for 16 speeds, and a fifth launch could be needed."],
    walk: ["The function gets a list with one number for each speed: 0 falls back, 1 escapes.", "The answer can be anywhere from the first place, which Python calls 0 …", "… to the last place.", "Go on while more than one place is left.", "Take the middle place. // divides and leaves a whole number.", "Look only at this one place. Does it escape?", "Yes: the answer is here or lower. Keep the middle, because it can be the answer.", "No: go to the other half.", "The middle fell back, so the answer is above it.", "One place is left. That is the slowest speed that escapes."],
    task: {
      fn: "first_escape", say: "escapes is a list like [0, 0, 1, 1]. Return the place of the first 1. Python counts places from 0.", knobs: [count, first], give: pick, law: pickLaw, unit: "", within: 0,
      starter: "def first_escape(escapes):\n    low = 0\n    high = len(escapes) - 1\n    # halve the places until one is left\n    return low\n",
      solution: "def first_escape(escapes):\n    low = 0\n    high = len(escapes) - 1\n    while low < high:\n        middle = (low + high) // 2\n        if escapes[middle] == 1:\n            high = middle\n        else:\n            low = middle + 1\n    return low\n",
      tests: [[16, 9], [16, 0], [16, 15], [31, 7], [2, 1]],
      hints: ["Repeat while low < high.", "middle = (low + high) // 2", "If escapes[middle] == 1, the answer is at the middle or below it. If not, it is above the middle."],
    },
    bugs: [
      { title: "It throws away one too many", code: "def first_escape(escapes):\n    low = 0\n    high = len(escapes) - 1\n    while low < high:\n        middle = (low + high) // 2\n        if escapes[middle] == 1:\n            high = middle - 1\n        else:\n            low = middle + 1\n    return low\n", start: [16, 9], ask: "What is wrong with the program?", reasons: ["It starts at the wrong place", "The middle escaped, so it can be the answer, but the program throws it away", "It never stops"], right: 1, why: "When the middle escapes, it may be the slowest one that does. high = middle keeps it. high = middle - 1 loses it." },
      { title: "It never comes back", code: "def first_escape(escapes):\n    low = 0\n    high = len(escapes) - 1\n    while low < high:\n        middle = (low + high) // 2\n        if escapes[middle] == 1:\n            high = middle\n        else:\n            low = middle\n    return low\n", start: [16, 0], ask: "What is wrong with the program?", reasons: ["With two places left, low can stay the same for ever", "The list is too long for Python", "It looks at the wrong half"], right: 0, why: "With low = 3 and high = 4 the middle is 3 again. low = middle changes nothing, so the loop never ends. The middle fell back, so it can not be the answer: low = middle + 1." },
    ],
    questions: [
      { id: "lesson-million", concept: "functions", text: "A list has one million names in order. You look for one name and always open the middle. How many names do you open at most?", options: ["About 20", "About 1,000", "About 500,000"], right: 0, why: "2 multiplied by itself 20 times is 1,048,576. So 20 halvings are enough for a million." },
      { id: "lesson-valid", concept: "functions", text: "For which question can you not use binary search?", options: ["The page of a word in a dictionary", "The warmest day of last year, in a list by date", "The lightest box that breaks a shelf"], right: 1, why: "Temperatures go up and down through the year. One warm day does not tell you which half to throw away. Words are in order, and every box heavier than the lightest one also breaks the shelf." },
    ],
    master: {
      title: "The stubborn spring", fn: "stretch", say: "This spring gets stiffer when you pull it. To stretch it x centimetres you need 3x + 2x³ newtons. Return how far a force F stretches it, right to 0.001 cm. The answer is between 0 and 10. There is no list, and no simple formula to turn round.",
      knobs: [k("F", "F", "Force", "N", 0, 2030, 5, 500)], law: ([F]) => stretchFor(F), unit: "cm", within: 0.001,
      starter: "def stretch(F):\n    low = 0\n    high = 10\n    return low\n", solution: "def stretch(F):\n    low = 0\n    high = 10\n    while high - low > 0.0001:\n        x = (low + high) / 2\n        if 3 * x + 2 * x ** 3 < F:\n            low = x\n        else:\n            high = x\n    return high\n",
      tests: [[500], [5], [0], [2030], [22]], hints: ["More stretch always needs more force. So you can throw half of the answers away.", "Here / fits better than //, and you stop when high - low is very small."],
    },
    summary: ["Test the middle, and throw half away.", "1,024 speeds need at most 10 tests, a million about 20: O(log n).", "It only works when the answers are in order: first all no, then all yes.", "Keep the middle when it can still be the answer. Move past it when it can not."],
    references: [{ name: "Harvard CS50, Shorts: Binary Search", href: "https://cs50.harvard.edu/x/shorts/binary_search/", for: "A short film with the same idea on a list of numbers" }],
  },
];
function sup(x: number) {
  return Array.from(String(x)).map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join("");
}
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const lessonPath = (id: string, stage?: StageId) => `/learn/lesson/${id}${stage ? `#${stage}` : ""}`;
export const lessonKey = (id: string) => `lesson/${id}`;
export const giveOf = (task: Task, knobs: number[]): Value[] => (task.give ? task.give(knobs) : knobs);
export const matches = (task: Task, got: unknown, knobs: number[]) => {
  const want = task.law(knobs);
  return typeof got === "number" && Math.abs(got - want) <= (task.within ?? Math.max(1e-9, Math.abs(want) * 1e-6));
};
