// The video chooser and the learning paths. Run: node --no-warnings --experimental-strip-types tests/videos.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { PATHS, placeOn } from "../src/learn/paths.ts";
import { recommend, TASKS, topicBy, topicFor, TOPICS } from "../src/learn/videos.ts";
import { EQUATIONS } from "../src/learn/equations.ts";
import { PROBLEMS } from "../src/problems/catalog.ts";
import { challengeById } from "../src/phi/prove.ts";

import { halvings, PLANETS, threshold } from "../src/mission/escape.ts";

const videos = TOPICS.flatMap((topic) => topic.videos);
assert.equal(videos.length, 56);
assert.equal(new Set(videos.map((v) => v.id)).size, videos.length, "no video twice");
for (const v of videos) assert.ok(/^[\w-]{11}$/.test(v.id) && v.seconds > 30 && [1, 2, 3].includes(v.level) && typeof v.read === "boolean" && v.why, v.title);
// Bengali videos wait for a person's review, and nobody checked a moment inside a video.
assert.ok(!/[\u0980-\u09FF]/.test(JSON.stringify(videos)), "no Bengali video");
assert.ok(!/[?&](t|start)=|\bat \d+:\d\d/.test(JSON.stringify(videos)), "no moment inside a video");

/** Every link goes to a page that exists. */
const page = (href) => {
  const [path, query] = href.split("?");
  const [, area, id] = path.split("/");
  if (area === "solve") return PROBLEMS.some((p) => p.id === id);
  if (area === "experiment") return EQUATIONS.some((e) => e.id === id);
  if (query?.startsWith("claim=") && !challengeById(query.slice(6))) return false;
  return fs.existsSync(new URL(`../src/pages${path}.tsx`, import.meta.url));
};
for (const [id, { href }] of TASKS) assert.ok(topicBy(id) && page(href), `${id} ${href}`);
for (const path of PATHS) for (const step of path.steps) assert.ok(page(step.href) && topicBy(step.topic) && step.why, `${path.id} ${step.id} ${step.href}`);
for (const p of PROBLEMS) if (!["closest-seeds"].includes(p.id)) assert.ok(topicFor(p.id), `no topic for ${p.id}`);

// The reasons follow from what is known, and nothing else.
const plain = recommend("latest-brake");
assert.equal(plain.topic.id, "braking-and-stopping-distance");
assert.ok(!/wrong|minutes|Bengali/.test(plain.reasons.join(" ")));
const mistake = recommend("latest-brake", { mistakes: [{ id: "latest-brake", title: "Emergency braking" }] });
assert.match(mistake.reasons[0], /Emergency braking/);
const gap = recommend("latest-brake", { mistakes: [{ id: "kinetic-energy", title: "Kinetic energy" }] });
assert.equal(gap.topic.id, "kinetic-energy", "an open mistake in what comes first is met first");
assert.match(recommend("time-complexity", { minutes: 2 }).reasons.join(" "), /fits into 2 minutes/);
assert.equal(recommend("time-complexity", { minutes: 2 }).video.id, "g2o22C3CRfU");
assert.match(recommend("dynamic-programming", { minutes: 5 }).reasons.join(" "), /longer than 5 minutes/);
const short = recommend("binary-search", { minutes: 5 });
assert.ok(short.video.seconds <= 300);
const passed = topicBy("binary-search").videos.filter((v) => v.seconds <= 300).map((v) => v.id);
assert.doesNotMatch(recommend("binary-search", { minutes: 5, skip: passed }).reasons.join(" "), /no shorter one/, "a passed-over short one still exists");
assert.match(recommend("bfs", { bengali: true }).reasons.join(" "), /No Bengali video has been reviewed/);
assert.notEqual(recommend("binary-search", { seen: [recommend("binary-search").video.id] }).video.id, recommend("binary-search").video.id, "another one after the first");
assert.equal(recommend("closest-seeds"), null);
assert.equal(recommend("binary-search", { here: "/mission/escape-from-earth" }).then.href, "/solve/floating-fluid", "a task never leads back to the same page");
assert.equal(recommend("bfs", { here: "/solve/flooded-station" }).then, null);
for (const id of ["step:energy", "step:interval", "step:cost", "kinetic-energy", "braking", "binary-search", "rover"]) assert.ok(recommend(id), id);

assert.equal(recommend("step:energy", { because: "You told Phi this." }).reasons[0], "You told Phi this.");
assert.equal(topicFor("term:binary search").id, "binary-search");

// What a path claims about the numbers is checked with the mission's own physics.
assert.equal(halvings(1, 20, 0.01), 11);
assert.ok((threshold(PLANETS.earth) - 1) / 0.01 > 1000);
assert.equal(placeOn("latest-brake").next.id, "many");
assert.equal(placeOn("smallest-speeds").next, null);
assert.equal(placeOn("nothing"), null);
console.log(`videos ok: ${videos.length} videos on ${TOPICS.length} topics, ${videos.filter((v) => v.read).length} with a read transcript, ${PATHS.length} paths`);
