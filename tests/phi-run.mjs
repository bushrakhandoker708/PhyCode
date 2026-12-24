// Phi on what happened, what to watch and what comes next. Run: node --no-warnings --experimental-strip-types tests/phi-run.mjs
import assert from "node:assert/strict";
import { converse, NEW_TALK } from "../src/phi/talk.ts";
import { actionById } from "../src/phi/actions.ts";
import { problem } from "../src/problems/catalog.ts";

const ask = (text, context = {}, talk = NEW_TALK, last = null) => converse({ text }, { path: "/", ...context }, null, 0, talk, last);
const words = ({ reply }, tongue = "en") => reply.say.map((line) => line[tongue] ?? line.en).join(" ");

// ---------- Why did this happen? The numbers come from the run. ----------
const v = 20, D = 60, a = 8, want = problem("latest-brake").expected({ args: [v, D, a] });
const brake = (got) => ({ at: "latest-brake", run: { title: "Emergency braking", passed: false, can: "rewind", brake: { v, D, a, got, want } } });
for (const question of ["Why did this happen?", "why did it crash", "what happened?", "eta keno crash korlo", "এটা কেন হলো?", "why is my code wrong"]) {
  const late = ask(question, brake(want + 0.95));
  assert.equal(late.reply.intent, "happened", question);
  assert.match(words(late), /0\.95 seconds later than the latest safe decision allowed by this model/, question);
  assert.match(words(late), /another 19 metres/, question);
  assert.ok(late.reply.options.some(({ act }) => act === "rewind"), question);
}
assert.match(words(ask("eta keno crash korlo", brake(want + 0.95)), "bn"), /0\.95 সেকেন্ড পরে/);
const early = words(ask("why did this happen?", brake(want - 0.5)));
assert.match(early, /Nothing crashed.*0\.5 seconds earlier.*10 metres before/);
assert.match(words(ask("why did this happen?", brake(-1))), /1\.05 seconds/);
assert.match(words(ask("why did this happen?", { run: { title: "x", passed: false, brake: { v: 30, D: 50, a: 8, got: 1, want: -1 } } })), /77\.3 metres, and the barrier is 50/);
assert.match(words(ask("why did this happen?", { run: { title: "x", passed: false, error: "Line 3 uses a name that does not exist." } })), /Python stopped.*Line 3/);
// A wrong number alone does not prove a cause, and Phi says so.
assert.match(words(ask("why did this happen?", { run: { title: "x", passed: false, call: "f(2)", got: "3", want: "4" } })), /returned 3, and the right answer is 4.*not yet why/);
assert.match(words(ask("why did this happen?", { run: { title: "x", passed: true } })), /passed every test/);
assert.match(words(ask("why did this happen?")), /can't see a run/);
// An exam question that is open gives nothing away.
assert.equal(ask("why did this happen?", { ...brake(want + 1), question: { id: "x", exam: true, answered: false } }).reply.intent, "exam");
for (const id of ["rewind", "replay"]) assert.ok(actionById(id).event && actionById(id).target && actionById(id).missing);

// ---------- The questions of the brief ----------
const about = (text, topic, intent) => {
  const { reply } = ask(text);
  assert.equal(reply.topic, topic, text);
  if (intent) assert.equal(reply.intent, intent, text);
  assert.ok(!reply.stuck, text);
  return words({ reply });
};
about("gravity ta bujhao", "concept:gravitation");
assert.match(about("r square korbo keno", "concept:gravitation"), /4πr²/);
assert.match(about("why do I square r?", "concept:gravitation"), /4πr²/);
assert.match(about("binary search e high komabo keno?", "term:binary search"), /high becomes mid/);
assert.match(about("why do I lower high in binary search?", "term:binary search"), /high becomes mid/);
about("ভর বাড়ালে কি বস্তু দ্রুত পড়ে?", "concept:newton", "claim");
about("expain antipartice", "term:antiparticle");
assert.match(about("why does my function always return 1", "concept:functions"), /fixed number after return/);
assert.equal(ask("amar code wrong kothay").reply.intent, "why");

// ---------- Videos: from the list, for the named topic or the page, or none ----------
const video = (text, context) => ask(text, context).reply.video;
assert.deepEqual(video("is there a good video on binary search?"), { topic: "binary-search", minutes: undefined });
assert.deepEqual(video("a short video on kinetic energy, I have 5 minutes"), { topic: "kinetic-energy", minutes: 5 });
assert.equal(video("youtube dijkstra").topic, "dijkstra");
assert.equal(video("ভরবেগ নিয়ে ভিডিও আছে?").topic, "momentum-and-collisions");
assert.equal(video("is there a video on this?", { at: "latest-brake" }).topic, "braking-and-stopping-distance");
assert.equal(video("show me a video"), undefined);
assert.equal(video("a video on antiparticles"), undefined, "no video is better than an unchecked one");
assert.equal(ask("a video said heavy things fall faster").reply.intent, "claim");

// ---------- What comes next, and why ----------
const next = ask("what should I learn next and why?", { at: "latest-brake" }).reply;
assert.equal(next.intent, "next");
assert.match(words({ reply: next }), /1,000 cars.*loop/);
assert.equal(next.options[0].href, "/solve/thousand-cars");
assert.match(words(ask("where does this lead?", { at: "smallest-speeds" })), /last step/);
assert.equal(ask("I have 15 minutes", { at: "latest-brake" }).reply.intent, "plan", "a time still gets a plan");
// ---------- Investigation pages: the written answers with their sources, there only ----------
const rain = { at: "why/rain" };
for (const text of ["why does it rain?", "why?", "explain this"]) {
  const { reply } = ask(text, rain);
  assert.match(words({ reply }), /condenses on tiny specks/, text);
  assert.ok(reply.sources.length && reply.sources.every(({ href }) => href.startsWith("https://")), text);
}
assert.match(words(ask("tell me more", rain)), /hundredth of a millimetre/);
const thunder = ask("why does thunder come after lightning?", rain).reply;
assert.match(words({ reply: thunder }), /343 m per second/);
assert.ok(thunder.options.some(({ href }) => href === "/why/thunder"));
assert.doesNotMatch(words(ask("who won the world cup?", rain)), /condenses|343 m/);
assert.doesNotMatch(words(ask("what is momentum?", rain)), /condenses/);
assert.equal(ask("why does it rain?").reply.sources?.some(({ href }) => /usgs/.test(href ?? "")) ?? false, false, "not used on other pages");

console.log("phi run ok: what happened, the brief's questions, videos and next steps");

// ---------- Phi's own question is open from the moment it is asked, also before the page has reported it. ----------
{
  const quiz = ask("test me on momentum"), hint = ask("give me a hint", {}, quiz.talk, quiz.reply);
  assert.ok(quiz.reply.quiz);
  assert.match(words(hint), /counts as practice/);
}
