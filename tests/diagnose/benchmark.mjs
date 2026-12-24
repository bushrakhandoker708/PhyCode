// The four-way benchmark on the frozen synthetic set. Run: npm run benchmark:diagnose
import crypto from "node:crypto";
import fs from "node:fs";
import { EXTRA, METHODS, STEPS, difference, latency, measure, model, table } from "./methods.mjs";

/** --set=benchmark and --set=benchmark2 score the older frozen sets, made for models v1 and v2. */
const set = process.argv.find((arg) => /^--set=benchmark[23]?$/.test(arg))?.slice(6) ?? "benchmark3";
const file = new URL(`./${set}.json`, import.meta.url);
const { rows, source } = JSON.parse(fs.readFileSync(file, "utf8"));
const LANGS = [["en", "English"], ["bn", "Bengali"], ["banglish", "Banglish"]];
const results = {}, picks = {};
for (const [name, method] of Object.entries({ ...METHODS, ...EXTRA })) {
  picks[name] = rows.map(method);
  results[name] = { all: measure(rows, picks[name]), latency: latency(rows, method) };
  for (const [lang] of LANGS) {
    const at = rows.flatMap((row, i) => (row.lang === lang ? [i] : []));
    results[name][lang] = measure(at.map((i) => rows[i]), at.map((i) => picks[name][i]));
  }
}
const combined = "Combined (Phi Diagnose as shipped)";
const differences = Object.fromEntries(Object.keys(METHODS).filter((name) => name !== combined).map((name) => [`${combined} minus ${name}`, difference(rows, picks[combined], picks[name])]));
const sha256 = crypto.createHash("sha256").update(JSON.stringify(rows)).digest("hex");
console.log(table(results, LANGS));
console.log("\nRecall by step");
for (const name of Object.keys(METHODS)) console.log(name.padEnd(36), STEPS.map((step) => `${step} ${results[name].all.recall[step].toFixed(2)}`).join("  "));
console.log("\nAccuracy difference, 95% range over ideas", differences);
console.log("\nCombined: rows are the right step, columns the chosen one", STEPS.join(" "));
results[combined].all.confusion.rowsTruthColumnsChosen.forEach((row, i) => console.log(STEPS[i].padEnd(10), row.map((n) => String(n).padStart(3)).join(" ")));
if (process.argv.includes("--misses")) rows.forEach((row, i) => picks[combined][i] !== row.expect && console.log(row.expect.padEnd(10), picks[combined][i].padEnd(10), row.lang.padEnd(9), row.text));
const out = process.argv.find((arg) => arg.startsWith("--out="))?.slice(6);
if (out) fs.writeFileSync(out, JSON.stringify({ about: `Four-way benchmark on tests/diagnose/${set}.json (synthetic, AI-written, not real students).`, source, rowsSha256: sha256, model: { version: model.version, trained: model.trained }, results, differences, picks: rows.map((row, i) => ({ ...row, picks: Object.fromEntries(Object.keys(picks).map((name) => [name, picks[name][i]])) })) }, null, 1) + "\n");
