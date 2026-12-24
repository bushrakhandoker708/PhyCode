import { brakeRun, REACTION } from "./brake.ts";
import { runOf, type Run } from "./physics.ts";

/**
 * How a test of a coding problem looks in a laboratory world. Nothing is judged here: the problem's own checker did that.
 * Test numbers can be far too large for the rig, so a case may be shown as a scale model, and the note says so.
 */
export interface Staged {
  /** The world, by the name of its equation. */
  id: string;
  /** What the student's answer does. */
  run: Run;
  /** What the right answer does, where that is another run. */
  other: Run | null;
  /** Where the right answer and the student's answer stand in the world. Null when there is no number to show. */
  goal: number | null;
  guess: number | null;
  names?: { goal: string; guess: string };
  /** The run starts here, when its beginning would be off the set. */
  from: number;
  /** What happens, in one or two plain sentences. */
  tell: string;
  note: string[];
  /** What is calculated and what is only drawn. */
  drawn: string;
  /** The equations behind the run, with the numbers of this test. */
  sums: string[];
  /** The student's answer beside the right one, for a run that went wrong. All of it is calculated. */
  table?: { title: string; why: string; rows: { name: string; yours: string; right: string }[] };
  /**
   * Other values to try with the eyes only. It is never an answer: nothing is checked, sent or remembered.
   * `make` gives the run for a value, and `outcome` says how it ends.
   */
  explore?: { ask: string; name: string; min: number; max: number; step: number; start: number; make: (value: number) => Staged; outcome: (value: number) => string };
  /** The numbers of a moment. */
  read: (run: Run, t: number) => [string, string][];
}
/** An answer that has no true picture. `right` is the run of the right answer, if that can be shown. */
export interface Unstaged {
  cannot: string;
  right: Staged | null;
}
type Numbers = Record<string, number>;

const n = (x: number) => (Number.isInteger(x) ? x : Number(x.toPrecision(5))).toLocaleString("en-US").replace("-", "\u2212");
const one = (x: number) => (Math.abs(x) < 0.1 && x !== 0 ? Number(x.toPrecision(1)) : Number(x.toFixed(1))).toLocaleString("en-US");
const kmh = (v: number) => `${one(v * 3.6)} km/h`;
const number = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const plain = (x: unknown) => (x === null || x === undefined ? "None" : typeof x === "string" ? `the text \u201c${x.slice(0, 40)}\u201d` : typeof x === "boolean" ? (x ? "True" : "False") : Array.isArray(x) ? "a list" : typeof x === "number" ? "a value that is not a finite number" : "something that is not a number");

/** The scale of the crash rig ends at 10,000 J, its cart carries up to 50 kg, and its rail is 34 m long. */
const RIG = { joule: 9000, kg: 50, rail: 30, runUp: 1.6 };
/** The painted road of the test track ends here, metres from the start. */
const ROAD = 400;

