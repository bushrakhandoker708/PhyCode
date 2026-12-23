import type { Env } from "../learn/expr.ts";

/**
 * How a test of a coding problem looks in a laboratory world. Nothing is judged here: the problem's own checker did that.
 * Test numbers can be far too large for the rig, so a case may be shown as a scale model, and the note says so.
 */
export interface Staged {
  /** The world, by the name of its equation. */
  id: string;
  values: Env;
  /** Where the right answer and the student's answer stand in the world. Null when there is no number to show. */
  goal: number | null;
  guess: number | null;
  names: { goal: string; guess: string };
  /** The run starts here, when its beginning would be off the set. */
  from: number;
  note: string[];
}
type Numbers = Record<string, number>;

const n = (x: number) => (Number.isInteger(x) ? x : Number(x.toPrecision(5))).toLocaleString("en-US");
const number = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

/** The scale of the crash rig ends at 10,000 J, its cart carries up to 50 kg, and its rail is 34 m long. */
const RIG = { joule: 9000, kg: 50, rail: 30, runUp: 1.6 };

const STAGES: Record<string, (inputs: Numbers, answer: unknown, expected: number) => Staged | null> = {
  "kinetic-energy": ({ m, v }, answer, expected) => {
    if (!number(m) || !number(v) || m <= 0) return null;
    // Energy grows in step with mass, so a lighter cart at the true speed is an exact model.
    let part = 0.01;
    while (part < 1e9 && (m / part > RIG.kg || expected / part > RIG.joule)) part = Number((part * 10).toPrecision(1));
    const speed = Math.abs(v);
    const note: string[] = [];
    if (part !== 1) note.push(`A model with ${n(m / part)} kg instead of ${n(m)} kg. Each joule on its scale stands for ${n(part)} J.`);
    if (v < 0) note.push("The cart always rolls forwards here. The energy is the same in both directions.");
    if (v === 0) note.push("At 0 m/s the cart stands still and brings no energy.");
    if (number(answer) && (answer < 0 || answer / part > RIG.joule * 1.15)) note.push("Your answer is off the scale, so its mark stands at the end.");
    return {
      id: "kinetic-energy",
      values: { m: m / part, v: speed },
      goal: expected / part,
      guess: number(answer) ? Math.min(RIG.joule * 1.15, Math.max(-100, answer / part)) : null,
      names: { goal: `Right answer ${n(expected)} J`, guess: number(answer) ? `Your code ${n(answer)} J` : "" },
      from: speed > 0 ? Math.max(0, RIG.runUp - RIG.rail / speed) : 0,
      note,
    };
  },
};

export const canStage = (world: string | undefined) => Boolean(world && world in STAGES);
export const stageCase = (world: string, inputs: Numbers, answer: unknown, expected: number) => (number(expected) ? STAGES[world]?.(inputs, answer, expected) ?? null : null);
