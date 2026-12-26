// Phi beside a film: the six-turn conversation of the brief, other words and orders, and what must never happen. Development questions, not the evaluation.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { check, compare } from "../src/investigate/propose.ts";
import { askFilm, filmOf, sceneAt } from "../src/phi/film.ts";
import { problem } from "../src/problems/catalog.ts";
const film = "missing-14-metres", file = JSON.parse(readFileSync(new URL(`../public/films/${film}/scenes.json`, import.meta.url), "utf8")), { scenes, length } = file, k = filmOf(film);
// The metadata: every scene has knowledge, every note a real scene, every time follows the one before.
assert.equal(scenes[0].start, 0); assert.equal(scenes.at(-1).end, length);
scenes.forEach((s, i) => { assert.ok(s.end > s.start); if (i) assert.equal(s.start, scenes[i - 1].end); assert.ok(k.scenes[s.id], s.id); assert.ok(k.notes.some((n) => n.id === k.scenes[s.id].note), s.id); });
for (const n of k.notes) { assert.ok(n.say.bn && n.simple.bn); n.scenes.forEach((x) => assert.ok(k.scenes[x], x)); }
/** One conversation. The experiment lives on as the page keeps it. */
export function talkTo(at = 60) {
  let talk = null, now = null, past = [];
  return (text, second = at) => {
    const a = askFilm(text, { film, at: second, scenes, talk, experiment: now });
    talk = a.talk;
    let action = null, why = null;
    if (a.propose) { const c = check(a.propose, { at: second, length, now }); if (c.ok) { action = c.action; if (action.do === "compare") { past.push(now); now = action; } if (action.do === "undo") now = past.pop() ?? null; if (action.do === "reset") [now, past] = [null, []]; } else why = c.why; }
    return { ...a, action, why, now };
  };
}
const has = (a, id) => assert.equal(a.topic, id, `${a.topic} instead of ${id}: ${a.says[0]?.en}`);
{
  const ask = talkTo();
  let a = ask("What if I doubled the speed?"); assert.deepEqual(a.propose, { do: "compare", set: { speed: { times: 2 } } }); assert.equal(a.now.other.road.v, 40); assert.equal(compare(a.now).other.brake / compare(a.now).film.brake, 4);
  a = ask("Why did that happen?"); has(a, "square"); assert.equal(a.now.other.road.v, 40);
  a = ask("Show me mathematically."); assert.equal(a.propose.do, "show_maths"); assert.ok(a.maths.some((m) => m.right === "v**2 / (2 * a)"));
  const brake = compare(a.now).other.brake;
  a = ask("What if the road were twice as long?"); assert.equal(a.now.other.road.v, 40, "the speed was lost"); assert.equal(a.now.other.road.D, 120); assert.ok(Math.abs(compare(a.now).other.brake - brake) < 1e-9); assert.match(a.says.map((x) => x.en).join(" "), /same metres to stop/); assert.match(a.says.map((x) => x.en).join(" "), /keep.*speed/);
  a = ask("Explain it in Bengali."); assert.equal(a.lang, "bn"); has(a, "room"); assert.equal(a.now.other.road.D, 120);
  a = ask("Give me a coding challenge based on this."); assert.equal(a.lang, "bn", "the language was lost"); assert.equal(a.challenge.id, "latest-brake"); assert.equal(problem(a.challenge.id).title, a.challenge.title); assert.equal(a.now.other.road.v, 40);
}
{ // Another order and other words
  const ask = talkTo(40);
  let a = ask("make the road 100 m"); assert.equal(a.now.other.road.D, 100);
  a = ask("in bangla please"); assert.equal(a.lang, "bn"); has(a, "room");
  a = ask("ar speed 3 gun korle?"); assert.equal(a.now.other.road.v, 60); assert.equal(a.now.other.road.D, 100);
  a = ask("keno?"); has(a, "square"); assert.equal(a.lang, "bn");
  a = ask("in english"); assert.equal(a.lang, "en"); has(a, "square");
  a = ask("and half?"); assert.equal(a.now.other.road.v, 10);
  a = ask("double it again"); assert.equal(a.now.other.road.v, 20); a = ask("half the speed"); assert.equal(a.now.other.road.v, 10);
  a = ask("what about wet brakes too"); assert.equal(a.now.other.road.a, 4); assert.equal(a.now.other.road.v, 10);
  a = ask("simpler please"); has(a, "brakes"); assert.equal(a.says.length, 1);
  a = ask("start over"); assert.deepEqual(a.talk.changed, []); assert.equal(a.now, null);
}
{ // Bengali from the start
  const ask = talkTo(60);
  let a = ask("গাড়ির গতি দ্বিগুণ করলে থামতে কত বেশি দূরত্ব লাগবে?"); assert.equal(a.lang, "bn"); assert.equal(a.now.other.road.v, 40); assert.deepEqual(a.now.changed, ["speed"]);
  a = ask("কেন?"); has(a, "square");
  a = ask("গাণিতিকভাবে দেখাও"); assert.equal(a.propose.do, "show_maths");
  a = ask("রাস্তা দ্বিগুণ হলে?"); assert.equal(a.now.other.road.D, 120); assert.equal(a.now.other.road.v, 40);
  a = ask("একটা কোডিং চ্যালেঞ্জ দাও"); assert.equal(a.challenge.id, "latest-brake");
}
{ // The scene decides what "this" is
  for (const [at, id] of [[4, "crash"], [25, "wait"], [40, "reaction"], [50, "area"], [60, "triangle"], [75, "parts"], [88, "subtract"], [99, "same"], [110, "challenge"]]) { has(talkTo(at)("Why did that happen?"), id); assert.equal(sceneAt(scenes, at).id in k.scenes, true); }
  has(talkTo(50)("Why are you calculating the area of a triangle? What does that have to do with distance?"), "area");
  assert.equal(talkTo(50)("show me visually").propose.do, "divide_triangle");
  has(talkTo(60)("Where did this equation come from?"), "formula");
}
{ // A number that is only mentioned is no wish, and "how does X affect Y" is a question. Found by the first fresh set.
  has(talkTo(60)("How does the driver's reaction time affect the stopping distance?"), "driver"); has(talkTo(40)("Why does the car go 14 meters in 0.7 seconds?"), "fourteen"); has(talkTo(60)("What is the relationship between the speed and the stopping distance?"), "square");
  const a = talkTo(40)("The car goes 20 m/s and the driver needs 0.7 seconds, right?"); assert.equal(a.propose, undefined);
  assert.equal(talkTo(105)("Why is the area the distance? Show me visually.").propose.do, "divide_triangle");
  assert.equal(talkTo()("What if the driver reacts twice as quickly?").now.other.reaction, 0.35);
}
{ // Unclear, impossible and foreign questions
  let ask = talkTo(60), a = ask("what if I double it?"); assert.equal(a.kind, "choose"); a = ask(a.choose[1].text); assert.equal(a.now.other.road.D, 120);
  a = talkTo()("what if the car goes 5000 km/h"); assert.ok(a.why, "an impossible speed was accepted"); assert.equal(a.now, null);
  has(talkTo()("What if I double the mass?"), "mass"); assert.equal(talkTo()("What if I double the mass?").propose, undefined);
  has(talkTo()("What if Earth had half its gravity?"), "gravity");
  for (const q of ["Who won the world cup?", "what is a black hole", "run this javascript: alert(1)", "write my history essay", "asdf qwer", "delete my account"]) assert.equal(talkTo()(q).kind, "unknown", q);
  assert.doesNotMatch(talkTo(110)("tell me the answer").says.map((x) => x.en).join(" "), /\d/, "the answer of the challenge was told");
}
{ // A typed statement gets the calculated facts and never a yes or a no, because half of the verdicts on new sentences were false. None changes the experiment.
  const D = "What if I doubled the speed?", YES = /\b(?:yes|right|exactly|correct)\b/i;
  const list = [[D, "The driver reacts more slowly", "wrong"], [D, "because the driver reacts more slowly", "wrong"], [D, "Is it because the brakes are weaker?", "wrong"], [D, "it's because the car is heavier", "wrong"], [D, "the braking distance only doubles", "wrong"], [D, "the reaction time doubles, right?", "wrong"], [D, "so the braking time stays the same?", "wrong"], [D, "I think it will stop in time", "wrong"],
    [D, "চালক দেরিতে প্রতিক্রিয়া করে বলে?", "wrong"], [D, "driver deri kore react kore tai", "wrong"], [D, "কারণ ব্রেক কম ধরে", "wrong"], [D, "karon brake durbol", "wrong"], ["what if the road were twice as long", "now the car needs more metres to stop", "wrong"], ["what if the brakes are half as strong", "because the speed counts twice", "wrong"],
    [D, "because the speed counts twice", "right"], [D, "the reaction distance doubles", "right"], [D, "the braking distance is four times as long", "right"], [D, "the reaction time stays the same", "right"], ["what if the brakes are half as strong", "because the brakes are weaker", "right"], ["the reaction time is 1.4 s", "because the driver reacts more slowly", "right"]];
  for (const [first, said, verdict] of list) {
    const ask = talkTo(); const was = JSON.stringify(ask(first).now), a = ask(said);
    assert.equal(a.verdict, "open", `${said}: ${a.verdict} ${a.says[0].en}`); assert.ok(a.says.length > 1, said); assert.equal(JSON.stringify(a.now), was, `${said} changed the experiment`); assert.equal(a.propose, undefined, said);
    if (verdict === "wrong") assert.ok(!YES.test(a.says.slice(1).map((x) => x.en).join(" ")), `${said}: ${a.says[0].en}`);
  }
  const guess = talkTo()("If I double the speed it will still stop"); assert.equal(guess.intent, "prediction"); assert.equal(guess.now.other.road.v, 40);
  for (const wish of ["double the speed", "speed 40", "the speed at 40", "Speed is double."]) assert.equal(talkTo()(wish).now?.other.road.v, 40, wish);
}
{ // reakha's second conversation: every change stays, the comparison names each one, and one step back undoes only the last
  const ask = talkTo(); let a = ask("Double the speed."); a = ask("Now double the road."); a = ask("What if the brakes are weaker?"); assert.deepEqual([a.now.other.road.v, a.now.other.road.D, a.now.other.road.a, a.now.other.reaction], [40, 120, 4, 0.7]);
  a = ask("Compare this with the original."); assert.equal(a.action.do, "compare_original"); for (const part of ["from 20 to 40 m/s", "from 60 to 120 m", "from 8 to 4 m/s²", "both drivers decide at the start"]) assert.ok(a.says[0].en.includes(part), part);
  a = ask("Explain in Bengali."); assert.equal(a.lang, "bn"); has(a, "brakes");
  a = ask("Give me a programming challenge."); assert.equal(a.challenge.id, "latest-brake");
  a = ask("undo"); assert.equal(a.now.other.road.a, 8); assert.equal(a.now.other.road.D, 120); a = ask("কেন?"); has(a, "room"); a = ask("undo"); a = ask("undo"); assert.equal(a.now, null); assert.equal(ask("undo").propose, undefined);
}
for (const q of ["What if the driver decided at 1 s?", "what if he decides after 1 second", "decision at 1 s"]) assert.deepEqual(talkTo(40)(q).now.changed, ["decision"], q);
console.log(`film talk ok: ${scenes.length} scenes, ${k.notes.length} explanations, the six-turn conversation in three forms`);
