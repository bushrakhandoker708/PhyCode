import assert from "node:assert/strict";
import { clock, keepPlace, parseTranscript, resumeAt, seconds, smallFirst } from "../src/films/player.ts";

let n = 0;
const check = (name, fn) => (fn(), n++);

check("times", () => {
  assert.equal(seconds("00:08"), 8);
  assert.equal(seconds("1:02:03"), 3723);
  assert.equal(seconds("ab"), null);
  assert.equal(clock(81.9), "1:21");
});
check("transcript said and seen, the rest left out", () => {
  const parts = parseTranscript("# Title\n\nPhyCode, 1 min.\n\n**00:00** You have 10 launches.\n\n*Two rockets fall back.*\n\n**01:02** Done.\n");
  assert.deepEqual(parts, [
    { kind: "said", at: 0, text: "You have 10 launches." },
    { kind: "seen", text: "Two rockets fall back." },
    { kind: "said", at: 62, text: "Done." },
  ]);
});
const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m };
};
check("the place is kept in the middle", () => {
  const s = memory();
  keepPlace(s, "f", 42.4, 80);
  assert.equal(resumeAt(s, "f", 80), 42);
  assert.ok([...s.m.keys()][0].startsWith("phycode-"), "the Journal's delete button removes keys starting with phycode-");
});
check("near the start or the end it starts again", () => {
  const s = memory();
  keepPlace(s, "f", 42, 80);
  keepPlace(s, "f", 78, 80);
  assert.equal(resumeAt(s, "f", 80), null);
  keepPlace(s, "f", 3, 80);
  assert.equal(resumeAt(s, "f", 80), null);
});
check("broken or missing storage never stops the film", () => {
  assert.equal(resumeAt(null, "f", 80), null);
  const bad = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); }, removeItem: () => {} };
  assert.equal(resumeAt(bad, "f", 80), null);
  keepPlace(bad, "f", 40, 80);
});
check("the smaller file first when data is saved, the connection slow, or the screen narrow", () => {
  assert.equal(smallFirst({ connection: { saveData: true } }, false), true);
  assert.equal(smallFirst({ connection: { effectiveType: "3g" } }, false), true);
  assert.equal(smallFirst({ connection: { effectiveType: "slow-2g" } }, false), true);
  assert.equal(smallFirst({ connection: { effectiveType: "4g" } }, false), false);
  assert.equal(smallFirst({}, true), true);
  assert.equal(smallFirst(null, false), false);
});
console.log(`${n} film player checks passed`);

// The folder reader, on the delivered search film when it is on this computer (it is not in the repository).
import fs from "node:fs";
const { filmFolder, allFilms } = await import("../src/films/folder.ts");
assert.equal(filmFolder("../etc"), null, "only plain folder names");
if (fs.existsSync("film/search/deliver/film.mp4")) {
  const f = filmFolder("deliver", "film/search");
  assert.equal(f.title, "One launch, 512 answers");
  assert.ok(f.small && f.poster && f.captions && f.scenes, "every part found");
  assert.ok(f.transcript.length > 4 && f.transcript[0].kind === "said");
  assert.equal(f.length, f.scenes.length);
  console.log("folder reader checked on the delivered search film");
}
for (const f of allFilms()) assert.ok(f.wide.endsWith("/film.mp4"));
console.log(`${allFilms().length} film(s) in public/films`);
