// Compares ways of ranking on development questions only: node --experimental-strip-types tests/search/methods.mjs <folder with E5, or -> <questions...>
import fs from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { read as ideasOf } from "../../src/learn/words.ts";
import { rank, textsFor } from "../../src/learn/discover.ts";
import { read } from "./score.mjs";
const [e5, ...files] = process.argv.slice(2);
const rows = files.flatMap(read).filter((r) => r.kind === "core" && r.style !== "equation");
const docs = textsFor(); // [{ subject, text }]
const subjects = [...new Set(docs.map((d) => d.subject))];
const words = (t) => t.toLowerCase().match(/[a-z0-9]+|[\u0980-\u09ff]+/g) ?? [];
const letters = (t) => words(t).flatMap((w) => { const s = ` ${w} `; return Array.from({ length: Math.max(0, s.length - 2) }, (_, i) => s.slice(i, i + 3)); });
const ideas = (t) => { const r = ideasOf(t); return [...r.ideas, ...r.unknown]; };
function bm25(cut) {
  const list = docs.map((d) => cut(d.text)), mean = list.reduce((s, l) => s + l.length, 0) / list.length, df = new Map();
  for (const l of list) for (const w of new Set(l)) df.set(w, (df.get(w) ?? 0) + 1);
  return (q) => best(list.map((l) => [...new Set(cut(q))].reduce((s, w) => { const n = l.filter((x) => x === w).length; return s + (n ? (Math.log(1 + (list.length - df.get(w) + 0.5) / (df.get(w) + 0.5)) * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * l.length) / mean)) : 0); }, 0)));
}
const best = (scores) => { const top = new Map(); docs.forEach((d, i) => { if (scores[i] > 0) top.set(d.subject, Math.max(top.get(d.subject) ?? 0, scores[i])); }); return [...top].sort((a, b) => b[1] - a[1]).map(([s]) => s); };
const frames = (q) => [...new Set(rank(q).list.map((l) => l.frame.subject))];
const rrf = (...lists) => subjects.map((s) => [s, lists.reduce((sum, l) => sum + (l.includes(s) ? 1 / (10 + l.indexOf(s)) : 0), 0)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).map(([s]) => s);
const methods = { "BM25, plain words": bm25(words), "letters (3)": bm25(letters), "BM25, ideas": bm25(ideas), "frames": frames };
methods["frames + letters, fused"] = (q) => rrf(frames(q), methods["letters (3)"](q));
if (e5 !== "-") {
  const hf = await import(pathToFileURL(createRequire(path.join(e5, "x.js")).resolve("@huggingface/transformers")).href), { pipeline, env } = hf.env ? hf : hf.default;
  env.cacheDir = path.join(e5, "models"); env.allowRemoteModels = false;
  const model = await pipeline("feature-extraction", "Xenova/multilingual-e5-small", { dtype: "q8" });
  const embed = async (list, kind) => (await model(list.map((t) => `${kind}: ${t}`), { pooling: "mean", normalize: true })).tolist();
  const d = []; for (let i = 0; i < docs.length; i += 16) d.push(...await embed(docs.slice(i, i + 16).map((x) => x.text), "passage"));
  const q = new Map(); for (const r of rows) q.set(r.text, (await embed([r.text], "query"))[0]);
  methods["multilingual E5 (118 MB)"] = (t) => best(d.map((v) => v.reduce((s, x, i) => s + x * q.get(t)[i], 0)));
  methods["frames + E5, fused"] = (t) => rrf(frames(t), methods["multilingual E5 (118 MB)"](t));
}
const styles = [...new Set(rows.map((r) => r.style))];
for (const [name, method] of Object.entries(methods)) {
  const at = [], ms = [];
  for (const r of rows) { const t = performance.now(); const list = method(r.text); ms.push(performance.now() - t); at.push(list.findIndex((s) => r.want.includes(s))); }
  const share = (test) => (at.filter(test).length / at.length).toFixed(3); ms.sort((a, b) => a - b);
  console.log(name.padEnd(28), "top1", share((i) => i === 0), "top3", share((i) => i >= 0 && i < 3), "MRR", (at.reduce((s, i) => s + (i < 0 ? 0 : 1 / (i + 1)), 0) / at.length).toFixed(3), "p95 ms", ms[Math.floor(ms.length * 0.95)].toFixed(1), styles.map((s) => `${s} ${rows.filter((r, i) => r.style === s && at[i] === 0).length}/${rows.filter((r) => r.style === s).length}`).join(", "));
}
