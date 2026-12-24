// A language model on the same programs: Gemma 4 (e4b) on this computer through Ollama, no cost, nothing leaves the PC.
// Two ways: it reads only the code, or the code together with the numbers PhyCode measured. The prompt was fixed on train.txt.
// Run: node --no-warnings --experimental-strip-types tests/detective-eval/gemma.mjs <file> <out.json> [every nth program]
import { writeFileSync } from "node:fs";
import { problem } from "../../src/problems/catalog.ts";
import { detect, META, plan } from "../../src/problems/detective.ts";
import { read, runAll } from "./lib.mjs";
const KINDS = {
  factor: "every answer is off by a constant number of times, such as a missing 1/2 or 2", power: "a quantity has the wrong power, such as a speed that is not squared or a missing square root",
  part: "a part of the physics is not counted, such as the reaction time or gravity", units: "a unit is converted wrongly or not converted, such as km/h, degrees, grams",
  brackets: "Python calculates in another order than meant, because brackets are missing", special: "the formula is right, but a special case such as an impossible situation or a negative input is handled wrongly",
  unused: "an input is not used at all", swapped: "two things are exchanged, or a plus and a minus, or top and bottom of a fraction",
  ok: "the program is right", unknown: "it is wrong, but none of these kinds fits, or you are not sure",
};
const rows = read(process.argv[2]).filter((_, i) => i % Number(process.argv[4] ?? 1) === 0);
const results = runAll(rows);
const out = [];
const ask = async (prompt) => {
  const start = performance.now();
  const res = await fetch("http://127.0.0.1:11434/api/chat", { method: "POST", body: JSON.stringify({ model: "gemma4:e4b-it-qat", stream: false, think: false, options: { temperature: 0, seed: 1, num_predict: 120 },
    format: { type: "object", properties: { reason: { type: "string", maxLength: 200 }, kind: { type: "string", enum: Object.keys(KINDS) } }, required: ["reason", "kind"] }, messages: [{ role: "user", content: prompt }] }) });
  const { message } = await res.json();
  let kind = null;
  try { kind = JSON.parse(message.content).kind; } catch { kind = message?.content?.match(/"kind"\s*:\s*"(\w+)"/)?.[1] ?? null; }
  return { kind: kind === "unknown" || !kind ? "?" : kind, ms: Math.round(performance.now() - start) };
};
for (const [i, row] of rows.entries()) {
  const p = problem(row.id), todo = plan(p);
  const head = `You check a student's Python function for a physics problem.\nProblem: ${p.statement.join(" ")}\n\nThe program:\n${row.code}\n`;
  const f = detect(p, todo, results[i]);
  const table = f?.series ? `\nWhen only the ${META[p.id].inputs[f.series.arg].name} changes:\n${f.series.rows.map((r) => `${r.args[f.series.arg]}: program ${r.got ?? "nothing"}, right ${r.want}`).join("\n")}` : "";
  const seen = f ? `\nMeasured by running it, and certain: ${f.belief} One failing case: ${p.fn}(${f.test.args.join(", ")}) gives ${f.got ?? f.error ?? "nothing"}, right is ${f.want}.${table}\n` : "\nMeasured by running it, and certain: every answer is right.\n";
  const task = `\nWhich kind of mistake is it?\n${Object.entries(KINDS).map(([k, v]) => `- ${k}: ${v}`).join("\n")}\nGive a short reason first, then the kind.`;
  out.push({ n: row.n, label: row.label, group: row.group, code: await ask(head + task), both: await ask(head + seen + task) });
  if (i % 20 === 0) console.log(i, JSON.stringify(out.at(-1)));
  writeFileSync(process.argv[3], JSON.stringify(out));
}
for (const way of ["code", "both"]) console.log(way, out.filter((r) => r[way].kind === r.label).length, "of", out.length, "median ms", out.map((r) => r[way].ms).sort((a, b) => a - b)[out.length >> 1]);
