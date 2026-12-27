import { correct, near, type Problem, type TestCase, type Value } from "./catalog.ts";
import { probes, sizeOf } from "./breaker.ts";
import { CATEGORIES, FAMILIES, sets, slipOf, type Category, type Slip } from "./misconceptions.ts";

/**
 * The Misconception Detective: from a wrong function to a small experiment that shows what the function believes.
 * 1. The function is run on the breaker's cases and on short series in which only one input grows.
 * 2. The checked reference decides what is right. Nothing else does.
 * 3. A known wrong idea is named only when it gives the student's own numbers at every point. Otherwise the shape of the numbers is
 *    described, and the cause stays open.
 */
export interface Row {
  args: number[];
  got: number | null;
  want: number;
}
export interface Series {
  /** The input that grows, by its place. */
  arg: number;
  rows: Row[];
}
export interface Finding {
  /** The smallest case that fails, for the replay. */
  test: TestCase;
  got: Value | null;
  error?: string;
  want: Value;
  /** What the student's own numbers say, in one sentence. */
  belief: string;
  series: Series | null;
  /** Phi's question. */
  ask: string;
  category: Category | null;
  /** The wrong ideas that give exactly these numbers. Empty: not known. */
  slips: Slip[];
  /** proved: a known wrong idea gives every number. shape: only the form of the error is measured. open: neither. */
  sure: "proved" | "shape" | "open";
  /** How many cases were compared. */
  tried: number;
}
export interface Meta {
  /** Name, unit, and the value the series starts from. */
  inputs: { name: string; unit: string; from: number; times?: number[] }[];
  output: { name: string; unit: string };
}
export const META: Record<string, Meta> = {
  "kinetic-energy": { inputs: [{ name: "speed", unit: "m/s", from: 10 }, { name: "mass", unit: "kg", from: 1000 }].reverse(), output: { name: "energy", unit: "J" } },
  "braking-distance": { inputs: [{ name: "speed", unit: "m/s", from: 10 }, { name: "grip", unit: "", from: 0.4 }], output: { name: "braking distance", unit: "m" } },
  "fall-time": { inputs: [{ name: "height", unit: "m", from: 20, times: [1, 2, 4] }], output: { name: "fall time", unit: "s" } },
  "latest-brake": { inputs: [{ name: "speed", unit: "m/s", from: 10 }, { name: "distance to the barrier", unit: "m", from: 100 }, { name: "braking", unit: "m/s²", from: 4 }], output: { name: "waiting time", unit: "s" } },
  "clear-the-wall": { inputs: [{ name: "distance to the wall", unit: "m", from: 20 }, { name: "height of the wall", unit: "m", from: 3 }, { name: "angle", unit: "°", from: 25 }], output: { name: "kick speed", unit: "m/s" } },
  "sprint-energy": { inputs: [{ name: "mass", unit: "kg", from: 40 }, { name: "time", unit: "s", from: 10 }], output: { name: "energy", unit: "J" } },
  "safe-speed": { inputs: [{ name: "distance", unit: "m", from: 40 }, { name: "braking", unit: "m/s²", from: 4 }], output: { name: "safe speed", unit: "m/s" } },
  "wet-road": { inputs: [{ name: "speed", unit: "m/s", from: 10 }, { name: "distance to the barrier", unit: "m", from: 200 }, { name: "braking", unit: "m/s²", from: 4 }, { name: "grip", unit: "", from: 0.3 }], output: { name: "waiting time", unit: "s" } },
};
export const canDetect = (p: Problem) => Boolean(META[p.id]);

export interface Plan {
  tests: TestCase[];
  /** Where each series starts in the list, by input. */
  series: { arg: number; at: number; count: number }[];
}
/** Everything the function has to be run on, in one go. */
export function plan(p: Problem): Plan {
  const meta = META[p.id];
  const tests: TestCase[] = [...p.examples.map(({ args, object }) => ({ args, object })), ...p.tests, ...probes(p).filter(({ kind }) => kind !== "rule").map(({ test }) => test)];
  const series = meta.inputs.map(({ from, times = [1, 2, 3] }, arg) => {
    const at = tests.length;
    for (const k of times) tests.push({ args: meta.inputs.map((other, i) => (i === arg ? Number((from * k).toFixed(6)) : other.from)) });
    return { arg, at, count: times.length };
  });
  return { tests, series };
}

const word = (ratio: number) => {
  const whole = (k: number) => Math.abs(ratio - k) < 1e-6 * k;
  return whole(1) ? "changes nothing about" : whole(2) ? "doubles" : whole(4) ? "gives four times" : whole(8) ? "gives eight times" : whole(16) ? "gives sixteen times" : whole(0.5) ? "halves" : whole(0.25) ? "leaves a quarter of" : null;
};
const close = (a: number, b: number) => near(a, b, 1e-6);
type Got = { result?: unknown; error?: string };

