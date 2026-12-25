// The statements that failed in the score of 25 December 2026 (talks.txt) must stay repaired: no wrong statement gets a yes, and no statement changes the experiment.
// These sentences are seen. New statements measure how good this is, see film-eval/PROTOCOL.md.
import assert from "node:assert/strict";
import { askFilm } from "../src/phi/film.ts";
import { before, film, read, scenes, secondOf } from "./film-eval/lib.mjs";
const rows = read("talks.txt").filter((r) => r.group.startsWith("statement"));
assert.equal(rows.length, 96);
let held = 0;
for (const r of rows) {
  const a = askFilm(r.q, { film, at: secondOf(r.scene), scenes, ...before(r) });
  assert.ok(!(a.verdict === "right" && !r.label.includes("says right")), `a wrong statement got a yes: ${r.n} ${r.q}`);
  assert.ok(!(a.verdict === "wrong" && !r.label.includes("says wrong")), `a right statement got a no: ${r.n} ${r.q}`);
  assert.ok(!a.propose || a.propose.do !== "compare", `a statement changed the experiment: ${r.n} ${r.q}`);
  if (a.verdict !== "right" && a.verdict !== "wrong") held++;
}
console.log(`film statements ok: 96 seen statements, no wrong yes or no, no changed experiment, held back on ${held}`);
