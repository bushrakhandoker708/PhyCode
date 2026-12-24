// Phi Diagnose: when it should ask instead of choosing. Prints wrong picks, needless questions and missed questions.
// Run: node --no-warnings --experimental-strip-types tests/diagnose-uncertainty.mjs [dev|test] [features]
import fs from "node:fs";
import { diagnose, wordTokens } from "../src/mission/diagnoseModel.ts";

const which = process.argv[2] ?? "dev";
const model = JSON.parse(fs.readFileSync(new URL("../public/models/phi-diagnose-v2.json", import.meta.url), "utf8"));
const rows = JSON.parse(fs.readFileSync(new URL(`./diagnose/uncertainty-${which}.json`, import.meta.url), "utf8")).rows;

const tally = { right: 0, wrong: 0, needless: 0, missed: 0, asked: 0 };
const kinds = {};
for (const r of rows) {
  const d = diagnose(model, r.text, r.finding);
  const got = d.step;
  const k = (kinds[r.kind ?? "all"] ??= { n: 0, right: 0 });
  k.n++;
  let verdict;
  if (got === r.expect) { tally.right++; k.right++; verdict = "ok"; if (got === "clarify") tally.asked++; }
  else if (got === "clarify") { tally.needless++; verdict = "NEEDLESS ASK"; }
  else if (r.expect === "clarify") { tally.missed++; verdict = "MISSED ASK"; }
  else { tally.wrong++; verdict = "WRONG"; }
  if (process.argv.includes("--show") || (verdict !== "ok" && !process.argv.includes("--quiet")))
    console.log(verdict.padEnd(13), r.expect.padEnd(9), got.padEnd(9), (d.reason ?? "").padEnd(8), JSON.stringify(r.text).slice(0, 70));
}
const specific = rows.filter((r) => r.expect !== "clarify").length;
console.log(`${which}: ${rows.length} sentences. Right ${tally.right}. Wrong step ${tally.wrong} of ${specific}. Asked when it needed not ${tally.needless} of ${specific}. Did not ask when it should ${tally.missed} of ${rows.length - specific}.`);
if (rows[0].kind) console.log(Object.entries(kinds).map(([k, v]) => `${k} ${v.right}/${v.n}`).join(", "));
