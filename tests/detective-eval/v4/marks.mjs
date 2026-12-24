// The four pass marks of PROTOCOL.md, for the older rules and the search. Written before the programs of the fourth test are read.
// node --no-warnings --experimental-strip-types tests/detective-eval/v4/marks.mjs <file of programs> [out.json]
import { writeFileSync } from "node:fs";
import { read } from "../lib.mjs";
import { run } from "../v2/check.mjs";
import { active, rules } from "../v2/ways.mjs";
const rows = read(process.argv[2]), { pl, res } = run(rows);
const said = { rules: rows.map((r, i) => rules(r.id, pl[i], res[i])), search: rows.map((r, i) => active(r.id, pl[i], res[i], r.code)) };
const mistake = (r) => r.label !== "ok" && r.label !== "none";
const verdict = (r, { say, kinds }) => (say === "ok" || !kinds.length || say === "?" ? "silent" : mistake(r) && kinds.some((k) => r.label.split("+").includes(k)) ? "right" : "wrong");
const v = Object.fromEntries(Object.entries(said).map(([k, a]) => [k, rows.map((r, i) => verdict(r, a[i]))]));
const exact = (b, c) => { const n = b + c; let p = 0, x = 1; for (let k = 0; k <= Math.min(b, c); k++) (p += x), (x = (x * (n - k)) / (k + 1)); return n ? Math.min(1, (2 * p) / 2 ** n) : 1; };
const only = (a, b, word) => rows.filter((_, i) => v[a][i] === word && v[b][i] !== word).length;
const count = (way, word, f = () => true) => rows.filter((r, i) => f(r) && v[way][i] === word).length;
const accused = (way) => rows.filter((r, i) => r.label === "ok" && said[way][i].say !== "ok").length;
const n = (f) => rows.filter(f).length, asks = said.search.filter((x) => x.say === "ask"), mean = asks.length ? asks.reduce((a, x) => a + x.kinds.length, 0) / asks.length : 0;
const more = only("search", "rules", "right"), less = only("rules", "search", "right"), p2 = exact(more, less), worse = only("search", "rules", "wrong"), better = only("rules", "search", "wrong"), p3 = exact(worse, better);
const out = [
  `${rows.length} programs: ${n((r) => mistake(r) && !r.label.includes("+"))} with one mistake, ${n((r) => r.label.includes("+"))} with two, ${n((r) => r.label === "none")} of no kind, ${n((r) => r.label === "ok")} right`,
  "", "| Way | Pointed right | Pointed wrong | of these, no kind | Silent on a mistake | Right programs accused |", "|---|---|---|---|---|---|",
  ...["rules", "search"].map((w) => `| ${w} | ${count(w, "right")} of ${n(mistake)} | ${count(w, "wrong")} | ${count(w, "wrong", (r) => r.label === "none")} | ${count(w, "silent", mistake)} | ${accused(w)} |`),
  "", `1. No right program accused: ${accused("search") ? "missed" : "met"}`,
  `2. Points right more often: ${more > less && p2 < 0.05 ? "met" : "missed"} (only the search ${more}, only the rules ${less}, p = ${p2.toPrecision(2)})`,
  `3. Points wrong less often: ${better > worse && p3 < 0.05 ? "met" : "missed"} (only the search ${worse}, only the rules ${better}, p = ${p3.toPrecision(2)})`,
  `4. At most two kinds in a question: ${mean <= 2 ? "met" : "missed"} (${mean.toFixed(2)} on average in ${asks.length} questions)`,
  "", "Not pointed right by the search:", ...rows.flatMap((r, i) => (v.search[i] === "wrong" || (mistake(r) && v.search[i] === "silent") ? [`- ${r.n} ${r.id}: ${r.label}, ${v.search[i]}${said.search[i].kinds.length ? ` (${said.search[i].kinds.join(", ")})` : ""}`] : [])),
];
console.log(out.join("\n"));
if (process.argv[3]) { writeFileSync(process.argv[3], JSON.stringify({ rows: rows.map(({ n, id, label }) => ({ n, id, label })), said, verdict: v })); writeFileSync(process.argv[3].replace(".json", ".md"), out.join("\n") + "\n"); }
