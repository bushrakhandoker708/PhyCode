import type { Run } from "./physics.ts";

/**
 * A car meets a plate that pushes back with one steady force, whatever the car does. So the pushed distance measures the energy:
 * every metre takes 50,000 J. The plate and the force are an idea, not a crash.
 */
export const PUSH = 50000;
/** Seconds of free rolling before the touch. Both cars touch at the same moment. */
export const ROLL = 2;
/** Joules of a mass in kilograms at a speed in m/s. */
export const energy = (m: number, v: number) => 0.5 * m * v * v;
export interface PushRun extends Run {
  /** Metres until the car stands. */
  far: number;
  /** Seconds the push takes. */
  takes: number;
}
export function pushRun({ m, v }: { m: number; v: number }, until = 0): PushRun {
  const slow = PUSH / m;
  const speed = Math.abs(v);
  const takes = speed / slow;
  const far = energy(m, speed) / PUSH;
  return {
    id: "car-and-truck",
    values: { m, v },
    length: Math.max(until, ROLL + takes),
    result: energy(m, v),
    far,
    takes,
    at: (time) => {
      const s = Math.min(takes, time - ROLL);
      if (s <= 0) return { t: time, x: speed * s, y: 0, vx: speed, vy: 0, a: 0, crushed: 0 };
      const x = s >= takes ? far : speed * s - (slow * s * s) / 2;
      return { t: time, x, y: 0, vx: Math.max(0, speed - slow * s), vy: 0, a: s < takes ? -slow : 0, crushed: x };
    },
    marks: [{ name: "Touch", t: ROLL }],
    short: { from: ROLL - 0.02, rate: 0.125 },
  };
}
