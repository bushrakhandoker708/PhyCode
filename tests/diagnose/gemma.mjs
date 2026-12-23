// Runs word matching and the local model on the sealed set, once. The model's step is scored apart from its words.
// node --no-warnings --experimental-strip-types tests/diagnose/gemma.mjs docs/evidence-2026-12-23/diagnose/gemma-sealed.json
import fs from "node:fs";
import { allowedFor, lexical, promptFor, readReply, RULES, schemaFor } from "../../src/mission/mentor.ts";

const MODEL = process.env.PHI_MODEL || "gemma4:e4b-it-qat";
const BASE = process.env.PHI_BASE_URL || "http://127.0.0.1:11434";
const { pairs } = JSON.parse(fs.readFileSync(new URL(process.argv[3] ?? "./sealed.json", import.meta.url), "utf8"));
// The same short facts as tests/mentor-eval.mjs, plus the two code findings.
const EVIDENCE = {
  "first-success": "On Earth the code tested 10.5 km/s (fails) and 15.25 km/s (escapes) and returned 15.25 km/s, far above the slowest speed that escapes.",
  "wrong-way": "On Earth the search ended at 1.01 km/s, at the edge of the range 1 to 20 km/s.",
  "wrong-speed": "On Earth the function returned a speed that does not escape.",
  "returns-failing-speed": "On Earth the returned speed is just below the slowest speed that escapes; that rocket falls back.",
  "stops-early": "On Earth the returned speed is much more than epsilon above the slowest speed that escapes.",
  "slow-search": "On Earth the search ran 1,020 simulations. Halving needs 11.",
  "no-search": "On Earth the function returned high without calling escapes() once.",
  "never-stops": "Python stopped the code: the loop ran past the time limit.",
  name: "Python stopped: NameError: name 'hgih' is not defined on line 6.",
  "python-error": "Python stopped: TypeError on line 4.",
};
const rows = [];
for (const [i, pair] of pairs.entries()) {
  for (const side of ["a", "b"]) {
    const { text, expect, lang } = pair[side];
    const started = Date.now();
    let action = null, reply = null, raw = "";
    try {
      const response = await fetch(`${BASE}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: MODEL, stream: false, think: false, format: schemaFor(pair.finding), options: { num_predict: 300, num_ctx: 8192, temperature: 0.2 }, messages: [{ role: "system", content: RULES }, { role: "user", content: promptFor(pair.finding, EVIDENCE[pair.finding], text) }] }),
      });
      raw = String((await response.json())?.message?.content ?? "");
      ({ action, reply } = readReply(raw, pair.finding, `${EVIDENCE[pair.finding]} ${text}`));
    } catch (error) {
      raw = String(error);
    }
    const ms = Date.now() - started;
    rows.push({ pair: i, side, finding: pair.finding, lang, text, expect, allowed: allowedFor(pair.finding), lexical: lexical(text, pair.finding), model: action, replyOk: reply !== null, raw: reply ? undefined : raw.slice(0, 300), ms });
    console.log(`${i}${side} expect ${expect.padEnd(9)} words ${rows.at(-1).lexical.padEnd(9)} model ${String(action).padEnd(9)} ${ms} ms`);
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify({ date: new Date().toISOString(), model: MODEL, rows }, null, 1) + "\n");
