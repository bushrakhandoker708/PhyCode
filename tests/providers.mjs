// Checks the AI gateway without any AI: the settings, the four request formats against a local stand-in server, and the cleaning of answers.
import assert from "node:assert/strict";
import http from "node:http";
import { checked } from "../src/lib/phiCheck.ts";
import { costOf, settingsFrom, speak, worstTokens } from "../src/lib/phiProviders.ts";

const KEY = "stand-in-key-for-tests";
const on = (env) => { const found = settingsFrom(env); assert.ok(found.ok, found.why); return found.settings; };
const off = (env, why) => { const found = settingsFrom(env); assert.ok(!found.ok); assert.match(found.why, why); assert.ok(!found.why.includes(KEY)); };

off({}, /No provider/);
off({ PHI_PROVIDER: "off", PHI_API_KEY: KEY }, /No provider/);
off({ PHI_PROVIDER: "other" }, /must be/);
off({ PHI_PROVIDER: "anthropic", PHI_API_KEY: "your-provider-key" }, /KEY is missing/);
off({ PHI_PROVIDER: "openai", PHI_API_KEY: KEY }, /MODEL is missing/);
off({ PHI_PROVIDER: "gemini", PHI_API_KEY: KEY, PHI_MODEL: "some-model" }, /PRICE/);
off({ PHI_PROVIDER: "anthropic", PHI_API_KEY: KEY, PHI_MODEL: "another-model" }, /PRICE/);
off({ PHI_PROVIDER: "ollama" }, /MODEL is missing/);
off({ PHI_PROVIDER: "openai", PHI_API_KEY: KEY, PHI_MODEL: "m1", PHI_PRICE_IN: "1", PHI_PRICE_OUT: "2", PHI_BASE_URL: "http://elsewhere.example" }, /https/);
assert.equal(on({ PHI_AI: "on", ANTHROPIC_API_KEY: KEY }).provider, "anthropic"); // The older names still work.
assert.deepEqual(on({ PHI_PROVIDER: "ollama", PHI_MODEL: "gemma:4b" }).price, { in: 0, out: 0 });

let seen;
let answer = {};
let status = 200;
const server = http.createServer(async (req, res) => {
  let body = "";
  for await (const part of req) body += part;
  seen = { path: req.url, headers: req.headers, body: JSON.parse(body) };
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(answer));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${server.address().port}`;
const paid = { PHI_API_KEY: KEY, PHI_MODEL: "test-model", PHI_PRICE_IN: "1", PHI_PRICE_OUT: "10", PHI_BASE_URL: base, PHI_MAX_OUTPUT_TOKENS: "300" };

const FORMATS = {
  anthropic: { path: "/messages", key: "x-api-key", limit: (b) => b.max_tokens, system: (b) => b.system, user: (b) => b.messages[0].content, good: { content: [{ type: "thinking", thinking: "" }, { type: "text", text: "Hello" }], stop_reason: "end_turn", usage: { input_tokens: 100, output_tokens: 20 } }, no: { content: [], stop_reason: "refusal" } },
  openai: { path: "/chat/completions", key: "authorization", limit: (b) => b.max_completion_tokens, system: (b) => b.messages[0].content, user: (b) => b.messages[1].content, good: { choices: [{ message: { content: "Hello" }, finish_reason: "stop" }], usage: { prompt_tokens: 100, completion_tokens: 20 } }, no: { choices: [{ message: { content: null, refusal: "No" }, finish_reason: "stop" }] } },
  gemini: { path: "/models/test-model:generateContent", key: "x-goog-api-key", limit: (b) => b.generationConfig.maxOutputTokens, system: (b) => b.systemInstruction.parts[0].text, user: (b) => b.contents[0].parts[0].text, good: { candidates: [{ content: { parts: [{ text: "secret", thought: true }, { text: "Hello" }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 15, thoughtsTokenCount: 5 } }, no: { promptFeedback: { blockReason: "SAFETY" } } },
  ollama: { path: "/api/chat", key: null, limit: (b) => b.options.num_predict, system: (b) => b.messages[0].content, user: (b) => b.messages[1].content, good: { message: { content: "<think>secret</think>Hello" }, done_reason: "stop", prompt_eval_count: 100, eval_count: 20 }, no: {} },
};
for (const [provider, format] of Object.entries(FORMATS)) {
  const settings = on({ ...paid, PHI_PROVIDER: provider });
  status = 200;
  answer = format.good;
  assert.deepEqual(await speak(settings, "rules", "question"), { text: "Hello", tokensIn: 100, tokensOut: 20, cut: false, refused: false }, provider);
  assert.equal(seen.path, format.path);
  if (format.key) assert.ok(seen.headers[format.key].includes(KEY));
  else assert.ok(!JSON.stringify(seen).includes(KEY));
  assert.ok(!seen.path.includes(KEY) && !JSON.stringify(seen.body).includes(KEY));
  assert.deepEqual([format.limit(seen.body), format.system(seen.body), format.user(seen.body)], [300, "rules", "question"]);
  assert.equal(costOf(settings, 1e6, 1e6), provider === "ollama" ? 0 : 11);
  answer = format.no;
  const no = await speak(settings, "rules", "question");
  assert.ok(no.refused || !no.text, provider);
  const error = console.error;
  console.error = () => {};
  status = 500;
  assert.equal(await speak(settings, "rules", "question"), null);
  console.error = error;
}
server.close();
await assert.rejects(speak(on({ ...paid, PHI_PROVIDER: "ollama" }), "rules", "question")); // Nobody is there.
assert.ok(worstTokens("", "মহাকর্ষ") >= 21);

const passages = [{ title: "A", href: "/learn", text: "" }, { title: "B", href: null, text: "" }];
assert.deepEqual(checked("It falls [2]. So [7] does this [1, 2].", passages), { text: "It falls [1]. So does this [2][1].", unsure: false, sources: [{ title: "B", href: null }, { title: "A", href: "/learn" }] });
assert.deepEqual(checked("UNSURE: I do not know.", passages), { text: "I do not know.", unsure: true, sources: [] });
assert.equal(checked('**Bold** <script>alert(1)</script> [here](javascript:x) https://evil.example', passages).text, "Bold alert(1) here");
assert.equal(checked("if a < b then g = 1 / r**2", passages).text, "if a < b then g = 1 / r**2");
console.log("AI gateway passed: settings, four formats, refusals, failures and cleaning.");
