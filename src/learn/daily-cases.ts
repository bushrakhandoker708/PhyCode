/**
 * The daily scientific mystery: something that looks impossible, and three experiments to find the hidden difference.
 * Everything follows from the number of the day, so everyone gets the same case. Every number shown is worked out here.
 *
 * In every case three things can differ between A and B. One difference is the cause: alone it is enough. Another is a trap:
 * it is real, but alone it is too small. The third is the same in both.
 */
export type CaseId = "cars" | "throws" | "pendulums" | "cups" | "probes";
type Three = [number, number, number];
/** The known number (speed, temperature or mass) and the three that can be measured. */
export interface Thing {
  known: number;
  hidden: Three;
}
interface Factor {
  /** The experiment that measures it. */
  test: string;
  /** What it is called in a result. */
  name: string;
  unit: string;
  digits: number;
  /** The answer that names it as the cause. */
  answer: string;
}
interface Family {
  id: CaseId;
  question: string;
  names: [string, string];
  /** What everybody may know from the start. */
  given: (a: Thing, b: Thing) => string;
  factors: [Factor, Factor, Factor];
  /** Known numbers of A and B, the usual values, and for A the value that is the cause and the one that is the trap. */
  make: (r: (low: number, high: number, step?: number) => number) => { known: [number, number]; usual: Three; cause: Three; trap: Three };
  /** Whether the surprising thing happens. */
  surprising: (a: Thing, b: Thing) => boolean;
  /** What happens to one of them, in words. */
  tell: (x: Thing) => string;
  hint: string;
  why: string;
  assume: string;
}
export interface DailyCase {
  day: number;
  /** 1 on 24 December 2026, the first day. */
  number: number;
  family: Family;
  a: Thing;
  b: Thing;
  right: number;
  trap: number;
}
/** The first day with a case, counted from 1 January 2026. Earlier days keep their guessing question. */
export const FIRST_CASE = 358;
const G = 9.81;

// ---- the physics of each case
export const stopping = (x: Thing) => {
  const v = x.known / 3.6;
  const [react, brake, room] = x.hidden;
  const need = v * react + (v * v) / (2 * brake);
  const left = v * v - 2 * brake * Math.max(0, room - v * react);
  return { need, room, crash: need > room, hit: need > room ? Math.sqrt(Math.min(v * v, left)) * 3.6 : 0 };
};
/** Where a car is after t seconds. It stays at the barrier if it hits it. */
export const carAt = (x: Thing, t: number) => {
  const v = x.known / 3.6;
  const [react, brake, room] = x.hidden;
  const s = Math.min(Math.max(0, t - react), v / brake);
  return Math.min(room, v * Math.min(t, react) + v * s - (brake * s * s) / 2);
};
export function throwOf(x: Thing) {
  const [degrees, drag, height] = x.hidden;
  const a = (degrees * Math.PI) / 180;
  let [px, py, u, w] = [0, height, x.known * Math.cos(a), x.known * Math.sin(a)];
  const points: [number, number][] = [[px, py]];
  const dt = 0.002;
  for (let i = 1; i < 20000; i++) {
    // Midpoint steps: gravity, and air that slows by drag times speed squared.
    const s = Math.hypot(u, w);
    const mu = u - (dt / 2) * drag * s * u;
    const mw = w - (dt / 2) * (G + drag * s * w);
    const m = Math.hypot(mu, mw);
    const ny = py + dt * mw;
    if (ny <= 0) {
      px += dt * mu * (py / (py - ny));
      points.push([px, 0]);
      return { range: px, time: (i - 1) * dt, points };
    }
    px += dt * mu;
    py = ny;
    u -= dt * drag * m * mu;
    w -= dt * (G + drag * m * mw);
    if (i % 10 === 0) points.push([px, py]);
  }
  return { range: px, time: 40, points };
}
/** The exact period of a pendulum on a stiff rod, also for wide swings. */
export const period = (x: Thing) => {
  const [length, gravity, degrees] = x.hidden;
  let [p, q] = [1, Math.cos((degrees * Math.PI) / 360)];
  for (let i = 0; i < 6; i++) [p, q] = [(p + q) / 2, Math.sqrt(p * q)];
  return (2 * Math.PI * Math.sqrt(length / gravity)) / p;
};
export const swings = (x: Thing) => Math.floor(60 / period(x));
export const READY = 60;
export const cupAt = (x: Thing, t: number) => {
  const [loss, volume, room] = x.hidden;
  return room + (x.known - room) * Math.exp((-loss * t) / (volume * 4.186));
};
export const readyAfter = (x: Thing) => {
  const [loss, volume, room] = x.hidden;
  return ((volume * 4.186) / loss) * Math.log((x.known - room) / (READY - room));
};
const EARTH_MU = 398600;
/** Speed needed to escape, km/s, from the mass (Earth = 1), the radius and the starting height in km. */
export const escapeFrom = (x: Thing) => Math.sqrt((2 * EARTH_MU * x.hidden[0]) / (x.hidden[1] + x.hidden[2]));

