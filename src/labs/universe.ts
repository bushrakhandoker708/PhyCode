import { brakeRun, type BrakeRun } from "./brake.ts";
import { PUSH, ROLL, pushRun, type PushRun } from "./push.ts";
import type { Run } from "./physics.ts";

/**
 * Two worlds on one clock: what the learner's code decides or predicts, and what the checker's own model does.
 * A difference is only called one when both runs were compared and really differ, so every time below is measured.
 */
export type Phase = "rolls" | "reacts" | "brakes" | "pushes" | "stands" | "hit";
export const PHASES: Record<Phase, string> = { rolls: "drives on", reacts: "decided, still reacting", brakes: "brakes", pushes: "pushes the plate", stands: "stands", hit: "has hit the wall" };
export interface World {
  run: Run;
  phase: (t: number) => Phase;
}
export interface Moment {
  t: number;
  /** What differs here: what the driver does, the speed, or the end of one run. */
  what: "decision" | "speed" | "end";
  name: string;
  text: string;
  /** The same quantity in both worlds. */
  mine: string;
  right: string;
}
/** Beside the reference, or, after a repair, the old program beside the new one. */
export type Against = "reference" | "repaired";
const WORDS = {
  reference: { code: "Your code", car: "your car", formula: "your formula", other: "The reference driver", otherCar: "the reference car" },
  repaired: { code: "The old code", car: "the old car", formula: "the old formula", other: "Your repaired code", otherCar: "the repaired car" },
};
const big = (x: string) => x[0].toUpperCase() + x.slice(1);
export interface Pair {
  kind: "brake" | "energy";
  mine: World;
  right: World;
  /** The timeline begins here: before it both cars only drive, and nothing can differ. */
  from: number;
  length: number;
  /** In the order of time. The first one is the first measured divergence. None: the worlds are the same. */
  moments: Moment[];
}
const n = (x: number, places = 1) => String(Number(x.toFixed(places)));
const kmh = (v: number) => `${(v * 3.6).toFixed(1)} km/h`;
const sec = (t: number) => `${t.toFixed(2)} s`;

/** The first time at which the two runs differ, or null. Looked for in small steps and then narrowed down. */
export function firstApart(differ: (t: number) => boolean, length: number, step = 0.004): number | null {
  if (differ(0)) return 0;
  for (let i = 1; i <= Math.ceil(length / step); i++) {
    const t = Math.min(length, i * step);
    if (!differ(t)) continue;
    let [low, high] = [t - step, t];
    for (let k = 0; k < 24; k++) {
      const mid = (low + high) / 2;
      if (differ(mid)) high = mid;
      else low = mid;
    }
    return high;
  }
  return null;
}
/** Smaller differences of speed than this cannot be seen, and rounding could make them. */
export const SEEN = 0.05;

/* Braking */
const braking = (run: BrakeRun): World => ({
  run,
  phase: (t) => (run.touch && t >= run.touch.t ? "hit" : t >= run.length - 1e-9 || (t > run.bite && run.at(t).vx <= 1e-9) ? "stands" : t >= run.bite ? "brakes" : t >= run.wait ? "reacts" : "rolls"),
});
export interface Road {
  v: number;
  D: number;
  a: number;
}
/** `got` is what the code returned; `want` the last safe moment, or below zero when nobody can stop: then the reference driver decides at once. */
export function brakePair(road: Road, got: number, want: number, against: Against = "reference"): Pair {
  const w = WORDS[against];
  const waits = [got, want].map((x) => Math.min(road.D / road.v, Math.max(0, x)));
  const long = Math.max(...waits.map((wait) => brakeRun({ ...road, wait }).length));
  const [mine, right] = waits.map((wait) => braking(brakeRun({ ...road, wait }, long)));
  const [a, b] = [mine.run, right.run] as BrakeRun[];
  const moments: Moment[] = [];
  const say = (world: World, t: number) => PHASES[world.phase(t)];
  const apart = firstApart((t) => mine.phase(t) !== right.phase(t), long);
  if (apart !== null) {
    const late = a.wait > b.wait;
    moments.push({ t: apart, what: "decision", name: "The drivers decide differently", mine: say(mine, apart), right: say(right, apart), text: late ? (got > road.D / road.v ? `${w.other} decides here. ${w.code} never brakes before the wall.` : `${w.other} decides here. ${w.code} waits until ${sec(a.wait)}, ${n(a.wait - b.wait, 2)} s longer.`) : `${w.code} decides here. ${w.other} still waits until ${sec(b.wait)}.` });
  }
  const speed = firstApart((t) => Math.abs(a.at(t).vx - b.at(t).vx) > SEEN, long);
  if (speed !== null) {
    const [x, y] = [a.at(speed), b.at(speed)];
    moments.push({ t: speed, what: "speed", name: "The speeds part", mine: kmh(x.vx), right: kmh(y.vx), text: `Until now both cars drove equally fast. From here only ${x.vx < y.vx ? w.car : w.otherCar} slows down, ${n(road.a)} m/s every second.` });
  }
  const ends = [a, b].map((r) => r.touch?.t ?? r.bite + road.v / road.a);
  if (Math.abs(ends[0] - ends[1]) > 1e-6 || Boolean(a.touch) !== Boolean(b.touch)) {
    const end = (r: BrakeRun) => (r.touch ? `hits the wall at ${kmh(r.touch.v)}` : r.over > -0.05 ? "stops right at the wall" : `stops ${n(-r.over)} m before it`);
    // The end that matters is the crash, and without one the stop of the learner's car.
    const t = a.touch?.t ?? b.touch?.t ?? ends[0];
    moments.push({ t, what: "end", name: a.touch ? `${big(w.car)} hits the wall` : b.touch ? `${big(w.otherCar)} hits the wall` : `${big(w.car)} stands`, mine: end(a), right: end(b), text: a.touch && b.touch && want < 0 ? "Nobody could stop here. The right answer was -1." : "The same road, the same brakes and another decision." });
  }
  return { kind: "brake", mine, right, from: 0, length: long, moments: moments.sort((p, q) => p.t - q.t) };
}

