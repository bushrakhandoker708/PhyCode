/** Quill's gestures: joy only after a solved task, no smile at a crash, and the same drive with and without the bird. */
import assert from "node:assert/strict";
import { brakeGesture, comparedGesture, panelGesture, skyGesture } from "../src/investigate/quillState.ts";
import { POSES } from "../src/phi/quill.ts";
let n = 0;

const glad = (g) => ["delighted", "wink"].includes(g.pose) || g.then === "delighted";
for (const step of ["open", "clock", "delay", "flag"]) for (const playing of [true, false]) for (const over of [true, false]) for (const surprised of [true, false, null]) for (const last of [null, ...[true, false].flatMap((hit) => [true, false].flatMap((best) => [true, false].map((now) => ({ hit, best, now, n: 3 }))))]) {
  const g = brakeGesture({ step, playing, over, surprised, last });
  n++;
  assert.ok(POSES.includes(g.pose) && (!g.then || POSES.includes(g.then)));
  if (glad(g)) assert.ok(step === "flag" && !playing && last && !last.hit && last.best && last.now, "joy needs a new, confirmed stop");
  if (last?.hit && step === "flag") assert.ok(!["delighted", "wink", "ready"].includes(g.pose), "no smile at a crash");
  if (step === "open" || step === "clock") assert.ok(!g.draws, "the 14 m are not given away before the learner looks for them");
}
for (const part of ["rule", "code", "break", "wet"]) for (const playing of [true, false]) assert.ok(!glad(panelGesture(part, playing, 0)));
assert.equal(panelGesture("code", false, 1).pose, "delighted");
assert.equal(panelGesture("code", true, 1).pose, "focused");
for (const playing of [true, false]) assert.ok(!glad(comparedGesture(playing, "x")));
for (const flying of [true, false]) for (const asks of [true, false]) for (const end of ["found", "lost", "spent", null]) for (const now of [true, false]) for (const tries of [0, 4]) {
  const g = skyGesture({ flying, asks, end, now, n: tries });
  n++;
  if (glad(g)) assert.ok(!flying && end === "found" && now, "joy needs the found speed");
  if (!flying && (end === "lost" || end === "spent")) assert.equal(g.pose, "focused");
}
console.log(`quill ok: ${n} states, joy only after a new confirmed stop, no smile at a crash`);
