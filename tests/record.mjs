import assert from "node:assert/strict";
import { EVIDENCE_ORDER, nextInvestigation, recordOf } from "../src/learn/record.ts";

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 20, 9);
const title = (id) => ({ "kinetic-energy": "Kinetic energy", "latest-brake": "Latest brake", "fall-time": "Time to fall" })[id];
const empty = { solved: [], code: {} };
let n = 0;
const check = (name, fn) => (fn(), n++);

check("a newcomer has nothing in any kind, and gets the first investigation", () => {
  const r = recordOf(empty, [], title);
  for (const k of EVIDENCE_ORDER) assert.deepEqual(r[k], []);
  const next = nextInvestigation(empty, [], title);
  assert.equal(next.href, "/investigate/escape-earth");
  assert.match(next.why, /first investigation/);
});
check("solved alone and with help are kept apart", () => {
  const r = recordOf({ solved: ["kinetic-energy", "fall-time"], code: {}, helped: { "fall-time": true }, tries: { "kinetic-energy": 2 } }, [], title);
  assert.equal(r.alone.length, 1);
  assert.match(r.alone[0].text, /Kinetic energy: solved on your own, in 2 submissions/);
  assert.equal(r.helped.length, 1);
  assert.match(r.helped[0].text, /Time to fall/);
});
check("help opened earlier but later solved alone counts as alone", () => {
  const r = recordOf({ solved: ["fall-time"], code: {}, helped: { "fall-time": true }, alone: { "fall-time": true } }, [], title);
  assert.equal(r.alone.length, 1);
  assert.equal(r.helped.length, 0);
});
const mistake = (extra) => ({ id: "latest-brake", at: T0, what: "The car hit the barrier.", cause: null, reviews: [], ...extra });
check("repeated mistakes: many tries, or help needed when it came back", () => {
  const r = recordOf({ solved: ["latest-brake"], code: {}, mistakes: { "latest-brake": mistake({ tries: 4, repairedAt: T0 + 1000, reviews: [{ at: T0 + 2 * DAY, alone: false }] }) } }, [], title);
  assert.equal(r.repeated.length, 2);
  assert.ok(r.repeated.some((l) => /wrong 3 times before the repair/.test(l.text)));
  assert.ok(r.repeated.some((l) => /needed help once/.test(l.text)));
});
check("one quick slip is not a repeated mistake", () => {
  const r = recordOf({ solved: ["latest-brake"], code: {}, mistakes: { "latest-brake": mistake({ tries: 2, repairedAt: T0 }) } }, [], title);
  assert.equal(r.repeated.length, 0);
});
check("delayed recall needs a day and no help", () => {
  const r = recordOf({ solved: ["latest-brake"], code: {}, mistakes: { "latest-brake": mistake({ tries: 2, repairedAt: T0, reviews: [{ at: T0 + 3600_000, alone: true }, { at: T0 + 3 * DAY, alone: true }, { at: T0 + 7 * DAY, alone: false }] }) } }, [], title);
  assert.equal(r.recall.length, 1);
  assert.match(r.recall[0].text, /3 days after the repair/);
});
const inv = (extra) => ({ id: "stop-the-car", title: "Can you stop before the barrier?", href: "/investigate/stop-the-car", hints: 0, solution: false, reviews: [], ...extra });
check("investigations: finished alone or with help, transfer and recall", () => {
  const r = recordOf(empty, [inv({ finished: T0, transfer: { right: true, alone: true, at: T0 }, reviews: [{ at: T0 + 2 * DAY, alone: true }] }), { ...inv({ finished: T0, hints: 2 }), id: "car-and-truck", title: "Two cars", href: "/investigate/car-and-truck" }], title);
  assert.equal(r.alone.length, 1);
  assert.match(r.helped[0].text, /after 2 hints/);
  assert.match(r.transfer[0].text, /new situation solved on your own/);
  assert.match(r.recall[0].text, /2 days later/);
});
check("an unfinished investigation is not counted as solved", () => {
  const r = recordOf(empty, [inv({})], title);
  assert.equal(r.alone.length + r.helped.length, 0);
});
check("next: a mistake that came back picks the investigation on its idea", () => {
  const data = { solved: ["latest-brake"], code: {}, mistakes: { "latest-brake": mistake({ tries: 5, repairedAt: T0 }) } };
  const next = nextInvestigation(data, [], title);
  assert.equal(next.href, "/investigate/stop-the-car");
  assert.match(next.why, /Latest brake came back/);
});
check("next: help on kinetic energy picks the two cars", () => {
  const next = nextInvestigation({ solved: ["kinetic-energy"], code: {}, helped: { "kinetic-energy": true } }, [], title);
  assert.equal(next.href, "/investigate/car-and-truck");
  assert.match(next.why, /with help/);
});
check("next: a started investigation before an untried one, and nothing when all are finished", () => {
  const next = nextInvestigation(empty, [inv({})], title);
  assert.equal(next.href, "/investigate/stop-the-car");
  const all = ["escape-earth", "stop-the-car", "car-and-truck"].map((id) => inv({ id, finished: T0 }));
  assert.equal(nextInvestigation(empty, all, title), null);
});
check("no percentages or scores anywhere", () => {
  const data = { solved: ["latest-brake", "kinetic-energy"], code: {}, helped: { "kinetic-energy": true }, mistakes: { "latest-brake": mistake({ tries: 4, repairedAt: T0, reviews: [{ at: T0 + 2 * DAY, alone: true }] }) } };
  const text = JSON.stringify([recordOf(data, [inv({ finished: T0 })], title), nextInvestigation(data, [], title)]);
  assert.doesNotMatch(text, /%|score|mastery|points|streak/i);
});
console.log(`${n} journal record checks passed`);
