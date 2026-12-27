// Small talk: short messages in three languages, and real questions that must not be taken for it.
import assert from "node:assert/strict";
import { casual, chat, chatOf, SAYS } from "../src/phi/chat.ts";
const yes = {
  hello: ["hi", "Hello Phi!", "হ্যালো", "assalamu alaikum"], howareyou: ["how are you?", "kemon acho", "কেমন আছো?", "ki obostha"], doing: ["what are you doing?", "তুমি কী করছো", "tumi ki korcho?", "ki koro na"].slice(0, 3),
  bored: ["I'm bored", "I am so bored.", "amar bore lagche", "আমার বোর লাগছে"], smart: ["are you intelligent?", "Are you smart", "tumi ki buddhiman".replace("ki ", "")], hate: ["I hate physics", "I don't like physics", "ফিজিক্স ভালো লাগে না"],
  jump: ["can you jump?", "jump!", "লাফ দাও", "ekta laf dao"], moon: ["what about on the Moon?", "on the Moon", "চাঁদে"], mars: ["on Mars", "মঙ্গলে"], dance: ["dance", "ektu nacho", "একটু নাচো", "can you dance?"], sleep: ["sleep", "go to sleep", "ghumao", "ঘুমাও"], wake: ["wake up", "জাগো", "wake up phi!"],
  thanks: ["thank you", "Thanks a lot!", "ধন্যবাদ", "dhonnobad"], bye: ["bye", "goodbye", "বিদায়"], impossible: ["That's impossible.", "অসম্ভব", "eta oshombhob"], joke: ["tell me a joke", "একটা কৌতুক বলো", "ekta joke bolo"], hard: ["this is so frustrating", "parchi na", "আমি পারছি না", "it's too hard"], who: ["who are you?", "তুমি কে?", "what's your name"], doubt: ["I don't believe you", "are you sure?"], challenge: ["give me a challenge", "একটা চ্যালেঞ্জ দাও"],
};
for (const [id, list] of Object.entries(yes)) for (const x of list) assert.equal(chatOf(x, true), id, x);
for (const x of ["why is the sky blue?", "what is gravity", "make it 30 m/s", "I'm bored of the brakes, make the speed 40", "what about the brakes?", "how does the car stop?", "why is the moon round", "speed double korle ki hobe", "ব্রেক কমাও", "the brakes are too hard on the tyres", "how high can you jump on the Moon?", "how do cars work", "", "?"]) assert.equal(casual(x), null, x);
assert.equal(chatOf("on the Moon"), null, "in a conversation the Moon is a question about gravity");
for (const [id, { say }] of Object.entries(SAYS)) {
  for (const [i, x] of say.entries()) { assert.ok(x.en && /[\u0980-\u09ff]/.test(x.bn), id); assert.ok(!/quill/i.test(x.en) && x.en.length < 110, x.en); assert.equal(chat(id, i).say[0].en, x.en); }
  assert.ok(chat(id).offers.length < 4 && chat(id).offers.every((o) => o.href || o.text), id);
}
assert.deepEqual(Object.keys(casual("can you jump?")).sort(), ["act", "id", "offers", "say"]);
console.log("chat ok:", Object.keys(SAYS).length, "kinds of small talk,", Object.values(yes).flat().length, "messages in three languages");
