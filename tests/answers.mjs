/** The written questions of the three investigations: one right answer each, a reason of its own for every answer, and no verdict inside a reason. The page draws the verdict from `right` alone. */
import assert from "node:assert/strict";
import { AREAS, WHYS, GUESSES } from "../src/investigate/film.ts";
import { BUGS, INNOCENT } from "../src/investigate/stop.ts";
import { REASONS } from "../src/investigate/escape.ts";
const questions = {
  "film: what is missing": WHYS,
  "film: which rectangle": AREAS.map((a) => ({ text: String(a.v), right: a.right, says: a.says })),
  "escape: the mistake": REASONS.map((r) => ({ ...r, says: r.why })),
  ...Object.fromEntries(BUGS.map((b) => [`stop: program ${b.name}`, b.reasons.map((text, i) => ({ text, right: i === b.right, says: i === b.right ? b.why : INNOCENT[i] }))])),
};
const VERDICT = /^\s*(yes|no|right|wrong|correct|exactly|not quite)\b/i;
let options = 0;
for (const [name, list] of Object.entries(questions)) {
  assert.equal(list.filter((a) => a.right).length, 1, `${name}: one right answer`);
  assert.equal(new Set(list.map((a) => a.says)).size, list.length, `${name}: every answer has its own reason`);
  for (const a of list) { options++; assert.ok(a.says?.length > 10, `${name}: ${a.text}`); assert.ok(!VERDICT.test(a.says), `${name}: "${a.says}" gives a verdict`); }
}
// "Something is missing" is right, "it works" is wrong, and testing it is no opinion.
assert.deepEqual(GUESSES.map((g) => g.right), [false, true, undefined]);
console.log(`answers ok: ${Object.keys(questions).length} questions, ${options} answers`);
