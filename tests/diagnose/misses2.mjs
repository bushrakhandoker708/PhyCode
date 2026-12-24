/** Every miss of model v2 on the frozen benchmark2.json beside v1's choice, sorted by cause, with paired uncertainty. --write saves the report. Nothing here trains or tunes. */
import fs from "node:fs";
import { diagnose, wordTokens } from "../../src/mission/diagnoseModel.ts";
const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), "utf8"));
const [v1, v2] = [1, 2].map((v) => read(`../../public/models/phi-diagnose-v${v}.json`));
const known = new Set(v2.words.terms);
/** Read by hand, idea by idea. The rest follows from what the model did. */
const HAND = { 1: "Ambiguous explanation", 8: "Ambiguous explanation", 50: "Ambiguous explanation", 59: "Contradictory explanation", 60: "Contradictory explanation", 63: "Several misconceptions at once", 64: "Several misconceptions at once", 56: "Off topic", 68: "Off topic" };
/** Labels that another careful reader could give differently. They stay as frozen. */
const DOUBT = { 1: "“which end moves” would also be fair", 25: "asks about the range after one success, so “slowest, not just any” is close", 43: "returning mid is also about which end to return", 60: "“which end moves” would also be fair: the student is unsure exactly there" };
const rows = read("./benchmark2.json").rows.map((row) => {
  const old = diagnose(v1, row.text, row.finding), now = diagnose(v2, row.text, row.finding);
  const words = wordTokens(row.text.toLowerCase());
  return { ...row, old: old.step, now: now.step, reason: now.reason, unknown: words.filter((w) => !known.has(w)).length / (words.length || 1) };
});
const misses = rows.filter((r) => r.now !== r.expect);
for (const r of misses)
  r.cause = HAND[r.idea] ?? (r.lang !== "en" && !misses.some((o) => o.idea === r.idea && o.lang === "en") ? "Only the Bengali or Banglish version failed"
    : r.now === "clarify" ? `Asked although the idea was clear (${r.expect === "energy" ? "physics" : "algorithm"})`
      : r.expect === "energy" ? "Physics idea read as algorithm" : "Algorithm idea read wrongly");
