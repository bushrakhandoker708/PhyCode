/** The scoring of real people's answers, tried with made-up answers in a temporary folder. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "phi-human-"));
const run = (...args) => {
  const got = spawnSync(process.execPath, ["--no-warnings", "--experimental-strip-types", "tests/diagnose/human.mjs", ...args, `--dir=${dir}`, `--out=${dir}`], { encoding: "utf8" });
  return { ok: got.status === 0, text: got.stdout + got.stderr };
};
const file = path.join(dir, "form.csv");
fs.writeFileSync(file, `Timestamp,Email Address,I'm 18 or over,"1. low, high = 0, 20",2. three rounds,3. small steps,4. How much Python do you know?
1,secret@example.com,Yes,"I thought True means ""go up"", so low moves",I thought three rounds were enough,I thought checking every speed is safest,None
2,other@example.com,Yes,আমি ভেবেছি ভারী রকেট বেশি গতি চায়,idk,,A lot
3,nobody@example.com,,no consent,no consent,no consent,None
`);
let got = run("import", file);
assert.ok(got.ok, got.text);
const saved = fs.readFileSync(path.join(dir, "answers.json"), "utf8") + fs.readFileSync(path.join(dir, "labels.csv"), "utf8");
assert.ok(!/@example|no consent/.test(saved), "no addresses and no answers without consent");
const { rows } = JSON.parse(fs.readFileSync(path.join(dir, "answers.json"), "utf8"));
assert.equal(rows.length, 5);
assert.ok(rows.some((r) => r.text === 'I thought True means "go up", so low moves' && r.finding === "wrong-way"));
assert.ok(!run("import", file).ok, "labels are never overwritten");
assert.match(run("freeze").text, /no label_a/);
const want = (r) => (r.text === "idk" ? "clarify" : { 1: r.script === "bengali" ? "energy" : "interval", 2: "stopping", 3: "cost" }[r.code]);
const label = (change = (x) => x) => fs.writeFileSync(path.join(dir, "labels.csv"), ["id,code,may_choose,text,label_a,label_b,final", ...rows.map((r, i) => [r.id, r.code, "", "", ...change([want(r), want(r), ""], i)].join(","))].join("\n"));
label((x, i) => (i ? x : ["banana", "", ""]));
assert.match(run("freeze").text, /not one of/);
label((x, i) => (i ? x : [x[0], x[0] === "cost" ? "energy" : "cost", ""]));
assert.match(run("freeze").text, /disagree/);
label();
assert.ok(!run("score").ok, "no score before the freeze");
assert.ok(run("freeze").ok);
label((x, i) => (i ? x : ["clarify", "clarify", ""]));
if (want(rows[0]) !== "clarify") assert.match(run("score").text, /changed after/);
label();
got = run("score");
assert.ok(got.ok, got.text);
assert.match(got.text, /5 answers from 2 people/);
assert.match(got.text, /too few/);
assert.ok(!/go up|ভারী/.test(fs.readFileSync(path.join(dir, "human-result.json"), "utf8") + fs.readFileSync(path.join(dir, "human-freeze.json"), "utf8")), "no words in the published files");
// The plain-text form.
const plain = fs.mkdtempSync(path.join(os.tmpdir(), "phi-human-"));
fs.writeFileSync(path.join(plain, "a.txt"), "1. first line\nmore\n2) second\n3: third\n4. A little\n\n1. x y z\n2. a b c\n3. d e f\n");
const two = spawnSync(process.execPath, ["--no-warnings", "--experimental-strip-types", "tests/diagnose/human.mjs", "import", path.join(plain, "a.txt"), `--dir=${plain}`, `--out=${plain}`], { encoding: "utf8" });
assert.match(two.stdout, /6 answers from 2 people/);
for (const d of [dir, plain]) fs.rmSync(d, { recursive: true });
console.log("human scoring ok");
