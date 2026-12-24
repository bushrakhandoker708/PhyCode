// Every symbol of every equation can be explained, and "double it" is worked out, not written by hand.
// Run with: node --no-warnings --experimental-strip-types tests/symbols.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { EQUATIONS, equationById, starts } from "../src/learn/equations.ts";
import { names, parse } from "../src/learn/expr.ts";
import { doubling, meaning } from "../src/learn/symbols.ts";

const scenes = ["motion", "space", "water"].map((f) => fs.readFileSync(new URL(`../src/components/Learn/scenes/${f}.tsx`, import.meta.url), "utf8")).join("");
const drawn = new Set([...scenes.matchAll(/<Of is="([^"]+)"/g)].flatMap((m) => m[1].split(" ")));
for (const e of EQUATIONS) {
  for (const id of [e.left, ...new Set(names(parse(e.python)))]) {
    assert.ok(meaning(e, id).length > 15, `${e.id}: ${id} is explained`);
    if (id !== "G" && id !== "pi") assert.ok(drawn.has(id), `${e.id}: ${id} has a place in a drawing`);
  }
}
const say = (e, id) => doubling(equationById(e), id, starts(equationById(e)));
assert.equal(say("kinetic-energy", "v"), "Double v and E becomes 4 times as large.");
assert.equal(say("kinetic-energy", "m"), "Double m and E doubles too.");
assert.equal(say("gravity", "r"), "Double r and g falls to a quarter.");
assert.equal(say("second-law", "m"), "Double m and a halves.");
assert.equal(say("velocity", "u"), null, "no simple rule for a sum");
assert.equal(say("projectile", "angle"), null);
console.log("symbol checks passed");
