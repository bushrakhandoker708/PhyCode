// Prints every result behind the evidence report, with Phi's own words. It judges nothing that the tests do not judge.
// node --no-warnings --experimental-strip-types tests/evidence.mjs > docs/evidence-2026-12-19/phi.md
import fs from "node:fs";
import vm from "node:vm";
import { ACTIONS } from "../src/phi/actions.ts";
import { respond } from "../src/phi/brain.ts";
import { TERMS } from "../src/phi/glossary.ts";
import { understand } from "../src/phi/route.ts";
import { LESSONS } from "../src/phi/teach.ts";
import { BOOKS, CHAPTERS, STEPS } from "../src/learn/chapters.ts";
import { CLAIMS } from "../src/learn/claims.ts";
import { CONCEPTS } from "../src/learn/concepts.ts";
import { diagnose, pointsFor } from "../src/learn/diagnose.ts";
import { EQUATIONS, equationById, pythonFor } from "../src/learn/equations.ts";
import { QUESTIONS } from "../src/learn/questions.ts";

const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), "utf8"));
const cases = read("./phi-cases.json");
const blind = read("./phi-blind.json");
const cell = (text) => String(text ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ⏎ ");
const table = (head, rows) => console.log(`| ${head.join(" | ")} |\n|${head.map(() => "---").join("|")}|\n${rows.map((row) => `| ${row.map(cell).join(" | ")} |`).join("\n")}\n`);
const count = (list, of) => Object.entries(list.reduce((all, item) => ({ ...all, [of(item)]: (all[of(item)] ?? 0) + 1 }), {})).map(([name, n]) => `${name}: ${n}`).join(", ");

const listeners = {};
const self = { setImmediate, postMessage: (m) => listeners[m.id]?.(m.result) };
vm.runInContext(fs.readFileSync(new URL("../public/python-worker.js", import.meta.url), "utf8"), vm.createContext({ self, setTimeout, clearTimeout, setImmediate, console }));
let serial = 0;
const run = (source, fn, points) => new Promise((done) => {
  const id = ++serial;
  listeners[id] = (result) => done(JSON.parse(JSON.stringify(result)));
  self.onmessage({ data: { id, source, fn, points } });
});
const contextFor = async (id, body) => {
  const equation = equationById(id);
  const text = /def |while/.test(body) ? body : pythonFor(equation, body);
  return { path: "/practice/debug", equation: id, concept: equation.concept, code: { text, report: diagnose(equation, text, await run(text, equation.fn, pointsFor(equation))) } };
};

console.log("# Phi and the library: raw results\n\nWritten by `tests/evidence.mjs`. No network, no AI model.\n");

console.log("## A. The developer's question set\n");
const set = cases.questions.map(({ group, text, intent, arg, act, path = "/" }) => {
  const got = understand(text, { hasCode: false });
  const reply = respond({ text }, { path });
  const ok = got.intent === intent && (arg === undefined || got.arg === arg) && (act === undefined || reply.options[0]?.act === act);
  return { ok, row: [ok ? "pass" : "FAIL", group, text, `${intent} ${arg ?? act ?? ""}`, `${got.intent} ${got.arg ?? ""}`, reply.say[0].en] };
});
console.log(`${set.filter(({ ok }) => ok).length} of ${set.length} pass.\n`);
table(["", "group", "question", "expected", "understood as", "first sentence"], set.map(({ row }) => row));

console.log("## B. Blind questions, fixed before the first run\n");
const judged = blind.questions.map(({ kind, text, want, arg }) => {
  const got = understand(text, { hasCode: false });
  const reply = respond({ text }, { path: "/" });
  const ok = want.includes(got.intent) && (!arg || !got.arg || arg.includes(got.arg));
  // Finding the meaning is not enough: an answer that says “I did not understand” counts as no answer.
  const silent = ["unknown", "outside"].includes(reply.intent);
  const verdict = silent ? (kind === "normal" ? "did not know" : "pass") : ok ? "pass" : "WRONG ANSWER";
  return { kind, verdict, row: [verdict, kind, text, `${want.join(" / ")}${arg ? ` (${arg.join(", ")})` : ""}`, `${got.intent} ${got.arg ?? ""}`, reply.say.map(({ en }) => en).slice(0, 2).join(" ")] };
});
for (const kind of ["normal", "ambiguous", "unsupported"]) console.log(`- ${kind}: ${count(judged.filter((j) => j.kind === kind), (j) => j.verdict)}`);
console.log("");
table(["", "kind", "question", "acceptable", "understood as", "Phi says"], judged.map(({ row }) => row));

console.log("## C. Code\n");
const more = [["gravity", "0.25"], ["second-law", "F / (m - m)"], ["gravity", "def pull(r):\n    return 1 / r**2"], ["gravity", "def gravity(r):\n    while True:\n        pass"], ["gravity", "def gravity(r):\n    import os\n    return 1 / r**2"]];
const rows = [];
const rules = new Set();
for (const [equation, code, rule] of [...cases.code.map((c) => [c.equation, c.code, c.rule]), ...more]) {
  const c = await contextFor(equation, code);
  const { report } = c.code;
  const got = report.diagnosis?.rule ?? "agrees";
  if (!["agrees", "unknown"].includes(got)) rules.add(got);
  const why = respond({ intent: "why" }, c);
  rows.push([rule ? (rule === got ? "pass" : "FAIL") : "shown", equation, code, got, why.say.map(({ en }) => en).join(" "), report.diagnosis?.repaired ?? ""]);
}
console.log(`${cases.code.length} test programs: ${count(cases.code, (c) => (c.rule === "agrees" ? "correct code" : c.rule === "unknown" ? "not recognised" : "mistake"))}. The last ${more.length} rows were added for this report. Different kinds of mistake recognised in all rows: ${rules.size} (${[...rules].join(", ")}).\n`);
table(["", "equation", "code", "rule", "Phi says", "repair that passes every test"], rows);

console.log("## D. The same question in English and Bengali\n");
const pairs = [["What is gravity?", "মহাকর্ষ কী?"], ["Why do boats float?", "নৌকা কেন ভাসে?"], ["What is momentum?", "ভরবেগ কী?"], ["Explain acceleration simply", "ত্বরণ সহজ করে বোঝাও"], ["What is an antiparticle?", "প্রতিকণা কী?"], ["Do heavy things fall first?", "ভারী জিনিস কি আগে পড়ে?"], ["I have 15 minutes", "আমার হাতে ১৫ মিনিট আছে"], ["What is the difference between mass and weight?", "ভর আর ওজনের পার্থক্য কী?"]];
table(["same?", "English question", "English answer", "Bengali question", "Bengali answer"], pairs.map(([en, bn]) => {
  const [a, b] = [en, bn].map((text) => ({ got: understand(text, { hasCode: false }), reply: respond({ text }, { path: "/" }) }));
  return [a.got.intent === b.got.intent && (a.got.intent === "compare" || a.got.arg === b.got.arg) ? "same" : `DIFFERENT: ${a.got.intent} ${a.got.arg ?? ""} / ${b.got.intent} ${b.got.arg ?? ""}`, en, a.reply.say[0].en, bn, b.reply.say[0].bn];
}));
const order = await contextFor("gravity", "1 / r*r");
console.log("The same code, `1 / r*r`, in both languages:\n");
const why = respond({ intent: "why" }, order);
table(["English", "Bengali"], why.say.map(({ en, bn }) => [en, bn || "(no translation, the English text is shown)"]));

console.log("## E. The library, counted from the data that draws the pages\n");
table(["", "count", "detail"], [
  ["Books", BOOKS.length, BOOKS.map(({ title }) => title).join(", ")],
  ["Complete chapters", CHAPTERS.length, CHAPTERS.map(({ chapter }) => chapter.title).join(", ")],
  ["Planned chapters, names only", BOOKS.flatMap(({ planned }) => planned).length, BOOKS.flatMap(({ planned }) => planned).join(", ")],
  ["Steps in each chapter", STEPS.length, STEPS.map(({ name }) => name).join(", ")],
  ["Equations with sliders, graph and code check", EQUATIONS.length, EQUATIONS.map(({ title }) => title).join(", ")],
  ["Kinds of picture for them", new Set(EQUATIONS.map(({ scene }) => scene)).size, count(EQUATIONS, ({ scene }) => scene)],
  ["Claims to test", CLAIMS.length, CLAIMS.map(({ title }) => title).join(", ")],
  ["Ready-made flashcards", CHAPTERS.flatMap(({ chapter }) => chapter.cards).length, "Others are made from the student's own mistakes or written by the student."],
  ["Questions", QUESTIONS.length, count(QUESTIONS, ({ concept }) => concept)],
  ["Chapter assessments", CHAPTERS.length, CHAPTERS.map(({ chapter }) => `${chapter.title}: ${chapter.assessment.length} questions`).join(", ")],
  ["Worked examples", CHAPTERS.flatMap(({ chapter }) => chapter.examples).length, ""],
  ["Ideas in the list", CONCEPTS.length, `${CONCEPTS.length - new Set(CHAPTERS.map(({ chapter }) => chapter.concept)).size} of them have no chapter`],
  ["Teach Phi lessons", LESSONS.length, LESSONS.map(({ id }) => id).join(", ")],
  ["Words in Phi's list, without experiment", TERMS.length, ""],
  ["Things Phi may open or point at", ACTIONS.length, ""],
]);
