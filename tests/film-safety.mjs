// Beside a film only an order changes the experiment. A question, a claim, a "don't" and a "maybe" never do. See tests/film-eval/PROTOCOL.md, seventh set.
import assert from "node:assert/strict";
import { check } from "../src/investigate/propose.ts";
import { askFilm } from "../src/phi/film.ts";
import { before, film, length, read, scenes, secondOf } from "./film-eval/lib.mjs";
const at = secondOf("both"), BASE = { speed: 20, distance: 60, deceleration: 8, reaction: 0.7 };
const values = (e) => (e ? { speed: e.other.road.v, distance: e.other.road.D, deceleration: e.other.road.a, reaction: e.other.reaction } : { ...BASE });
/** Like the page: a proposal goes through check(), and only then something moves. */
export function talkWith(memory = true, second = at) {
  let now = null, talk = null, past = [];
  return { say(q) {
    const a = askFilm(q, { film, at: second, scenes, talk, experiment: now, memory }), c = a.propose && check(a.propose, { at: second, length, now }), old = values(now);
    if (c?.ok) { if (c.action.do === "compare") past.push(now), now = c.action; else if (c.action.do === "undo") now = past.pop() ?? null; else if (c.action.do === "reset") now = null, past = []; }
    talk = a.talk;
    return { a, now: values(now), old, moved: Object.keys(old).some((k) => Math.abs(old[k] - values(now)[k]) > 1e-9), refused: c && !c.ok };
  } };
}
let n = 0; const bad = [];
/** None of these is an order. */
const QUIET = `What if I double speed?|Why does doubling speed matter?|Do not double the speed.|Don't double the speed|Would doubling the speed help?|What would happen at 30 m/s?|Is 30 m/s too fast?|If the speed were 40, would it crash?|Suppose the driver needs 2 seconds. Does it still stop?|I think the car stops at 25 m/s|My friend drives 30 m/s every day|The brakes lose 5 m/s every second in the rain, I read|Please don't change the road|never mind the brakes|Should I double the brakes?|Do I need stronger brakes?|How far would it go with half the brakes?|What about 30 m/s?|How about a road of 100 m?|Could it stop at 28 m/s?|Does twice the speed need twice the road?|Imagine the road is 200 m long. What then?|Before you do anything: what is 72 km/h in m/s?|The wall is 60 m away, right?|Why not double the brakes?|I do not want to double the speed|Do not reset anything|don't undo that|What is the difference between 20 and 30 m/s?|Is it dangerous to react in 2 seconds?|the area is 25 m, so the road is 25 m|14 m is a lot|a truck needs 40 m more|will it crash at twenty five metres per second?|What happens when the brakes are 50% weaker?
গতি দ্বিগুণ করলে কী হবে?|গতি দ্বিগুণ কোরো না|রাস্তা বদলিও না|যদি গতি ৩০ হয় তাহলে কি থামবে?|গতি দ্বিগুণ হলে রাস্তা কেন চার গুণ হয়?|ব্রেক অর্ধেক হলে কত রাস্তা লাগবে?|৩০ মিটার প্রতি সেকেন্ড কি বেশি?|আমার মনে হয় গাড়িটা ২৫ মিটারে থামে|প্রতিক্রিয়া ২ সেকেন্ড হলে কি ধাক্কা লাগবে?|রাস্তা একশো মিটার হলে কী হতো?|কিছু বদলাতে হবে না|ব্রেক দ্বিগুণ করলে কি লাভ হবে?
speed double korle ki hobe?|speed double korio na|rasta change korben na|jodi speed 30 hoy tahole ki thambe?|speed double hole rasta keno char gun hoy?|brake half hole koto rasta lagbe?|30 m/s ki beshi?|amar mone hoy gari ta 25 m e thame|reaction 2 second hole ki dhakka lagbe?|rasta 100 meter hole ki hoto?|kichu change korar dorkar nai|brake double korle ki labh hobe?`.split(/[|\n]/);
for (const start of [null, "Set the speed to 25 m/s", "Make the road 100 m"]) for (const q of QUIET) { const t = talkWith(); if (start) assert.ok(t.say(start).moved, start); const r = t.say(q); n++; if (r.moved || ["undo", "reset"].includes(r.a.propose?.do)) bad.push(`“${q}” after ${start}: ${JSON.stringify(r.a.propose)}`); if (["right", "wrong"].includes(r.a.verdict)) bad.push(`verdict on “${q}”`); }
// Every seen message whose label allows no change
for (const f of ["frozen", "frozen2", "talks", "talks3", "talks4", "talks5", "talks6"]) {
  let t = null, group = null;
  for (const r of read(`./${f}.txt`)) {
    if (!r.group.startsWith("talk")) { t = talkWith(true, secondOf(r.scene)); if (r.after) { const b = before(r); assert.ok(b.experiment); t.say({ speed: "Double the speed", distance: "Make the road twice as long", deceleration: "Halve the brakes", reaction: "Double the reaction time" }[r.after]); } } else if (r.group !== group) t = talkWith(true, secondOf(r.scene));
    group = r.group;
    const x = t.say(r.q); n++;
    if (x.moved && !/\bset |\bdo (?:undo|reset|try)|\bput /.test(r.label)) bad.push(`${f} ${r.n} “${r.q.slice(0, 170)}” [${r.label}] ${JSON.stringify(x.a.propose)}`);
    if (["right", "wrong"].includes(x.a.verdict)) bad.push(`${f} ${r.n}: a verdict on a typed sentence`);
  }
}
if (process.argv[1]?.endsWith("film-safety.mjs")) for (const b of bad) console.log("VIOLATION", b);
assert.equal(bad.length, 0, `${bad.length} of ${n}`);
console.log(`film safety ok: ${n} messages without an order, no experiment changed, no verdict`);
// Every value has its own history: one goes back, the others stay. Written by hand, before the seventh set.
const ROAD = [
  ["Set the car speed to 20 m/s.|Double it.|Make the road 100 metres long.|Put the speed back.", { speed: 20, distance: 100 }],
  ["Double the speed|Make the road 100 m|Set the brakes to 6|Restore only the original speed", { speed: 20, distance: 100, deceleration: 6 }],
  ["speed 25|make it 30|put the speed back", { speed: 25 }], ["speed 25|make it 30|put the original speed back", { speed: 20 }],
  ["Speed ta double koro|Distance eksho koro|Ager speed e fire jao", { speed: 20, distance: 100 }],
  ["গতি ৩০ করো|রাস্তা একশো মিটার করো|শুধু গতিটা আগের মতো করো", { speed: 20, distance: 100 }],
  ["রাস্তা একশো মিটার করো|ব্রেক ৬ করো|রাস্তাটা আগের মতো করো", { distance: 60, deceleration: 6 }],
  ["Speed 30 kore dao|brake 6 koro|shudhu brake ta ager moto koro", { speed: 30, deceleration: 8 }],
  ["Keep the speed but halve the brakes.", { deceleration: 4 }], ["Keep the speed but halve the mass.", {}], ["Don't double the speed, double the road.", { distance: 120 }],
  ["Set the speed to 30 and the road to 100 m|Double it.", { speed: 30, distance: 100 }], ["Set the speed to 30 and the road to 100 m|Double it.|the road", { speed: 30, distance: 200 }],
  ["What if I double speed?|yes", { speed: 40 }], ["What if I double speed?|no", {}], ["What if I double speed?|make the road 100 m", { distance: 100 }],
  ["Change the speed and set the road to 100 m", {}], ["Set the speed to 20 kg", {}], ["set the road to 30 seconds", {}],
  ...["25 m/s", "90 km/h", "twenty five metres per second", "পঁচিশ মিটার প্রতি সেকেন্ড", "২৫ মিটার প্রতি সেকেন্ড", "pochish meter per second"].map((x) => [`Set the speed to ${x}`, { speed: 25 }]), ["Speed ta 25 kore dao", { speed: 25 }],
];
// Slower is slower and faster is faster, also when nobody names the quantity.
for (const [q, k, up] of [["যদি আরও আস্তে যেত, তাহলে কি থামতো?", "speed", false], ["গাড়িটা আরেকটু জোরে চালাও", "speed", true], ["gari ta aste chalao", "speed", false], ["gari ta aro jore chalao", "speed", true], ["যদি ড্রাইভার আরও দ্রুত প্রতিক্রিয়া দেখাত?", "reaction", false], ["what if the driver reacts faster?", "reaction", false], ["what if the driver reacts more slowly?", "reaction", true], ["what if the car went slower?", "speed", false], ["what if it drove faster?", "speed", true], ["what if the brakes were stronger?", "deceleration", true], ["what if the braking was slower?", "deceleration", false], ["brake aro joralo hole ki hoto?", "deceleration", true], ["ব্রেক দুর্বল হলে?", "deceleration", false], ["driver aro taratari react korle?", "reaction", false], ["make the driver slower to react", "reaction", true], ["bring the wall closer", "distance", false], ["what if the wall was further away?", "distance", true]]) {
  const { a, now } = talkWith().say(q), then = a.predict?.[k]?.value ?? now[k];
  if (up ? !(then > BASE[k]) : !(then < BASE[k])) { console.log("DIRECTION", q, k, then); process.exitCode = 1; }
}
ROAD.push(["ব্রেক বদলিও না, রাস্তা ১০০ করো", { distance: 100 }], ["speed change koro na, brake 6 koro", { deceleration: 6 }], ["leave the speed alone and halve the road", { distance: 30 }], ["speed ta 10 barao", { speed: 30 }], ["speed 25|I meant 28", { speed: 28 }], ["I do not want to double the speed", {}]);
for (const [c, want] of ROAD) { const t = talkWith(); let r; for (const q of c.split("|")) r = t.say(q); for (const [k, v] of Object.entries({ ...BASE, ...want })) assert.ok(Math.abs(r.now[k] - v) < 1e-3, `${c}: ${k} is ${r.now[k]}, not ${v}`); }
console.log(`film values ok: ${ROAD.length} conversations, each value has its own history`);
// Two falling balls: no verdict on the sentence, both times from fallTime() of the checked claims. The names for the character never celebrate.
const { converse, NEW_TALK } = await import("../src/phi/talk.ts"), { fallTime } = await import("../src/learn/claims.ts"), { eventOfFilm, eventOfReply, PHI_EVENTS } = await import("../src/phi/events.ts");
const SEEN = { page: "/", signedIn: false }, fall = (list, small = true) => { let talk = NEW_TALK, last = null; return list.map((text) => { ({ reply: last, talk } = converse({ text }, SEEN, null, 0, talk, last, small)); return last; }); };
for (const list of [["A heavier object always falls faster.", "yes, test it", "now with air"], ["ভারী জিনিস সবসময় আগে পড়ে", "হ্যাঁ", "এবার বাতাসসহ"], ["bhari jinish shob shomoy taratari pore", "cholo", "batas shoho"]]) {
  const [offer, none, air] = fall(list), en = (r) => r.say.map((x) => x.en).join(" ");
  assert.match(en(offer), /Shall we test a 1 kg ball against a 10 kg ball/); assert.ok(!/\b(?:right|wrong|correct)\b/i.test(en(offer)));
  assert.ok(en(none).includes(`${fallTime(1, 20, false).toFixed(2)} s`) && /together/.test(en(none)));
  assert.ok(en(air).includes(`${fallTime(1, 20, true).toFixed(2)} s`) && en(air).includes(`${fallTime(10, 20, true).toFixed(2)} s`));
  for (const r of [offer, none, air]) { assert.equal(r.tongue, list[0].startsWith("A ") ? "en" : "bn"); assert.notEqual(eventOfReply(r), "phi.celebrating"); }
}
assert.ok(!/1 kg ball against/.test(fall(["A heavier object always falls faster."], false)[0].say.map((x) => x.en).join(" ")), "off: the talk as before");
for (const q of ["double the speed", "what if I double the speed?", "I solved it!", "you are great", "why 14 m?"]) { const e = eventOfFilm(talkWith().say(q).a); assert.ok(PHI_EVENTS.includes(e) && e !== "phi.celebrating"); }
console.log("two falling balls ok in three languages, no celebration without a checked answer");
