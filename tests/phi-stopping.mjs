// Phi inside "Can you stop before the barrier?". Every number is worked out again here. Run: node --no-warnings --experimental-strip-types tests/phi-stopping.mjs
import assert from "node:assert/strict";
import { converse, NEW_TALK } from "../src/phi/talk.ts";
import { actionById } from "../src/phi/actions.ts";
import { slip, stopHint } from "../src/phi/stopping.ts";
import { brakeRun } from "../src/labs/brake.ts";
import { problem } from "../src/problems/catalog.ts";
import { parse } from "../src/learn/expr.ts";

const car = { v: 20, D: 60, reaction: 0.7, a: 8 };
const drive = (wait) => { const r = brakeRun({ ...car, wait }); return { wait, hit: r.touch?.v ?? null, over: r.over }; };
const after = (waits, more = {}) => ({ id: "stop-the-car", ...car, tries: waits.map(drive), ...more });
const ask = (text, stop, talk = NEW_TALK, last = null) => converse(typeof text === "string" ? { text } : text, { path: "/investigate/stop-the-car", stop }, null, 0, talk, last);
const words = ({ reply }, tongue = "en") => reply.say.map((line) => line[tongue] || line.en).join(" ");
const right = (args) => problem("latest-brake").expected({ args });

// ---------- What happened: 40 + 14 + 25 = 79 metres, and 62.8 km/h ----------
for (const text of ["why did it crash?", "why did this happen", "eta keno crash korlo", "give me a hint"]) {
  const turn = ask(text, after([2]));
  assert.equal(turn.reply.intent, "partner", text);
  assert.match(words(turn), /40 m while waiting, 14 m while reacting, and braking needs 25 m\. Together that is 79 m/, text);
  assert.match(words(turn), /62\.8 km\/h/);
}
// The page opens with its own wrong code: 35 + 25 = 60, and the learner has not driven yet.
assert.match(words(ask("why did it crash?", after([]))), /35 m of waiting and 25 m of braking fill the 60 m/);
assert.match(words(ask("why did it stop", after([0.5]))), /11 m to spare/);

// ---------- Five steps, and the moment is not told before ----------
{
  const stop = after([2]);
  let turn = ask("hint", stop);
  const levels = [turn.reply.level];
  for (let i = 0; i < 5; i++) {
    assert.ok(!/1\.05/.test(JSON.stringify(turn.reply)), JSON.stringify(turn.reply));
    levels.push((turn = ask("next hint", stop, turn.talk, turn.reply)).reply.level);
  }
  assert.deepEqual(levels, [1, 2, 3, 4, 4, 4]);
  assert.ok(!/1\.05/.test(JSON.stringify(ask("what is the answer", stop).reply)));
  assert.match(words(ask({ intent: "partner", arg: "whole" }, stop, turn.talk, turn.reply)), /For your car that is 1\.05 s/);
  assert.equal(ask("hint", after([2, 1]), turn.talk, turn.reply).reply.level, 1);
}
// The example with other numbers: 10 m braking, 7 m reacting, 13 m left, 1.3 s.
assert.match(words({ reply: { say: stopHint(after([2]), 4).says } }), /10 m and reacting 7 m\. That leaves 13 m.*last 1\.3 s/);
assert.ok(Math.abs(right([10, 30, 5]) - 1.3) < 1e-9);

// ---------- Mistakes in the code. Each is a function that is really run. ----------
const broken = {
  "0\\.7 s too late": (v, D, a) => (D - (v * v) / (2 * a)) / v,
  "v / \\(2a\\)": (v, D, a) => (D - v / (2 * a)) / v - 0.7,
  "v² / a": (v, D, a) => (D - (v * v) / a) / v - 0.7,
  "no room for braking": (v, D) => D / v - 0.7,
  "distance in metres": (v, D, a) => D - (v * v) / (2 * a) - v * 0.7,
  "already too late, but": () => -1,
};
for (const [seen, f] of Object.entries(broken))
  for (const args of [[20, 60, 8], [27.8, 150, 6]]) {
    const run = { args, result: f(...args), right: false };
    assert.match(slip(run).en, new RegExp(seen));
    assert.match(words(ask("why is my code wrong?", after([1], { run }))), new RegExp(seen));
  }
const late = [30, 50, 8];
assert.equal(right(late), -1);
assert.match(slip({ args: late, result: broken["0\\.7 s too late"](...late) - 0.7, right: false }).en, /time in the past/);
assert.match(slip({ args: late, result: 1, right: false }).en, /nobody could stop/);
assert.equal(slip({ args: [20, 60, 8], result: 0.4321, right: false }), null);
assert.match(words(ask("help", after([1], { run: { args: [20, 60, 8], result: 0.4321, right: false } }))), /not yet why/);
assert.match(words(ask("help", after([1], { run: { args: [20, 60, 8], result: null, right: false } }))), /no number back/);
assert.match(words(ask("is my code right?", after([1], { run: { args: [20, 60, 8], result: 1.05, right: true } }))), /not a proof/);

assert.match(words(ask("why is my code wrong?", after([], { code: "whole" }))), /Run it here first/);

// ---------- Doubling the speed: 14 to 28 m, 25 to 100 m ----------
assert.match(words(ask("if speed doubles, does stopping distance double?", after([2]))), /14 m becomes 28 m, braking 25 m becomes 100 m/);
assert.match(words(ask("why is the area under the graph the distance", after([2]))), /area under the line/);

// ---------- Formulas can be drawn, buttons exist, Bengali, and other questions as before ----------
for (const run of [undefined, { args: [20, 60, 8], result: 1.75, right: false }])
  for (const waits of [[], [2], [0.5]])
    for (let level = 1; level <= 5; level++) {
      const help = stopHint(after(waits, { run }), level);
      for (const { right } of help.maths ?? []) parse(right);
      for (const act of help.acts) assert.ok(actionById(act), act);
      for (const line of help.says) assert.ok(line.en && line.bn);
    }
assert.match(words(ask("একটা ইঙ্গিত দাও", after([2])), "bn"), /79 m/);
assert.notEqual(ask("what is density?", after([2])).reply.intent, "partner");
assert.equal(converse({ text: "hint" }, { path: "/", stop: after([2]), question: { id: "x", exam: true, answered: false } }).reply.intent, "exam");
console.log("phi stopping ok: the three distances, five hints, seven code mistakes");
