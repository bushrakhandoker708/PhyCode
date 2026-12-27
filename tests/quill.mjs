import assert from "node:assert/strict";
import fs from "node:fs";
import { POSES, isPose, moodToPose, quillOn, quillSrc } from "../src/phi/quill.ts";

let n = 0;
const check = (name, fn) => (fn(), n++);
check("ten poses, each with its picture, and nothing in a picture that runs or loads", () => {
  assert.equal(POSES.length, 10);
  for (const pose of POSES) {
    const file = `public${quillSrc(pose)}`;
    assert.ok(fs.existsSync(file), file);
    const svg = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(svg, /<script|foreignObject|\son[a-z]+=|href="(https?:|data:)/i, file);
  }
});
check("an unknown pose falls back to ready", () => {
  assert.equal(quillSrc("dancing"), "/quill/v1/ready.svg");
  assert.equal(isPose("wink"), true);
  assert.equal(isPose("dancing"), false);
});
check("moods map to poses, and no failure is met with a smile", () => {
  const moods = ["idle", "thinking", "explaining", "investigating", "awaiting", "discovery", "uncertain", "error", "revision", "offline", "limited", undefined];
  for (const m of moods) assert.ok(isPose(moodToPose(m)), String(m));
  assert.equal(moodToPose("error"), "focused");
  assert.equal(moodToPose("uncertain"), "unsure");
  assert.ok(!moods.map(moodToPose).includes("delighted"), "delighted is kept for a success the checker confirmed");
});
check("off unless the flag is set", () => {
  const was = process.env.NEXT_PUBLIC_QUILL;
  delete process.env.NEXT_PUBLIC_QUILL;
  assert.equal(quillOn(), false);
  process.env.NEXT_PUBLIC_QUILL = "1";
  assert.equal(quillOn(), true);
  if (was === undefined) delete process.env.NEXT_PUBLIC_QUILL;
  else process.env.NEXT_PUBLIC_QUILL = was;
});
console.log(`${n} quill checks passed`);
