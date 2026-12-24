/** Sorts model v1's 48 misses on benchmark.json into reakha's categories. The reading of each idea is by hand (below), the rest is counted. Run with --write to save the report. */
import fs from "node:fs";
import { diagnose, wordTokens } from "../../src/mission/diagnoseModel.ts";
const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), "utf8"));
const [v1, v2] = [1, 2].map((v) => read(`../../public/models/phi-diagnose-v${v}.json`));
const { rows } = read("./benchmark.json");
const known = new Set(v1.words.terms);
/** Read by hand, idea by idea: what makes the sentence hard. Everything else follows from the picks. */
const HAND = {
  0: "Two ideas in one answer", 56: "Contradicts itself", 57: "Label can be questioned",
  24: "Words conflict with what the run showed",
  50: "Vague or off topic", 51: "Vague or off topic", 55: "Vague or off topic", 59: "Vague or off topic",
};
const list = rows.map((row) => ({ ...row, got: diagnose(v1, row.text, row.finding), now: diagnose(v2, row.text, row.finding).step })).filter((row) => row.got.step !== row.expect);
for (const row of list) {
  const tokens = wordTokens(row.text.toLowerCase());
  row.unknown = tokens.filter((w) => !known.has(w)).length / (tokens.length || 1);
  const englishRight = !list.some((other) => other.idea === row.idea && other.lang === "en");
  row.category = HAND[row.idea] ??
    (row.lang !== "en" && englishRight ? "Only the Bengali or Banglish version failed"
      : row.got.step === "clarify" ? (row.unknown >= 1 / 3 ? "New words: asked although the idea was clear" : "Known words: asked although the idea was clear")
        : row.got.step === "energy" ? "Read as physics, but it was about the algorithm" : "Wrong algorithm step");
}
const groups = Object.entries(list.reduce((all, row) => ({ ...all, [row.category]: [...(all[row.category] ?? []), row] }), {})).sort((a, b) => b[1].length - a[1].length);
const lang = (part, id) => part.filter((row) => row.lang === id).length;
const text = `# Why model v1 missed 48 of 180

24 Dec 2026, \`tests/diagnose/benchmark.json\`, frozen and not changed. Each miss is in one group. Eight ideas were read by hand; the rest are sorted by what the model did. "Right in v2" is not a fair test of v2, because these misses had been seen before v2 was trained.

| Main reason | Misses | English | Bengali | Banglish | Right in v2 |
|---|---|---|---|---|---|
${groups.map(([name, part]) => `| ${name} | ${part.length} | ${lang(part, "en")} | ${lang(part, "bn")} | ${lang(part, "banglish")} | ${part.filter((row) => row.now === row.expect).length} |`).join("\n")}
| **All** | **${list.length}** | ${lang(list, "en")} | ${lang(list, "bn")} | ${lang(list, "banglish")} | ${list.filter((row) => row.now === row.expect).length} |

- **What a student would have felt:** ${list.filter((r) => r.got.step !== "clarify").length} of the 48 gave a wrong teaching step. ${list.filter((r) => r.got.step === "clarify").length} asked a question that was not needed, which wastes time but does not mislead.
- **New vocabulary** is part of most of them: in ${list.filter((r) => r.unknown >= 1 / 3).length} of the 48, at least a third of the words were not in the training set.
- **Labels that can be questioned:** idea 57 ("I move the top down, no wait, I move the bottom up") was marked "ask", but "which end moves" is a fair choice too. Idea 0 holds two ideas and the label names one. That is 4 of the 48 misses. The labels stay as they are, because the set is frozen.
- **Words against the run:** idea 24 says a crash means "go slower", but in that run the code moved the right end. Phi does not yet compare the two.

## Every miss

| Main reason | Language | Sentence | Right step | v1 chose | v2 chooses |
|---|---|---|---|---|---|
${groups.flatMap(([name, part]) => part.map((r) => `| ${name} | ${r.lang} | ${r.text.replace(/\|/g, "/")} | ${r.expect} | ${r.got.step} | ${r.now} |`)).join("\n")}

\`node --no-warnings --experimental-strip-types tests/diagnose/misses.mjs --write\`
`;
if (process.argv.includes("--write")) fs.writeFileSync(new URL("../../docs/evidence-2026-12-24/diagnose/MISSES-V1.md", import.meta.url), text);
console.log(text.split("## Every miss")[0]);
/** Accuracy when Phi chooses to teach, and how often it does. */
for (const name of ["benchmark", "benchmark2"]) for (const [v, model] of [[1, v1], [2, v2]]) {
  const all = read(`./${name}.json`).rows.map((row) => [row.expect, diagnose(model, row.text, row.finding).step]);
  const answered = all.filter(([, got]) => got !== "clarify"), right = answered.filter(([want, got]) => want === got).length;
  console.log(`${name} v${v}: right on ${right}/${answered.length} (${(100 * right / answered.length).toFixed(1)}%) of the cases it taught; it taught in ${answered.length}/${all.length} (${(100 * answered.length / all.length).toFixed(1)}%)`);
}
