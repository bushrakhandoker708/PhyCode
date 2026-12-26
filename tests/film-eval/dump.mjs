// Every answer on every set that exists, for one version. Two dumps show whether a change behind the flag leaves the stable version alone.
// node --no-warnings --experimental-strip-types tests/film-eval/dump.mjs <out.json> [memory]
import { existsSync, writeFileSync } from "node:fs";
import { check } from "../../src/investigate/propose.ts";
import { askFilm } from "../../src/phi/film.ts";
import { before, film, length, read, scenes, secondOf } from "./lib.mjs";
const memory = process.argv[3] === "memory", out = [];
for (const f of ["frozen.txt", "frozen2.txt", "talks.txt", "talks3.txt"].filter((f) => existsSync(new URL(f, import.meta.url)))) {
  let now = null, talk = null, past = [], group = null;
  for (const r of read(f)) {
    if (!r.group.startsWith("talk")) ({ talk, experiment: now } = before(r)); else if (r.group !== group) [now, talk, past] = [null, null, []];
    group = r.group;
    const at = secondOf(r.scene), a = askFilm(r.q, { film, at, scenes, talk, experiment: now, memory }), c = a.propose && check(a.propose, { at, length, now });
    if (c?.ok && c.action.do === "compare") { past.push(now); now = c.action; } else if (c?.ok && c.action.do === "undo") now = past.pop() ?? null; else if (c?.ok && c.action.do === "reset") now = null;
    talk = a.talk; out.push({ f, n: r.n, a });
  }
}
writeFileSync(process.argv[2], JSON.stringify(out)); console.log(out.length, "answers");
