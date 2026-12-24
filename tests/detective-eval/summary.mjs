// The same table for the language model, from its saved answers. Hybrid with Gemma = rules when they name a kind, otherwise Gemma with the measurements.
// Run: node --no-warnings --experimental-strip-types tests/detective-eval/summary.mjs
import { readFileSync } from "node:fs";
const at = (f) => JSON.parse(readFileSync(new URL(`../../docs/evidence-2026-12-24/detective/${f}`, import.meta.url), "utf8"));
const g = at("gemma.json"), s = at("first-score.json");
const kinds = ["factor", "power", "part", "units", "brackets", "special", "unused", "swapped"];
if (g.length !== 114 || g.some((r, i) => r.n !== s.labels[i].n)) throw new Error("not the same programs");
const rules = s.said["rules only"];
const ways = { ...s.said, "Gemma, code only": g.map((r) => r.code.kind), "Gemma, code and measurements": g.map((r) => r.both.kind), "rules, then Gemma": g.map((r, i) => (rules[i] !== "?" ? rules[i] : r.both.kind === "ok" ? "?" : r.both.kind)) };
const L = s.labels;
console.log("| Way | Kind right, of 89 | Macro F1 | Wrong name | Says it does not know | Calls it right | New, of 38 | Transfer, of 16 | Unknown: asks, of 12 | Valid accused, of 13 |\n|---|---|---|---|---|---|---|---|---|---|");
for (const [name, a] of Object.entries(ways)) {
  const w = L.map((r, i) => [r, a[i]]).filter(([r]) => kinds.includes(r.label));
  const c = (f) => w.filter(f).length;
  const f1 = kinds.map((k) => (2 * c(([r, x]) => r.label === k && x === k)) / (a.filter((x) => x === k).length + c(([r]) => r.label === k))).reduce((x, y) => x + y) / 8;
  const hit = c(([r, x]) => r.label === x);
  console.log(`| ${name} | ${hit} (${Math.round((100 * hit) / 89)}%) | ${f1.toFixed(2)} | ${c(([r, x]) => kinds.includes(x) && x !== r.label)} | ${c(([, x]) => x === "?")} | ${c(([, x]) => x === "ok")} | ${c(([r, x]) => r.group === "new" && r.label === x)} | ${c(([r, x]) => r.group === "transfer" && r.label === x)} | ${L.filter((r, i) => r.group === "unknown" && a[i] === "?").length} | ${L.filter((r, i) => r.group === "valid" && kinds.includes(a[i])).length} |`);
}
for (const k of ["code", "both"]) { const t = g.map((r) => r[k].ms).sort((x, y) => x - y); console.log(k, "median", t[57], "ms, 95th percentile", t[108], "ms"); }
const fixed = L.map((r, i) => [r, s.said.hybrid[i], rules[i]]);
console.log("small model changed the rules' silence:", fixed.filter(([, h, r]) => h !== r).length, "right", fixed.filter(([l, h, r]) => h !== r && h === l.label).length);
