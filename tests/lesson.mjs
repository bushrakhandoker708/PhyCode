// Phi's help with the thing on the screen: every equation, letter and explainer, in every way, in both languages.
// Run: node --no-warnings --experimental-strip-types tests/lesson.mjs [--show]
import assert from "node:assert/strict";
import { EQUATIONS, equationById, valueOf } from "../src/learn/equations.ts";
import { show } from "../src/learn/expr.ts";
import { canTeach, LESSON_WAYS } from "../src/phi/lesson.ts";
import { converse, NEW_TALK } from "../src/phi/talk.ts";

const page = { path: "/learn" };
const words = (reply, lang = "en") => reply.say.map((line) => line[lang] || line.en).join(" ");
/** A conversation: each turn is typed words or a button. */
const talk = (turns, own = null, c = page) => {
  let state = NEW_TALK, last = null;
  return turns.map((turn) => {
    const { reply, talk: after } = converse(typeof turn === "string" ? { text: turn } : turn, c, own, 0, state, last);
    state = after;
    last = reply;
    return { ...reply, focus: after.focus, tongue: after.tongue };
  });
};
const press = (arg, focus) => ({ intent: "lesson", arg, focus });
const speed = { id: "kinetic-energy", part: "v", values: { m: 1000, v: 20 } };

// Every thing, every letter, every way: something is said in both languages, and no number is broken.
let answers = 0;
for (const id of [...EQUATIONS.map((e) => e.id), "braking", "binary-search"]) {
  const e = equationById(id);
  for (const part of [undefined, ...(e ? [e.left, ...e.vars.map((v) => v.id)] : id === "braking" ? ["d", "v", "t", "a"] : [])])
    for (const way of LESSON_WAYS) {
      const [reply] = talk([press(way, { id, part })]);
      assert.equal(reply.intent, "lesson", `${id} ${part} ${way}`);
      assert.ok(reply.say.length && reply.say.every((line) => line.en.length > 10), `${id} ${part} ${way}`);
      assert.ok(reply.say.some((line) => /[\u0980-\u09ff]/.test(line.bn)), `${id} ${part} ${way} has Bengali`);
      assert.doesNotMatch(JSON.stringify(reply), /NaN|undefined|not a number|Infinity/, `${id} ${part} ${way}`);
      if (way === "discover") assert.doesNotMatch(words(reply), /square|four times|double the|quarter/i, `${id} gives nothing away`);
      if (process.argv.includes("--show")) console.log(`\n${id}.${part ?? ""} ${way}\n  ${words(reply)}\n  ${words(reply, "bn")}`);
      answers++;
    }
}

// The numbers are the ones on the screen.
const energy = equationById("kinetic-energy");
assert.match(words(talk([press("unclear", speed)])[0]), /20 m\/s/);
assert.ok(words(talk([press("maths", speed)])[0]).length && talk([press("maths", speed)])[0].maths[1].note.en.includes(show(valueOf(energy, speed.values))));
assert.match(talk([press("code", speed)])[0].code, /def kinetic_energy\(m, v\):\n {4}return .*\n\nkinetic_energy\(1000, 20\)/);
const braking = talk([press("maths", { id: "braking", values: { v: 20, t: 1, a: 8 } })])[0];
assert.match(braking.maths[1].note.en, /45 m/); // 20 · 1 + 400 / 16
assert.match(words(talk([press("maths", { id: "binary-search", values: { low: 0, high: 1024 } })])[0]), /1024: 10 tests/);

// The topic and the letter stay through typed follow-ups.
const chain = talk([press("unclear", speed), "explain more simply", "another example", "another example", "explain through code", "in Bengali", "let me discover it myself", "I still don't understand"]);
assert.ok(chain.every(({ intent, focus }) => intent === "lesson" && focus.id === "kinetic-energy" && focus.part === "v"), chain.map((r) => r.intent).join());
assert.notEqual(words(chain[2]), words(chain[3]), "a second example is a new one");
assert.equal(chain[5].tongue, "bn");
assert.ok(chain[5].code, "in Bengali repeats the last way, the code");
assert.equal(chain[6].tongue, "bn", "the language stays");
const [, quiz] = talk([press("unclear", speed), "test my understanding"]);
assert.ok(quiz.quiz && quiz.focus.id === "kinetic-energy");
assert.equal(talk([press("test", { id: "braking" })])[0].quiz, "brake-1");
// Another subject wins, and the old thing is let go.
const [, other, after] = talk([press("unclear", speed), "what is buoyancy", "explain simply"]);
assert.match(other.topic, /buoyancy/);
assert.match(after.topic, /buoyancy/);
// A named subject with an equation can be asked for in code, on any page.
assert.match(talk(["explain momentum through code"])[0].code, /def momentum/);

// On an equation page the sliders' numbers are used, also when they move during the talk.
const lab = { path: "/experiment/kinetic-energy", equation: "kinetic-energy", concept: "energy", values: { m: 3, v: 7 } };
assert.match(talk(["explain through code"], null, lab)[0].code, /kinetic_energy\(3, 7\)/);
assert.match(talk([press("code", speed)], null, lab)[0].code, /kinetic_energy\(3, 7\)/);

// Earlier mistakes: named when they are about the same thing, and never without a record.
const own = { due: 0, open: [{ title: "The square was missing", concept: "energy" }], next: [], signedIn: false };
assert.match(words(talk([press("unclear", speed)], own)[0]), /The square was missing/);
assert.doesNotMatch(words(talk([press("unclear", { id: "momentum" })], own)[0]), /The square was missing/);
assert.match(words(talk([press("unclear", { id: "braking" })], { ...own, wrong: [{ problem: "latest-brake", title: "Latest brake", what: "The car hit the wall." }] })[0]), /Latest brake.*hit the wall/);
// An open exam question keeps Phi quiet, also here.
const exam = { ...page, question: { id: "energy-1", exam: true, answered: false } };
assert.equal(talk([press("maths", speed)], null, exam)[0].intent, "exam");
// Broken input is refused.
assert.equal(canTeach({ id: "nothing" }), false);
assert.doesNotThrow(() => talk([press("maths", { id: "kinetic-energy", values: { v: NaN, x: 3 } })]));
console.log(`lesson ok: ${answers} answers`);
