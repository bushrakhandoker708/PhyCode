// The search: its answers exist, the development questions keep their level, and traps get no answer. Run: npm run test:search
import assert from "node:assert/strict";
import fs from "node:fs";
import { discover, missingAnswers, probe, textsFor } from "../../src/learn/discover.ts";
import { read as ideas } from "../../src/learn/words.ts";
import { read, score } from "./score.mjs";
const at = (name) => new URL(name, import.meta.url);
assert.deepEqual(missingAnswers(), []);
assert.ok(textsFor().every(({ text }) => text && !text.includes("undefined")));
for (const { places } of ["float", "orbit", "return", "binary search"].map(discover)) assert.ok(places.length && places.every(({ href }) => href.startsWith("/")));
// The same idea in three languages.
for (const [a, b, c] of [["ships float", "jahaj bhashe", "জাহাজ ভাসে"], ["rain", "brishti", "বৃষ্টি"], ["car brake", "gari brek", "গাড়ি ব্রেক"]])
  for (const other of [b, c]) assert.deepEqual(ideas(other).ideas.sort(), ideas(a).ideas.sort(), other);
assert.equal(discover("why does it rain?").answer.id, "rain");
assert.match(discover("why do ships float?").explained.text, /hollow/);
assert.equal(discover("what is gravity").explained.exact, false);
assert.equal(probe("v^2/(2a)").subjects[0], "braking");
assert.equal(probe("v = sqrt(2*G*M/r)").subjects[0], "escape");
for (const trap of ["rain coat discount", "escape room tickets", "sunflower oil price", "brake repair price", "why is the sky blue?", ""]) assert.ok(!discover(trap).sure && !discover(trap).maybe, trap);
const rows = ["dev.txt", "dev-gemma.txt", "dev-near.txt"].flatMap((name) => read(at(name)));
const { rows: out } = score(rows, probe), core = out.filter((r) => r.kind === "core"), none = out.filter((r) => r.kind !== "core");
assert.ok(core.filter((r) => r.first).length / core.length >= 0.84, "right answer first");
assert.ok(core.filter((r) => r.misleading).length <= 3 && none.filter((r) => r.sure).length <= 1, "misleading answers");
const old = score(read(at("test.txt")), probe);
assert.ok(parseInt(old.core.rightFirst) >= 105 && parseInt(old.core.misleading) <= 2, `regression set ${JSON.stringify(old.core)}`);
console.log(`search ok: development ${core.filter((r) => r.first).length}/${core.length} right first, regression ${old.core.rightFirst}`);