const show = (x: number, digits: number) => x.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const minutes = (s: number) => `${show(s / 60, 1)} minutes`;

const FAMILIES: Family[] = [
  {
    id: "cars",
    question: "Two identical cars approach the same barrier. The slower car crashes. The faster car stops safely. How is that possible?",
    names: ["Slower car", "Faster car"],
    given: (a, b) => `The slower car drives at ${a.known} km/h, the faster one at ${b.known} km/h.`,
    factors: [
      { test: "Time both drivers' reactions", name: "Reaction time", unit: "s", digits: 1, answer: "The slower car's driver reacted much later" },
      { test: "Measure how hard both cars brake", name: "Braking", unit: "m/s²", digits: 1, answer: "The slower car's brakes gripped much less" },
      { test: "Measure where each driver first saw the barrier", name: "Distance to the barrier", unit: "m", digits: 0, answer: "The slower car's driver saw the barrier much later on the road" },
    ],
    make: (r) => {
      const slow = r(40, 55, 5);
      const fast = slow + r(20, 30, 5);
      const v = fast / 3.6;
      const brake = r(6.5, 8, 0.5);
      return { known: [slow, fast], usual: [1, brake, Math.ceil(v + (v * v) / (2 * brake) + r(3, 7))], cause: [r(3.2, 4.5, 0.1), r(1.4, 2, 0.1), r(13, 18)], trap: [r(1.1, 1.3, 0.1), brake - 0.5, 0] };
    },
    surprising: (a, b) => stopping(a).crash && !stopping(b).crash,
    tell: (x) => (stopping(x).crash ? `hits the barrier at ${show(stopping(x).hit, 0)} km/h` : `stops ${show(stopping(x).room - stopping(x).need, 1)} m before the barrier`),
    hint: "Stopping has two parts: the road covered before the brakes work, and the road covered while braking. Both must fit in front of the barrier.",
    why: "Speed is only one part of stopping. The whole distance is speed × reaction time + speed² ÷ (2 × braking), and it must be shorter than the road that is left.",
    assume: "Steady braking on a flat road. A model for learning, not advice for real roads.",
  },
  {
    id: "throws",
    question: "Two balls are thrown. The faster ball lands nearer to the thrower than the slower one. How is that possible?",
    names: ["Faster ball", "Slower ball"],
    given: (a, b) => `The faster ball leaves at ${a.known} m/s, the slower one at ${b.known} m/s.`,
    factors: [
      { test: "Measure the angle of both throws", name: "Angle", unit: "°", digits: 0, answer: "The faster ball was thrown at a much steeper angle" },
      { test: "Measure how much the air slows each ball", name: "Drag", unit: "per metre", digits: 3, answer: "The air slowed the faster ball much more" },
      { test: "Measure how high above the ground each throw began", name: "Starting height", unit: "m", digits: 0, answer: "The faster ball was thrown from much lower down" },
    ],
    make: (r) => {
      const slow = r(13, 16);
      const height = r(24, 32);
      return { known: [slow + 2, slow], usual: [45, 0.002, height], cause: [r(78, 83), r(0.09, 0.14, 0.01), r(1, 3)], trap: [r(47, 50), 0.004, height - 2] };
    },
    surprising: (a, b) => throwOf(a).range < throwOf(b).range - 3,
    tell: (x) => `lands ${show(throwOf(x).range, 1)} m away`,
    hint: "How far a ball gets depends on how fast it moves along the ground, and on how long it stays in the air.",
    why: "The distance is the speed along the ground times the time in the air. A steep throw, thick air or a low start each take away more than a little extra speed can give.",
    assume: "No wind. The air slows a ball by drag × speed².",
  },
  {
    id: "pendulums",
    question: "Two pendulums start together. After one minute, the one with the lighter weight has swung far fewer times. How is that possible?",
    names: ["Lighter pendulum", "Heavier pendulum"],
    given: (a, b) => `The weights are ${show(a.known, 1)} kg and ${show(b.known, 1)} kg.`,
    factors: [
      { test: "Measure the length of both rods", name: "Rod length", unit: "m", digits: 2, answer: "The lighter pendulum has a much longer rod" },
      { test: "Measure the gravity where each one hangs", name: "Gravity", unit: "m/s²", digits: 2, answer: "The lighter pendulum hangs where gravity is much weaker" },
      { test: "Measure how far each one was pulled aside", name: "Starting angle", unit: "°", digits: 0, answer: "The lighter pendulum was pulled aside much further" },
    ],
    make: (r) => {
      const length = r(0.8, 1.2, 0.05);
      const light = r(0.2, 0.6, 0.1);
      return { known: [light, light * r(4, 8)], usual: [length, 9.81, 10], cause: [length * r(2, 2.6, 0.1), [1.62, 3.71][r(0, 1)], r(150, 165)], trap: [length + 0.02, 9.78, r(14, 18)] };
    },
    surprising: (a, b) => swings(a) <= swings(b) - 6,
    tell: (x) => `swings ${swings(x)} times in a minute`,
    hint: "Pull harder on a heavier weight and it is also harder to move. So is the weight really a clue?",
    why: "The weight plays no part. The time of one swing grows with the length of the rod, with weaker gravity, and with a very wide swing.",
    assume: "Stiff, light rods and no friction.",
  },
  {
    id: "cups",
    question: `Two cups of tea are poured. The hotter tea is ready to drink first, at ${READY} °C. How is that possible?`,
    names: ["Cooler tea", "Hotter tea"],
    given: (a, b) => `One tea starts at ${a.known} °C, the other at ${b.known} °C.`,
    factors: [
      { test: "Measure how fast each cup lets heat out", name: "Heat let out", unit: "W per °C", digits: 2, answer: "The cooler tea is in a cup that keeps heat in much better" },
      { test: "Measure how much tea is in each cup", name: "Amount of tea", unit: "ml", digits: 0, answer: "There is much more of the cooler tea" },
      { test: "Measure how warm the air is around each cup", name: "Air", unit: "°C", digits: 0, answer: "The cooler tea stands in much warmer air" },
    ],
    make: (r) => {
      const cool = r(76, 80);
      const volume = r(180, 240, 10);
      return { known: [cool, cool + r(8, 12)], usual: [1.2, volume, 20], cause: [r(0.25, 0.4, 0.05), volume * r(2.5, 3, 0.1), r(48, 52)], trap: [1.15, volume + 10, r(21, 22)] };
    },
    surprising: (a, b) => readyAfter(a) > readyAfter(b) + 60,
    tell: (x) => `is ready after ${minutes(readyAfter(x))}`,
    hint: "The tea must lose a certain amount of heat. How much is there to lose, and how fast can it leave?",
    why: "How long it takes depends on how much tea there is, how easily the cup lets heat out, and how much warmer the tea is than the air. The start temperature is only one part.",
    assume: "The tea is well mixed and loses heat in proportion to how much warmer it is than the air.",
  },
  {
    id: "probes",
    question: "Two probes are fired straight up from two planets, with their engines off. The faster one falls back. The slower one leaves for good. How is that possible?",
    names: ["Faster probe", "Slower probe"],
    given: (a, b) => `The faster probe starts at ${show(a.known, 2)} km/s, the slower one at ${show(b.known, 2)} km/s.`,
    factors: [
      { test: "Measure the mass of both planets", name: "Planet's mass (Earth = 1)", unit: "", digits: 2, answer: "The faster probe's planet has much more mass" },
      { test: "Measure the radius of both planets", name: "Planet's radius", unit: "km", digits: 0, answer: "The faster probe's planet is much smaller across, with the same mass" },
      { test: "Measure how high above the ground each probe began", name: "Starting height", unit: "km", digits: 0, answer: "The faster probe began much lower down" },
    ],
    make: (r) => {
      const height = r(2800, 3200, 100);
      return { known: [r(4.15, 4.35, 0.05), r(3.75, 3.95, 0.05)], usual: [0.1, 3400, height], cause: [r(0.18, 0.3, 0.01), r(700, 1000, 50), r(0, 200, 50)], trap: [0.11, 3300, height - 100] };
    },
    surprising: (a, b) => a.known < escapeFrom(a) && b.known >= escapeFrom(b),
    tell: (x) => `needs ${show(escapeFrom(x), 2)} km/s to leave and has ${show(x.known, 2)} km/s, so it ${x.known < escapeFrom(x) ? "falls back" : "leaves for good"}`,
    hint: "There is no single escape speed. It depends on the planet, and on how far from its centre you start.",
    why: "The speed needed is √(2 × G × mass ÷ distance from the centre). More mass, or a start closer to the centre, asks for more speed.",
    assume: "Round planets without air, and nothing else that pulls.",
  },
];

