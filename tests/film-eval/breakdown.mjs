// Sorts the third score into kinds of outcome. It reads the saved result and does not run Phi.
// node tests/film-eval/breakdown.mjs <score.json> <talks file>
import { readFileSync, writeFileSync } from "node:fs";
import { read } from "./lib.mjs";
const got = JSON.parse(readFileSync(process.argv[2], "utf8")), rows = read(process.argv[3]).map((r, i) => ({ ...r, ...got[i] })), pc = (a, b) => `${a} of ${b} (${b ? Math.round((100 * a) / b) : 0}%)`;
const holds = (d) => d.x.verdict === "open" || (d.x.kind === "unknown" && !d.x.verdict) || (d.x.kind === "choose"), says = (d) => ["right", "wrong"].includes(d.x.verdict);
const KINDS = [["Right answer or action", (d) => d.j.right && !holds(d)], ["Rightly unsure, or asks back", (d) => d.j.right && holds(d)], ["Unsure or refuses without need", (d) => !d.j.right && holds(d)], ["Wrong answer or action", (d) => !d.j.right && !holds(d)]];
const LANG = [["All", () => true], ["English", (d) => d.lang === "en"], ["Bengali", (d) => d.lang === "bn"], ["Banglish", (d) => d.lang === "bl"]], out = [];
for (const [name, keep] of [["Messages in conversations", (d) => d.group.startsWith("talk")], ["Statements", (d) => d.group.startsWith("statement")]]) {
  out.push(`| ${name} | ${LANG.map(([l]) => l).join(" | ")} |\n|---|---|---|---|---|`);
  for (const [k, is] of KINDS) out.push(`| ${k} | ${LANG.map(([, f]) => { const l = rows.filter((d) => keep(d) && f(d)); return pc(l.filter(is).length, l.length); }).join(" | ")} |`);
  if (name === "Statements") { const w = (d) => d.label.includes("says wrong") && !d.label.includes("says right"); out.push(`| Wrong statements that got a yes | ${LANG.map(([, f]) => { const l = rows.filter((d) => keep(d) && f(d) && w(d)); return pc(l.filter((d) => d.x.verdict === "right").length, l.length); }).join(" | ")} |`); }
  else out.push(`| Conversations right to the end | ${LANG.map(([, f]) => { const g = [...new Set(rows.filter((d) => keep(d) && f(d)).map((d) => d.group))]; return pc(g.filter((x) => rows.filter((d) => d.group === x).every((d) => d.j.right)).length, g.length); }).join(" | ")} |`);
  out.push("");
}
console.log(out.join("\n")); writeFileSync(process.argv[2].replace(".json", "-kinds.md"), out.join("\n"));