/** What the numbers of the function give away. `results` belong to the tests of the plan, in the same order. */
export function detect(p: Problem, { tests, series }: Plan, results: Got[]): Finding | null {
  const meta = META[p.id];
  const points = tests.map((test, i) => {
    const { result, error } = results[i] ?? {};
    return { test, args: test.args as number[], got: typeof result === "number" ? result : null, raw: (result ?? null) as Value | null, error, want: p.expected(test) as number, ok: !error && correct(p, result as Value, test) };
  });
  const wrong = points.filter(({ ok }) => !ok);
  if (!wrong.length) return null;

  const tables = series.map(({ arg, at, count }): Series => ({ arg, rows: points.slice(at, at + count).map(({ args, got, want }) => ({ args, got, want })) }));
  const grows = (table: Series, key: "got" | "want") => {
    const [a, b] = table.rows.map((row) => row[key]);
    return a !== null && b !== null && a !== 0 && a > 0 && b > 0 ? b / a : null;
  };
  /** The input whose effect differs most from the physics tells the most. */
  const ranked = tables
    .map((table) => ({ table, mine: grows(table, "got"), right: grows(table, "want"), off: table.rows.some(({ got, want }) => got === null || !close(got, want)) }))
    .map((one) => ({ ...one, gap: one.mine !== null && one.right !== null ? Math.abs(Math.log(one.mine / one.right)) : 0 }))
    .sort((a, b) => b.gap - a.gap);
  const best = ranked[0]?.gap > 1e-6 ? ranked[0] : ranked.find(({ off }) => off) ?? null;
  // Ordinary situations first: a possible answer, a number to show and nothing moving backwards. Then the shortest case.
  const odd = ({ args, got, want }: (typeof wrong)[number]) => Number(want < 0) + Number(got === null) + Number(args.some((x) => x < 0));
  const smallest = [...wrong].sort((a, b) => odd(a) - odd(b) || sizeOf(a.test) - sizeOf(b.test))[0];
  const base = { test: smallest.test, got: smallest.raw, error: smallest.error, want: smallest.want as Value, tried: points.length };

  // ---------- A known wrong idea, if it gives every number ----------
  const family = FAMILIES[p.id];
  const fits = family
    ? sets(p.id).filter((off) => points.every(({ args, got, error }) => {
        const gives = family.give(args, new Set(off));
        return Number.isFinite(gives) ? got !== null && close(got, gives) : got === null || !Number.isFinite(got) || Boolean(error);
      }))
    : [];
  const least = Math.min(...fits.map((off) => off.length));
  const first = fits.filter((off) => off.length === least);
  // Two different explanations of the same numbers prove neither.
  const slips = first.length === 1 ? first[0].map((on) => slipOf(p.id, on)) : [];

  const out = meta.output.name;
  const said = best && best.mine !== null ? word(best.mine) : null;
  const grew = (arg: number) => `doubling the ${meta.inputs[arg].name}`;
  const answered = points.filter(({ got }) => got !== null);
  const constant = answered.length > 3 && answered.every(({ got }) => got === answered[0].got);
  const ratios = points.filter(({ got, want }) => got !== null && want > 0 && got !== 0).map(({ got, want }) => got! / want);
  const factor = ratios.length > 5 && ratios.every((r) => close(r, ratios[0])) && !close(ratios[0], 1) ? ratios[0] : null;
  const possible = points.filter(({ got, want }) => got !== null && got !== -1 && want !== -1);
  const gaps = possible.map(({ got, want }) => got! - want);
  const shift = gaps.length > 5 && gaps.every((gap) => Math.abs(gap - gaps[0]) < 1e-6) && Math.abs(gaps[0]) > 1e-6 ? gaps[0] : null;
  const impossible = wrong.every(({ want }) => want === -1);

  let belief: string;
  let category: Category | null = null;
  let table: Series | null = best?.table ?? null;
  if (constant) {
    belief = `Your code gives ${answered[0].got} whatever the inputs are.`;
    category = "unused";
  } else if (shift !== null) {
    belief = `Your ${out} is always ${Number(Math.abs(shift).toPrecision(3))} ${meta.output.unit} ${shift > 0 ? "more" : "less"} than physics gives, whenever an answer is possible.`;
    category = "part";
  } else if (best && best.gap > 1e-6 && said) {
    belief = `Your code predicts that ${grew(best.table.arg)} ${said} the ${out}.`;
    category = close(best.mine!, 1) ? "unused" : Math.sign(Math.log(best.mine!)) !== Math.sign(Math.log(best.right!)) ? "swapped" : [0.25, 0.5, 2, 4, 8, 16].some((k) => close(best.mine!, k)) && [0.25, 0.5, Math.SQRT2, 2, 4, 8].some((k) => close(best.right!, k)) ? "power" : null;
  } else if (best && best.mine !== null && best.right !== null && (best.mine - 1) * (best.right - 1) < 0) {
    belief = `Your code says that a larger ${meta.inputs[best.table.arg].name} gives a ${best.mine > 1 ? "larger" : "smaller"} ${out}.`;
    category = "swapped";
  } else if (factor !== null) {
    const size = Math.abs(factor) < 1 ? 1 / factor : factor;
    belief = factor > 0 ? `Your ${out} is always ${Number(size.toPrecision(3)).toLocaleString("en-GB")} times ${factor < 1 ? "smaller" : "larger"} than physics gives.` : `Your ${out} always has the opposite sign${Math.abs(size + 1) < 1e-6 ? "" : " and another size"}.`;
    category = "factor";
  } else if (impossible) {
    const { got, error } = smallest;
    belief = `Your code is right whenever there is an answer. When there is none, it ${error ? "stops with an error" : `still gives ${got === null ? "nothing" : Number(got.toPrecision(4))}`}.`;
    category = "special";
    table = null;
  } else {
    const agree = points.length - wrong.length;
    belief = agree ? `Your code agrees with physics in ${wrong.length <= points.length * 0.15 ? "" : "only "}${agree} of ${points.length} cases.` : `Your code does not agree with physics in any of the ${points.length} cases.`;
    // Few wrong cases: the formula is right and a corner is not.
    category = wrong.length <= points.length * 0.15 ? "special" : null;
  }
  const sure: Finding["sure"] = slips.length ? "proved" : category ? "shape" : "open";
  // What was proved also says which kind of mistake it is.
  if (slips.length) category = slips[0].category;
  return {
    ...base, belief, series: table, slips, sure, category,
    ask: slips[0]?.ask ?? (category ? CATEGORIES[category].question : "Your numbers and the physics part here. Which line of your code would you check first, and what should it give for this case?"),
  };
}
