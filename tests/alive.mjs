// The living Phi: the jump, the swing, the spark and the words. Run: node --no-warnings --experimental-strip-types tests/alive.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { LONG, samplesOf } from "../src/phi/chirp.ts";
import { hissing, loudness, speechAt } from "../src/phi/voice.ts";
import { ACTS, ALONE, catches, FACES, jumpOn, leapTo, reactionTo, TOUCHED, wordsAt, PLANETS, PUSH, roam, SAYS, sayFor, Spring, swing, TALL, wantsCode } from "../src/phi/alive.ts";

// The jump: the same push everywhere, h = v^2 / 2g and t = 2v / g.
for (const [planet, height, time] of [["earth", 0.46, 0.61], ["moon", 2.78, 3.7], ["mars", 1.21, 1.62]]) {
  const jump = jumpOn(planet), { g } = PLANETS[planet];
  assert.ok(Math.abs(jump.height - PUSH ** 2 / (2 * g)) < 1e-9 && Math.abs(jump.time - (2 * PUSH) / g) < 1e-9, planet);
  assert.equal(jump.height.toFixed(2), height.toFixed(2));
  assert.equal(jump.time.toFixed(2), time.toFixed(2));
  assert.ok(Math.abs(jump.at(0)) < 1e-9 && Math.abs(jump.at(jump.time)) < 1e-9);
}
assert.equal(TALL, 1);

// Carried: held at the chest and still, it hangs straight; held at a wing, it hangs under that wing; and it always comes to rest, on slow computers too.
const hang = (hold, dt, push = () => ({ x: 0, y: 0 })) => { let s = { angle: 0, turn: 0 }, most = 0; for (let t = 0; t < 8; t += dt) (s = swing(s.angle, s.turn, hold, push(t), 9.81, dt)), (most = Math.max(most, Math.abs(s.angle))); return { ...s, most }; };
for (const dt of [1 / 144, 1 / 60, 1 / 20]) {
  assert.ok(Math.abs(hang({ x: 0, y: 0.3 }, dt).angle) < 0.01);
  const wing = hang({ x: 0.25, y: 0.2 }, dt);
  assert.ok(Math.abs(wing.angle - Math.atan2(0.25, 0.2)) < 0.03 && Math.abs(wing.turn) < 0.02, `wing ${wing.angle}`);
  const pushed = hang({ x: 0, y: 0.3 }, dt, (t) => ({ x: t < 0.3 ? 25 : 0, y: 0 }));
  assert.ok(pushed.most > 0.3 && pushed.most <= 1.31 && Math.abs(pushed.angle) < 0.03, `pushed ${pushed.most}`);
}
// A finger that starts to the right leaves the body behind, on the left: the feet trail, so it turns clockwise (below 0).
assert.ok(swing(0, 0, { x: 0, y: 0.3 }, { x: 20, y: 0 }, 9.81, 0.05).angle < 0);

// Springs end where they should at any frame rate.
for (const dt of [1 / 144, 1 / 20]) { const s = new Spring(0, 95, 5.5); s.to = 1; for (let t = 0; t < 4; t += dt) s.step(dt); assert.ok(Math.abs(s.x - 1) < 0.01); }

// The spark stays in its field, and nobody misses it more than twice.
for (let s = 0; s < 60; s += 0.1) { const { x, y } = roam(s); assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1); }
assert.ok(catches(2, 0) && !catches(0, 0) && catches(0, 0.9));
const leap = leapTo(2, 9.81);
assert.ok(Math.abs(leap.up * leap.time - (9.81 * leap.time ** 2) / 2 - 2) < 1e-9);

