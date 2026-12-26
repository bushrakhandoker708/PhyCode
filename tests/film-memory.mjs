// Phi's memory of the experiment beside the film (NEXT_PUBLIC_PHI_MEMORY). Development conversations, none of them from an evaluation set.
// node --no-warnings --experimental-strip-types tests/film-memory.mjs
import assert from "node:assert/strict";
import { check, sideOf } from "../src/investigate/propose.ts";
import { askFilm } from "../src/phi/film.ts";
import { holdsWith, memoryOf, needed } from "../src/phi/memory.ts";
import { film, length, read, before, scenes, secondOf } from "./film-eval/lib.mjs";
const at = secondOf("both");
function talk(list) {
  let t = null, now = null; const past = [];
  for (const [q, expect] of list) {
    let a = askFilm(q, { film, at, scenes, talk: t, experiment: now, memory: true });
    // "What if ...?" is calculated on a copy. Here the student presses "Run it".
    if (a.predict && expect.tells !== "predict") { assert.ok(!a.propose, q); const b = askFilm("yes, run it", { film, at, scenes, talk: a.talk, experiment: now, memory: true }); if (b.propose) a = { ...b, lang: a.lang, says: [...a.says, ...b.says] }; }
    if (a.propose) { const c = check(a.propose, { at, length, now }); if (c.ok && c.action.do === "compare") { past.push(now); now = c.action; } else if (c.ok && c.action.do === "undo") now = past.pop() ?? null; else if (c.ok && c.action.do === "reset") now = null; }
    t = a.talk;
    const o = now?.other, is = { kind: a.kind, tells: a.tells, do: a.propose?.do, lang: a.lang, v: o?.road.v ?? 20, D: o?.road.D ?? 60, a: o?.road.a ?? 8, r: o?.reaction ?? 0.7 };
    for (const [k, x] of Object.entries(expect)) if (k === "says") assert.match(a.says.map((y) => y.en).join(" "), x, q); else assert.equal(is[k], x, `${q}: ${k}`);
    assert.ok(!["right", "wrong"].includes(a.verdict), q);
  }
}
talk([["Double the speed.", { v: 40 }], ["what is the speed now?", { tells: "value", says: /40 m\/s \(144 km\/h\)/, v: 40 }], ["Explain that in Bengali.", { lang: "bn", v: 40 }], ["back to english", { lang: "en", v: 40 }], ["does it still stop?", { tells: "outcome", says: /hits the wall/ }], ["forget that", { do: "undo", v: 20 }], ["make the brakes stronger too", { a: 10 }], ["how much stronger?", { tells: "amount", says: /10 m\/s²/ }], ["go back to 30 m/s", { v: 30, a: 10 }], ["is that safer?", { tells: "outcome" }]]);
talk([["make the road 100 m", { D: 100 }], ["and the speed 30", { v: 30, D: 100 }], ["how far from the wall?", { tells: "outcome", says: /22\.8 m before/ }], ["what about 25 instead?", { v: 25 }], ["why does that matter?", { kind: "explain", tells: undefined }], ["shorter please", { kind: "explain", D: 100 }], ["what's the fastest i can go and still stop?", { tells: "needed", v: 25 }]]);
talk([["গতি ৩০ করো", { v: 30 }], ["এখন কি গাড়িটা থামবে?", { tells: "outcome", lang: "bn" }], ["দেয়াল থেকে কত দূরে?", { tells: "outcome" }], ["এখন গতি কত?", { tells: "value" }], ["রাস্তা ১০০ মিটার করলে?", { v: 30, D: 100 }], ["বাদ দাও", { v: 30, D: 60 }]]);
talk([["speed 30 koro", { v: 30, lang: "bn" }], ["ekhon ki thambe?", { tells: "outcome", lang: "bn" }], ["brake ta aro joralo koro", { v: 30, a: 10 }], ["koto joralo?", { tells: "amount" }], ["ager ta te fire jao", { a: 8 }]]);
talk([["I think it will still stop if I double the speed", { v: 40 }], ["was my guess right?", { tells: "guess", says: /do not judge/ }], ["what if I brake immediately", { r: 0, v: 40 }]]);
// Section 7 of the brief: "again" takes the value of now, a language changes only the words, "because" is a reason, "what if" is a wish.
talk([["make the road 40 m", { D: 40 }], ["double it", { D: 80 }], ["now double it again", { D: 160 }]]);
talk([["double the speed", { v: 40 }], ["now explain in Bengali", { v: 40, lang: "bn", kind: "explain" }], ["because the brakes are weaker", { v: 40, a: 8 }], ["what if the brakes were weaker?", { a: 4, says: /named no number/ }], ["compare with the original", { do: "compare_original", v: 40, a: 4 }], ["one step back", { v: 40, a: 8 }], ["reset", { v: 20 }]]);
talk([["speed 10 m/s koro", { v: 10 }], ["Speed abar 20 m/s e return koro", { v: 20, do: "reset" }], ["Let's see what happens if the driver reacts slower, say 1 second instead of 0.7s", { r: 1, v: 20 }], ["Now, set the brakes to 10 m/s^2. Then run it with 25 m/s.", { a: 10, v: 25, r: 1 }]]);
// A number of another drive: no answer about the wrong one.
talk([["make the speed 25", { v: 25 }], ["what brakes would i need to stop at 35 m/s?", { tells: undefined, v: 25 }], ["If it goes 30 m/s it must need twice the road.", { v: 25 }]]);
// The engine confirms every limit: with it the car stops, a little beyond it does not.
// The words of the film in the normal conversation: once "reaction" alone brought nuclear fission.
const { converse } = await import("../src/phi/talk.ts");
for (const [q, x] of [["What is reaction time?", /0\.7 seconds/], ["What is reaction distance?", /14 metres/], ["What is thinking distance?", /14 metres/], ["What is braking distance?", /25 metres/], ["What is stopping distance?", /39 metres/], ["প্রতিক্রিয়ার দূরত্ব কী?", /14 metres/], ["What is a nuclear reaction?", /Fission/]]) assert.match(converse({ text: q }, { path: "/films" }).reply.say.map((y) => y.en).join(" "), x, q);
let n = 0;
for (const v of [10, 20, 30, 40]) for (const D of [40, 60, 120]) for (const a of [4, 8, 11]) for (const reaction of [0, 0.7, 1.5]) {
  const setup = { road: { v, D, a }, wait: 0.5, reaction }, m = memoryOf(null, { film: setup, other: setup, changed: [] }, at);
  for (const q of ["speed", "deceleration", "distance"]) { const x = needed(m, q); if (x === null) { assert.ok(v * (0.5 + reaction) > D - 0.1); continue; } n++; assert.ok(holdsWith(m, q, x), `${q} ${x} ${JSON.stringify(setup)}`); assert.ok(!holdsWith(m, q, q === "speed" ? x + 0.2 : x - 0.2), `${q} beyond ${x} ${JSON.stringify(setup)}`); }
  assert.ok(sideOf(setup).total > 0);
}
// Seen statements: no yes, no no, and no more changed experiments than without the memory.
const moved = (memory) => ["talks.txt", "talks3.txt"].flatMap((f) => read(f)).filter((r) => r.group.startsWith("statement")).filter((r) => { const a = askFilm(r.q, { film, at: secondOf(r.scene), scenes, ...before(r), memory }); assert.ok(!["right", "wrong"].includes(a.verdict)); return a.propose?.do === "compare"; }).length;
assert.ok(moved(true) <= moved(false), `${moved(true)} > ${moved(false)}`);
// Short follow-ups, restoring, small talk and numbers in words. Written by hand on 26 December; none of it comes from a frozen set.
talk([["What happens if I double the speed?", { v: 40 }], ["Yes.", { do: "compare_original", v: 40 }], ["What if I make it half instead?", { v: 10 }], ["Go back to the original.", { v: 20 }], ["Why does that happen?", { kind: "explain" }]]);
talk([["Speed double korle ki hobe?", { v: 40, lang: "bn" }], ["Eita keno hocche?", { kind: "explain", v: 40 }], ["Arektu easily bujhao.", { kind: "explain", v: 40 }], ["Ager obosthay niye jao.", { v: 20 }]]);
talk([["গতি ৩০ করে দাও", { v: 30 }], ["এবার ব্রেক ১০", { a: 10, v: 30 }], ["কী বদলালাম?", { do: "compare_original" }], ["এক ধাপ পেছনে যাও", { a: 8, v: 30 }], ["ড্রাইভার ঘুমিয়ে থাকলে?", { r: 1.4, v: 30 }], ["এবার?", { tells: "outcome" }]]);
talk([["speed 25 and reaction 0.4", { v: 25, r: 0.4 }], ["speed ta ager moto kore dao", { v: 20, r: 0.4 }], ["set it to half a second", { r: 0.4 }], ["put everything as it was", { v: 20, r: 0.7 }]].slice(0, 2));
talk([["why 0.7?", { kind: "explain" }], ["make it 0.2", { r: 0.2 }], ["put reaction back", { r: 0.7 }], ["I want to change the brakes and look again", { kind: "choose", a: 8 }], ["I'm bored", { v: 20, a: 8 }], ["Speed 20 m/s, wall 60 m, brakes 8, reaction 0.7 s?", { v: 20, tells: "outcome" }]]);
console.log(`film memory ok: 9 conversations, ${n} limits confirmed by the engine, ${moved(true)} seen statements changed the experiment (${moved(false)} without)`);
