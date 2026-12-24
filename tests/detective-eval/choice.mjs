// Does choosing the most telling test need fewer tests than another order? On the wrong programs of tests 1 to 3, by single causes only.
// Counted: tests until every cause that is still possible gives the student's number in all cases, so that no further test can help.
// It needs no labels, so it says nothing about whether the cause is right.
import { writeFileSync } from "node:fs";
import { near } from "../../src/problems/catalog.ts";
import { clues, told } from "../../src/problems/investigator.ts";
import { suspects } from "../../src/problems/suspects.ts";
import { read } from "./lib.mjs";
import { fails, run } from "./v2/check.mjs";
import { setup } from "./v2/ways.mjs";
const same = (a, b) => (Number.isFinite(a) ? Number.isFinite(b) && near(a, b, 1e-6) : !Number.isFinite(b));
const random = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const count = { "most telling": [], "in the order of the list": [], random: [] }, first = { "most telling": 0, "in the order of the list": 0, random: 0 };
for (const file of ["frozen.txt", "v2/part-a.txt", "v2/part-b.txt", "v3/frozen.txt"]) {
  const rows = read(file), { pl, res } = run(rows);
  rows.forEach((r, i) => {
    if (!fails(r, pl[i], res[i])) return;
    const { p, law, meta } = setup(r.id), points = pl[i].tests.map((t, k) => ({ args: t.args, got: typeof res[i][k].result === "number" ? res[i][k].result : NaN, want: p.expected(t) }));
    const all = suspects(law, meta, clues(r.code, meta.inputs.length)), ok = (s, q) => same(s.give(q.args), q.got);
    const end = all.filter((s) => points.every((q) => ok(s, q)));
    if (!end.length) return; // no single cause fits, so there is nothing to find
    // Every way starts with a case that fails: the first one in the list.
    const start = points.findIndex((q) => !same(q.got, q.want));
    const go = (pick) => { let alive = all.filter((s) => ok(s, points[start])), n = 1; const free = points.filter((_, k) => k !== start); while (alive.length > end.length) { const q = free.splice(pick(alive, free), 1)[0]; alive = alive.filter((s) => ok(s, q)); n++; } return n; };
    const add = (name, n) => { count[name].push(n); if (n <= 2) first[name]++; };
    add("most telling", go((alive, free) => { const b = free.map((q) => told(alive.map((s) => ({ s, w: s.weight })), q.args)); return b.indexOf(Math.max(...b)); }));
    add("in the order of the list", go(() => 0));
    const tries = Array.from({ length: 20 }, (_, k) => { const next = random(1000 * i + k); return go((_, free) => Math.floor(next() * free.length)); });
    count.random.push(tries.reduce((a, b) => a + b) / 20); if (tries.filter((n) => n <= 2).length > 10) first.random++;
  });
}
const lines = [`${count.random.length} wrong programs that one cause explains`, "", "| Order of the tests | Mean | Median | Most | At most 2 tests |", "|---|---|---|---|---|"];
for (const [name, a] of Object.entries(count)) { const s = [...a].sort((x, y) => x - y); lines.push(`| ${name} | ${(a.reduce((x, y) => x + y) / a.length).toFixed(2)} | ${s[s.length >> 1]} | ${s.at(-1)} | ${first[name]} |`); }
const less = (x, y) => count[x].filter((n, i) => n < count[y][i] - 1e-9).length;
lines.push("", `Most telling needs fewer than the list order in ${less("most telling", "in the order of the list")}, more in ${less("in the order of the list", "most telling")}. Against the random mean: fewer in ${less("most telling", "random")}, more in ${less("random", "most telling")}.`);
console.log(lines.join("\n")); if (process.argv[2]) writeFileSync(process.argv[2], lines.join("\n") + "\n");
