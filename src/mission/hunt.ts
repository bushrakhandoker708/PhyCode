import { escapes, escapeSpeed, PLANETS } from "./escape.ts";

/**
 * The investigation on the home page: find the slowest launch that escapes the Earth, to 0.1 km/s, with eight launches.
 * One push at the ground and then only gravity: no engine, no air, no turning Earth. Whether a launch escapes is decided by
 * the same physics as the mission. Speeds are whole tenths, so that nothing is lost in rounding.
 */
const EARTH = PLANETS.earth;
export const START = { low: 0, high: 20, launches: 8, within: 0.1 };
export interface Shot {
  v: number;
  escaped: boolean;
  /** The range that was still open before this launch and after it, in km/s. */
  before: [number, number];
  after: [number, number];
}
export interface Hunt {
  shots: Shot[];
}
export const EMPTY: Hunt = { shots: [] };
const tenth = (v: number) => Math.round(v * 10) / 10;
export const rangeOf = (hunt: Hunt): [number, number] => hunt.shots[hunt.shots.length - 1]?.after ?? [START.low, START.high];
export const leftOf = (hunt: Hunt) => START.launches - hunt.shots.length;
export const widthOf = ([low, high]: [number, number]) => tenth(high - low);
export const found = (hunt: Hunt) => widthOf(rangeOf(hunt)) <= START.within;
export const over = (hunt: Hunt) => found(hunt) || leftOf(hunt) <= 0;
/** Whether a launch at v can still tell something. */
export const useful = (hunt: Hunt, v: number) => {
  const [low, high] = rangeOf(hunt);
  return tenth(v) > low && tenth(v) < high;
};
export function fire(hunt: Hunt, speed: number): Hunt {
  if (over(hunt)) return hunt;
  const v = tenth(speed);
  const before = rangeOf(hunt);
  const escaped = escapes(EARTH, v);
  const after: [number, number] = escaped ? [before[0], Math.min(before[1], v)] : [Math.max(before[0], v), before[1]];
  return { shots: [...hunt.shots, { v, escaped, before, after }] };
}
/** Launches in a row, up to the last one, that cut the open range about in half. */
export function halvedInARow(hunt: Hunt): number {
  let count = 0;
  for (const { before, after } of [...hunt.shots].reverse()) {
    const [a, b] = [widthOf(before), widthOf(after)];
    // The middle of an odd number of tenths lies half a tenth to one side.
    if (b >= a || Math.abs(b - a / 2) > Math.max(0.1, a * 0.12)) break;
    count++;
  }
  return count;
}
/** A saved investigation is only taken when playing its speeds again gives the same one. */
export function restore(saved: unknown): Hunt {
  const speeds = (saved as { speeds?: unknown } | null)?.speeds;
  if (!Array.isArray(speeds) || !speeds.every((v) => typeof v === "number" && v >= START.low && v <= START.high)) return EMPTY;
  return speeds.slice(0, START.launches).reduce<Hunt>((hunt, v) => fire(hunt, v), EMPTY);
}

/** A launch straight up, solved exactly. Heights in km above the ground, seconds, km/s. */
export interface Climb {
  v: number;
  bound: boolean;
  /** The highest point, or Infinity. */
  top: number;
  /** Seconds until the highest point, and until the ground again. */
  topTime: number;
  backTime: number;
  /** The speed that is left very far away. */
  left: number;
  at: (t: number) => { h: number; u: number };
}
export function climbOf(v: number): Climb {
  const { mu, radius: R } = EARTH;
  const e = (v * v) / 2 - mu / R;
  const escaped = escapes(EARTH, v);
  if (v <= 0) return { v, bound: true, top: 0, topTime: 0, backTime: 0, left: 0, at: () => ({ h: 0, u: 0 }) };
  const a = mu / (2 * Math.abs(e || 1e-9));
  const pace = Math.sqrt((a * a * a) / mu);
  /** The angle that belongs to a time, by Newton's method. Kepler's equation for a path that is a straight line. */
  if (!escaped) {
    const start = Math.acos(1 - R / a);
    const t0 = pace * (start - Math.sin(start));
    const topTime = pace * Math.PI - t0;
    const at = (t: number) => {
      if (t <= 0) return { h: 0, u: v };
      if (t >= 2 * topTime) return { h: 0, u: -v };
      const up = t <= topTime;
      const m = ((up ? t : 2 * topTime - t) + t0) / pace;
      let [lo, hi] = [start, Math.PI];
      let x = (lo + hi) / 2;
      for (let i = 0; i < 60; i++) {
        const off = x - Math.sin(x) - m;
        if (off > 0) hi = x;
        else lo = x;
        const next = x - off / Math.max(1e-9, 1 - Math.cos(x));
        x = next >= lo && next <= hi ? next : (lo + hi) / 2;
        if (hi - lo < 1e-12 || Math.abs(off) < 1e-13) break;
      }
      const r = a * (1 - Math.cos(x));
      return { h: Math.max(0, r - R), u: (up ? 1 : -1) * Math.sqrt(Math.max(0, 2 * (e + mu / r))) };
    };
    return { v, bound: true, top: 2 * a - R, topTime, backTime: 2 * topTime, left: 0, at };
  }
  const start = Math.acosh(1 + R / a);
  const t0 = pace * (Math.sinh(start) - start);
  const at = (t: number) => {
    if (t <= 0) return { h: 0, u: v };
    const m = (t + t0) / pace;
    let x = Math.max(start, Math.cbrt(6 * m) * 0.6);
    for (let i = 0; i < 80; i++) {
      const off = Math.sinh(x) - x - m;
      const next = Math.max(1e-9, x - off / Math.max(1e-12, Math.cosh(x) - 1));
      if (Math.abs(next - x) < 1e-13 * x) break;
      x = next;
    }
    const r = a * (Math.cosh(x) - 1);
    return { h: Math.max(0, r - R), u: Math.sqrt(2 * (e + mu / r)) };
  };
  return { v, bound: false, top: Infinity, topTime: Infinity, backTime: Infinity, left: Math.sqrt(2 * e), at };
}
export const TRUE_SPEED = () => escapeSpeed(EARTH);