const STAGES: Record<string, (inputs: Numbers, answer: unknown, expected: number) => Staged | Unstaged | null> = {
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
      run: runOf("kinetic-energy", { m: m / part, v: speed }),
      other: null,
      goal: expected / part,
      guess: number(answer) && answer !== expected ? Math.min(RIG.joule * 1.15, Math.max(-100, answer / part)) : null,
      names: { goal: `Right answer ${n(expected)} J`, guess: number(answer) && answer !== expected ? `Your code ${n(answer)} J` : "" },
      from: speed > 0 ? Math.max(0, RIG.runUp - RIG.rail / speed) : 0,
      tell: answer === expected ? `The cart brings ${n(expected)} J.` : number(answer) ? `The cart brings ${n(expected)} J. Your code says ${n(answer)} J.` : `The cart brings ${n(expected)} J. Your code returned ${plain(answer)}, so it has no mark on the scale.`,
      note,
      drawn: "Speed, energy and crushed depth are calculated. Dust, bits and jumping weights are only drawn.",
      sums: [`E = ½ × ${n(m)} × ${v < 0 ? `(${n(v)})` : n(v)}² = ${n(expected)} J`],
      read: (run, t) => {
        const f = run.at(t);
        return [["Speed", `${one(f.vx)} m/s`], ["Energy given", `${n(Number((f.given * part).toPrecision(4)))} J`], ["Crushed", `${one(f.crushed * 100)} cm`]];
      },
    };
  },
  "latest-brake": ({ v, D, a }, answer, expected) => {
    if (![v, D, a].every((x) => number(x) && x > 0)) return null;
    if (D > ROAD) return { cannot: `The barrier is ${n(D)} m away, and the road here is ${ROAD} m long. So this test has no picture.`, right: null };
    const late = expected < 0;
    const best = brakeRun({ v, D, a, wait: late ? 0 : expected });
    const ask = (x: number) => `${n(Number(x.toFixed(2)))} s`;
    const metres = (x: number) => `${one(x)} m`;
    const drive = (wait: number, mine: boolean): Staged => {
      // The time runs on until the right answer has stopped too.
      const run = brakeRun({ v, D, a, wait }, mine ? best.length : 0);
      const said = `Your code waits ${n(wait)} s.`;
      const none = v * run.bite >= D;
      let tell: string;
      if (!mine) tell = late ? `The right answer is \u22121. Even braking at once, the car hits the barrier at ${one(run.touch!.v)} m/s.` : `The right answer is ${n(expected)} s, the last safe moment. The car stops just before the barrier.`;
      else if (run.touch) tell = `${said} The car hits the barrier at ${one(run.touch.v)} m/s (${kmh(run.touch.v)})${none ? ", before the brakes even start" : ""}.${late ? " The right answer is \u22121: even braking at once is too late." : ""}`;
      else tell = `${said} The car stops ${one(-run.over)} m before the barrier. That is safe, but the driver could still wait until ${n(expected)} s.`;
      return {
        id: "latest-brake",
        run,
        other: mine ? best : null,
        goal: null,
        guess: null,
        from: 0,
        tell,
        note: [],
        table: mine && run.touch ? {
          title: "Collision",
          why: late ? "No decision was early enough here. The right answer says so with \u22121." : `Your code decided ${ask(wait - expected)} too late. On an empty road the car would stop ${metres(run.over)} past the barrier.`,
          rows: [
            { name: "Decides after", yours: ask(wait), right: late ? "\u22121" : ask(expected) },
            { name: "Brakes start at", yours: none ? "never" : metres(v * run.bite), right: late ? "too late" : metres(v * best.bite) },
            { name: "Would stop at", yours: metres(run.stop), right: metres(best.stop) },
            { name: "Hits the barrier at", yours: kmh(run.touch.v), right: best.touch ? kmh(best.touch.v) : "no hit" },
          ],
        } : undefined,
        drawn: "Up to the touch, every place and speed is calculated from your answer. What happens to the car after it is only drawn. It follows films and reports of real wall tests at 56 km/h by the US road safety agency, NHTSA.",
        sums: [
          `Before the brakes: ${n(v)} × (${n(wait)} + ${REACTION}) = ${n(v * run.bite)} m`,
          `Braking: ${n(v)}² / (2 × ${n(a)}) = ${n((v * v) / (2 * a))} m`,
          `Together ${n(run.stop)} m. The barrier is at ${n(D)} m.`,
        ],
        read: (r, t) => {
          const f = r.at(t);
          return [["Speed", `${one(f.vx)} m/s, ${kmh(f.vx)}`], ["Acceleration", `${n(f.a)} m/s²`], ["Driven", metres(f.x)], ["To the barrier", metres(Math.max(0, D - f.x))], ["Needs to stop", metres((f.vx * f.vx) / (2 * a))]];
        },
      };
    };
    const right = drive(best.wait, false);
    // A right answer is told as such, also when no code has run yet.
    if (number(answer) && Math.abs(answer - expected) < 0.001) return right;
    if (!number(answer)) return { cannot: `Your code returned ${plain(answer)}. That is not a time in seconds, so there is no drive to show.`, right };
    if (answer === -1) return { cannot: `Your code returned \u22121, which means \u201calready too late\u201d. That is not so here: a driver who decides at ${n(expected)} s still stops in time.`, right };
    if (answer < 0) return { cannot: `Your code returned ${n(answer)} s. Nobody can decide in the past, so there is no drive to show. Only \u22121 has a meaning: already too late.`, right };
    const outcome = (wait: number) => {
      const r = brakeRun({ v, D, a, wait });
      if (r.touch) return `Hits the barrier at ${kmh(r.touch.v)}.`;
      return -r.over < 0.05 ? "Stops right at the barrier." : `Stops ${metres(-r.over)} before the barrier.`;
    };
    const mine = drive(answer, true);
    return {
      ...mine,
      explore: {
        ask: mine.table ? "What if I had reacted earlier?" : "What if I had decided at another time?",
        name: "Decides after",
        min: 0,
        max: Math.ceil(Math.min(Math.max(answer, expected) + (mine.table ? 0 : 0.5), 30) * 20) / 20,
        step: 0.05,
        start: Math.min(answer, 30),
        outcome,
        make: (wait) => ({ ...drive(wait, true), tell: `Trying ${ask(wait)}. ${outcome(wait)}`, table: undefined, names: { goal: "Right answer", guess: `Trying ${ask(wait)}` } }),
      },
    };
  },
};

export const canStage = (world: string | undefined) => Boolean(world && world in STAGES);
export const stageCase = (world: string, inputs: Numbers, answer: unknown, expected: number) => (number(expected) ? STAGES[world]?.(inputs, answer, expected) ?? null : null);
