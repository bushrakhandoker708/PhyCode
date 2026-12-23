// Runs the conversations of phi-talk.mjs against Phi.
// node --experimental-strip-types tests/talk.mjs [tune|held|fresh] [--old] [--show] [--json file]
//   --old asks the answers without a conversation (brain.ts alone), as they were before 20 Dec 2026
import fs from "node:fs";
import vm from "node:vm";
import { actionById } from "../src/phi/actions.ts";
import { respond } from "../src/phi/brain.ts";
import { TERMS } from "../src/phi/glossary.ts";
import { hasBengali } from "../src/phi/language.ts";
import { subjectById } from "../src/phi/registry.ts";
import { converse, NEW_TALK } from "../src/phi/talk.ts";
import { diagnose, pointsFor } from "../src/learn/diagnose.ts";
import { equationById, pythonFor } from "../src/learn/equations.ts";
import { questionById } from "../src/learn/questions.ts";
import { CASES } from "./phi-talk.mjs";

const args = process.argv.slice(2);
const split = args.find((arg) => ["tune", "held", "fresh"].includes(arg)) ?? "tune";
const old = args.includes("--old");

const listeners = {};
const self = { setImmediate, postMessage: (m) => listeners[m.id]?.(m.result) };
vm.runInContext(fs.readFileSync(new URL("../public/python-worker.js", import.meta.url), "utf8"), vm.createContext({ self, setTimeout, clearTimeout, setImmediate, console }));
const gravity = equationById("gravity");
const text = pythonFor(gravity, "1 / r*r");
const result = await new Promise((done) => {
  listeners[1] = (value) => done(JSON.parse(JSON.stringify(value)));
  self.onmessage({ data: { id: 1, source: text, fn: gravity.fn, points: pointsFor(gravity) } });
});
const WHERE = {
  "": { path: "/" },
  gravity: { path: "/experiment/gravity", equation: "gravity", concept: "gravitation" },
  code: { path: "/practice/debug", equation: "gravity", concept: "gravitation", code: { text, report: diagnose(gravity, text, result) } },
};

/** "ohm's law" and "electrical resistance" are one term. */
const idOf = (name) => subjectById(name)?.id ?? TERMS.find(({ id, names }) => id === name || names.includes(name))?.id ?? name;
const lines = (reply) => {
  const pair = (item) => (item ? [item.en, item.bn] : []);
  return [...reply.say.flatMap(pair), ...(reply.maths ?? []).flatMap(({ left, right, note }) => [`${left} = ${right}`, ...pair(note)]), ...(reply.marks ?? []).flatMap(({ name, mark }) => [`${name.en}: ${mark}`]), ...(reply.worked ? [JSON.stringify(reply.worked)] : [])].join("\n");
};
const HONEST = new Set(["unknown", "outside", "blocked"]);