const whole = (x: number) => Number(x.toPrecision(3)).toLocaleString("en");
export const span = (seconds: number) => {
  if (seconds < 90) return `${Math.round(seconds)} seconds`;
  if (seconds < 5400) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 129600) return `${Number((seconds / 3600).toFixed(1))} hours`;
  return `${Number((seconds / 86400).toFixed(1))} days`;
};
/** The speed that is left at a height, in km/s, and the pull of the Earth there, in m/s². Both without disclosing the answer. */
export const speedAt = (v: number, km: number) => Math.sqrt(Math.max(0, v * v - 2 * EARTH.mu * (1 / EARTH.radius - 1 / (EARTH.radius + km))));
export const pullAt = (km: number) => (EARTH.mu / (EARTH.radius + km) ** 2) * 1000;
/** Some moments of the way up: the ground, two heights between, and the highest point or a place far away. */
export function moments(v: number): { h: number; u: number; g: number }[] {
  const { bound, top } = climbOf(v);
  const heights = bound ? [0, top / 4, top / 2, top] : [0, 1000, 10000, 100000];
  return heights.map((h) => ({ h, u: bound && h === top ? 0 : speedAt(v, h), g: pullAt(h) }));
}
/** Why it came back, or why it did not. */
export function why(v: number): string {
  const c = climbOf(v);
  if (v <= 0) return "Without a push, gravity holds it on the ground.";
  if (!c.bound) return "Gravity slows it all the way, but gravity also gets weaker with the height. This launch was fast enough: some speed is always left.";
  return `Gravity slowed it all the way up, until no speed was left. At ${whole(c.top)} km gravity still pulls with ${pullAt(c.top).toPrecision(2)} m/s², so the spacecraft falls back.`;
}
const MOON = 384400 - EARTH.radius;
/** What a launch did, in one or two plain sentences. */
export function story(v: number): string {
  const c = climbOf(v);
  const speed = v.toFixed(1);
  if (v <= 0) return "At 0 km/s nothing happens. It stays on the ground.";
  if (!c.bound) return `${speed} km/s escapes. It gets slower and slower, but never stops: far away it still flies at ${c.left.toFixed(1)} km/s.`;
  const far = c.top > MOON ? ", further than the Moon," : "";
  return `${speed} km/s falls back. It climbs ${whole(c.top)} km${far} and stops after ${span(c.topTime)}. Then gravity brings it back.`;
}
/** What the student now knows. */
export function lesson(hunt: Hunt): string {
  const last = hunt.shots[hunt.shots.length - 1];
  if (!last) return "";
  const [low, high] = last.after;
  if (widthOf(last.before) === widthOf(last.after))
    return last.escaped ? `That told you nothing new: ${high.toFixed(1)} km/s already escaped, so anything faster does too.` : `That told you nothing new: ${low.toFixed(1)} km/s already fell back, so anything slower does too.`;
  return last.escaped ? `So everything faster escapes too. The answer is between ${low.toFixed(1)} and ${high.toFixed(1)}.` : `So everything slower falls back too. The answer is between ${low.toFixed(1)} and ${high.toFixed(1)}.`;
}
