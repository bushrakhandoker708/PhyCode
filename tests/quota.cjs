// Checks src/lib/quota.ts and src/lib/caller.ts without a server: every limit, the reset, the budget, and who counts as a student.
const assert = require("node:assert/strict"), crypto = require("node:crypto"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), ts = require("typescript");
const load = (name, shims = {}) => {
  const mod = { exports: {} };
  const source = fs.readFileSync(path.join(__dirname, "../src/lib", `${name}.ts`), "utf8");
  new Function("module", "exports", "require", ts.transpileModule(source, { compilerOptions: { module: "commonjs", target: "es2020", esModuleInterop: true } }).outputText)(mod, mod.exports, (id) => shims[id] ?? require(id));
  return mod.exports;
};
const { createQuota, LIMITS, dailyDollars, nextDay } = load("quota");
const DAY = Date.parse("2026-12-19T10:00:00Z"), MINUTE = 60_000;
const guest = { role: "guest", id: "g1", address: "1.1.1.1" }, student = { role: "student", id: "s1", address: "1.1.1.1" };
const done = (permit, dollars = 0) => (assert.ok(permit.ok, permit.why), permit.settle({ dollars, counts: true }), permit);

// Guest: 2 a minute, 5 a day. The answer says which limit it was, and when it ends.
let quota = createQuota(null, 1);
done(quota.reserve(guest, "explain", 0, DAY));
assert.equal(done(quota.reserve(guest, "explain", 0, DAY + 1000)).left, 3);
assert.deepEqual(quota.reserve(guest, "explain", 0, DAY + 2000), { ok: false, why: "minute", retryAt: DAY + MINUTE });
for (let i = 1; i <= 3; i++) done(quota.reserve(guest, "explain", 0, DAY + i * 2 * MINUTE));
assert.deepEqual(quota.reserve(guest, "explain", 0, DAY + 60 * MINUTE), { ok: false, why: "day", retryAt: Date.parse("2026-12-20T00:00:00Z") });
assert.equal(quota.reserve(guest, "code", 0, DAY).why, "sign-in");
assert.equal(LIMITS.guest.quiz, 1);

// Cleared cookies: new guests from one address share an allowance.
let allowed = 0;
for (let i = 0; i < 100; i++) {
  const permit = quota.reserve({ role: "guest", id: `new${i}`, address: "1.1.1.1" }, "explain", 0, DAY + 70 * MINUTE);
  if (permit.ok) allowed++, permit.settle({ dollars: 0, counts: true });
}
assert.equal(allowed, 20, "5 were used before");
assert.equal(quota.left(guest, "explain", nextDay(DAY)), 5, "a new day");
assert.equal(quota.left(guest, "explain", DAY), 5, "a clock that goes back does not mix two days");

// Student: 6 a minute, 30 a day, one at a time, and no mixing with other students.
quota = createQuota(null, 1);
const first = quota.reserve(student, "explain", 0.1, DAY);
assert.equal(quota.reserve(student, "explain", 0.1, DAY).why, "busy");
assert.ok(quota.reserve({ ...student, id: "s2" }, "explain", 0.1, DAY).ok);
first.settle({ dollars: 0.01, counts: true });
first.settle({ dollars: 0, counts: false }); // A second settle changes nothing.
assert.equal(quota.left(student, "explain", DAY), 29);
for (let i = 0; i < 5; i++) done(quota.reserve(student, "explain", 0, DAY + i));
assert.equal(quota.reserve(student, "explain", 0, DAY + 10).why, "minute");
for (let i = 1; i <= 24; i++) done(quota.reserve(student, "explain", 0, DAY + i * MINUTE));
assert.equal(quota.reserve(student, "explain", 0, DAY + 60 * MINUTE).why, "day");
for (let i = 1; i <= 10; i++) done(quota.reserve(student, "code", 0, DAY + (100 + i) * MINUTE));
assert.equal(quota.reserve(student, "code", 0, DAY + 200 * MINUTE).why, "day");

