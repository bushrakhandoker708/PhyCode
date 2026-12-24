import { energyPair, speedsOf, type Pair, type Sample } from "../labs/universe.ts";
import { runMission } from "../mission/run.ts";
import { placeOf } from "../problems/pointer.ts";

/** What the debugger shows of a program: the whole text, and the place that gave the number. */
export interface Code {
  text: string;
  /** The line to mark, from 1. */
  line?: number;
  /** The expression in that line that computes the answer. Without it, the line is only the last one that ran. */
  from?: number;
  to?: number;
  /** What it gave, such as "1.75 s". */
  gave: string;
}
interface Traced {
  result?: unknown;
  states?: { line: number }[];
  cut?: boolean;
}
/** Nothing when the trace is incomplete, or when the traced run gives another number than the run it shall explain. */
export function lineOf(run: Traced | undefined, gave: number): number | undefined {
  if (!run?.states?.length || run.cut || run.result !== gave) return undefined;
  return run.states[run.states.length - 1].line;
}
export function codeOf(id: string, text: string, run: Traced | undefined, number: number, gave: string): Code {
  const line = lineOf(run, number);
  const place = line ? placeOf(id, text, { series: null } as Parameters<typeof placeOf>[2]) : null;
  if (!place || place.line !== line) return { text, line, gave };
  // "return wait" only passes the number on. The line that computes it is the last one before it that sets the name.
  const name = place.text.slice(place.from, place.to).trim();
  const lines = text.replace(/\r/g, "").split("\n");
  for (let i = line! - 2; /^\w+$/.test(name) && i >= 0; i--) {
    const set = new RegExp(`^(\\s*${name}\\s*=\\s*)([^=#][^#]*?)\\s*(#.*)?$`).exec(lines[i]);
    if (set) return { text, line: i + 1, from: set[1].length, to: set[1].length + set[2].length, gave };
  }
  return { text, line, from: place.from, to: place.to, gave };
}
/** Runs the program once more for this input, line by line. */
export async function askLine(id: string, text: string, fn: string, args: number[], number: number, gave: string): Promise<Code> {
  const { results } = await runMission<{ results?: Traced[] }>(text, fn, [{ args, trace: true }]);
  return codeOf(id, text, results?.[0], number, gave);
}
/** The energy function is asked for every speed on the way down to a stand. What it answers is the law of its own world. */
export async function askLaw(text: string, fn: string, car: { m: number; v: number }): Promise<{ pair: Pair | string; samples: Sample[]; code: Code }> {
  const speeds = speedsOf(car.v);
  const { results } = await runMission<{ results?: Traced[] }>(text, fn, speeds.map((v, i) => ({ args: [car.m, v], trace: i === 0 })));
  const samples = speeds.map((v, i) => ({ v, joules: typeof results?.[i]?.result === "number" ? (results[i].result as number) : NaN }));
  const first = samples[0].joules;
  return { pair: energyPair(car, samples), samples, code: codeOf("kinetic-energy", text, results?.[0], first, `${Number((first / 1000).toFixed(1)).toLocaleString("en")} kJ`) };
}
