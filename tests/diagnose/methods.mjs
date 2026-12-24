// The four ways of choosing Phi's teaching step, and the measures, shared by benchmark.mjs (synthetic) and human.mjs (real people).
// Every method uses what the product already ships. Nothing here is trained or tuned.
import fs from "node:fs";
import { diagnose } from "../../src/mission/diagnoseModel.ts";
import { ACTION_IDS, lexical } from "../../src/mission/mentor.ts";

const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), "utf8"));
export const STEPS = ACTION_IDS;
/** --model=1 or 2 scores another version than the one in the product. */
const version = process.argv.find((arg) => arg.startsWith("--model="))?.slice(8) ?? "3";
export const model = read(`../../public/models/phi-diagnose-v${version}.json`);
/** The same model with no idea what the run showed: every step is open. */
const blind = { ...model, allowed: Object.fromEntries(Object.keys(model.allowed).map((finding) => [finding, [...STEPS]])) };
/** The most common step for each finding in the training set: the best guess for someone who sees the run and not the words. */
const common = {};
for (const finding of Object.keys(model.allowed)) {
  const counts = {};
  for (const row of read("./train.json").rows) if (row.finding === finding) counts[row.label] = (counts[row.label] ?? 0) + 1;
  common[finding] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "clarify";
}

export const METHODS = {
  "Keywords": ({ text, finding }) => lexical(text, finding),
  "Run evidence only": ({ finding }) => common[finding],
  "Explanation only": ({ text, finding }) => diagnose(blind, text, finding).step,
  "Combined (Phi Diagnose as shipped)": ({ text, finding }) => diagnose(model, text, finding).step,
};
/** Without the rule that asks a question when the scores are not clear: shows what that rule costs and saves. */
export const EXTRA = {
  "Explanation only, never holding back": ({ text, finding }) => diagnose(blind, text, finding).best,
  "Combined, never holding back": ({ text, finding }) => diagnose(model, text, finding).best,
};

const share = (n, of) => (of ? n / of : null);
const round = (x) => (x === null ? null : Math.round(x * 1000) / 1000);

export function measure(rows, picks) {
  const n = rows.length;
  const right = picks.filter((pick, i) => pick === rows[i].expect).length;
  const asked = picks.filter((pick) => pick === "clarify").length;
  // A wrong intervention is a teaching step that is not the right one, including teaching when Phi should have asked.
  const wrong = picks.filter((pick, i) => pick !== "clarify" && pick !== rows[i].expect).length;
  const needless = picks.filter((pick, i) => pick === "clarify" && rows[i].expect !== "clarify").length;
  const present = STEPS.filter((step) => rows.some((row) => row.expect === step));
  const recall = {}, f1 = {};
  for (const step of present) {
    const truth = rows.filter((row) => row.expect === step).length;
    const chosen = picks.filter((pick) => pick === step).length;
    const hit = rows.filter((row, i) => row.expect === step && picks[i] === step).length;
    recall[step] = round(hit / truth);
    f1[step] = (2 * hit) / (truth + chosen);
  }
  return {
    n, right, accuracy: round(right / n),
    macroF1: round(present.reduce((sum, step) => sum + f1[step], 0) / present.length),
    recall, wrongInterventions: wrong, wrongInterventionRate: round(wrong / n),
    asked, abstentionRate: round(asked / n), needlessQuestions: needless,
    needlessQuestionRate: round(share(needless, rows.filter((row) => row.expect !== "clarify").length)),
    confusion: { labels: STEPS, rowsTruthColumnsChosen: STEPS.map((truth) => STEPS.map((step) => rows.filter((row, i) => row.expect === truth && picks[i] === step).length)) },
  };
}

export function latency(rows, method) {
  for (const row of rows) method(row); // Warm up first, so loading the vocabulary is not counted.
  const times = [];
  for (let k = 0; k < 20; k++) for (const row of rows) {
    const t0 = performance.now();
    method(row);
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  return { medianMs: round(times[Math.floor(times.length / 2)]), p95Ms: round(times[Math.floor(times.length * 0.95)]) };
}

/** A 95% range for the difference in accuracy between two methods, drawing whole ideas (or people), since sentences of one idea are not independent. */
export function difference(rows, a, b, draws = 5000) {
  const groups = Object.values(rows.reduce((all, row, i) => ({ ...all, [row.idea]: [...(all[row.idea] ?? []), (a[i] === row.expect) - (b[i] === row.expect)] }), {}));
  let seed = 20261224;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const all = [];
  for (let d = 0; d < draws; d++) {
    let sum = 0, n = 0;
    for (let k = 0; k < groups.length; k++) for (const v of groups[Math.floor(random() * groups.length)]) { sum += v; n++; }
    all.push(sum / n);
  }
  all.sort((x, y) => x - y);
  const values = groups.flat();
  return { mean: round(values.reduce((x, y) => x + y, 0) / values.length), low: round(all[Math.floor(draws * 0.025)]), high: round(all[Math.floor(draws * 0.975)]) };
}

export function table(results, langs) {
  const pct = (x) => (x === null ? "-" : `${(x * 100).toFixed(1)}%`);
  return [
    `| Method | Right | Macro F1 | Wrong step given | Asked a question | Asked needlessly | ${langs.map(([, name]) => name).join(" | ")} |`,
    `|---|---|---|---|---|---|${langs.map(() => "---|").join("")}`,
    ...Object.entries(results).map(([name, r]) => `| ${name} | ${r.all.right}/${r.all.n} (${pct(r.all.accuracy)}) | ${r.all.macroF1.toFixed(2)} | ${r.all.wrongInterventions} (${pct(r.all.wrongInterventionRate)}) | ${r.all.asked} (${pct(r.all.abstentionRate)}) | ${r.all.needlessQuestions} | ${langs.map(([id]) => (r[id] ? `${r[id].right}/${r[id].n}` : "-")).join(" | ")} |`),
  ].join("\n");
}
