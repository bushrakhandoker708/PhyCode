/** How well the fixed rules read explanations in "Can you prove Phi wrong?". Prints, never fails on a miss. --misses lists them, 2 reads the second set. */
import fs from "node:fs";
import { challengeById, check, runOf } from "../src/phi/prove.ts";
const FIX = { "escape-mass": "The escape velocity does not depend on the spacecraft's mass.", "braking-double": "Twice the speed gives four times the braking distance.", "energy-double": "Twice the speed gives four times the kinetic energy." };
const total = {};
for (const line of fs.readFileSync(new URL(process.argv.includes("2") ? "./prove-set2.txt" : "./prove-set.txt", import.meta.url), "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#"))) {
  const [id, want, text] = line.split(" | ");
  const c = challengeById(id);
  const start = Object.fromEntries(c.inputs.map((i) => [i.id, i.start]));
  const got = check(c, [runOf(c, start), runOf(c, { ...start, [c.vary]: 2 * start[c.vary] })], text, FIX[id]);
  const t = (total[id] ??= { accepted: 0, good: 0, wronglyAccepted: 0, bad: 0 });
  if (want === "yes") { t.good++; t.accepted += got.proved; } else { t.bad++; t.wronglyAccepted += got.proved; }
  if (process.argv.includes("--misses") && got.proved !== (want === "yes")) console.log(want, id, "|", text, "|", got.marks.map((m) => `${m.id}:${m.mark}`).slice(0, 3).join(" "));
}
console.table(total);