const n = (list, test) => list.filter(test).length;
const groups = [...new Set(misses.map((r) => r.cause))].map((cause) => [cause, misses.filter((r) => r.cause === cause)]).sort((a, b) => b[1].length - a[1].length);
const better = rows.filter((r) => r.old !== r.expect && r.now === r.expect), worse = rows.filter((r) => r.old === r.expect && r.now !== r.expect);
/** Exact two-sided McNemar test on the sentences that changed. */
const m = better.length + worse.length;
let p = 0, c = 1;
for (let k = 0; k <= Math.min(better.length, worse.length); k++) { p += c; c = (c * (m - k)) / (k + 1); }
p = Math.min(1, (2 * p) / 2 ** m);
/** Whole ideas are drawn again, not sentences, because three translations of one idea are not three independent tests. */
const ideas = [...new Set(rows.map((r) => r.idea))].map((id) => rows.filter((r) => r.idea === id).reduce((s, r) => s + (r.now === r.expect) - (r.old === r.expect), 0));
let seed = 7;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const draws = Array.from({ length: 10000 }, () => ideas.reduce((s) => s + ideas[Math.floor(random() * ideas.length)], 0)).sort((a, b) => a - b);
const pct = (a, b) => `${a}/${b} (${((100 * a) / b).toFixed(1)}%)`;
const selective = (key) => {
  const taught = rows.filter((r) => r[key] !== "clarify"), right = n(taught, (r) => r[key] === r.expect);
  return [pct(n(rows, (r) => r[key] === r.expect), rows.length), pct(right, taught.length), pct(taught.length, rows.length), pct(rows.length - taught.length, rows.length), pct(taught.length - right, rows.length)];
};
const [a, b] = [selective("old"), selective("now")];
const table = (key) => [...new Set(rows.map((r) => r[key]))].map((id) => { const part = rows.filter((r) => r[key] === id); return `| ${id} | ${n(part, (r) => r.old === r.expect)}/${part.length} | ${n(part, (r) => r.now === r.expect)}/${part.length} | ${n(better, (r) => r[key] === id)} | ${n(worse, (r) => r[key] === id)} |`; }).join("\n");
const text = `# The 68 mistakes of model v2, and v1 against v2 case by case

24 Dec 2026. \`tests/diagnose/benchmark2.json\`: 70 ideas in three languages, 210 sentences, AI-written, frozen before v2 was trained. **These numbers can't be compared with the earlier 180-sentence or 80-sentence tests:** other sentences, other difficulty.

## Old against new, on the same 210 sentences

| | v1 | v2 |
|---|---|---|
| Right | ${a[0]} | ${b[0]} |
| Right among the cases where it taught | ${a[1]} | ${b[1]} |
| Coverage: how often it taught | ${a[2]} | ${b[2]} |
| How often it asked instead | ${a[3]} | ${b[3]} |
| Wrong teaching step, of all sentences | ${a[4]} | ${b[4]} |

- v2 repaired ${better.length} sentences and broke ${worse.length}. Net ${better.length - worse.length}.
- Exact McNemar test on the ${m} changed sentences: p = ${p.toFixed(4)}. It treats translations as independent, so it is too confident.
- Drawing whole ideas again (10,000 times): the net gain is between ${draws[250]} and ${draws[9750]} sentences in 95% of the draws.
- The same AI wrote this test and v2's training examples. The gain with real students can be smaller.

| Right step | v1 | v2 | Repaired | Broken |
|---|---|---|---|---|
${table("expect")}

| Language | v1 | v2 | Repaired | Broken |
|---|---|---|---|---|
${table("lang")}

## Why v2 missed 68

One main cause each. Ambiguous, contradictory, several and off topic were read by hand; the others follow from what the model did.

| Main cause | Misses | English | Bengali | Banglish | v1 was right |
|---|---|---|---|---|---|
${groups.map(([name, part]) => `| ${name} | ${part.length} | ${["en", "bn", "banglish"].map((l) => n(part, (r) => r.lang === l)).join(" | ")} | ${n(part, (r) => r.old === r.expect)} |`).join("\n")}

- **Clarification decisions:** ${n(misses, (r) => r.now === "clarify")} of the 68 are a question that was not needed. ${n(misses, (r) => r.now !== "clarify" && r.expect === "clarify")} are a step where Phi should have asked. ${n(misses, (r) => r.now !== "clarify" && r.expect !== "clarify")} are one step in place of another.
- **New words:** in ${n(misses, (r) => r.unknown >= 1 / 3)} of the 68, at least a third of the words were not in the training set.
- **Labels in doubt:** ${n(misses, (r) => DOUBT[r.idea])} misses, from ${new Set(misses.filter((r) => DOUBT[r.idea]).map((r) => r.idea)).size} ideas (${Object.entries(DOUBT).map(([id, why]) => `idea ${id}: ${why}`).join("; ")}). The frozen labels were not changed, and the score was not corrected for them.

## What v2 broke

| Language | Sentence | Right step | v1 | v2 |
|---|---|---|---|---|
${worse.map((r) => `| ${r.lang} | ${r.text} | ${r.expect} | ${r.old} | ${r.now} |`).join("\n")}

## Every miss

| Idea | Main cause | Language | Sentence | Right step | v1 | v2 |
|---|---|---|---|---|---|---|
${groups.flatMap(([name, part]) => part.map((r) => `| ${r.idea} | ${name} | ${r.lang} | ${r.text} | ${r.expect} | ${r.old} | ${r.now}${r.reason ? ` (${r.reason})` : ""} |`)).join("\n")}

\`node --no-warnings --experimental-strip-types tests/diagnose/misses2.mjs --write\`
`;
if (process.argv.includes("--write")) fs.writeFileSync(new URL("../../docs/evidence-2026-12-24/diagnose/MISSES-V2.md", import.meta.url), text);
console.log(text.split("## What v2 broke")[0]);
