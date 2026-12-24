// Phi inside "Escape Earth in 10 launches". Every number is worked out again here. Run: node --no-warnings --experimental-strip-types tests/phi-partner.mjs
import assert from "node:assert/strict";
import { converse, NEW_TALK } from "../src/phi/talk.ts";
import { actionById } from "../src/phi/actions.ts";
import { parse } from "../src/learn/expr.ts";
import { enough, hint, left, METHOD, steps } from "../src/phi/partner.ts";
import { escapes, PLANETS } from "../src/mission/escape.ts";

const base = { id: "escape-earth", count: 1024, budget: 10, first: 0.02, step: 0.02, unit: "km/s", tries: [] };
const ok = (at) => escapes(PLANETS.earth, 0.02 + at * 0.02);
const TRUE = Array.from({ length: 1024 }, (_, i) => i).find(ok);
const after = (places, more = {}) => ({ ...base, tries: places.map((at) => ({ at, ok: ok(at) })), ...more });
const ask = (text, seek, talk = NEW_TALK, last = null) => converse(typeof text === "string" ? { text } : text, { path: "/investigate/escape-earth", seek }, null, 0, talk, last);
const words = ({ reply }, tongue = "en") => reply.say.map((line) => line[tongue] || line.en).join(" ");
const all = ({ reply }) => JSON.stringify(reply);

// ---------- The range, against counting by hand ----------
const halving = [];
for (let [low, high] = [0, 1023]; low < high; ) {
  const mid = Math.floor((low + high) / 2);
  halving.push(mid);
  ok(mid) ? (high = mid) : (low = mid + 1);
}
assert.equal(halving.length, 10);
assert.deepEqual(left(after(halving)), [TRUE, TRUE]);
assert.deepEqual(steps(after(halving)).map((s) => s.after), [512, 256, 128, 64, 32, 16, 8, 4, 2, 1]);
let seed = 7;
const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
for (let round = 0; round < 300; round++) {
  const seek = after(Array.from({ length: 1 + random(9) }, () => random(1024)));
  const possible = Array.from({ length: 1024 }, (_, i) => i).filter((first) => seek.tries.every(({ at, ok }) => (at >= first) === ok));
  assert.deepEqual(left(seek), [possible[0], possible[possible.length - 1]]);
}
assert.deepEqual([1, 2, 3, 1024, 1025, 1e6].map(enough), [0, 1, 2, 10, 11, 20]);

// ---------- Five steps, one at a time; the whole method only when it is asked for ----------
{
  const seek = after([300]);
  let turn = ask("give me a hint", seek);
  assert.match(words(turn), /6\.02 km\/s fell back\. Can any slower speed escape\?/);
  const seen = [turn];
  for (let i = 0; i < 6; i++) seen.push((turn = ask("another hint", seek, turn.talk, turn.reply)));
  assert.deepEqual(seen.map(({ reply }) => reply.level), [1, 2, 3, 4, 4, 4, 4]);
  for (const one of seen) assert.ok(!/binary search|low \+ high|middle/i.test(all(one)), all(one));
  assert.match(words(seen[1]), /723 speeds, from 6\.04 km\/s to 20\.48 km\/s/);
  const whole = seen[3].reply.options.find(({ ask }) => ask?.arg === "whole");
  const told = ask(whole.ask, seek, turn.talk, turn.reply);
  assert.equal(told.reply.level, 5);
  assert.equal(told.reply.code, METHOD);
  assert.match(words(told), /middle is 13\.26 km\/s now\. It can|From here it can take 10 launches, and you have 9/);
  assert.equal(ask("just show me the whole solution", seek).reply.level, 5);
  // A new launch starts again with a question about that launch.
  assert.match(words(ask("hint", after([300, 700]), turn.talk, turn.reply)), /14\.02 km\/s escaped\. Could a slower speed also work/);
}

// ---------- The answer stays with the student until the launches have found it ----------
const TOLD = (0.02 + TRUE * 0.02).toFixed(2);
for (const question of ["what is the answer", "tell me the answer", "what is the escape speed of earth", "what is earth's escape velocity?", "what is escape velocity", "explain escape velocity", "মুক্তিবেগ কী?", "উত্তরটা বলো", "give me a hint", "why did it fall back", "how many are left", "am i right", "whole solution", "one million speeds?"])
  for (const seek of [after([]), after([300]), after([300, 700]), after([10, 20, 30, 40])])
    assert.ok(!all(ask(question, seek)).includes(TOLD) && !/11\.(18|2)\b/.test(all(ask(question, seek))), `${question}: ${all(ask(question, seek))}`);
