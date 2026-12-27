import { correct, near, type Problem } from "../../../src/problems/catalog.ts";
import type { Meta, Plan } from "../../../src/problems/detective.ts";
import { clues } from "../../../src/problems/investigator.ts";
import { FEATURES, features } from "../evidence.ts";

/** What the models may read: the run (the 21 numbers of the first test and 14 more) and the text of the code (18 numbers). */
export const RUN = [...FEATURES, "zero input answered", "zero input wrong", "wrong at a limit", "negative input flips the sign", "negative input wrong", "rises where physics falls", "all answers equal", "median ratio, log2", "ratio spread", "answers too large", "answers too small", "inputs that are ignored", "largest gap in power", "power gap is whole", "input scaled"];
export const CODE = ["one half", "two", "9.81", "0.7", "3.6 or 3600", "10, 100 or 1000", "other numbers", "-1", "root", "square", "cube", "if", "loop", "helper", "unused inputs", "divide then times", "divisions", "minus signs"];
type Got = { result?: unknown; error?: string };
const share = <T,>(list: T[], ok: (x: T) => boolean) => (list.length ? list.filter(ok).length / list.length : 0);
export function runFeatures(p: Problem, meta: Meta, plan: Plan, results: Got[]): number[] {
  const rows = plan.tests.map((test, i) => {
    const { result, error } = results[i] ?? {};
    const got = typeof result === "number" && Number.isFinite(result) ? result : null;
    return { args: test.args as number[], got, want: p.expected(test) as number, ok: !error && correct(p, (result ?? null) as never, test) };
  });
  const zero = rows.filter(({ args }) => args.some((x) => x === 0)), minus = rows.filter(({ args }) => args.some((x) => x < 0));
  const logs = rows.filter(({ got, want }) => got !== null && got > 0 && want > 0).map(({ got, want }) => Math.log2(got! / want)).sort((a, b) => a - b);
  const mid = logs.length ? logs[logs.length >> 1] : 0;
  const slopes = plan.series.map(({ at }) => [rows[at], rows[at + 1]]).filter(([a, b]) => a.got !== null && b.got !== null && a.got > 0 && b.got > 0 && a.want > 0 && b.want > 0).map(([a, b]) => ({ mine: Math.log2(b.got! / a.got!), right: Math.log2(b.want / a.want) }));
  const off = slopes.map(({ mine, right }) => mine - right), top = off.reduce((x, y) => (Math.abs(y) > Math.abs(x) ? y : x), 0);
  const some = rows.filter(({ got }) => got !== null);
  const cap = (x: number) => Math.max(-8, Math.min(8, x));
  return [
    ...features(p, plan, results), share(zero, ({ got }) => got !== null), share(zero, ({ ok }) => !ok), share(rows.filter(({ want }) => want === 0 || want === -1), ({ ok }) => !ok),
    share(minus, ({ got, want }) => got !== null && near(got, -want) && want !== 0), share(minus, ({ ok }) => !ok), share(slopes, ({ mine, right }) => mine * right < -1e-9), Number(some.length > 3 && some.every(({ got }) => got === some[0].got)),
    cap(mid), logs.length ? cap(logs[Math.floor(logs.length * 0.9)] - logs[Math.floor(logs.length * 0.1)]) : 0, share(rows, ({ got, want }) => got !== null && got > want && !near(got, want)), share(rows, ({ got, want }) => got !== null && got < want && !near(got, want)),
    slopes.filter(({ mine, right }) => Math.abs(mine) < 1e-9 && Math.abs(right) > 1e-9).length, cap(top), Number(Math.abs(top) > 1e-6 && Math.abs(top - Math.round(top)) < 1e-6),
    Number([3.6, 1000, 100, 60].some((k) => [1, 2].some((e) => Math.abs(Math.abs(mid) - e * Math.log2(k)) < 1e-6))),
  ];
}
export function codeFeatures(code: string, meta: Meta): number[] {
  const c = clues(code, meta.inputs.length), text = code.replace(/#[^\n]*/g, "");
  const has = (...xs: number[]) => Number(c.numbers.some((n) => xs.some((x) => near(n, x, 1e-6))));
  const count = (re: RegExp) => Math.min(4, (text.match(re) ?? []).length), usual = [0.5, 1, 2, 9.81, 0.7, 3.6, 3600, 10, 100, 1000, 0.25, 19.62, 4.905];
  return [has(0.5), has(2), has(9.81, 19.62, 4.905), has(0.7), has(3.6, 3600), has(10, 100, 1000), Math.min(4, c.numbers.filter((n) => !usual.some((u) => near(n, u, 1e-6))).length), Number(/-\s*1\b/.test(text)), Number(/sqrt|\*\*\s*\(?\s*(0?\.5|1\s*\/\s*2)/.test(text)), count(/\*\*\s*2\b/g), Number(/\*\*\s*3\b/.test(text)), count(/\bif\b/g), Number(/\b(for|while)\b/.test(text)), Number(count(/\bdef\b/g) > 1), c.uses.filter((u) => !u).length, Number(c.divideThenTimes), count(/(?<!\/)\/(?!\/)/g), count(/(?<![\w(,=]\s*)-/g)];
}
