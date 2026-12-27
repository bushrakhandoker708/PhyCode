import assert from "node:assert/strict";
import fs from "node:fs";
import * as F from "../src/investigate/film.ts";
import * as S from "../src/investigate/stop.ts";
let n = 0;
const test = (name, f) => { f(); n++; console.log("PASS", name); };
const M = { guess: 27, graph: 46, challenge: 87 };

test("three times in their order, or no film", () => {
  assert.deepEqual(F.marksOf({ ...M, extra: 1 }), M);
  for (const bad of [null, {}, { guess: 27, graph: 20, challenge: 87 }, { ...M, challenge: "87" }, { ...M, guess: 0 }]) assert.equal(F.marksOf(bad), null);
});
test("the film stops when it runs over a mark, and not after a jump or an answer", () => {
  assert.equal(F.reached(26.98, 27.01, M, []), "guess");
  assert.equal(F.reached(26.98, 27.01, M, ["guess"]), null);
  assert.equal(F.reached(10, 60, M, []), null);
  assert.equal(F.reached(27, 27.03, M, []), null);
  assert.equal(F.reached(46.1, 45.9, M, []), null);
});
test("the fourth stop comes from the scenes, and watch mode is kept", () => {
  const s = F.scenesOf(JSON.parse(fs.readFileSync("public/films/missing-14-metres/scenes.json", "utf8")));
  assert.equal(s.scenes.length, 10);
  const m = F.withChange(F.marksOf(JSON.parse(fs.readFileSync("public/films/missing-14-metres/marks.json", "utf8"))), s);
  assert.equal(F.reached(m.change - 0.02, m.change + 0.01, m, ["guess", "graph"]), "change");
  assert.deepEqual(F.withChange(M, null), M); assert.equal(F.scenesOf({ length: 9, scenes: [{ id: "a", seen: "", start: 1, end: 9 }] }), null); assert.equal(F.scenesOf(null), null);
  assert.equal(F.restoreFilm({ watch: true }).watch, true);
});
test("captions become text, and every word lands in exactly one stretch", () => {
  const cues = F.parseCues("WEBVTT\r\n\r\n00:00:00.200 --> 00:00:03.390\r\nOne <i>two</i>\r\nthree\r\n\r\nid\r\n00:30.000 --> 00:31.000 align:start\r\nfour\r\n\r\nNOTE no cue\r\n\r\n00:01:27.500 --> 00:01:28.000\r\nfive");
  assert.deepEqual(cues[0], { start: 0.2, end: 3.39, text: "One two three" });
  assert.deepEqual(F.stretchesOf(cues, M), ["One two three", "four", "", "five"]);
});
test("a test of one's own: 1.75 s is right only for a driver who needs no time", () => {
  const none = F.testSays({ wait: 1.75, reaction: 0 });
  assert.equal(none.run.touch, null); assert.match(none.facts, /right at the wall/); assert.match(none.why, /Nobody is that quick/);
  const usual = F.testSays({ wait: 1.75, reaction: 0.7 });
  assert.match(usual.facts, /53\.9 km\/h/); assert.match(usual.why, /14 m/);
  assert.equal(F.testSays({ wait: 1.05, reaction: 0.7 }).run.touch, null);
  assert.match(F.testSays({ wait: 2, reaction: 0 }).why, /too late/);
});
test("exactly one rectangle is as large as the braking triangle", () => {
  assert.deepEqual(F.AREAS.filter((a) => a.right).map((a) => a.v), [10]);
  assert.deepEqual(F.AREAS.map((a) => a.metres), [50, 25, 12.5]);
});
test("a damaged save gives a fresh film, and a good one comes back", () => {
  assert.deepEqual(F.restoreFilm("x"), F.FILM);
  const kept = { at: 27, stop: "guess", done: ["guess"], guess: "missing", why: "driver", area: 10, tests: [{ wait: 1.75, reaction: 0 }] };
  assert.deepEqual(F.restoreFilm(JSON.parse(JSON.stringify(kept))), kept);
  assert.deepEqual(F.restoreFilm({ at: -1, stop: "end", done: ["x"], guess: "y", tests: [{ wait: "1" }, null] }), { ...F.FILM, guess: undefined, why: undefined, area: undefined });
});
test("nothing before the last question gives its answer away", () => {
  const words = [...F.GUESSES, ...F.WHYS, ...F.AREAS].map((x) => `${x.text ?? ""} ${x.says ?? ""}`).join(" ") + F.resultsOf({ ...F.FILM, guess: "works", area: 5, tests: [{ wait: 1, reaction: 0.7 }] }).join(" ");
  const answer = S.answer(S.LONGER);
  for (const d of [2, 3]) assert.ok(!words.includes(answer.toFixed(d)));
  const dir = "public/films/missing-14-metres/";
  for (const f of ["captions.vtt", "transcript.md"]) if (fs.existsSync(dir + f)) assert.doesNotMatch(fs.readFileSync(dir + f, "utf8"), /0[.,]7[56]/);
});
console.log(`${n} film checks passed`);