/* Kinetic energy: a world in which the learner's formula is the law */
export interface Sample {
  v: number;
  joules: number;
}
/** The speeds for which the program is asked: from the full speed down to a stand. */
export const speedsOf = (v: number, parts = 120) => Array.from({ length: parts + 1 }, (_, i) => (i === parts ? 0 : v * (1 - i / parts)));
/** Longer than this no world is shown. */
const LONGEST = 12;
/** Metres of ruler. Nothing further can be shown. */
const FURTHEST = 20;
/**
 * The plate takes 50,000 J on every metre. So in a world where the learner's function is the law, the car has the speed whose energy,
 * by that function, is what is left. The time follows from the way and the speed. A function whose energy does not fall
 * when the car gets slower describes no such world, and then the reason is given.
 */
export function lawRun(m: number, samples: Sample[]): PushRun | string {
  if (samples.length < 2 || samples.some((s) => !Number.isFinite(s.joules))) return "Your function gave no number for some speeds.";
  const [top, last] = [samples[0], samples[samples.length - 1]];
  if (samples.every((s) => Math.abs(s.joules - top.joules) < 1e-9)) return "Your function gives the same energy for every speed. Then the plate could never slow the car.";
  const t = [0];
  const x = [0];
  const v = samples.map((s) => Math.abs(s.v));
  for (let i = 1; i < samples.length; i++) {
    const way = (samples[i - 1].joules - samples[i].joules) / PUSH;
    if (way < -1e-12) return "In your formula a slower car has more energy. Then the plate would make it faster, and it would never stand.";
    x.push(x[i - 1] + way);
    t.push(t[i - 1] + (2 * way) / (v[i - 1] + v[i]));
  }
  const [takes, far] = [t[t.length - 1], x[x.length - 1]];
  if (takes > LONGEST) return "In the world of your formula the car would push for a very long time, too long to show.";
  if (far > FURTHEST) return `In the world of your formula the car would push the plate ${Math.round(far).toLocaleString("en")} m. That is too far to show.`;
  if (takes < 1e-6) return "In the world of your formula the car would stand at once.";
  return {
    id: "car-and-truck",
    values: { m, v: top.v },
    length: ROLL + takes,
    result: top.joules - last.joules,
    far,
    takes,
    at: (time) => {
      const s = time - ROLL;
      if (s <= 0) return { t: time, x: v[0] * s, y: 0, vx: v[0], vy: 0, a: 0, crushed: 0 };
      if (s >= takes) return { t: time, x: far, y: 0, vx: 0, vy: 0, a: 0, crushed: far };
      let i = 1;
      while (t[i] < s) i++;
      const [dt, into] = [t[i] - t[i - 1], s - t[i - 1]];
      const slow = dt > 0 ? (v[i - 1] - v[i]) / dt : 0;
      const at = x[i - 1] + v[i - 1] * into - (slow * into * into) / 2;
      return { t: time, x: at, y: 0, vx: v[i - 1] - slow * into, vy: 0, a: -slow, crushed: at };
    },
    marks: [{ name: "Touch", t: ROLL }],
    short: { from: ROLL - 0.02, rate: 0.125 },
  };
}
const pushing = (run: PushRun): World => ({ run, phase: (t) => (t <= ROLL ? "rolls" : t >= ROLL + run.takes - 1e-9 ? "stands" : "pushes") });
export function energyPair(car: { m: number; v: number }, samples: Sample[], against: Against = "reference"): Pair | string {
  const w = WORDS[against];
  const law = lawRun(car.m, samples);
  if (typeof law === "string") return law;
  const real = pushRun(car);
  const long = Math.max(law.length, real.length) + 0.02;
  const [mine, right] = [pushing({ ...law, length: long }), pushing(pushRun(car, long))];
  const [a, b] = [mine.run, right.run] as PushRun[];
  const moments: Moment[] = [];
  const speed = firstApart((t) => Math.abs(a.at(t).vx - b.at(t).vx) > SEEN, long, 0.0005);
  if (speed !== null) {
    const [x, y] = [a.at(speed + 1e-4), b.at(speed + 1e-4)];
    moments.push({ t: speed, what: "speed", name: "The speeds part", mine: `loses ${n(-x.a)} m/s each second`, right: `loses ${n(-y.a)} m/s each second`, text: `Both cars came equally fast, and both plates push equally hard. In the world of ${w.formula} the car slows ${-x.a < -y.a ? "less" : "more"} strongly.` });
  }
  if (Math.abs(a.far - b.far) > 1e-3) {
    const early = a.takes < b.takes;
    const t = ROLL + Math.min(a.takes, b.takes);
    const [x, y] = [a.at(t), b.at(t)];
    const is = (r: PushRun, at: { x: number; vx: number }) => (at.vx < 1e-6 ? `stands at ${r.far.toFixed(2)} m` : `${at.x.toFixed(2)} m, still ${n(at.vx)} m/s`);
    moments.push({ t, what: "end", name: early ? `${big(w.car)} already stands` : `${against === "repaired" ? "The repaired" : "The real"} car stands`, mine: is(a, x), right: is(b, y), text: `${w.code} says ${n(a.result / 1000)} kJ, so ${a.far.toFixed(2)} m of pushing. The car has ${n(b.result / 1000)} kJ: ${b.far.toFixed(2)} m.` });
  }
  return { kind: "energy", mine, right, from: ROLL - 0.1, length: long, moments };
}
