import type { Env } from "../learn/expr.ts";
import type { Short } from "./clock.ts";
import { CRUSH_FORCE, RUN_UP, runOf, type Run } from "./physics.ts";
import type { LabRecord } from "./session.ts";
import { dialsOf } from "./tasks.ts";

/** Two runs of the crash laboratory, side by side. Every number comes from the two runs. */
const ID = "kinetic-energy";
const n = (x: number) => Number(x.toPrecision(3)).toLocaleString("en", { maximumFractionDigits: 3 });
/** "twice the", "half the", "4 times the". */
const part = (x: number) => (same(x, 2) ? "twice" : same(x, 0.5) ? "half" : same(x, 0.25) ? "a quarter of" : `${n(x)} times`);
const sign = (x: number) => (same(x, 0.5) ? "½" : same(x, 0.25) ? "¼" : n(x));
const up = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const same = (a: number, b: number) => Math.abs(a / b - 1) < 0.01;

/** Another cart with exactly the same energy: four times the mass at half the speed, or the other way round. Null when neither fits the sliders. */
export function twin({ m, v }: Env): { m: number; v: number } | null {
  const fits = (id: string, x: number) => {
    const d = dialsOf(ID).find((one) => one.id === id)!;
    return x >= d.min - 1e-9 && x <= d.max + 1e-9;
  };
  return [{ m: m * 4, v: v / 2 }, { m: m / 4, v: v * 2 }].find((c) => fits("m", c.m) && fits("v", c.v)) ?? null;
}
export const nameOf = ({ m, v }: Env) => `${n(m)} kg at ${n(v)} m/s`;

/** The different carts that were tried, the last one first, and at the end the one with the same energy as the last. */
export function carts(record: LabRecord): Env[] {
  const list: Env[] = [];
  const add = (c: Env | null) => c && c.v > 0 && !list.some((o) => nameOf(o) === nameOf(c)) && list.push({ m: c.m, v: c.v });
  [...record.tries].reverse().forEach((t) => add(t.values));
  const kept = list.splice(0, 6);
  list.push(...kept);
  if (kept[0]) add(twin(kept[0]));
  return list;
}

/** Both carts touch the absorber at the same moment, so one clock can drive both. The hit is slowed by the same amount for both. */
export function together(a: Run, b: Run): { length: number; short: Short } {
  const from = Math.max(0, RUN_UP - 0.1 / Math.min(a.values.v, b.values.v));
  const length = Math.max(a.length, b.length);
  return { length, short: { from, rate: Math.min(1, (length - from) / 3), again: 0.8 } };
}

export interface Row {
  name: string;
  a: string;
  b: string;
}
const momentum = ({ m, v }: Env) => m * v;
const stopping = (run: Run) => (run.length - RUN_UP) * 1000;
export const rowsOf = (a: Run, b: Run): Row[] =>
  ([
    ["Mass", (r) => `${n(r.values.m)} kg`],
    ["Speed", (r) => `${n(r.values.v)} m/s`],
    ["Energy", (r) => `${n(r.result)} J`],
    ["Crushed", (r) => `${n((r.result / CRUSH_FORCE) * 100)} cm`],
    ["Time to stop", (r) => `${n(stopping(r))} ms`],
  ] as [string, (r: Run) => string][]).map(([name, say]) => ({ name, a: say(a), b: say(b) }));
export const momentumRow = (a: Run, b: Run): Row => ({ name: "Momentum", a: `${n(momentum(a.values))} kg m/s`, b: `${n(momentum(b.values))} kg m/s` });

/** What changed from the first cart to the second, and what that did to the energy. */
export function change(a: Run, b: Run): string {
  const [m, v, e] = [b.values.m / a.values.m, b.values.v / a.values.v, b.result / a.result];
  if (same(e, 1)) return `${up(part(m))} the mass, ${part(v)} the speed: ${sign(m)} × ${sign(v)} × ${sign(v)} = 1. The energy is the same, and so is the depth.`;
  if (same(m, 1)) return `Same mass, ${part(v)} the speed: ${sign(v)} × ${sign(v)} = ${sign(e)}, so ${part(e)} the energy.`;
  if (same(v, 1)) return `Same speed, ${part(m)} the mass: ${part(e)} the energy.`;
  return `${up(part(m))} the mass, ${part(v)} the speed: ${sign(m)} × ${sign(v)} × ${sign(v)} = ${sign(e)}, so ${part(e)} the energy.`;
}
export const askOf = (a: Run, b: Run) => (same(a.result, b.result) ? "Both carts have the same kinetic energy. Do they also have the same momentum?" : "Do these two carts have the same momentum?");
export const sameMomentum = (a: Run, b: Run) => same(momentum(a.values), momentum(b.values));
/** The momentum is read from the time: the absorber pushes both with the same force. */
export function answer(a: Run, b: Run): string {
  if (sameMomentum(a, b)) return "Momentum is mass times speed. The absorber pushes both equally hard, and both need the same time to stop.";
  const k = momentum(b.values) / momentum(a.values);
  return `Momentum is mass times speed. The absorber pushes both equally hard, but the ${k > 1 ? "second" : "first"} cart needs ${part(k > 1 ? k : 1 / k)} as long to stop, because it has ${part(k > 1 ? k : 1 / k)} the momentum.`;
}
export const pairOf = (a: Env, b: Env): [Run, Run] => [runOf(ID, a), runOf(ID, b)];
