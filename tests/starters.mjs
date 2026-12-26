// The questions that Phi offers before anything was asked: each one, in both languages, on every kind of page. None may end in "I do not know".
// Also: Phi's voice reads only what stands on the screen. Run: node --no-warnings --experimental-strip-types tests/starters.mjs
import assert from "node:assert/strict";
import { brakeRun } from "../src/labs/brake.ts";
import * as E from "../src/investigate/energy.ts";
import { CONCEPTS } from "../src/learn/concepts.ts";
import { ANYWHERE, starters } from "../src/phi/starters.ts";
import { converse, NEW_TALK } from "../src/phi/talk.ts";
import { existsSync, readFileSync } from "node:fs";
import { filesFor, SILENT, voice, voiceFor } from "../src/phi/voice.ts";

const car = { v: 20, D: 60, reaction: 0.7, a: 8 }, run = brakeRun({ ...car, wait: 2 });
const seek = { id: "escape-earth", count: 1024, budget: 10, first: 0.02, step: 0.02, unit: "km/s", tries: [] };
const energy = { id: E.ID, a: E.HEAVY, b: E.FAST, force: E.PUSH, seen: false, tries: [] };
const pages = {
  "a page without a subject": {},
  "braking, not driven": { stop: { id: "stop-the-car", ...car, tries: [] } },
  "braking, crashed": { stop: { id: "stop-the-car", ...car, tries: [{ wait: 2, hit: run.touch.v, over: run.over }] } },
  "escape, no launch": { seek }, "escape, fell back": { seek: { ...seek, tries: [{ at: 511, ok: false }] } },
  "energy": { energy }, "energy, seen": { energy: { ...energy, seen: true } },
  "a failed run": { run: { title: "x", passed: false, call: "f(2)", got: "3", want: "4" } },
  "a test question": { question: { id: "x", exam: true, answered: false } },
};
for (const { id } of CONCEPTS) pages[`concept ${id}`] = { concept: id };
let n = 0;
for (const [page, seen] of Object.entries(pages)) {
  const list = starters({ path: "/", ...seen });
  assert.ok(list.length, page);
  for (const { label: question, ask } of list) for (const lang of ["en", "bn"]) {
    const { reply } = converse(ask ?? { text: question[lang] }, { path: "/", ...seen }, null, 0, { ...NEW_TALK, tongue: lang }, null);
    const at = `${page}: ${question[lang]} -> ${reply.intent} ${reply.topic}: ${reply.say[0]?.en}`;
    assert.ok(!reply.stuck && reply.intent !== "unknown" && reply.say.length, at);
    if (ask) assert.equal(reply.topic, `concept:${seen.concept}`, at);
    n++;
  }
}
// A question that is a test gives nothing away, so nothing about it is offered.
assert.equal(starters({ path: "/", question: { id: "x", exam: true, answered: false }, concept: "energy" }).length, 1);
// Something outside of physics and code is not answered.
assert.ok(converse({ text: "Who is the president of France?" }, { path: "/" }, null, 0, NEW_TALK, null).reply.stuck);
assert.ok(ANYWHERE.length === 4);
// ---------- The voice ----------
assert.deepEqual(voice.now(), SILENT);
assert.equal(SILENT.on, false);
const v = (name, lang, localService = true) => ({ name, lang, localService, default: false });
assert.equal(voiceFor([v("Google US English", "en-US", false)], "en"), null); // Works through a server, so it is not used.
assert.equal(voiceFor([v("a", "en-AU"), v("b", "en_US")], "en").name, "b");
assert.equal(voiceFor([v("a", "en-US")], "bn"), null);
assert.deepEqual(filesFor(["a", "b"], { a: "1.mp3", b: "2.mp3" }), ["1.mp3", "2.mp3"]);
for (const lines of [["a", "c"], ["toString"], []]) assert.equal(filesFor(lines, { a: "1.mp3" }), null);
const made = JSON.parse(readFileSync(new URL("../public/phi-voice/v1/lines.json", import.meta.url), "utf8"));
for (const file of Object.values(made)) assert.ok(/^[\w-]+\.mp3$/.test(file) && existsSync(new URL(`../public/phi-voice/v1/${file}`, import.meta.url)), file);
console.log(`starters ok: ${n} questions, each one answered`);