assert.match(words(ask("how many are left?", after(halving))), new RegExp(`You found it: ${TOLD.replace(".", "\\.")} km/s.*after 10 launches`));

// ---------- What went wrong, from the launches ----------
assert.match(words(ask("hint", after([300, 100]))), /2\.02 km\/s ruled out nothing new/);
assert.match(words(ask("hint", after([10, 20, 30]))), /only a few speeds\. 993 are still possible, with 7 launches left/);
assert.match(words(ask("check my plan", after([10, 20, 30]))), /No plan can be sure any more/);
assert.match(words(ask("check my plan", after([511]))), /can still be sure to find it: 512 speeds and 9 launches/);
assert.match(words(ask("am i right", after([511, 767], { open: [512, 766] }))), /15\.36 km\/s escaped, and you crossed it out/);
const lost = ask("hint", after([511, 767], { open: [600, 767], lost: 1 }));
assert.match(words(lost), /no launch has ruled out\. Look again at what you crossed out after launch 2/);
assert.ok(!/12\.0/.test(words(lost)));
assert.match(words(ask("hint", after(Array.from({ length: 10 }, (_, i) => i * 10)))), /All 10 launches are used, and 933 speeds are still possible/);
assert.match(words(ask("why did it fall back?", after([300]))), /6\.02 km\/s the push gave less energy/);
assert.match(words(ask("why did this happen?", after([700]))), /never stops/);
assert.match(words(ask("why did it fall back?", after([]))), /no launch yet/);

// The student has not crossed out anything yet: Phi asks, and does not give the new range away.
{
  const seek = after([511], { open: [0, 1023] });
  let turn = ask("hint", seek);
  for (const level of [1, 2, 3]) {
    assert.equal(turn.reply.level, level);
    assert.ok(!/512 speeds|10\.26/.test(all(turn)), all(turn));
    turn = ask("next hint", seek, turn.talk, turn.reply);
  }
  assert.ok(!/512 speeds|10\.26/.test(all(ask("how many are left", seek))));
}

// After the crossing-out the help starts again, with a question about the next launch.
{
  const before = after([150], { open: [0, 1023] }), done = after([150], { open: [151, 1023] });
  let turn = ask("hint", before);
  for (let i = 0; i < 4; i++) turn = ask("next hint", before, turn.talk, turn.reply);
  assert.equal(turn.reply.level, 4);
  turn = ask("hint", done, turn.talk, turn.reply);
  assert.equal(turn.reply.level, 1);
  assert.match(words(turn), /873 speeds and 9 launches left\. Before you launch: how many stay/);
}
// Other ways to the same subject do not tell the number either.
{
  const talked = converse({ text: "what is escape velocity" }, { path: "/" });
  assert.match(words(talked), /11\.2/);
  for (const text of ["in english please", "in bengali please", "explain simply", "show the mathematics", "give me an example", "tell me more"])
    assert.ok(!/11\.(2|18)/.test(all(ask(text, after([150]), talked.talk, talked.reply))), text);
  for (const intent of ["plain", "example", "maths", "topic", "more"])
    assert.ok(!/11\.(2|18)/.test(all(ask({ intent, arg: talked.reply.topic }, after([150]), talked.talk, talked.reply))), intent);
}

