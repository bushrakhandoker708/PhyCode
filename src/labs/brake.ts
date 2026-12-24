import { crushOf } from "./crash.ts";
import type { Run } from "./physics.ts";

/**
 * The last safe moment to brake. The car drives at v for `wait` seconds, then for the reaction time, then slows at a steady a.
 * These are the assumptions of the coding problem itself, so the picture and the checker cannot disagree.
 * What the car does after it touches the barrier is only drawn: the problem says nothing about it.
 */
export const REACTION = 0.7;
/** The drawn part after a touch, in seconds. */
export const AFTER = 1.4;

export interface BrakeRun extends Run {
  /** Seconds until the driver decides, and until the brakes work. */
  wait: number;
  bite: number;
  /** Seconds between the two. */
  reaction: number;
  /** The barrier, metres from the start. */
  barrier: number;
  /** When the nose touches the barrier, and how fast it is then. Null when the car stops in time. */
  touch: { t: number; v: number } | null;
  /** Where the car would stop on an empty road, and how far that is past the barrier. Negative: room left. */
  stop: number;
  over: number;
}

/** `until` lets the time run on, so that a second car can still finish its stop. */
export const brakeRun = ({ v, D, a, wait, reaction = REACTION }: { v: number; D: number; a: number; wait: number; reaction?: number }, until = 0): BrakeRun => {
  const bite = wait + reaction;
  const start = v * bite;
  const stop = start + (v * v) / (2 * a);
  const over = stop - D;
  // A stop exactly at the barrier is safe. Rounding must not turn it into a crash.
  const hits = over > 1e-6 * Math.max(1, D);
  const free = (t: number) => {
    const s = Math.max(0, t - bite);
    const braking = Math.min(s, v / a);
    return { x: v * Math.min(t, bite) + v * braking - (a * braking * braking) / 2, vx: Math.max(0, v - a * s) };
  };
  let touch: BrakeRun["touch"] = null;
  if (hits) {
    if (start >= D) touch = { t: D / v, v };
    else {
      const left = Math.sqrt(Math.max(0, v * v - 2 * a * (D - start)));
      touch = { t: bite + (v - left) / a, v: left };
    }
  }
  const end = touch ? touch.t : bite + v / a;
  return {
    id: "latest-brake",
    values: { v, D, a, wait },
    length: Math.max(until, touch ? touch.t + AFTER : end),
    result: Math.min(stop, D),
    wait,
    bite,
    reaction,
    barrier: D,
    touch,
    stop,
    over,
    at: (time) => {
      const t = Math.min(Math.max(0, time), end);
      const f = free(t);
      const past = touch ? Math.max(0, time - touch.t) : 0;
      return { t: Math.max(0, time), x: touch && time >= touch.t ? D : f.x, y: 0, vx: touch && time > touch.t ? 0 : f.vx, vy: 0, a: t > bite && f.vx > 0 && !(touch && time > touch.t) ? -a : 0, past };
    },
    marks: [{ name: "Decides to brake", t: wait }, { name: "Brakes start", t: bite }, ...(touch ? [{ name: "Touches the barrier", t: touch.t }] : [{ name: "Stops", t: end }])].filter((m) => m.t <= end + 1e-9),
    // At its true speed. Slowly, until the car has left the wall, only when somebody asks for it.
    short: touch ? { from: touch.t, rate: 0.06, to: touch.t + slowPart(touch.v), ask: true } : undefined,
  };
};
const slowPart = (v: number) => (v > 0 ? crushOf(v).stop + 0.16 : 0.1);
