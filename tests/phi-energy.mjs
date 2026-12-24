// Phi inside "Can a lighter car hit harder than a heavy one?". Every number is worked out again here. Run: node --no-warnings --experimental-strip-types tests/phi-energy.mjs
import assert from "node:assert/strict";
import { converse, NEW_TALK } from "../src/phi/talk.ts";
import { actionById } from "../src/phi/actions.ts";
import { energyHint, energySlip } from "../src/phi/energy.ts";
import { parse } from "../src/learn/expr.ts";

const cars = { id: "car-and-truck", a: { m: 2000, v: 30 / 3.6 }, b: { m: 1000, v: 60 / 3.6 }, force: 50000, seen: true, tries: [] };
const ask = (text, more = {}, talk = NEW_TALK, last = null) => converse(typeof text === "string" ? { text } : text, { path: "/investigate/car-and-truck", energy: { ...cars, ...more } }, null, 0, talk, last);
const words = ({ reply }, tongue = "en") => reply.say.map((line) => line[tongue] || line.en).join(" ");

// ---------- 69.4 kJ and 138.9 kJ, 1.39 m and 2.78 m; nothing before both have pushed ----------
for (const text of ["why did the car push further?", "why", "eta keno holo", "hint"]) assert.match(words(ask(text)), /69\.4 kJ and pushed the plate 1\.39 m.*138\.9 kJ and pushed it 2\.78 m.*0\.5 times the mass and 2 times the speed, and 2 times the energy/, text);
for (const text of ["which one has more energy?", "tell me the answer", "why", "hint", "what happens if the speed doubles?"]) {
  const { reply } = ask(text, { seen: false });
  if (text !== "what happens if the speed doubles?") assert.equal(reply.intent, "partner", text);
  assert.ok(!/69|138|2\.78/.test(JSON.stringify(reply)), text);
}
// ---------- Five steps, the code only when it is asked for ----------
{
  let turn = ask("hint");
  const levels = [turn.reply.level];
  for (let i = 0; i < 4; i++) {
    assert.ok(!turn.reply.code);
    turn = ask("next hint", {}, turn.talk, turn.reply);
    levels.push(turn.reply.level);
    if (turn.reply.level === 3) assert.match(words(turn), /appears twice in the multiplication. What happens if both copies double/), assert.ok(turn.reply.options.some(({ act }) => act === "show-graph"));
  }
  assert.deepEqual(levels, [1, 2, 3, 4, 4]);
  assert.match(ask({ intent: "partner", arg: "whole" }, {}, turn.talk, turn.reply).reply.code, /0\.5 \* m \* v \* v/);
}
assert.match(energyHint({ ...cars, tries: [{ m: 1000, v: 10, joules: 50000 }, { m: 2000, v: 10, joules: 100000 }, { m: 1000, v: 30, joules: 450000 }] }, 2).says[0].en, /10 to 30 m\/s, 3 times the speed.*50 kJ to 450 kJ, 9 times/);

// ---------- Mistakes in the code ----------
for (const [seen, f] of [[/used once/, (m, v) => 0.5 * m * v], [/exactly twice/, (m, v) => m * v * v], [/three times/, (m, v) => 0.5 * m * v ** 3], [/not depend on the mass/, (m, v) => 0.5 * v * v], [/four times too large/, (m, v) => 2 * m * v * v]]) {
  const run = { args: [1000, 20], result: f(1000, 20), right: false };
  const said = ask("why is my code wrong?", { run });
  assert.match(words(said), seen);
  assert.ok(!said.reply.code && !/0\.5 \*/.test(words(said)), "the repair is not given away");
}
assert.equal(energySlip({ args: [1000, 20], result: 12345, right: false }), null);
assert.match(words(ask("help", { run: { args: [1000, 20], result: 12345, right: false } })), /not yet why/);
// At 1 kg and 1 m/s many wrong ideas give the same number, so none is named.
assert.equal(energySlip({ args: [1, 1], result: 0.5, right: false }), null);

assert.match(words(ask("why is my code wrong?", { code: "whole" })), /Run it here first/);
assert.match(words(ask("what if the speed doubles?")), /four times the energy.*69\.4 kJ at 30 km\/h, 277\.8 kJ at 60 km\/h/);
assert.match(words(ask("why one half?")), /average speed/);
for (const run of [undefined, { args: [1000, 20], result: 10000, right: false }])
  for (const seen of [true, false])
    for (let level = 1; level <= 5; level++) {
      const help = energyHint({ ...cars, seen, run }, level);
      for (const { right } of help.maths ?? []) parse(right);
      for (const act of help.acts) assert.ok(actionById(act), act);
      for (const line of help.says) assert.ok(line.en && line.bn);
    }
assert.match(words(ask("একটা ইঙ্গিত দাও"), "bn"), /138\.9 kJ/);
assert.notEqual(ask("what is density?").reply.intent, "partner");
console.log("phi energy ok: both pushes, five hints, five code mistakes, nothing told before both have pushed");