// ---------- The student's own function ----------
const found = after(halving);
assert.match(words(ask("why is my code wrong", { ...found, run: { result: TRUE - 1, calls: 10, right: false } })), /this one falls back/);
assert.match(words(ask("hint", { ...found, run: { result: TRUE + 5, calls: 9, right: false } })), /slower one that escapes/);
assert.match(words(ask("help", { ...found, run: { result: null, calls: 200, right: false } })), /returned no speed/);
assert.match(words(ask("why is my code wrong?", { ...found, code: "whole", run: { result: null, calls: 0, right: false } })), /neither low nor high changes/);
assert.match(words(ask("is my code right?", { ...found, run: { result: TRUE, calls: 560, right: true } })), /took 560 launches\. 10 are always enough/);
assert.match(words(ask("is my code right?", { ...found, run: { result: TRUE, calls: 10, right: true } })), /a test, not a proof/);
// In the coding part the help is about the code, also before the first run.
for (const [code, first] of [["whole", /After one that escaped, which speeds did you keep/], ["broken", /Which speed does it throw away/]]) {
  let turn = ask("give me a hint", { ...found, code });
  assert.match(words(turn), first);
  for (const level of [2, 3, 4, 4]) {
    turn = ask("next hint", { ...found, code }, turn.talk, turn.reply);
    assert.equal(turn.reply.level, level);
    assert.ok(turn.reply.options.some(({ act }) => act === "show-code"));
  }
}
assert.match(words(ask("whole solution", { ...found, code: "broken" })), /would throw it away/);
assert.match(words(ask("hint", { ...found, code: "whole", run: { result: TRUE, calls: 10, right: true } })), /right here/);
/** The claims about the two broken lines, checked by running them. */
const run = (list, keep, past) => {
  let [low, high, rounds] = [0, list.length - 1, 0];
  while (low < high && rounds++ < 50) { const mid = Math.floor((low + high) / 2); list[mid] ? (high = mid - keep) : (low = mid + past); }
  return rounds > 50 ? "never ends" : low;
};
assert.equal(run([0, 1, 1], 0, 1), 1);
assert.equal(run([0, 1, 1], 1, 1), 0);
assert.equal(run([0, 1], 0, 0), "never ends");
assert.match(words(ask("why high = mid and not mid - 1?", found)), /would throw it away/);
assert.match(words(ask("why low = mid + 1", found)), /never ends/);

// Every formula can be read by the part of the page that draws it. One that cannot would take the whole page down.
{
  let drawn = 0;
  const wrong = { result: 3, calls: 9, right: false };
  for (const seek of [after([]), after([300]), after([700], { open: [0, 1023] }), after([300], { open: [0, 1023] }), found, { ...found, run: wrong }])
    for (let level = 1; level <= 5; level++)
      for (const { left, right } of hint(seek, level).maths ?? []) {
        parse(right);
        if (left) assert.match(left, /^\w+$/);
        drawn++;
      }
  assert.ok(drawn >= 6);
}

// ---------- One million, languages, buttons, and everything else as before ----------
const small = ask("what if there were one million speeds?", after([300]));
assert.match(words(small), /2,048/);
assert.match(words(ask(small.reply.options[0].ask, after([300]), small.talk, small.reply)), /20 launches are enough/);
assert.match(words(ask("what about a million", { ...found, named: true })), /20 launches/);
for (const text of ["একটা ইঙ্গিত দাও", "ekta hint dao", "amake ekta hint dao please"]) {
  const turn = ask(text, after([300]));
  assert.equal(turn.reply.intent, "partner", text);
  assert.equal(turn.talk.tongue, "bn", text);
  assert.match(words(turn, "bn"), /6\.02 km\/s ফিরে এসেছে/);
}
for (const text of ["eta keno fire elo?", "eta fire elo keno", "এটা ফিরে এলো কেন?"]) assert.match(words(ask(text, after([300])), "bn"), /কম|বেশি লাগে/, text);
for (const seek of [after([]), after([300]), found, after([1, 2, 3], { code: "whole" })])
  for (const text of ["hint", "whole solution", "check my plan", "how many left", "why did this happen"])
    for (const { act, label } of ask(text, seek).reply.options) assert.ok(label.en && label.bn && (!act || actionById(act)), `${text} ${act}`);
assert.notEqual(ask("what is density?", after([300])).reply.intent, "partner");
assert.notEqual(ask("hello", after([300])).reply.intent, "partner");
assert.notEqual(converse({ text: "give me a hint" }, { path: "/" }).reply.intent, "partner");
// An old practice question of Phi on another subject does not stand in the way, and "fall back" does not mean "go back to it".
{
  const quiz = converse({ text: "test me on momentum" }, { path: "/" });
  assert.ok(quiz.talk.doing);
  for (const question of [undefined, { id: quiz.reply.quiz, exam: false, answered: false }]) {
    const on = (text) => converse({ text }, { path: "/", seek: after([150]), question }, null, 0, quiz.talk, quiz.reply);
    for (const text of ["give me a hint", "next hint", "why did it fall back?"]) assert.equal(on(text).reply.intent, "partner", text);
  }
}
// A question that counts stays closed.
const exam = converse({ text: "give me a hint" }, { path: "/", seek: after([300]), question: { id: "x", exam: true, answered: false } });
assert.equal(exam.reply.intent, "exam");
assert.equal(converse({ intent: "partner", arg: "whole" }, { path: "/", seek: after([300]), question: { id: "x", exam: true, answered: false } }).reply.intent, "exam");
console.log("phi partner ok: range, five hints, answer kept, own code, three languages");
