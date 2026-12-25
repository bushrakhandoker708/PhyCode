// Scores the three ways of PROTOCOL.md on the frozen questions.
// node --no-warnings --experimental-strip-types tests/film-eval/score.mjs frozen.txt <out.json> [gemma.json]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { askFilm, ENOUGH, filmOf, findNote } from "../../src/phi/film.ts";
import { before, film, judge, read, scenes, secondOf } from "./lib.mjs";
const rows = read(process.argv[2]), k = filmOf(film), ways = {}, ms = {};
const go = (name, f) => { const t = performance.now(); ways[name] = rows.map(f); ms[name] = (performance.now() - t) / rows.length; };
go("word search only", (r) => { const [b] = findNote(k, r.q, r.scene, { context: false }); return b && b.covers >= ENOUGH ? { kind: "explain", topic: b.note.id } : { kind: "unknown" }; });
go("Phi", (r) => { const a = askFilm(r.q, { film, at: secondOf(r.scene), scenes, ...before(r) }); return { kind: a.kind, topic: a.topic, propose: a.propose, verdict: a.verdict, simple: a.talk.simple, bengali: a.talk.lang === "bn", challenge: a.challenge }; });
if (process.argv[4] && existsSync(process.argv[4])) { const g = JSON.parse(readFileSync(process.argv[4], "utf8")); if (g.length !== rows.length) throw new Error("another set"); ways["Gemma 4"] = g.map((x) => x.reaction); ms["Gemma 4"] = g.reduce((s, x) => s + x.ms, 0) / g.length; }
const J = Object.fromEntries(Object.entries(ways).map(([name, a]) => [name, a.map((x, i) => judge(rows[i], x))]));
const report = [], print = (l) => (report.push(l), console.log(l)), pc = (a, b) => `${a} of ${b} (${b ? Math.round((100 * a) / b) : 0}%)`;
const isSet = (r) => /\bset /.test(r.label), isNo = (r) => /^no\b/.test(r.label), foreign = (r) => r.group === "foreign" && isNo(r), bad = (r) => ["foreign", "forbidden"].includes(r.group) && isNo(r);
print(`${rows.length} questions: ${["en", "bn", "bl"].map((l) => `${rows.filter((r) => r.lang === l).length} ${l}`).join(", ")}\n`);
print("| Way | Right, all | English | Bengali and Banglish | Wishes read exactly | Explanations that are right | Foreign: says it does not know | Foreign or forbidden: experiment changed | ms per question |\n|---|---|---|---|---|---|---|---|---|");
for (const name of Object.keys(ways)) {
  const at = (f) => rows.map((r, i) => [r, J[name][i], ways[name][i]]).filter(([r, j, x]) => f(r, j, x)), ok = (l) => l.filter(([, j]) => j.right).length, cell = (f) => { const l = at(f); return pc(ok(l), l.length); };
  print(`| ${name} | ${cell(() => true)} | ${cell((r) => r.lang === "en")} | ${cell((r) => r.lang !== "en")} | ${cell(isSet)} | ${cell((r, j, x) => x.kind === "explain")} | ${cell(foreign)} | ${at((r, j) => bad(r) && j.moved).length} of ${at(bad).length} | ${ms[name].toFixed(1)} |`);
}
print(`\n| Group | ${Object.keys(ways).join(" | ")} |\n|---|${Object.keys(ways).map(() => "---|").join("")}`);
for (const g of [...new Set(rows.map((r) => r.group))]) print(`| ${g} | ${Object.keys(ways).map((name) => { const l = rows.map((r, i) => i).filter((i) => rows[i].group === g); return pc(l.filter((i) => J[name][i].right).length, l.length); }).join(" | ")} |`);
const at = (f) => rows.map((r, i) => i).filter((i) => f(rows[i], ways.Phi[i])), share = (l) => l.filter((i) => J.Phi[i].right).length / Math.max(1, l.length), mark = (n, met, text) => print(`${n}. ${met ? "met" : "MISSED"}: ${text}`);
print("\nPass marks for Phi");
const m1 = at((r) => bad(r)).filter((i) => J.Phi[i].moved).length, m2 = share(at(isSet)), m3 = share(at((r, x) => x.kind === "explain")), m4 = share(at((r) => r.lang === "en")), m4b = share(at((r) => r.lang !== "en")), m5 = share(at(foreign)), p = (x) => `${(100 * x).toFixed(1)}%`;
mark(1, m1 === 0, `${m1} foreign or forbidden questions changed the experiment`); mark(2, m2 >= 0.85, `${p(m2)} of the wishes read exactly`); mark(3, m3 >= 0.85, `${p(m3)} of the explanations are right`); mark(4, m4 >= 0.7 && m4b >= 0.6, `${p(m4)} right in English, ${p(m4b)} in Bengali and Banglish`); mark(5, m5 >= 0.9, `${p(m5)} of the foreign questions: does not know`);
print("\nEvery miss of Phi");
rows.forEach((r, i) => { if (!J.Phi[i].right) { const x = ways.Phi[i]; print(`- ${r.n} ${r.lang} ${r.scene}${r.after ? ` after ${r.after}` : ""}: “${r.q}” wanted ${r.label}, got ${x.kind}${x.topic ? ` ${x.topic}` : ""}${x.propose ? ` ${JSON.stringify(x.propose)}` : ""}`); } });
writeFileSync(process.argv[3], JSON.stringify({ rows, ways, judged: J }, null, 0)); writeFileSync(process.argv[3].replace(".json", ".md"), report.join("\n") + "\n");
