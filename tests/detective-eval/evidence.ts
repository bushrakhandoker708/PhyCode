import { near, type Problem } from "../../src/problems/catalog.ts";
import type { Plan } from "../../src/problems/detective.ts";

/**
 * What a run looks like as a short list of numbers, the same list for every problem: how the answer moves when one input doubles, compared
 * with the physics, and where it is wrong. The small model reads this list. It never decides what is right.
 */
export const FEATURES = [
  "grows too fast", "grows too slowly", "goes the other way", "ignores an input", "one power off", "constant factor", "factor is a small whole or half", "factor is a root of two", "factor is 9.81 or its root",
  "factor is a power of ten", "factor is 3.6 or its square", "constant gap", "gap is the reaction time", "right whenever possible", "wrong when impossible", "never says impossible", "says impossible too often",
  "mostly right", "gives errors", "gives nothing", "below zero",
];
type Got = { result?: unknown; error?: string };
export function features(p: Problem, { tests, series }: Plan, results: Got[]): number[] {
  const rows = tests.map((test, i) => {
    const { result, error } = results[i] ?? {};
    const got = typeof result === "number" && Number.isFinite(result) ? result : null;
    const want = p.expected(test) as number;
    return { got, want, error: Boolean(error), ok: got !== null && near(got, want, p.tolerance ?? 1e-6) };
  });
  const slopes = series.map(({ at }) => {
    const [a, b] = [rows[at], rows[at + 1]];
    if (a.got === null || b.got === null || a.got <= 0 || b.got <= 0 || a.want <= 0 || b.want <= 0) return null;
    return { mine: Math.log2(b.got / a.got), right: Math.log2(b.want / a.want) };
  }).filter((x): x is { mine: number; right: number } => x !== null);
  const off = slopes.map(({ mine, right }) => mine - right);
  const possible = rows.filter(({ want }) => want !== -1);
  const none = rows.filter(({ want }) => want === -1);
  const live = possible.filter(({ got, want }) => got !== null && got !== 0 && want !== 0);
  const ratios = live.map(({ got, want }) => got! / want);
  const factor = ratios.length > 5 && ratios.every((r) => near(r, ratios[0])) && !near(ratios[0], 1) ? Math.abs(ratios[0]) : null;
  const gaps = possible.filter(({ got }) => got !== null && got !== -1).map(({ got, want }) => got! - want);
  const gap = gaps.length > 5 && gaps.every((g) => Math.abs(g - gaps[0]) < 1e-6) && Math.abs(gaps[0]) > 1e-6 ? gaps[0] : null;
  const is = (list: number[]) => Number(factor !== null && list.some((x) => near(factor, x, 1e-4) || near(factor, 1 / x, 1e-4)));
  const share = <T,>(list: T[], ok: (x: T) => boolean) => (list.length ? list.filter(ok).length / list.length : 0);
  return [
    Math.min(3, Math.max(0, ...off)), Math.min(3, Math.max(0, ...off.map((x) => -x))),
    Number(slopes.some(({ mine, right }) => mine * right < -1e-9)), Number(slopes.some(({ mine, right }) => Math.abs(mine) < 1e-9 && Math.abs(right) > 1e-9)),
    Number(off.some((x) => Math.abs(Math.abs(x) - 1) < 1e-6 || Math.abs(Math.abs(x) - 0.5) < 1e-6)),
    Number(factor !== null), is([2, 3, 4, 8]), is([Math.SQRT2]), is([9.81, Math.sqrt(9.81)]), is([10, 100, 1000, 1e6]), is([3.6, 12.96]),
    Number(gap !== null), Number(gap !== null && [0.7, 1.4].some((x) => Math.abs(Math.abs(gap) - x) < 1e-6)),
    Number(share(possible, ({ ok }) => ok) > 0.99), share(none, ({ ok }) => !ok), Number(none.length > 0 && !none.some(({ got }) => got === -1)), share(possible, ({ got }) => got === -1),
    share(rows, ({ ok }) => ok), share(rows, ({ error }) => error), share(rows, ({ got, error }) => got === null && !error), share(possible, ({ got, want }) => got !== null && got < 0 && got !== -1 && want >= 0),
  ];
}
