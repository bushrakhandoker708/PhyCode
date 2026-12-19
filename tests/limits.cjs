// Checks src/lib/rateLimit.ts without a server.
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), ts = require("typescript");
const source = fs.readFileSync(path.join(__dirname, "../src/lib/rateLimit.ts"), "utf8");
const mod = { exports: {} };
process.env.JUDGE0_DAILY_CALLS = "3";
new Function("module", "exports", ts.transpileModule(source, { compilerOptions: { module: "commonjs", target: "es2020" } }).outputText)(mod, mod.exports);
const { createLimiter, clientOf, dailyLimit, withinDailyLimit } = mod.exports;
const use = createLimiter(2, 1000);
assert.deepEqual([use("a", 0), use("a", 1), use("a", 2), use("b", 2), use("a", 1000)], [true, true, false, true, true]);
const full = createLimiter(1, 1000);
for (let i = 0; i < 10000; i++) full("n" + i, 0);
assert.equal(full("late", 1), false, "memory stays bounded");
assert.equal(full("late", 1001), true, "old entries make room");
const req = { headers: { "x-forwarded-for": "1.1.1.1, 2.2.2.2" }, socket: { remoteAddress: "9.9.9.9" } };
assert.equal(clientOf(req, false), "9.9.9.9");
assert.equal(clientOf(req, true), "2.2.2.2");
assert.deepEqual([undefined, "", "50", "0", "-1", "many"].map((v) => (v === undefined ? dailyLimit("") : dailyLimit(v))), [1000, 1000, 50, 0, 1000, 1000]);
assert.deepEqual([1, 2, 3, 4].map(() => withinDailyLimit()), [true, true, true, false]);
console.log("Rate limits passed: window, separate callers, false address, bounded memory, daily total.");
