// Fourth test: Gemma 4 on this PC writes programs from the problem text and a wanted kind of mistake. It is told nothing about the engine.
// Run: node --no-warnings --experimental-strip-types tests/detective-eval/v4/write.mjs <out.json>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { problem } from "../../../src/problems/catalog.ts";
import { EXTRA4 as EXTRA } from "./extra.ts";
const IDS = ["kinetic-energy", "braking-distance", "fall-time", "latest-brake", "clear-the-wall", "sprint-energy", "safe-speed", "wet-road", ...Object.keys(EXTRA)];
const WANT = {
  factor: "a constant number is missing or wrong, so every answer is off by the same number of times",
  power: "a quantity has the wrong power, for example not squared, squared too often, or a missing square root",
  part: "one part of the physics is left out",
  units: "a unit is converted wrongly, converted although it is not needed, or not converted although it is needed",
  brackets: "brackets are missing, so Python calculates in another order than the student meant",
  special: "the formula is right, but a special input or an impossible situation is handled wrongly",
  unused: "one input is not used, or a fixed number is used in its place",
  swapped: "two quantities are exchanged, a fraction is upside down, or a plus and a minus are exchanged",
  two: "two different mistakes at the same time",
  none: "an unusual mistake: not a missing number, not a wrong power, not a missing part, not units, not brackets, not a swapped quantity. For example rounding too early, a loop that stops too early, a step that is too large, a wrong branch for some inputs",
  ok: "no mistake at all. The function is completely right for every input, but written in an unusual way that few people would choose",
};
const STYLE = ["Write it as a short formula.", "Write it in several steps with your own variable names.", "Write it with a helper function or a loop, like a student who thinks differently from the textbook."];
const ORDER = { "kinetic-energy": "m, v", "braking-distance": "v, mu", "fall-time": "h", "latest-brake": "v (speed in m/s), D (distance to the barrier in m), a (braking in m/s²)", "clear-the-wall": "d (distance), h (height), degrees (angle)", "sprint-energy": "m, t", "safe-speed": "D, a", "wet-road": "v (speed), D (distance to the barrier), a (braking on a dry road in m/s²), grip (0 to 1, the braking is a times grip)", lens: "f, u", "round-road": "m, v, r", "final-speed": "m, C, A" };
const plan = [];
for (const id of IDS) for (const [kind, n] of Object.entries({ factor: 2, power: 2, part: 2, units: 2, brackets: 1, special: 1, unused: 1, swapped: 1, two: 1, none: 1, ok: 2 })) for (let k = 0; k < n; k++) plan.push({ id, kind, k });
// A stopped run goes on where it was. The random number belongs to the program, so the result is the same.
const out = existsSync(process.argv[2]) ? JSON.parse(readFileSync(process.argv[2], "utf8")) : [];
for (const [i, { id, kind, k }] of plan.entries()) {
  if (i < out.length) continue;
  const p = EXTRA[id]?.problem ?? problem(id);
  const args = p.examples[0].args;
  const text = `You are a student who learns Python and physics. Problem:\n${p.statement.join("\n")}\nThe function is called ${p.fn} and takes ${args.length} number${args.length > 1 ? "s" : ""}, in this order: ${ORDER[id]}. Example: ${p.fn}(${args.join(", ")}) should give ${p.expected(p.examples[0])}.\n\nWrite the function with this property: ${WANT[kind]}.\n${STYLE[(i + k) % 3]}\nUse only plain Python and the math module. No print, no input, no comments. In "what" say in one sentence what is special about your function.`;
  try {
    const res = await fetch("http://127.0.0.1:11434/api/chat", { method: "POST", body: JSON.stringify({ model: "gemma4:e4b-it-qat", stream: false, think: false, options: { temperature: 0.9, seed: 9000 + i, num_predict: 500 }, format: { type: "object", properties: { code: { type: "string" }, what: { type: "string" } }, required: ["code", "what"] }, messages: [{ role: "user", content: text }] }) });
    out.push({ id, kind, ...JSON.parse((await res.json()).message.content) });
  } catch (error) { out.push({ id, kind, code: "", what: String(error) }); }
  writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
}
console.log(out.length, "programs written,", out.filter((r) => !r.code).length, "empty");
