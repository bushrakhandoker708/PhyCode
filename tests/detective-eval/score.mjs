// Scores rules only, model only and hybrid on frozen.txt. The choices below were fixed before the first run:
// the hybrid takes the rules first, then the model that reads the numbers of the run, otherwise it says "I do not know".
// Run: node --no-warnings --experimental-strip-types tests/detective-eval/score.mjs <model.json> [out.json]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { correct, problem } from "../../src/problems/catalog.ts";
import { detect, plan } from "../../src/problems/detective.ts";
import { features } from "./evidence.ts";
import { read, runAll } from "./lib.mjs";

const text = readFileSync(new URL("frozen.txt", import.meta.url), "utf8").replace(/\r/g, "");
const hash = createHash("sha256").update(text).digest("hex");
if (!readFileSync(new URL("frozen.sha256", import.meta.url), "utf8").startsWith(hash)) throw new Error("frozen.txt was changed");
const { models } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const TOKEN = /\*\*|\/\/|<=|>=|==|[A-Za-z_]+|\d+\.?\d*|[-+*/()<>]/g;
function vector(m, kind, code, x) {
  if (kind === "numbers") return x;
  const t = code.match(TOKEN) ?? [], index = (m.map ??= new Map(m.terms.map((term, i) => [term, i])));
  const v = new Float64Array(m.terms.length);
  for (let n = 1; n <= 3; n++) for (let i = 0; i + n <= t.length; i++) { const k = index.get(t.slice(i, i + n).join(" ")); if (k !== undefined) v[k]++; }
  let norm = 0;
  for (let k = 0; k < v.length; k++) if (v[k]) (v[k] = (1 + Math.log(v[k])) * m.idf[k]), (norm += v[k] ** 2);
  norm = Math.sqrt(norm) || 1;
  return Float64Array.from(v, (a) => a / norm);
}
function model(kind, code, x) {
  const m = models[kind], v = vector(m, kind, code, x);
  const s = m.coef.map((row, c) => row.reduce((sum, w, i) => sum + w * (v[i] ?? 0), m.intercept[c]));
  const order = s.map((_, i) => i).sort((a, b) => s[b] - s[a]);
  return s[order[0]] - s[order[1]] >= m.limit ? m.classes[order[0]] : "?";
}
const rows = read("frozen.txt");
const t0 = performance.now();
const results = runAll(rows);
const pythonMs = (performance.now() - t0) / rows.length;
const WAYS = {
  "rules only": (f) => (!f ? "ok" : f.category ?? "?"),
  "model only, reads the code": (f, code, x) => model("code", code, x),
  "model only, reads the run": (f, code, x) => model("numbers", code, x),
  "hybrid": (f, code, x) => { if (!f) return "ok"; if (f.category) return f.category; const m = model("numbers", code, x); return m === "ok" ? "?" : m; },
};
const kinds = ["factor", "power", "part", "units", "brackets", "special", "unused", "swapped"];
const said = {}, table = [], ms = {};
const plans = rows.map((r) => plan(problem(r.id)));
for (const [name, way] of Object.entries(WAYS)) {
  const start = performance.now();
  said[name] = rows.map((r, i) => {
    const p = problem(r.id), needsRules = !name.startsWith("model"), needsRun = name !== "rules only" && !name.endsWith("code");
    return way(needsRules ? detect(p, plans[i], results[i]) : null, r.code, needsRun ? features(p, plans[i], results[i]) : null);
  });
  ms[name] = (performance.now() - start) / rows.length;
}
const wrongOnes = rows.map((r, i) => [r, i]).filter(([r]) => kinds.includes(r.label));
const pct = (a, b) => `${a}/${b} (${Math.round((100 * a) / b)}%)`;
function interval(flags) {
  let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32), out = [];
  for (let b = 0; b < 4000; b++) { let k = 0; for (let i = 0; i < flags.length; i++) k += flags[Math.floor(r() * flags.length)]; out.push(k / flags.length); }
  out.sort((a, b) => a - b); return [out[100], out[3899]].map((x) => Math.round(100 * x));
}
for (const name of Object.keys(WAYS)) {
  const a = said[name], hit = wrongOnes.filter(([r, i]) => a[i] === r.label), named = wrongOnes.filter(([, i]) => kinds.includes(a[i]));
  const f1 = kinds.map((k) => { const tp = rows.filter((r, i) => r.label === k && a[i] === k).length, all = a.filter((x) => x === k).length, real = rows.filter((r) => r.label === k).length; return tp ? (2 * tp) / (all + real) : 0; });
  const of = (g) => { const list = rows.map((r, i) => [r, i]).filter(([r]) => r.group === g); return pct(list.filter(([r, i]) => a[i] === (g === "unknown" ? "?" : r.label)).length, list.length); };
  const ci = interval(wrongOnes.map(([r, i]) => Number(a[i] === r.label)));
  table.push({ way: name, "kind right (89 wrong programs)": `${pct(hit.length, 89)}, 95% ${ci[0]} to ${ci[1]}`, "macro F1": +(f1.reduce((x, y) => x + y) / 8).toFixed(2), "right when it names one": pct(hit.length, named.length), "wrong name": named.length - hit.length, "says it does not know": wrongOnes.filter(([, i]) => a[i] === "?").length, "calls it right": wrongOnes.filter(([, i]) => a[i] === "ok").length,
    known: of("known"), new: of("new"), transfer: of("transfer"), "unknown: asks": of("unknown"), "valid: accuses": rows.filter((r, i) => r.group === "valid" && kinds.includes(a[i])).length, "ms per program": +ms[name].toFixed(3) });
}
for (const row of table) { console.log(`\n${row.way}`); for (const [k, v] of Object.entries(row).slice(1)) console.log(`  ${k}: ${v}`); }
// Counterexamples: is there one for every wrong program, and is the program really wrong there?
let shown = 0, true_ = 0, proved = 0, provedRight = 0, provedWrong = [];
const wrongPrograms = rows.map((r, i) => [r, i]).filter(([r]) => r.label !== "ok");
for (const [r, i] of wrongPrograms) {
  const p = problem(r.id), f = detect(p, plans[i], results[i]);
  if (!f) continue;
  shown++;
  const again = runAll([r])[0][plans[i].tests.findIndex((t) => JSON.stringify(t.args) === JSON.stringify(f.test.args))];
  if (again.error || !correct(p, again.result, f.test)) true_++;
  if (f.sure === "proved") { proved++; f.category === r.label ? provedRight++ : provedWrong.push(`${r.n} ${r.id} ${r.label}, named ${f.category}: ${f.slips.map((s) => s.id)}`); }
}
console.log(`\ncounterexamples: shown for ${shown} of ${wrongPrograms.length} wrong programs, confirmed by a second run in ${true_}`);
console.log(`a cause named as proved: ${proved}, kind agrees with the label in ${provedRight}`, provedWrong);
console.log(`running a program on all cases in CPython: ${pythonMs.toFixed(1)} ms (the browser's Python is slower)`);
console.log("\nfailures of the hybrid:");
rows.forEach((r, i) => { const want = r.label === "none" ? "?" : r.label; if (said.hybrid[i] !== want) console.log(`  ${r.n} ${r.id} [${r.group}] is ${r.label}, said ${said.hybrid[i]}`); });
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({ sha256: hash, table, said, labels: rows.map(({ n, id, label, group }) => ({ n, id, label, group })) }, null, 1));
