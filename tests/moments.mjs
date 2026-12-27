// Every film on the films page has one moment for Phi, inside its scene, with a question that Phi really answers. Run: node --no-warnings --experimental-strip-types tests/moments.mjs
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { allFilms } from "../src/films/folder.ts";
import { MOMENTS } from "../src/films/moments.ts";
import { converse, NEW_TALK } from "../src/phi/talk.ts";

const films = allFilms();
assert.ok(films.length);
for (const film of films) {
  const moment = MOMENTS[film.name];
  assert.ok(moment, `${film.name} has no moment for Phi`);
  const scene = film.scenes?.scenes.find(({ id }) => id === moment.scene);
  assert.ok(scene && moment.at >= scene.start && moment.at < scene.end, `${film.name}: ${moment.at} s is not in ${moment.scene}`);
  for (const lang of ["en", "bn"]) {
    const { reply } = converse({ text: moment.ask[lang] }, { path: "/films" }, null, 0, { ...NEW_TALK, tongue: lang }, null);
    assert.ok(!reply.stuck && reply.say.length, `${film.name}: ${moment.ask[lang]}`);
  }
  const page = moment.go.href;
  assert.ok([".tsx", "/index.tsx"].some((end) => existsSync(new URL(`../src/pages${page}${end}`, import.meta.url))) || existsSync(new URL(`../src/pages${page.replace(/\/[^/]+$/, "")}`, import.meta.url)), page);
}
console.log(`moments ok: ${films.length} film${films.length === 1 ? "" : "s"}`);
