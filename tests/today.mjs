// The daily return: each item comes from the learner's own record, and says why.
import assert from "node:assert/strict";
import { today, seeds, INVESTIGATION_PAGES, whenDone } from "../src/learn/today.ts";

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const DAY = 86_400_000;
const now = new Date(2026, 11, 25, 9, 0).getTime();
const base = { hints: 0, solution: false, reviews: [] };
const title = (id) => ({ "smallest-speeds": "Follow-up: The smallest speeds", "wet-road": "Follow-up: A wet road" })[id];

// A new visitor gets only something new, never an invented history.
let t = today([], { now, due: () => false, title });
ok(t.length === 1 && t[0].kind === "new" && t[0].href === "/investigate/escape-earth", "a newcomer gets the first investigation");
ok(!/you (started|have|predicted|finished)/i.test(t[0].why), "nothing is said about a past the newcomer does not have");

// Unfinished escape, finished braking with a repaired mistake and a due follow-up.
const escape = { ...base, id: "escape-earth", title: "Escape Earth in 10 launches", href: "/investigate/escape-earth", started: now - DAY, updated: now - DAY + 600_000, prediction: { said: "8 km/s would be just enough to escape", right: false } };
const stop = { ...base, id: "stop-the-car", title: "Can you stop before the barrier?", href: "/investigate/stop-the-car", started: now - 3 * DAY, updated: now - 3 * DAY, finished: now - 3 * DAY, next: "wet-road", mistake: { what: "left out the 0.7 s reaction", fixed: true } };
t = today([escape, stop], { now, due: (d) => d.id === "stop-the-car", title });
ok(t.map((i) => i.kind).join() === "resume,revisit,new", "carry on, come back, something new, in that order");
ok(t[0].why.startsWith("You started this yesterday") && t[0].why.includes("8 km/s"), "the resume item says when and what was predicted");
ok(t[1].href === "/solve/wet-road?fresh=1" && t[1].title === "A wet road", "the revisit item opens the due follow-up from an empty start");
ok(t[1].why.includes("3 days ago") && t[1].why.includes("left out the 0.7 s reaction") && t[1].why.includes("without help"), "the revisit item says which mistake it checks");
ok(t[2].href === "/investigate/car-and-truck", "the new item is the one not tried");

// When no discovery is due, the Mistake Laboratory's own due item is used, with its own words.
t = today([stop], { now, due: () => false, title, nudge: { kind: "due", text: "Yesterday, in Energy of a moving car.", label: "Start the follow-up", href: "/solve/sprint-energy?fresh=1" } });
ok(t[0].kind === "revisit" && t[0].why === "Yesterday, in Energy of a moving car.", "a due mistake is passed on unchanged");
t = today([stop], { now, due: () => false, title, nudge: { kind: "soon", text: "later", label: "x", href: "/x" } });
ok(!t.some((i) => i.kind === "revisit"), "something not due yet is not offered as today's");

// Everything tried and nothing due: no filler.
const all = INVESTIGATION_PAGES.map((p) => ({ ...base, id: p.id, title: p.title, href: p.href, started: now - DAY, updated: now - DAY, finished: now - DAY }));
ok(today(all, { now, due: () => false, title }).length === 0, "nothing is invented when there is nothing to do");

// Seeds show states from the record only.
const story = (d) => [d.title];
const helped = (d) => d.hints > 0 || d.solution;
const s = seeds([escape, stop, { ...all[2], hints: 2 }], [{ id: "kinetic-energy", title: "Energy of a moving car", what: "The check got 1800 J. The right answer was 1860.5 J. More words here.", repaired: true, helped: false, due: false }], { due: () => false, story, helped });
ok(s.map((x) => x.state).join() === "attempted,alone,helped,alone", "seed states follow the record");
ok(s[3].story.join(" ") === "The check got 1800 J. The right answer was 1860.5 J. You repaired it on your own.", "a mistake seed tells the mistake and the repair");
ok(seeds([], [], { due: () => false, story, helped }).every((x) => x.state === "unexplored" && !x.story.length), "an empty record gives empty seeds");
ok(whenDone(now - 10 * DAY, now).startsWith("on "), "older days are named by date");

console.log(`${n} today checks passed`);
