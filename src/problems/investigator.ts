import { correct, near, type Problem, type TestCase } from "./catalog.ts";
import { sizeOf } from "./breaker.ts";
import type { Meta, Plan } from "./detective.ts";
import { FAMILIES, type Category } from "./misconceptions.ts";
import { pairs, suspects, type Clues, type Law, type Suspect } from "./suspects.ts";

/**
 * Phi as an investigator: possible causes, the test that tells most about them, what is left, and a question when tests cannot decide.
 * What is measured, what is only possible and what is not known are three different answers, and they are never mixed.
 */
export interface Step {
  test: TestCase;
  args: number[];
  got: number | null;
  want: number;
  /** Causes still possible before and after this test. */
  before: number;
  after: number;
  /** How much the test was expected to tell, in bits, before it was used. */
  bits: number;
}
export interface Case {
  /** one: every cause that is left is of the same kind. ask: more than one kind is left. open: no known cause gives these numbers. */
  level: "one" | "ask" | "open";
  /** Kinds of mistake that are left, the likeliest first. */
  kinds: Category[];
  /** Causes that give every measured number, the likeliest first, with their share. */
  left: (Suspect & { share: number })[];
  steps: Step[];
  started: number;
  tried: number;
  /** Two changes were needed to explain the numbers. */
  two: boolean;
  /** No cause explains the numbers, but the run shows something certain to ask about: one constant factor, or only a few wrong cases. */
  shown?: { is: "factor"; by: number } | { is: "corner"; wrong: number; impossible: boolean };
}
type Got = { result?: unknown; error?: string };

/** Reads the code as text. It looks for numbers, unused inputs and a / b * c, and runs nothing. */
export function clues(source: string, count: number): Clues {
  const code = source.replace(/#[^\n]*/g, "").replace(/("""|''')[\s\S]*?\1/g, "");
  const at = Array.from(code.matchAll(/def\s+\w+\s*\(([^)]*)\)\s*(?:->[^:]*)?:/g)).find((m) => m[1].split(",").length === count) ?? null;
  const names = at ? at[1].split(",").map((s) => s.split(/[:=]/)[0].trim()) : [];
  const body = at ? code.slice(0, at.index) + "\n" + code.slice(at.index! + at[0].length) : code;
  const numbers = Array.from(new Set(Array.from(body.matchAll(/(?<![\w.])(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)/gi)).map((m) => Number(m[1])))).filter((x) => x > 0 && Number.isFinite(x)).slice(0, 12);
  // Only what stands on one level counts, so the brackets are taken out one layer at a time.
  const levels = [body];
  for (let i = 0; i < 6; i++) levels.push(levels[i].replace(/\w*\.?\w*\([^()\n]*\)/g, "x"));
  return { numbers, uses: Array.from({ length: count }, (_, i) => (names[i] ? new RegExp(`\\b${names[i]}\\b`).test(body) : true)), divideThenTimes: levels.some((text) => /\/\s*[\w.]+(\s*\*\*\s*[\w.]+)?\s*\*(?!\*)/.test(text)) };
}
/** How well the text of the code goes with a cause that gives the right numbers. 1: nothing speaks against it. */
function goesWith(s: Suspect, c: Clues): number {
  if (s.parts) return s.parts.reduce((x, part) => x * goesWith(part, c), 1);
  const has = (x: number) => c.numbers.some((n) => near(n, x, 1e-3) || near(1 / n, x, 1e-3));
  if (s.kind === "units" && s.id.includes("*") && !/^\d/.test(s.id)) {
    const by = Number(s.id.split("*")[1]), big = by < 1 ? 1 / by : by;
    return has(big) || (near(big, 3.6, 1e-6) && (has(3600) || has(18))) || (big === 1000 && has(1e6)) ? 1 : 0.03;
  }
  if (s.kind === "brackets") return c.divideThenTimes || !/bottom/.test(s.does) ? 1 : 0.1;
  if (s.kind === "swapped" && /^multiplies by/.test(s.does) && c.divideThenTimes) return 0.15;
  const unused = /^in(\d+)[-=]/.exec(s.id);
  if (unused) return c.uses[Number(unused[1])] ? 0.1 : 1.5;
  if (s.id === "times") return 0.15;
  return 1;
}
const same = (a: number, b: number) => (Number.isFinite(a) ? Number.isFinite(b) && near(a, b, 1e-6) : !Number.isFinite(b));
/** Where a cause has no value, such as a division by zero, a careful student may have written 0, -1 or nothing. */
const gives = (s: Suspect, args: number[], got: number | null) => {
  const y = s.give(args);
  return same(y, got ?? NaN) || (!Number.isFinite(y) && s.kind !== "special" && !s.parts && (got === 0 || got === -1));
};

