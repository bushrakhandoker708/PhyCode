// The suggested questions beside the braking film and beside a launch: each one, in both languages, from every state that the others lead to, up to three in a row. The page hides a question once it was asked, so only a repeated change may be refused.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { check } from "../src/investigate/propose.ts";
import { askFilm } from "../src/phi/film.ts";
import { askSky } from "../src/phi/sky.ts";
import * as sky from "../src/investigate/proposeSky.ts";
import { film, length, scenes } from "./film-eval/lib.mjs";
const lists = (file) => { const x = readFileSync(new URL(`../src/components/Investigate/${file}.tsx`, import.meta.url), "utf8"); return ["FIRST", "NEXT"].map((n) => [...x.match(new RegExp(`const ${n}: T\\[\\] = \\[(.*)\\];`))[1].matchAll(/t\("([^"]+)", "([^"]+)"\)/g)].map((m) => [m[1], m[2]])); };
let n = 0, refused = [];
const walk = (list, ask, can, state, depth, path) => { for (const q of list.flat(1)) for (const [i, words] of q.entries()) {
  const a = ask(words, i ? "bn" : "en", state); n++;
  const at = `${[...path, words].join(" > ")}: ${a.kind} ${a.says[0]?.en}`;
  assert.notEqual(a.kind, "unknown", at); assert.ok(a.says.length && a.verdict === undefined, at); if (i) assert.equal(a.lang, "bn", at);
  let experiment = state.experiment;
  if (a.propose) { const c = can(a.propose, state); if (!c.ok) { if (!(state.asked ?? []).includes(JSON.stringify(a.propose))) refused.push(at); } else if (c.action.do === "compare") experiment = c.action; else if (c.action.do === "reset") experiment = null; }
  if (depth > 1) walk(list, ask, can, { talk: a.talk, experiment, asked: [...(state.asked ?? []), JSON.stringify(a.propose)] }, depth - 1, [...path, words]);
} };
for (const at of scenes.map((s) => (s.start + s.end) / 2)) walk(lists("AskPhi"), (w, lang, c) => askFilm(w, { film, at, scenes, lang, ...c }), (p, c) => check(p, { at, length, now: c.experiment }), { talk: null, experiment: null }, 2, []);
walk(lists("AskPhi"), (w, lang, c) => askFilm(w, { film, at: 40, scenes, lang, ...c }), (p, c) => check(p, { at: 40, length, now: c.experiment }), { talk: null, experiment: null }, 3, []);
for (const v of [8, 11, 12]) walk(lists("AskSky"), (w, lang, c) => askSky(w, { v, over: true, lang, ...c }), (p, c) => sky.checkSky(p, { v, over: true, now: c.experiment }), { talk: null, experiment: null }, 3, []);
assert.match(askSky("Why did it fall back?", { v: 12, over: true }).says[0].en, /did not fall back/); assert.doesNotMatch(askSky("Why did it fall back?", { v: 8, over: true }).says[0].en, /did not fall back/);
assert.deepEqual(refused, []);
console.log(`suggested questions ok: ${n} answers, none without an answer, no change refused`);
