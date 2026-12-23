// Compares two ways of choosing Phi's next teaching step from a student's words: word matching, and the local model.
// Run once with Ollama running: node --no-warnings --experimental-strip-types tests/mentor-eval.mjs <output.json>
// The cases in tests/mentor-cases.json were written before this script ran. Report the first run.
import fs from "node:fs";
import { ACTIONS, allowedFor, lexical, parseReply, promptFor, RULES } from "../src/mission/mentor.ts";

const MODEL = process.env.PHI_MODEL || "gemma4:e4b-it-qat";
const BASE = process.env.PHI_BASE_URL || "http://127.0.0.1:11434";
const { pairs } = JSON.parse(fs.readFileSync(new URL("./mentor-cases.json", import.meta.url), "utf8"));
// Short facts like the ones a real run gives. No numbers that would make the answer obvious.
const EVIDENCE = {
  "first-success": "On Earth the code tested 10.5 km/s (fails) and 15.25 km/s (escapes) and returned 15.25 km/s, far above the slowest speed that escapes.",
  "wrong-way": "On Earth the search ended at 1.01 km/s, at the edge of the range 1 to 20 km/s.",
  "wrong-speed": "On Earth the function returned a speed that does not escape.",
  "returns-failing-speed": "On Earth the returned speed is just below the slowest speed that escapes; that rocket falls back.",
  "stops-early": "On Earth the returned speed is much more than epsilon above the slowest speed that escapes.",
  "slow-search": "On Earth the search ran 1,020 simulations. Halving needs 11.",
  "no-search": "On Earth the function returned high without calling escapes() once.",
  "never-stops": "Python stopped the code: the loop ran past the time limit.",
};

async function model(finding, text) {
  const started = Date.now();
  try {
    const response = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, stream: false, think: false, options: { num_predict: 300, num_ctx: 8192, temperature: 0.2 }, messages: [{ role: "system", content: RULES }, { role: "user", content: promptFor(finding, EVIDENCE[finding], text) }] }),
    });
    const data = await response.json();
    const parsed = parseReply(String(data?.message?.content ?? ""), finding, `${EVIDENCE[finding]} ${text}`);
    return { action: parsed?.action ?? null, reply: parsed?.reply ?? null, raw: parsed ? undefined : String(data?.message?.content ?? "").slice(0, 300), ms: Date.now() - started };
  } catch (error) {
    return { action: null, error: String(error), ms: Date.now() - started };
  }
}

const rows = [];
for (const [i, pair] of pairs.entries()) {
  for (const side of ["a", "b"]) {
    const { text, expect } = pair[side];
    if (!allowedFor(pair.finding).includes(expect)) throw Error(`case ${i}${side}: ${expect} is not allowed for ${pair.finding}`);
    const words = lexical(text, pair.finding);
    const ai = await model(pair.finding, text);
    rows.push({ pair: i, side, finding: pair.finding, text, expect, lexical: words, model: ai.action, reply: ai.reply, invalid: ai.action === null, raw: ai.raw, ms: ai.ms });
    console.log(`${i}${side} expect ${expect.padEnd(9)} words ${words.padEnd(9)} model ${String(ai.action).padEnd(9)} ${ai.ms} ms`);
  }
}
const score = (key) => {
  const turns = rows.filter((row) => row[key] === row.expect).length;
  const both = pairs.filter((_, i) => rows.filter((row) => row.pair === i).every((row) => row[key] === row.expect)).length;
  return { turns, both };
};
const words = score("lexical");
const ai = score("model");
const wins = pairs.reduce((n, _, i) => {
  const mine = rows.filter((row) => row.pair === i);
  const m = mine.every((row) => row.model === row.expect);
  const w = mine.every((row) => row.lexical === row.expect);
  return { model: n.model + (m && !w ? 1 : 0), words: n.words + (w && !m ? 1 : 0) };
}, { model: 0, words: 0 });
const times = rows.map(({ ms }) => ms).sort((a, b) => a - b);
const summary = {
  date: new Date().toISOString(),
  model: MODEL,
  pairs: pairs.length,
  turns: rows.length,
  wordMatching: { turnsRight: words.turns, pairsRight: words.both },
  model_: { turnsRight: ai.turns, pairsRight: ai.both, invalid: rows.filter((r) => r.invalid).length },
  pairWins: wins,
  ms: { median: times[Math.floor(times.length / 2)], p95: times[Math.floor(times.length * 0.95)], max: times[times.length - 1] },
  actions: Object.keys(ACTIONS),
};
console.log(JSON.stringify(summary, null, 2));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ summary, rows }, null, 2));