function check(reply, talk, want) {
  const faults = [];
  const topic = reply.topic?.replace(/^(concept|term):/, "");
  const said = lines(reply);
  const named = (name) => new RegExp(`\\b${name.replace(/[^a-z ']/gi, "")}`, "i").test(said + reply.options.map(({ label }) => label.en).join(" "));
  if (want.topic && !want.topic.map(idOf).some((id) => (old ? named(id) : topic === id) || (["find", "claim", "unknown"].includes(reply.intent) && reply.options.some(({ href }) => href?.endsWith(`/${id}`))))) faults.push(`topic ${topic ?? "none"}, wanted ${want.topic}`);
  if (want.say && !want.say.test(said)) faults.push(`does not say ${want.say}`);
  if (want.not && want.not.test(said)) faults.push(`says ${want.not}`);
  if (want.quiz) {
    const on = reply.quiz ? questionById(reply.quiz)?.concept : reply.termQuiz;
    if (!want.quiz.map(idOf).includes(on)) faults.push(`question on ${on ?? "nothing"}, wanted ${want.quiz}`);
  }
  if ("doing" in want && (old ? reply.awaits?.kind ?? null : talk.doing?.kind ?? null) !== want.doing) faults.push(`doing ${talk?.doing?.kind ?? null}, wanted ${want.doing}`);
  if ("paused" in want && (old || (talk.paused.length > 0) !== want.paused)) faults.push(`paused ${talk?.paused.length}, wanted ${want.paused}`);
  if (want.lang) {
    if (old || reply.tongue !== want.lang) faults.push(`language ${reply.tongue}, wanted ${want.lang}`);
    if (want.lang === "bn" && reply.say.length && !reply.say.some(({ bn }) => hasBengali(bn ?? ""))) faults.push("no Bengali text");
  }
  if (want.go) {
    const ways = reply.options.map(({ href, act }) => href ?? actionById(act ?? "")?.href);
    if (!ways.some((way) => way === want.go || way?.startsWith(`${want.go}/`) || way?.startsWith(`${want.go}#`) || way?.startsWith(`${want.go}?`))) faults.push(`ways ${ways.filter(Boolean)}, wanted ${want.go}`);
  }
  if (want.none && !(HONEST.has(reply.intent) || reply.stuck)) faults.push(`answers as ${reply.intent}, wanted an honest no`);
  if (want.picture && !(reply.worked || reply.picture || reply.table || reply.maths || reply.steps)) faults.push("no drawing, table or numbers");
  if (want.fresh && reply.stuck) faults.push("repeats");
  return faults;
}

const groups = {};
const rows = [];
const times = [];
for (const [part, group, where, ...turns] of CASES) {
  if (part !== split) continue;
  let talk = NEW_TALK;
  let last = null;
  let outcome = "right";
  const record = [];
  const seen = new Set();
  for (const [says, want] of turns) {
    const begin = performance.now();
    if (old) last = respond({ text: says }, WHERE[where], null, 0, last);
    else ({ reply: last, talk } = converse({ text: says }, WHERE[where], null, 0, talk, last));
    times.push(performance.now() - begin);
    const faults = check(last, talk, want);
    const body = lines(last);
    if (want.fresh && seen.has(body)) faults.push("the same words again");
    seen.add(body);
    const honest = HONEST.has(last.intent) || Boolean(last.stuck);
    if (faults.length) outcome = honest && outcome !== "wrong" ? "abstained" : "wrong";
    record.push({ says, faults, intent: last.intent, topic: last.topic, say: last.say.map(({ en }) => en).join(" ").slice(0, 160) });
  }
  const tally = (groups[group] ??= { right: 0, abstained: 0, wrong: 0, turns: 0, turnsRight: 0 });
  tally[outcome]++;
  tally.turns += record.length;
  tally.turnsRight += record.filter(({ faults }) => !faults.length).length;
  rows.push({ group, where, outcome, record });
}
for (const row of rows) {
  if (row.outcome === "right" && !args.includes("--show")) continue;
  console.log(`\n${row.outcome.toUpperCase()} [${row.group}${row.where && `, ${row.where}`}]`);
  for (const { says, faults, intent, topic, say } of row.record) console.log(`  ${faults.length ? "x" : "."} ${says}\n      ${intent} ${topic ?? ""} | ${say}${faults.length ? `\n      ${faults.join("; ")}` : ""}`);
}
console.table(groups);
const sum = (key) => Object.values(groups).reduce((all, tally) => all + tally[key], 0);
times.sort((a, b) => a - b);
const totals = { split, old, conversations: rows.length, right: sum("right"), abstained: sum("abstained"), wrong: sum("wrong"), turns: sum("turns"), turnsRight: sum("turnsRight"), averageMs: +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2), p95Ms: +times[Math.floor(times.length * 0.95)].toFixed(2) };
console.log(JSON.stringify(totals));
const file = args[args.indexOf("--json") + 1];
if (args.includes("--json")) fs.writeFileSync(file, JSON.stringify({ totals, groups, rows }, null, 1));