/** Optional: how likely each kind is by a trained model. It can only change the order of causes that already give every number. */
export type Prior = Partial<Record<Category, number>>;

export function investigate(p: Problem, law: Law, meta: Meta, { tests, series }: Plan, results: Got[], source: string, prior?: Prior): Case | null {
  const points = tests.map((test, i) => {
    const { result, error } = results[i] ?? {};
    const got = typeof result === "number" && Number.isFinite(result) ? result : null;
    return { test, args: test.args as number[], got, want: p.expected(test) as number, ok: !error && correct(p, (result ?? null) as never, test) };
  });
  const wrong = points.filter(({ ok }) => !ok);
  if (!wrong.length) return null;
  const c = clues(source, meta.inputs.length);
  const matches = (s: Suspect, { args, got }: (typeof points)[number]) => gives(s, args, got);

  // Powers that the student's own series show, for causes with an unusual power.
  const fit = series.flatMap(({ arg, at }) => {
    const [a, b] = [points[at], points[at + 1]];
    if (!a?.got || !b?.got || a.got <= 0 || b.got <= 0) return [];
    const power = Math.log(b.got / a.got) / Math.log(b.args[arg] / a.args[arg]);
    return Number.isFinite(power) && Math.abs(power) > 1e-6 && Math.abs(power) < 6 ? [{ arg, power: Number(power.toFixed(9)) }] : [];
  });
  let all = suspects(law, meta, c, fit);
  // Known wrong ideas have better texts. One that does the same as a general cause of its kind gives its text to that cause; others join.
  const family = FAMILIES[p.id];
  for (const s of family?.slips ?? []) {
    const give = (args: number[]) => family.give(args, new Set([s.on]));
    const twin = all.find((x) => x.kind === s.category && !x.idea && points.every(({ args }) => same(x.give(args), give(args))));
    if (twin) (twin.idea = s.idea), (twin.weight = Math.max(twin.weight, 1.2));
    else all.push({ id: `known:${s.id}`, kind: s.category, does: "", says: s.idea, idea: s.idea, weight: 1.2, give });
  }
  // A plain constant factor stands beside a unit that explains the same factor. Numbers cannot tell the two apart.
  const live = points.filter(({ got, want }) => got !== null && got !== -1 && want !== -1 && want !== 0);
  const ratio = live.length > 3 && live.every(({ got, want }) => near(got! / want, live[0].got! / live[0].want, 1e-6)) ? live[0].got! / live[0].want : null;
  if (ratio !== null && Math.abs(ratio - 1) > 1e-6) all.push({ id: "times", kind: "factor", does: `gives ${Number(ratio.toPrecision(4))} times the right answer`, says: "It is not about units. A number in my equation is different", weight: 0.3, give: (args) => { const y = p.expected({ args }) as number; return law.none && y === -1 ? -1 : y * ratio; } });

  const weigh = (s: Suspect) => s.weight * goesWith(s, c) * (prior ? 0.05 + (prior[s.kind] ?? 0) : 1);
  const ordinary = ({ args, got, want }: (typeof points)[number]) => Number(want < 0) + Number(got === null) + Number(args.some((x) => x < 0));
  const search = (from: Suspect[]) => {
    let alive = from.map((s) => ({ s, w: weigh(s) }));
    const steps: Step[] = [];
    const free = new Set(points);
    let next = [...wrong].sort((a, b) => ordinary(a) - ordinary(b) || sizeOf(a.test) - sizeOf(b.test))[0];
    let bits = told(alive, next.args);
    for (;;) {
      const before = alive.length;
      alive = alive.filter(({ s }) => matches(s, next));
      free.delete(next);
      steps.push({ test: next.test, args: next.args, got: next.got, want: next.want, before, after: alive.length, bits });
      if (alive.length < 2 || steps.length >= 12) break;
      // The test whose answer is expected to separate the causes best. An ordinary, short one if two are equally good.
      const ranked = Array.from(free).map((q) => ({ q, b: told(alive, q.args) })).sort((a, b) => (Math.abs(a.b - b.b) > 1e-3 ? b.b - a.b : ordinary(a.q) - ordinary(b.q) || sizeOf(a.q.test) - sizeOf(b.q.test)));
      if (!ranked.length || ranked[0].b < 1e-6) break;
      ({ q: next, b: bits } = ranked[0]);
    }
    // Whoever is left must give every number that was measured, not only the chosen ones.
    return { left: alive.filter(({ s }) => points.every((q) => matches(s, q))), steps };
  };
  let { left, steps } = search(all);
  let two = false;
  // A bare factor explains little. Two ordinary mistakes together may give the same factor, and then Phi has to ask.
  if (!left.length || left.every(({ s }) => s.id === "times")) {
    // Quick look first: only pairs that give the first numbers are worth an investigation.
    const some = [...wrong.slice(0, 3), ...points.slice(0, 5)];
    const both = pairs(law, meta, c, (give) => [...some, ...points].every(({ args, got }) => same(give(args), got ?? NaN)));
    // Two changes can imitate almost anything that answers with one or two numbers. Such a program tells too little.
    const answers = new Set(points.map(({ got }) => got)).size;
    const likely = answers < 4 ? [] : both.filter((s) => goesWith(s, c) >= 0.1);
    if (likely.length) (left = [...left, ...likely.map((s) => ({ s, w: weigh(s) }))]), (two = true);
  }
  // A bare factor without a sign of it in the code is a measurement, not a cause. It still gives Phi something to ask.
  let shown: Case["shown"];
  if (left.length && left.every(({ s }) => s.id === "times")) shown = { is: "factor", by: ratio! };
  else if (!left.length) {
    const impossible = wrong.every(({ want }) => want === -1);
    // One number for everything is no special case.
    if (wrong.length < points.length && new Set(points.map(({ got }) => got)).size > 2 && (impossible || wrong.length <= points.length * 0.15)) {
      shown = { is: "corner", wrong: wrong.length, impossible };
      left = [{ s: { id: "corner", kind: "special", does: "", says: "I did not think of this case", weight: 1, give: () => NaN }, w: 1 }];
    }
  }
  const sum = left.reduce((x, { w }) => x + w, 0) || 1;
  const ranked = left.map(({ s, w }) => ({ ...s, share: w / sum })).sort((a, b) => b.share - a.share);
  const base = { steps, started: all.length, tried: points.length, two, ...(shown && { shown }) };
  if (shown) return { ...base, level: "ask", kinds: [ranked[0].kind], left: ranked };
  if (!ranked.length) return { ...base, level: "open", kinds: [], left: [] };
  const byKind = new Map<Category, number>();
  for (const s of ranked) for (const k of Array.from(new Set((s.parts ?? [s]).map(({ kind }) => kind)))) byKind.set(k, (byKind.get(k) ?? 0) + s.share);
  const kinds = Array.from(byKind).sort((a, b) => b[1] - a[1]);
  // One kind has to carry nearly all of it. Two changes of different kinds always lead to a question.
  if (two ? kinds.length === 1 : kinds[0][1] >= 0.9) return { ...base, level: "one", kinds: [kinds[0][0]], left: ranked };
  const offered = kinds.filter(([, x]) => x >= 0.05).slice(0, 4).map(([k]) => k);
  return { ...base, level: "ask", kinds: offered, left: ranked };
}
/** Expected information of one test, in bits: how evenly the weight of the causes spreads over the different answers they predict. */
export function told(alive: { s: Suspect; w: number }[], args: number[]): number {
  const rows = alive.map(({ s, w }) => ({ y: s.give(args), w })).sort((a, b) => (Number.isFinite(a.y) ? a.y : Infinity) - (Number.isFinite(b.y) ? b.y : Infinity));
  const all = rows.reduce((x, { w }) => x + w, 0);
  let bits = 0, group = 0;
  rows.forEach(({ y, w }, i) => {
    group += w;
    if (i === rows.length - 1 || !same(y, rows[i + 1].y)) (bits -= (group / all) * Math.log2(group / all)), (group = 0);
  });
  return Math.max(0, bits);
}
