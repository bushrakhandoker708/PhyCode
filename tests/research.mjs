// Every number on /research is worked out again here from the saved answers, and every fingerprint from the file itself.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { COMMANDS, FAILURES, PRINTS, SEVEN, TEST4, TESTS } from "../src/learn/research.ts";
const root = new URL("../", import.meta.url), text = (f) => readFileSync(new URL(f, root), "utf8"), at = (f) => JSON.parse(text(`docs/evidence-2026-12-24/detective/${f}`));
const g = at("gemma.json"), s = at("first-score.json"), L = s.labels, KINDS = ["factor", "power", "part", "units", "brackets", "special", "unused", "swapped"];
const rules = s.said["rules only"];
const said = { rules, "code model": s.said["model only, reads the code"], "run model": s.said["model only, reads the run"], hybrid: s.said.hybrid, "gemma code": g.map((r) => r.code.kind), "gemma both": g.map((r) => r.both.kind), "rules gemma": g.map((r, i) => (rules[i] !== "?" ? rules[i] : r.both.kind === "ok" ? "?" : r.both.kind)) };
const mine = Object.fromEntries(Object.entries(said).map(([k, a]) => [k, { right: L.filter((r, i) => KINDS.includes(r.label) && a[i] === r.label).length, wrong: L.filter((r, i) => KINDS.includes(a[i]) && a[i] !== r.label).length, accused: L.filter((r, i) => r.label === "ok" && KINDS.includes(a[i])).length }]));
if (process.argv[2] === "show") console.log(mine);
for (const { key, right, wrong, accused } of SEVEN) assert.deepEqual({ right, wrong, accused }, mine[key], key);
for (const t of TESTS.filter((t) => t.score)) {
  const { rows, verdict } = at(t.score);
  assert.equal(rows.length, t.programs, t.name); assert.equal(rows.filter((r) => KINDS.includes(r.label)).length, t.one, t.name);
  for (const [way, key] of [["rules", "rules"], ["active engine", "search"]]) {
    const v = verdict[way], n = (...w) => v.filter((x) => w.includes(x)).length;
    assert.deepEqual(t[key], { right: rows.filter((r, i) => KINDS.includes(r.label) && v[i] === "right").length, asked: rows.filter((r, i) => KINDS.includes(r.label) && v[i] === "useful").length, wrong: n("misleading", "named", "accused"), accused: n("accused") }, `${t.name}, ${way}`);
  }
}
{
  const { rows, said: ways, verdict } = at(TEST4.score), two = (r) => r.label !== "ok" && r.label !== "none", n = (w, x) => rows.filter((_, i) => verdict[w][i] === x).length;
  const of = (w) => ({ right: n(w, "right"), wrong: n(w, "wrong"), accused: rows.filter((r, i) => r.label === "ok" && ways[w][i].say !== "ok").length });
  assert.deepEqual({ ...TEST4, score: 0 }, { programs: rows.length, mistakes: rows.filter(two).length, valid: rows.filter((r) => r.label === "ok").length, rules: of("rules"), search: of("search"), silent: rows.filter((r, i) => two(r) && verdict.search[i] === "silent").length, score: 0 }, "test 4");
}
for (const { file, sha } of PRINTS) assert.equal(createHash("sha256").update(text(file).replace(/\r\n/g, "\n")).digest("hex"), sha, file);
for (const { file, n, code, label } of FAILURES) {
  const { read } = await import("./detective-eval/lib.mjs"), r = read(file).find((x) => x.n === n);
  assert.equal(r.code.replace(/\s+/g, " ").includes(code.replace(/\s+/g, " ").trim()), true, `${file} ${n}`); assert.equal(r.label, label);
}
for (const c of COMMANDS) for (const [f] of c.matchAll(/tests\/[\w./-]+\.\w+/g)) text(f);
console.log(`research ok: ${SEVEN.length} approaches, ${TESTS.length} tests, ${PRINTS.length} fingerprints and ${FAILURES.length} failures agree with the saved files`);
