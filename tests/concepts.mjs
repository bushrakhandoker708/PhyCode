// The Journal's map of ideas: levels come only from the learner's own record, and follow-ups are never offered early.
// Run with: node --no-warnings --experimental-strip-types tests/concepts.mjs
import assert from "node:assert/strict";
import { problem } from "../src/problems/catalog.ts";
import { CONCEPTS, conceptStates } from "../src/problems/concepts.ts";

for (const c of CONCEPTS) for (const id of c.problems) assert.ok(problem(id), `${c.id}: ${id} is a real problem`);
const offer = (id) => Boolean(problem(id) && !problem(id).followUpOf && !problem(id).unlisted);
const map = (data) => Object.fromEntries(conceptStates({ solved: [], code: {}, ...data }, (id) => (data.solved ?? []).includes(id), (id) => problem(id)?.title, offer).map((s) => [s.concept.id, s]));

const empty = map({});
assert.ok(Object.values(empty).every((s) => s.level === "none" && s.evidence.length === 0), "no record, no evidence");
assert.ok(Object.values(empty).every((s) => s.next.problem && offer(s.next.problem)), "an empty idea only offers a problem that can be opened");

const mistake = { id: "latest-brake", at: 1, what: "You braked 0.70 seconds too late.", cause: null, reviews: [] };
let m = map({ tries: { "latest-brake": 1 }, mistakes: { "latest-brake": mistake } });
assert.equal(m.reaction.level, "trying");
assert.equal(m.reaction.next.problem, "latest-brake", "a wrong problem is the next step for its idea");

m = map({ solved: ["latest-brake"], helped: { "latest-brake": true }, mistakes: { "latest-brake": { ...mistake, repairedAt: 2 } } });
assert.equal(m.reaction.level, "helped");
assert.ok(!m.reaction.next.problem || offer(m.reaction.next.problem), "never offers a follow-up before its time");

m = map({ solved: ["latest-brake"], alone: { "latest-brake": true }, mistakes: { "latest-brake": { ...mistake, repairedAt: 2, reviews: [{ at: 3, alone: true }] } } });
assert.equal(m.reaction.level, "remembered");

m = map({ solved: ["kinetic-energy"], alone: { "kinetic-energy": true }, tries: { "kinetic-energy": 1 } });
assert.equal(m.squares.level, "alone");
assert.match(m.squares.evidence[0].text, /on your own, in 1 submission/);
console.log(`${CONCEPTS.length} ideas; levels follow the record and follow-ups are not offered early`);