function random(seed: number) {
  let s = Math.imul(seed, 0x9e3779b1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
/** B with some of A's own values. */
const withOnly = (a: Thing, b: Thing, keep: number[]): Thing => ({ known: a.known, hidden: b.hidden.map((x, i) => (keep.includes(i) ? a.hidden[i] : x)) as Three });
const tidy = (x: number, digits: number) => Number(x.toFixed(digits));

export function caseOf(day: number): DailyCase {
  const family = FAMILIES[(((day - FIRST_CASE) % FAMILIES.length) + FAMILIES.length) % FAMILIES.length];
  const next = random(day);
  const between = (low: number, high: number, step = 1) => tidy(low + Math.round((next() * (high - low)) / step) * step, 6);
  for (;;) {
    const right = Math.floor(next() * 3);
    // The place on the road, the third factor of the cars, has no small trap: a different place alone already tells.
    const trap = [0, 1, 2].filter((i) => i !== right && !(family.id === "cars" && i === 2))[Math.floor(next() * (family.id === "cars" && right !== 2 ? 1 : 2))];
    const { known, usual, cause, trap: small } = family.make(between);
    const digits = family.factors.map((f) => f.digits);
    const b: Thing = { known: tidy(known[1], 2), hidden: usual.map((x, i) => tidy(x, digits[i])) as Three };
    const a: Thing = { known: tidy(known[0], 2), hidden: usual.map((x, i) => tidy(i === right ? cause[i] : i === trap ? small[i] : x, digits[i])) as Three };
    // Kept only if the cause is enough alone, and nothing else is.
    if (family.surprising(a, b) && family.surprising(withOnly(a, b, [right]), b) && !family.surprising(withOnly(a, b, [0, 1, 2].filter((i) => i !== right)), b)) return { day, number: day - FIRST_CASE + 1, family, a, b, right, trap };
  }
}
/** What an experiment shows. */
export const measure = (c: DailyCase, i: number) => {
  const f = c.family.factors[i];
  const text = (x: Thing) => `${show(x.hidden[i], f.digits)}${f.unit === "°" ? "°" : f.unit ? ` ${f.unit}` : ""}`;
  return { name: f.name, a: text(c.a), b: text(c.b), same: c.a.hidden[i] === c.b.hidden[i] };
};
/** What would happen to A if this were the only difference. Shown once the case is solved. */
export const alone = (c: DailyCase, i: number) => {
  const a = withOnly(c.a, c.b, [i]);
  return { text: c.family.tell(a), enough: c.family.surprising(a, c.b) };
};

/** What the player did, in order: an experiment (0, 1, 2) or a wrong answer (w0, w1, w2). "right" ends it. */
export interface Progress {
  steps: string[];
  hint: boolean;
}
const STEP = /^([012]|w[012]|right)$/;
export const cleanProgress = (x: unknown): Progress => {
  const p = x as Progress | undefined;
  const steps = Array.isArray(p?.steps) && p!.steps.length <= 6 && p!.steps.every((s) => typeof s === "string" && STEP.test(s)) ? p!.steps : [];
  return { steps, hint: p?.hint === true };
};
export const experimentsOf = (p: Progress) => p.steps.filter((s) => s.length === 1).length;
export const solved = (p: Progress) => p.steps[p.steps.length - 1] === "right";
/** One square for each experiment and a red one for each wrong answer, in order. The experiment that solved it is green and comes last. */
export function squares(p: Progress): string {
  const last = p.steps.map((s) => s.length === 1).lastIndexOf(true);
  const line = p.steps.filter((s, i) => s !== "right" && !(solved(p) && i === last)).map((s) => (s[0] === "w" ? "🟥" : "🟨"));
  return [...line, ...(solved(p) ? ["🟩"] : [])].join(" ");
}
export const dailyName = (number: number) => `PhyCode Daily #${String(number).padStart(3, "0")}`;
/** The words to share: how it went, never what the answer was or which experiments were done. */
export function shareDaily(number: number, p: Progress): string {
  const n = experimentsOf(p);
  return [dailyName(number), `Solved in ${n} experiment${n === 1 ? "" : "s"}`, squares(p), p.hint ? "Used the hint" : "No hints used", n === 1 ? "Can you solve it in one too?" : "Can you solve it in one?"].join("\n");
}