// Every gesture uses a face that exists, from start to end, and the small Phi only does the quiet ones.
for (const [name, { time, at }] of Object.entries(ACTS)) { assert.ok(time > 0.5 && time < 5, name); for (let k = 0; k < 1; k += 0.02) for (const side of [-1, 1]) { const m = at(k, side); assert.ok(!m.emotion || FACES[m.emotion], `${name} ${m.emotion}`); assert.ok(!m.squash || (m.squash > 0.7 && m.squash < 1.3), name); } }
for (const act of [...ALONE.small, ...ALONE.big]) assert.ok(ACTS[act], act);

// Words: both languages, never the same twice in a row, not after every touch, and no praise and no guilt.
for (const [key, list] of Object.entries(SAYS)) {
  for (const { en, bn } of list) { assert.ok(en && /[\u0980-\u09ff]/.test(bn), `${key}: ${en}`); assert.ok(en.length < 60 && !/miss(ed)? you|lonely|come back|good job|well done|great job|amazing/i.test(en), en); }
  let last = null, quiet = 0;
  for (let n = 0; n < 24; n++) { const now = sayFor(key, n); if (!now) quiet++; else if (list.length > 1) assert.notEqual(now, last, key); if (now) last = now; }
  assert.ok(quiet > 10, key);
}
assert.ok(wantsCode("Can we calculate that?") && wantsCode("show me the python") && !wantsCode("jump again"));

// Touched again and again: another move each time, and all of them exist.
for (const [part, acts] of Object.entries(TOUCHED)) { for (const act of acts) assert.ok(ACTS[act], act); for (let n = 0; n < 9; n++) assert.notEqual(reactionTo(part, n), reactionTo(part, n + 1), part); }

// The words in the air end before the feet touch the ground, and a sentence that is too long is left out and never cut or squeezed in.
const air = jumpOn("moon").time;
for (const long of [0.8, 1.4, 2, 2.6, 2.9]) { const at = wordsAt(air, long); assert.ok(at > 0.2 && at + long < air - 0.45, `${long}`); }
assert.equal(wordsAt(air, 3.6), null);
assert.equal(wordsAt(jumpOn("earth").time, 1), null);

// The beak: open with a vowel, nearly closed with a hiss, closed in a pause and after the end, and a nod for a loud word.
const rate = 24000, tone = (f, a, s) => Array.from({ length: Math.round(rate * s) }, (_, i) => a * Math.sin((2 * Math.PI * f * i) / rate)), hush = (s) => Array(Math.round(rate * s)).fill(0);
const talk = Float32Array.from([...tone(220, 0.4, 0.6), ...hush(0.4), ...tone(6000, 0.4, 0.3), ...hush(0.3), ...tone(220, 0.3, 0.5), ...tone(220, 0.8, 0.2)]);
const [heard, hiss] = [loudness(talk, rate), hissing(talk, rate)], at = (s) => speechAt(heard, hiss, s);
assert.ok(at(0.3).open > 0.5 && !at(0.3).pause);
assert.ok(at(0.8).open === 0 && at(0.8).pause);
assert.ok(at(1.15).open < at(0.3).open * 0.6, "hiss");
assert.ok(at(2.2).stress > 0.4 && at(1.9).stress < 0.1, "stress");
assert.ok(at(9).open === 0 && at(9).pause);

// The small sounds: none is silent, too loud or cut off, and each has its own length.
assert.equal(new Set(Object.values(LONG)).size, Object.keys(LONG).length);
for (const name of Object.keys(LONG)) { const x = samplesOf(name, rate); const top = Math.max(...x.map(Math.abs)); assert.ok(top > 0.05 && top <= 0.9, `${name} ${top}`); assert.ok(Math.abs(x[0]) < 0.05 && Math.abs(x.at(-1)) < 0.05, `${name} ends`); }

// Every recording that is named is there.
const made = JSON.parse(fs.readFileSync("public/phi-voice/v2/lines.json", "utf8"));
for (const file of Object.values(made)) assert.ok(fs.statSync(`public/phi-voice/v2/${file}`).size > 1000, file);
console.log("alive: ok, lines without a recording:", Object.values(SAYS).flat().filter((x) => !made[x.en]).length);
