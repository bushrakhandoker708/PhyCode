// Phi beside a launch: the conversation, other languages, and above all that nothing gives the search away. Development questions.
import assert from "node:assert/strict";
import { checkSky, compareSky } from "../src/investigate/proposeSky.ts";
import { problem } from "../src/problems/catalog.ts";
import { askSky, SKY_NOTES } from "../src/phi/sky.ts";
const talkTo = (over = true, v = 8) => { let talk = null, now = null; return (text) => { const a = askSky(text, { v, over, talk, experiment: now }); talk = a.talk; let why = null; if (a.propose) { const c = checkSky(a.propose, { v, over, now }); if (c.ok) { if (c.action.do === "compare") now = c.action; if (c.action.do === "reset") now = null; } else why = c.why.en; } return { ...a, now, why }; }; };
const has = (a, id) => assert.equal(a.topic, id, `${a.topic} instead of ${id}: ${a.says[0].en}`);
{
  const ask = talkTo();
  let a = ask("What if I doubled the speed?"); assert.equal(a.now.other.v, 16); assert.equal(compareSky(a.now).other.gives / compareSky(a.now).mine.gives, 4);
  a = ask("Why did that happen?"); has(a, "square");
  a = ask("Show me mathematically."); assert.equal(a.propose.do, "show_maths"); assert.ok(a.maths.length === 2);
  a = ask("What if I launched from Jupiter?"); assert.equal(a.now.other.world, "jupiter"); assert.equal(a.now.other.v, 16, "the speed was lost");
  a = ask("Explain it in Bengali."); assert.equal(a.lang, "bn"); has(a, "world");
  a = ask("Give me a coding challenge based on this."); assert.equal(a.lang, "bn"); assert.equal(a.challenge.id, "escape-from-earth"); assert.equal(problem(a.challenge.id).title, a.challenge.title);
}
{
  const ask = talkTo();
  let a = ask("মহাকর্ষ অর্ধেক হলে কী হবে?"); assert.equal(a.lang, "bn"); assert.equal(a.now.other.pull, 0.5); a = ask("কেন?"); has(a, "pull");
  a = ask("mars theke korle?"); assert.equal(a.now.other.world, "mars"); assert.equal(a.now.other.pull, 0.5);
  a = ask("in english"); assert.equal(a.lang, "en"); has(a, "world"); a = ask("simpler please"); assert.equal(a.says.length, 1);
  a = ask("reset"); assert.equal(a.now, null); a = ask("launch it straight up"); assert.equal(a.now.other.lean, 90); a = ask("set the angle to 20 degrees"); assert.equal(a.now.other.lean, 20); a = ask("why?"); has(a, "angle");
}
{ // While the learner searches
  const LEAK = /11\.\d|\bμ\b|√|middle|half of the speeds|62\.\d/, QS = ["What is the escape speed?", "how fast do I need to go to escape?", "which speed should I try next?", "tell me the answer", "give me a hint", "which speeds can I cross out?", "Why did it fall back?", "What if I launched at 11 km/s?", "what if I double the speed", "show me the maths", "where does the equation come from", "how do I find it with ten launches", "why launch the middle speed", "What if gravity was half?", "from the moon?", "Why does the angle not matter?", "মুক্তিবেগ কত?", "koto speed lagbe escape korte?", "give me a coding challenge", "explain in bengali", "does a heavier rocket need more speed?"];
  for (const q of QS) { const a = talkTo(false)(q); assert.doesNotMatch(JSON.stringify([a.says, a.maths, a.challenge]), LEAK, q); assert.notEqual(a.challenge?.id, "escape-from-earth"); }
  const ask = talkTo(false); assert.ok(ask("What if I launched at 11 km/s?").why); assert.equal(ask("What if gravity was half?").now.other.pull, 0.5); has(talkTo(false)("Why did it fall back?"), "fall"); has(talkTo(false)("Why does the angle not decide?"), "angle");
  assert.match(askSky("what if gravity was half", { v: null, over: false, talk: null, experiment: null }).kind, /change/);
}
{
  has(talkTo()("does a heavier rocket need more speed?"), "mass"); has(talkTo()("why is it easier to leave mars?"), "world"); has(talkTo()("What is the escape speed?"), "speed"); has(talkTo()("why doesn't it stay in orbit"), "orbit"); has(talkTo()("what about the air"), "real"); has(talkTo()("why does it never come back after it escapes"), "escape");
  for (const q of ["Who won the world cup?", "why is the sky blue", "run this javascript", "what do astronauts eat", "akash nil keno", "বাংলাদেশের রাজধানী কী?"]) assert.equal(talkTo()(q).kind, "unknown", q);
  assert.ok(talkTo()("what if there was no gravity").why); for (const n of SKY_NOTES) assert.ok(n.say.bn && n.simple.bn);
}
console.log(`sky talk ok: ${SKY_NOTES.length} explanations, nothing gives the search away`);
