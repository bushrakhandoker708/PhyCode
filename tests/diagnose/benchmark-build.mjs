// Turns the frozen benchmark.txt into benchmark.json and checks it. Run: node --no-warnings --experimental-strip-types tests/diagnose/benchmark-build.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { ALLOWED } from "../../src/mission/mentor.ts";

const at = (name) => new URL(name, import.meta.url);
/** "2" builds the second frozen set. */
const which = process.argv.includes("2") ? "benchmark2" : "benchmark";
const ideas = fs.readFileSync(at(`./${which}.txt`), "utf8").split(/\r?\n/).filter((line) => line.trim() && !line.startsWith("#"));
const rows = [];
ideas.forEach((line, idea) => {
  const [finding, expect, en, bn, banglish, extra] = line.split(" | ");
  assert.ok(banglish && extra === undefined, line);
  assert.ok(ALLOWED[finding]?.includes(expect), `${finding} does not allow ${expect}: ${en}`);
  for (const [lang, text] of Object.entries({ en, bn, banglish })) rows.push({ idea, finding, expect, lang, text });
});
// No sentence may also be in any older file: that would test memory, not reading.
const clean = (text) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
const old = new Map();
for (const name of ["train.json", "sealed.json", "uncertainty-dev.json", "uncertainty-test.json", ...(which === "benchmark2" ? ["benchmark.json"] : [])])
  JSON.stringify(JSON.parse(fs.readFileSync(at(`./${name}`), "utf8")), (key, value) => (key === "text" && old.set(clean(value), name), value));
const seen = rows.filter((row) => old.has(clean(row.text)));
if (seen.length) console.log("ALSO IN AN OLDER FILE", seen);
assert.equal(seen.length, 0);
fs.writeFileSync(at(`./${which}.json`), JSON.stringify({
  about: which === "benchmark2" ? "Second frozen test set, written on 24 Dec 2026 and committed before any new training example was written and before any method was run on it. The writer (Claude) had seen the misses of model v1 on benchmark.json, and also wrote the training examples of v2 afterwards, so a gain on this set can be too high. AI-written, not real students. Do not change it or tune on it." : "Frozen test set for the four-way benchmark, written on 24 Dec 2026 and committed before any method was run on it. Written by an AI assistant (Claude) in a session that had seen only the first few lines of train.json and part of sealed.json, so it is less tied to the training wording than sealed.json, but it is still AI-written and the labels are the writer's own. Not real students. Each idea is written in English, Bengali and Banglish. Do not change it or tune on it.",
  source: "synthetic, AI-written", rows }, null, 1) + "\n");
const count = (key) => rows.reduce((all, row) => ({ ...all, [row[key]]: (all[row[key]] ?? 0) + 1 }), {});
console.log(ideas.length, "ideas,", rows.length, "sentences", count("expect"), count("lang"), count("finding"));
