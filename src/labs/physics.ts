import { equationById, valueOf } from "../learn/equations.ts";
import type { Env } from "../learn/expr.ts";

/**
 * The one physics state behind every laboratory world. The 3D scene, the 2D drawing, the graph, the readout, Phi's context and the
 * student's program all read `runOf(...)`, so they cannot disagree. Everything is a closed formula of time: nothing is integrated
 * step by step, so a replay, a jump in time and a repeated launch always give the same numbers.
 */
export interface Frame {
  /** Seconds since the start of the run. */
  t: number;
  /** Metres along the track, and above the start. */
  x: number;
  y: number;
  /** Velocity along each, m/s. */
  vx: number;
  vy: number;
  /** Other measured things, by name. */
  [name: string]: number;
}
export interface Run {
  id: string;
  values: Env;
  /** Seconds from the start to the end of what the model describes. */
  length: number;
  /** The number the equation gives. Always the equation itself, never read back from the motion. */
  result: number;
  at: (t: number) => Frame;
  /** Moments worth stopping at. */
  marks: { name: string; t: number }[];
  /** A part that is too quick to see is played slower from this moment on. The page says how much. */
  short?: { from: number; rate: number };
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));

/** The absorber of the crash rig pushes back with this steady force while it folds, as aluminium honeycomb nearly does. A setting of our model. */
export const CRUSH_FORCE = 5000;
/** Seconds the cart rolls freely before it reaches the absorber. */
export const RUN_UP = 1.6;

/** The winch pulls for this long, or until the platform has come this far. */
export const PULL_TIME = 2;
export const PULL_ROOM = 14;

type Maker = (v: Env, result: number) => Omit<Run, "id" | "values" | "result">;

const line: Maker = ({ u, a, t: end }) => {
  const x = (t: number) => u * t + (a * t * t) / 2;
  const stop = a !== 0 && -u / a > 0 && -u / a < end ? -u / a : null;
  return {
    length: end,
    at: (time) => {
      const t = clamp(time, 0, end);
      // Distance keeps counting after the car turns round. Displacement does not.
      const travelled = stop !== null && t > stop ? Math.abs(x(stop)) + Math.abs(x(t) - x(stop)) : Math.abs(x(t));
      return { t, x: x(t), y: 0, vx: u + a * t, vy: 0, travelled };
    },
    marks: stop === null ? [] : [{ name: "Turns round", t: stop }],
  };
};

const MAKERS: Record<string, Maker> = {
  velocity: line,
  displacement: line,
  projectile: ({ v, angle, g }) => {
    const [vx, up] = [v * Math.cos(rad(angle)), v * Math.sin(rad(angle))];
    const length = (2 * up) / g;
    return {
      length,
      at: (time) => {
        const t = clamp(time, 0, length);
        const vy = up - g * t;
        return { t, x: vx * t, y: Math.max(0, up * t - (g * t * t) / 2), vx, vy, speed: Math.hypot(vx, vy) };
      },
      marks: [{ name: "Highest point", t: up / g }],
    };
  },
  "second-law": ({ F }, a) => {
    const length = a > 0 ? Math.min(PULL_TIME, Math.sqrt((2 * PULL_ROOM) / a)) : PULL_TIME;
    return {
      length,
      at: (time) => {
        const t = clamp(time, 0, length);
        return { t, x: (a * t * t) / 2, y: 0, vx: a * t, vy: 0, force: F };
      },
      marks: [],
    };
  },
  "kinetic-energy": ({ m, v }, energy) => {
    // Free rolling, then a steady push back until all the energy is gone: E = F d.
    const slow = CRUSH_FORCE / m;
    const stopping = v / slow;
    const hit = v > 0 ? RUN_UP : Infinity;
    return {
      length: v > 0 ? RUN_UP + stopping : RUN_UP,
      at: (time) => {
        const t = clamp(time, 0, v > 0 ? RUN_UP + stopping : RUN_UP);
        const s = Math.max(0, t - hit);
        const crushed = v * s - (slow * s * s) / 2;
        const now = Math.max(0, v - slow * s);
        const left = s > 0 ? Math.max(0, energy - CRUSH_FORCE * crushed) : energy;
        return { t, x: s > 0 ? crushed : v * (t - RUN_UP), y: 0, vx: now, vy: 0, crushed, energy: left, given: energy - left };
      },
      // The last ten centimetres and the crash take 2.6 seconds on the screen.
      short: v > 0 ? { from: Math.max(0, RUN_UP - 0.1 / v), rate: Math.min(1, (Math.min(RUN_UP, 0.1 / v) + stopping) / 2.6) } : undefined,
      marks: v > 0 ? [{ name: "Touches the absorber", t: RUN_UP }] : [],
    };
  },
};

export const hasRun = (id: string) => id in MAKERS;

export function runOf(id: string, values: Env): Run {
  const equation = equationById(id);
  if (!equation || !MAKERS[id]) throw new Error(`No world for ${id}`);
  const result = valueOf(equation, values);
  return { id, values, result, ...MAKERS[id](values, result) };
}
