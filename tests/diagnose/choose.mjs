/** Chooses when model v3 asks, on the development set only: the rule that teaches most often while at least 85% of what it teaches there is right. --write puts it in the model file. */
import fs from "node:fs";
import { diagnose, wordTokens } from "../../src/mission/diagnoseModel.ts";
const at = (name) => new URL(name, import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(at(name), "utf8"));
const path = "../../public/models/phi-diagnose-v3.json";
const model = read(path), { rows } = read("./dev3.json");
/** Each sentence is read once with an open rule; the rules are then tried on what came out. */
const open = rows.map((r) => ({ ...r, size: Math.max(r.text.trim().split(/\s+/).length, wordTokens(r.text.toLowerCase()).length), d: diagnose({ ...model, ask: { minWords: 0, margin: -1, weakBelow: -99 } }, r.text, r.finding) }));
const pick = ({ d, size }, ask) => {
  if (d.unsure || size < ask.minWords || d.gap < ask.margin) return "clarify";
  return d.scores[d.step] < ask.weakBelow ? "clarify" : d.step;
};
const AIM = 0.85, tried = [];
for (const minWords of [2, 3]) for (let margin = 0; margin <= 1.001; margin += 0.05) for (const weakBelow of [-0.6, -0.45, -0.3, -0.15, 0, 0.15]) {
  const ask = { minWords, margin: Number(margin.toFixed(2)), weakBelow };
  const picks = open.map((r) => [r.expect, pick(r, ask)]);
  const taught = picks.filter(([, got]) => got !== "clarify"), right = taught.filter(([want, got]) => want === got).length;
  tried.push({ ...ask, right, taught: taught.length, accuracy: right / taught.length, all: picks.filter(([want, got]) => want === got).length });
}
const line = (t) => `minWords ${t.minWords} margin ${t.margin} weakBelow ${t.weakBelow}: right ${t.right}/${t.taught} taught (${(100 * t.accuracy).toFixed(1)}%), teaches ${t.taught}/${rows.length}, right overall ${t.all}`;
const best = tried.filter((t) => t.accuracy >= AIM).sort((a, b) => b.taught - a.taught || b.accuracy - a.accuracy);
console.log(best.slice(0, 5).map(line).join("\n") || "No rule reaches the aim.\n" + tried.sort((a, b) => b.accuracy - a.accuracy).slice(0, 5).map(line).join("\n"));
if (process.argv.includes("--write") && best[0]) {
  const { minWords, margin, weakBelow } = best[0];
  model.ask = { minWords, margin, weakBelow };
  // The quick way above must agree with the shipped code.
  for (const r of open) if (diagnose(model, r.text, r.finding).step !== pick(r, model.ask)) throw new Error(r.text);
  fs.writeFileSync(at(path), JSON.stringify(model));
}