// Money: the worst case is set aside before the call, so many students at once cannot pass the limit together.
quota = createQuota(null, 1);
const many = Array.from({ length: 50 }, (_, i) => quota.reserve({ role: "student", id: `m${i}`, address: "x" }, "explain", 0.3, DAY));
assert.equal(many.filter(({ ok }) => ok).length, 3);
assert.equal(many[3].why, "budget");
many[0].settle({ dollars: 0.01, counts: true });
many[1].settle({ dollars: 0, counts: false }); // Our failure: no money, and the student keeps the try.
assert.ok(Math.abs(quota.spent(DAY) - 0.31) < 1e-9);
assert.equal(quota.left({ role: "student", id: "m1", address: "x" }, "explain", DAY), 30);
assert.deepEqual(["", "2.5", "0", "-1", "lots"].map((v) => dailyDollars(v)), [1, 2.5, 0, 1, 1]);
assert.equal(createQuota(null, 0).reserve(student, "explain", 0.01, DAY).why, "budget");

// A restart keeps the counts, and the file holds no names.
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "phycode-")), "usage.json");
const today = Date.now();
const before = createQuota(file, 1);
done(before.reserve({ ...guest, id: "secret-name" }, "explain", 0.2, today), 0.1);
const cookie = before.newGuest();
const after = createQuota(file, 1);
assert.equal(after.left({ ...guest, id: "secret-name" }, "explain", today), 4);
assert.ok(Math.abs(after.spent(today) - 0.1) < 1e-9);
assert.ok(!/secret-name|1\.1\.1\.1/.test(fs.readFileSync(file, "utf8")));
assert.equal(after.readGuest(cookie.cookie), cookie.id);
for (const bad of [undefined, "", "x", cookie.id, `${"0".repeat(32)}.${cookie.cookie.split(".")[1]}`, `${cookie.cookie}0`]) assert.equal(after.readGuest(bad), null);
fs.writeFileSync(file, "{ damaged");
assert.equal(createQuota(file, 1).left(guest, "explain", today), 5);
fs.rmSync(path.dirname(file), { recursive: true });

// Who is a student: only someone with a token that Google signed for this project.
const { verifyStudent, sameSite } = load("caller", { "@/firebase/config": { emulatorMode: false }, "./quota": {}, "./rateLimit": {} });
const ours = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const list = async () => ({ k1: ours.publicKey.export({ type: "spki", format: "pem" }) });
const now = Math.floor(Date.now() / 1000);
const good = { aud: "demo", iss: "https://securetoken.google.com/demo", sub: "u1", exp: now + 3600, iat: now - 5, auth_time: now - 5 };
const token = (body = {}, head = {}, key = ours.privateKey) => {
  const parts = [{ alg: "RS256", kid: "k1", ...head }, { ...good, ...body }].map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
  return `${parts}.${crypto.createSign("RSA-SHA256").update(parts).sign(key).toString("base64url")}`;
};
const check = (text, emulator = false) => verifyStudent(text, "demo", emulator, list);
(async () => {
  assert.equal(await check(token()), "u1");
  const changed = token().split(".");
  changed[1] = Buffer.from(JSON.stringify({ ...good, sub: "u2" })).toString("base64url");
  for (const bad of [changed.join("."), token({}, {}, other.privateKey), token({ exp: now - 1 }), token({ iat: now + 600 }), token({ aud: "else" }), token({ iss: "https://evil.example" }), token({ sub: "" }), token({}, { kid: "k9" }), token({}, { alg: "none" }), token({}, { alg: "HS256" }), "a.b.c", "", "x"]) assert.equal(await check(bad), null);
  assert.equal(await check(token({}, { alg: "none" }), true), "u1", "the emulator does not sign");
  assert.equal(await check(token({ aud: "else" }, { alg: "none" }), true), null);
  const from = (headers) => sameSite({ headers: { host: "phycode.test", ...headers } });
  assert.deepEqual([from({ origin: "https://phycode.test" }), from({ origin: "https://evil.example" }), from({ origin: "null" }), from({ "sec-fetch-site": "cross-site" }), from({ "sec-fetch-site": "same-origin" }), from({})], [true, false, false, false, true, true]);
  console.log("Quotas passed: guest, student, address, one at a time, budget, restart, cookies, sign-in proof, other sites.");
})();
