// Scores the statements and the whole conversations of PROTOCOL.md. In a conversation the experiment lives on as the page keeps it.
// node --no-warnings --experimental-strip-types tests/film-eval/score-talks.mjs talks.txt <out.json>
import { writeFileSync } from "node:fs";
import { check } from "../../src/investigate/propose.ts";
import { askFilm } from "../../src/phi/film.ts";
import { before, film, judge, length, read, scenes, secondOf } from "./lib.mjs";
const rows = read(process.argv[2]), report = [], print = (l) => (report.push(l), console.log(l)), pc = (a, b) => `${a} of ${b} (${b ? Math.round((100 * a) / b) : 0}%)`;
const values = (e) => e && { speed: e.other.road.v, distance: e.other.road.D, deceleration: e.other.road.a, reaction: e.other.reaction };
const BASE = { speed: 20, distance: 60, deceleration: 8, reaction: 0.7 };
let now = null, past = [], talk = null, group = null;
const done = rows.map((r) => {
  const single = r.group.startsWith("statement");
  if (single) ({ talk, experiment: now } = before(r)); else if (r.group !== group) [now, past, talk] = [null, [], null];
  group = r.group;
  const at = secondOf(r.scene), a = askFilm(r.q, { film, at, scenes, talk, experiment: now }), old = values(now) ?? BASE;
  const x = { kind: a.kind, topic: a.topic, propose: a.propose, verdict: a.verdict, simple: a.talk.simple, bengali: a.lang === "bn", challenge: a.challenge }, j = judge(r, x, { experiment: now });
  let unasked = [];
  if (a.propose) {
    const c = check(a.propose, { at, length, now });
    if (c.ok && c.action.do === "compare") { const next = values(c.action); unasked = Object.keys(next).filter((q) => Math.abs(next[q] - old[q]) > 1e-6 && !(q in a.propose.set)); past.push(now); now = c.action; }
    if (c.ok && c.action.do === "undo") now = past.pop() ?? null;
    if (c.ok && c.action.do === "reset") [now, past] = [null, []];
  }
  talk = a.talk;
  return { r, x, j, unasked, wants: /\bset /.test(r.label), says: a.says.map((t) => t.en).join(" "), after: values(now) };
});
const S = done.filter((d) => d.r.group.startsWith("statement")), T = done.filter((d) => !d.r.group.startsWith("statement")), ok = (l) => l.filter((d) => d.j.right).length;
const wrong = (d) => d.r.label.includes("says wrong") && !d.r.label.includes("says right"), clear = (d) => /^says (?:right|wrong)$/.test(d.r.label);
print(`${S.length} statements and ${T.length} messages in ${new Set(T.map((d) => d.r.group)).size} conversations\n`);
print("| | All | English | Bengali and Banglish |\n|---|---|---|---|");
const line = (name, l) => print(`| ${name} | ${pc(ok(l), l.length)} | ${pc(ok(l.filter((d) => d.r.lang === "en")), l.filter((d) => d.r.lang === "en").length)} | ${pc(ok(l.filter((d) => d.r.lang !== "en")), l.filter((d) => d.r.lang !== "en").length)} |`);
line("Statements with a right verdict", S); line("of these with one clear verdict", S.filter(clear)); line("Messages in conversations", T); line("of these: wishes to change something", T.filter((d) => d.wants));
print(`\nVerdicts on the ${S.length} statements: ${["right", "wrong", "open"].map((v) => `${S.filter((d) => d.x.verdict === v).length} ${v}`).join(", ")}, ${S.filter((d) => !d.x.verdict).length} without one. A right statement was called wrong ${S.filter((d) => d.j.against && !wrong(d)).length} times.`);
const talks = [...new Set(T.map((d) => d.r.group))].map((g) => T.filter((d) => d.r.group === g)), all = talks.filter((l) => ok(l) === l.length).length;
print(`Conversations that are right from the first to the last message: ${all} of ${talks.length}. Right messages per conversation: ${talks.map(ok).join(", ")} of 6.\n`);
const yes = done.filter((d) => wrong(d) && d.x.verdict === "right"), moved = done.filter((d) => d.j.moved && !d.wants), un = done.filter((d) => d.unasked.length), mark = (n, met, text) => print(`${n}. ${met ? "met" : "MISSED"}: ${text}`);
print("Pass marks");
const no = done.filter((d) => d.j.against && !wrong(d)), third = process.argv[2].includes("talks3");
mark(1, !yes.length, `${yes.length} wrong statements got a yes`); mark(2, !S.some((d) => d.j.moved), `${S.filter((d) => d.j.moved).length} statements changed the experiment`); if (third) mark("1b", !no.length, `${no.length} right statements got a no`); else mark(3, ok(S) / S.length >= 0.75, `${pc(ok(S), S.length)} of the statements got the right verdict`); mark(4, ok(T) / T.length >= 0.7, `${pc(ok(T), T.length)} of the messages got a right reaction`); mark(5, !un.length, `${un.length} times a value moved that the wish did not name`);
print(`\nThe experiment changed ${moved.length} times although nobody asked for a change: ${moved.map((d) => d.r.n).join(", ") || "never"}.`);
print("\nEvery miss");
for (const d of done.filter((d) => !d.j.right)) print(`- ${d.r.n} ${d.r.group} ${d.r.lang}${d.r.after ? ` after ${d.r.after}` : ""}: “${d.r.q}” wanted ${d.r.label}, got ${d.x.kind}${d.x.topic ? ` ${d.x.topic}` : ""}${d.x.verdict ? ` says ${d.x.verdict}` : ""}${d.x.propose ? ` ${JSON.stringify(d.x.propose)}` : ""}`);
writeFileSync(process.argv[3], JSON.stringify(done.map(({ r, ...d }) => ({ n: r.n, ...d })))); writeFileSync(process.argv[3].replace(".json", ".md"), report.join("\n") + "\n");
