// Scores every way once on part A and part B by the rules of PROTOCOL.md. A model alone answers when its best share is at least 0.6.
// node --no-warnings --experimental-strip-types tests/detective-eval/v2/score.mjs <predictions.json> <out.json> <part files, comma>
import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { read, runOn } from "../lib.mjs";
import { run } from "./check.mjs";
import { active, EXTRA, rules, setup } from "./ways.mjs";
import { correct } from "../../../src/problems/catalog.ts";
const KINDS = ["factor", "power", "part", "units", "brackets", "special", "unused", "swapped"];
const rows = process.argv[4].split(",").flatMap((f) => read(f).map((r) => ({ ...r, file: f })));
const { chosen, shares } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { pl, res } = run(rows);
const isRight = rows.map((r, i) => { const { p } = setup(r.id); return pl[i].tests.every((t, k) => !res[i][k].error && correct(p, res[i][k].result, t)); });
const top = (s) => Object.entries(s).sort((a, b) => b[1] - a[1]);
const said = {}, ms = {};
const go = (name, f) => { const t = performance.now(); said[name] = rows.map((r, i) => f(r, i)); ms[name] = (performance.now() - t) / rows.length; };
go("rules", (r, i) => rules(r.id, pl[i], res[i]));
go("active engine", (r, i) => active(r.id, pl[i], res[i], r.code));
go("active engine with model", (r, i) => { const a = active(r.id, pl[i], res[i], r.code, shares[chosen][i]); const best = top(shares[chosen][i]); return a.say === "?" && best[0][1] >= 0.6 ? { ...a, say: "ask", kinds: best.slice(0, 2).map(([k]) => k) } : a; });
for (const name of Object.keys(shares)) go(name, (r, i) => { if (isRight[i]) return { say: "ok", kinds: [] }; const [k, x] = top(shares[name][i])[0]; return x >= 0.6 ? { say: "one", kinds: [k] } : { say: "?", kinds: [k] }; });
const judge = ({ label }, { say, kinds }) => {
  const want = label.split("+");
  if (label === "ok") return say === "ok" ? "silent" : "accused";
  if (label === "none") return say === "?" ? "unsure" : "named";
  if (say === "?" || say === "ok") return "unknown";
  if (say === "ask") return kinds.some((k) => want.includes(k)) ? "useful" : "misleading";
  return want.includes(kinds[0]) ? (want.length > 1 ? "partly" : "right") : "misleading";
};
const exact = (b, c) => { const n = b + c; let p = 0, x = 1; for (let k = 0; k <= Math.min(b, c); k++) (p += x), (x = (x * (n - k)) / (k + 1)); return n ? Math.min(1, (2 * p) / 2 ** n) : 1; };
const v = Object.fromEntries(Object.entries(said).map(([k, a]) => [k, rows.map((r, i) => judge(r, a[i]))]));
const report = [];
const print = (line) => (report.push(line), console.log(line));
for (const part of ["all", ...new Set(rows.map((r) => r.file)), "new problems"]) {
  const at = rows.map((_, i) => i).filter((i) => part === "all" || rows[i].file === part || (part === "new problems" && rows[i].id in EXTRA));
  const n = (l) => at.filter((i) => l(rows[i].label)).length, wrong = n((l) => KINDS.includes(l)), two = n((l) => l.includes("+")), none = n((l) => l === "none"), ok = n((l) => l === "ok");
  print(`\n### ${part}: ${wrong} with one mistake, ${two} with two, ${none} of no kind, ${ok} right\n\n| Way | Right | Useful question | Misleading | Not known | Two mistakes: useful, partly, misleading | No kind: named | Right programs accused | Right when it names one | Macro F1 |\n|---|---|---|---|---|---|---|---|---|---|`);
  for (const name of Object.keys(said)) {
    if (part !== "all" && !["rules", "active engine", "active engine with model", chosen].includes(name)) continue;
    const one = at.filter((i) => KINDS.includes(rows[i].label)), c = (list, x) => list.filter((i) => v[name][i] === x).length, t = at.filter((i) => rows[i].label.includes("+"));
    const named = one.filter((i) => said[name][i].say === "one");
    const f1 = KINDS.map((k) => { const tp = named.filter((i) => said[name][i].kinds[0] === k && rows[i].label === k).length, a = named.filter((i) => said[name][i].kinds[0] === k).length, b = one.filter((i) => rows[i].label === k).length; return a + b ? (2 * tp) / (a + b) : 0; }).reduce((x, y) => x + y) / 8;
    print(`| ${name} | ${c(one, "right")} (${Math.round((100 * c(one, "right")) / wrong)}%) | ${c(one, "useful")} | ${c(one, "misleading")} | ${c(one, "unknown")} | ${c(t, "useful")}, ${c(t, "partly")}, ${c(t, "misleading")} | ${c(at, "named")} | ${c(at, "accused")} | ${c(one, "right")} of ${named.length} | ${f1.toFixed(2)} |`);
  }
}
const pair = (a, b, good, only = () => true) => { let x = 0, y = 0; rows.forEach((r, i) => { if (!only(r)) return; const p = good.includes(v[a][i]), q = good.includes(v[b][i]); if (p && !q) x++; if (q && !p) y++; }); return `${a} only ${x}, ${b} only ${y}, exact McNemar p = ${exact(x, y).toPrecision(2)}`; };
const wrongs = (r) => r.label !== "ok" && r.label !== "none";
print("\n### Pass mark 2: one kind named, over programs of all groups, and it is the label\n");
for (const name of ["rules", "active engine", "active engine with model"]) { const at = rows.map((_, i) => i).filter((i) => said[name][i].say === "one"), hit = at.filter((i) => said[name][i].kinds[0] === rows[i].label).length; print(`- ${name}: ${hit} of ${at.length} (${((100 * hit) / at.length).toFixed(1)}%)`); }
print("\n### Paired, all programs");
for (const [a, b] of [["active engine", "rules"], ["active engine with model", "active engine"]]) { print(`- right or useful: ${pair(a, b, ["right", "useful"], wrongs)}`); print(`- misleading, accused or named without a kind: ${pair(a, b, ["misleading", "accused", "named"])}`); }
const e = said["active engine"], one = rows.map((_, i) => i).filter((i) => KINDS.includes(rows[i].label));
print("\n### Precision and recall by kind, active engine, one mistake\n\n| Kind | Programs | Right | Offered in a question | Named wrongly for others |\n|---|---|---|---|---|");
for (const k of KINDS) print(`| ${k} | ${one.filter((i) => rows[i].label === k).length} | ${one.filter((i) => rows[i].label === k && e[i].say === "one" && e[i].kinds[0] === k).length} | ${one.filter((i) => rows[i].label === k && e[i].say === "ask" && e[i].kinds.includes(k)).length} | ${one.filter((i) => rows[i].label !== k && e[i].say === "one" && e[i].kinds[0] === k).length} |`);
const tests = e.filter((x) => x.tests).map((x) => x.tests).sort((a, b) => a - b);
print(`\n- Tests needed until no further test helps: median ${tests[tests.length >> 1]}, most ${tests.at(-1)}, of ${Math.min(...pl.map((p) => p.tests.length))} to ${Math.max(...pl.map((p) => p.tests.length))} available`);
print(`- Time for one diagnosis without running the program: ${["rules", "active engine"].map((k) => `${k} ${ms[k].toFixed(1)} ms`).join(", ")}`);
const s = shares[chosen], bins = [0, 0.4, 0.6, 0.8, 1.01];
print(`- Calibration of ${chosen}: ${bins.slice(0, -1).map((lo, b) => { const at = one.filter((i) => { const x = top(s[i])[0][1]; return x >= lo && x < bins[b + 1]; }); return `share ${lo} to ${Math.min(1, bins[b + 1])}: ${at.filter((i) => top(s[i])[0][0] === rows[i].label).length} right of ${at.length}`; }).join("; ")}`);
print("\n### Every miss of the active engine\n");
rows.forEach((r, i) => { if (["misleading", "accused", "named", "unknown", "partly"].includes(v["active engine"][i])) print(`- ${r.file} ${r.n} ${r.id}: ${r.label}, ${v["active engine"][i]}${e[i].kinds.length ? ` (${e[i].kinds.join(", ")})` : ""}`); });
writeFileSync(process.argv[3], JSON.stringify({ rows: rows.map(({ file, n, id, label, group }) => ({ file, n, id, label, group })), said: Object.fromEntries(Object.entries(said).map(([k, a]) => [k, a.map(({ say, kinds, tests }) => ({ say, kinds, tests }))])), verdict: v }));
writeFileSync(process.argv[3].replace(".json", ".md"), report.join("\n") + "\n");
