import type { Problem, TestCase } from "../../../src/problems/catalog.ts";
import type { Meta } from "../../../src/problems/detective.ts";

/** Three problems that PhyCode does not have. They exist only to test the diagnosis on physics it was not made for. */
const make = (id: string, fn: string, statement: string[], cases: number[][], right: (...a: number[]) => number) =>
  ({ id, title: id, statement, fn, examples: [{ args: cases[0], object: undefined, note: "" }], tests: cases.slice(1).map((args) => ({ args })), expected: ({ args }: TestCase) => right(...(args as number[])) }) as unknown as Problem;
export const EXTRA: Record<string, { problem: Problem; meta: Meta; equation: string }> = {
  pendulum: {
    problem: make("pendulum", "swing_time", ["A pendulum of length L metres swings with the period T = 2·π·√(L/g) seconds, for small swings.", "Return the period in seconds. g is given in m/s², because the pendulum may hang on another planet."], [[1, 9.81], [2, 9.81], [0.25, 9.81], [4, 1.62], [1, 1.62], [3, 3.71], [0.5, 24.79], [10, 9.81]], (L, g) => 2 * Math.PI * Math.sqrt(L / g)),
    meta: { inputs: [{ name: "length", unit: "m", from: 1 }, { name: "gravity", unit: "m/s²", from: 4 }], output: { name: "period", unit: "s" } },
    equation: "2 * pi * sqrt(L / g)",
  },
  "wire-heat": {
    problem: make("wire-heat", "heat", ["A current of I amperes through a wire of R ohms for t seconds gives the heat I²·R·t, in joules.", "Return the heat in joules."], [[2, 10, 60], [1, 5, 10], [0.5, 100, 30], [3, 2, 5], [10, 0.1, 120], [0, 50, 60], [4, 25, 1]], (I, R, t) => I * I * R * t),
    meta: { inputs: [{ name: "current", unit: "A", from: 2 }, { name: "resistance", unit: "Ω", from: 10 }, { name: "time", unit: "s", from: 30 }], output: { name: "heat", unit: "J" } },
    equation: "I ** 2 * R * t",
  },
  "total-stop": {
    problem: make("total-stop", "total_stop", ["A driver sees a deer. The car keeps its speed v (m/s) for r seconds, the reaction time. Then it brakes with a m/s² until it stands still.", "Return the whole distance in metres, from seeing the deer to standing still."], [[20, 1, 5], [10, 0.5, 4], [30, 1, 8], [15, 2, 3], [25, 0.7, 6], [0, 1, 5], [12, 0, 6]], (v, r, a) => v * r + (v * v) / (2 * a)),
    meta: { inputs: [{ name: "speed", unit: "m/s", from: 10 }, { name: "reaction time", unit: "s", from: 1 }, { name: "braking", unit: "m/s²", from: 4 }], output: { name: "stopping distance", unit: "m" } },
    equation: "v * r + v ** 2 / (2 * a)",
  },
};
