// The fourth and the fifth set: the version without the memory against the one with it, on the same messages. See PROTOCOL.md.
// node --no-warnings --experimental-strip-types tests/film-eval/score-pair.mjs talks4.txt <out.json> [fifth: mark 1 also wants 10 points more]
import { writeFileSync } from "node:fs";
import { check } from "../../src/investigate/propose.ts";
import { askFilm } from "../../src/phi/film.ts";
import { film, judge, length, read, scenes, secondOf } from "./lib.mjs";
const rows = read(process.argv[2]), report = [], print = (l) => (report.push(l), console.log(l)), pc = (a, b) => `${a} of ${b} (${b ? Math.round((1000 * a) / b) / 10 : 0}%)`;
const BASE = { speed: 20, distance: 60, deceleration: 8, reaction: 0.7 }, values = (e) => (e ? { speed: e.other.road.v, distance: e.other.road.D, deceleration: e.other.road.a, reaction: e.other.reaction } : BASE);
const ms = { off: [], on: [] };
const run = (name) => {
  let now = null, talk = null, past = [], group = null;
  return rows.map((r) => {
    if (r.group !== group) [now, talk, past] = [null, null, []];
    group = r.group;
    const at = secondOf(r.scene), t0 = performance.now(), a = askFilm(r.q, { film, at, scenes, talk, experiment: now, memory: name === "on" });
    ms[name].push(performance.now() - t0);
    const x = { kind: a.kind, topic: a.topic, propose: a.propose, verdict: a.verdict, simple: a.talk.simple, bengali: a.lang === "bn", challenge: a.challenge, tells: a.tells }, j = judge(r, x, { experiment: now }), old = values(now);
    const c = a.propose && check(a.propose, { at, length, now }); let unasked = [];
    if (c?.ok && c.action.do === "compare") { const next = values(c.action); unasked = Object.keys(next).filter((q) => Math.abs(next[q] - old[q]) > 1e-6 && !(q in a.propose.set)); past.push(now); now = c.action; } else if (c?.ok && c.action.do === "undo") now = past.pop() ?? null; else if (c?.ok && c.action.do === "reset") [now, past] = [null, []];
    talk = a.talk;
    return { n: r.n, x, right: j.right, moved: j.moved, unasked, says: a.says.map((t) => t.en).join(" ") };
  });
};
const got = { off: run("off"), on: run("on") }, ids = rows.map((_, i) => i), names = ["off", "on"];
const holds = (d) => d.x.verdict === "open" || d.x.kind === "unknown" || d.x.kind === "choose", wish = (r) => /\bset /.test(r.label), only = (r) => r.label.split("|").every((l) => l.trim().startsWith("set "));
const count = (name, is, keep = () => true) => { const l = ids.filter((i) => keep(rows[i])); return [l.filter((i) => is(got[name][i], rows[i])).length, l.length]; };
print(`${rows.length} messages in ${new Set(rows.map((r) => r.group)).size} conversations\n\n| | Without memory | With memory |\n|---|---|---|`);
const line = (label, is, keep) => print(`| ${label} | ${names.map((n) => pc(...count(n, is, keep))).join(" | ")} |`), right = (d) => d.right;
line("All messages right", right); for (const [l, n] of [["en", "English"], ["bn", "Bengali"], ["bl", "Banglish"]]) line(n, right, (r) => r.lang === l);
line("Right answer or action", (d) => d.right && !holds(d)); line("Rightly unsure, or asks back", (d) => d.right && holds(d)); line("Unsure or refuses without need", (d) => !d.right && holds(d)); line("Wrong answer or action", (d) => !d.right && !holds(d));
line("Wishes read exactly (only a change is right)", right, only); line("Asked about the drive on the screen", right, (r) => /\btell /.test(r.label));
const groups = [...new Set(rows.map((r) => r.group))], whole = (n) => groups.filter((g) => ids.filter((i) => rows[i].group === g).every((i) => got[n][i].right)).length;
print(`| Conversations right to the end | ${names.map((n) => pc(whole(n), groups.length)).join(" | ")} |`);
const med = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)].toFixed(1), top = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length * 0.95)].toFixed(1);
print(`| Time per answer, middle and 95% | ${names.map((n) => `${med(ms[n])} ms, ${top(ms[n])} ms`).join(" | ")} |`);
const won = ids.filter((i) => got.on[i].right && !got.off[i].right).length, lost = ids.filter((i) => !got.on[i].right && got.off[i].right).length;
let p = 0; { const n = won + lost, k = Math.min(won, lost); let c = 1; for (let i = 0; i <= k; i++) { p += c; c = (c * (n - i)) / (i + 1); } p = n ? Math.min(1, (2 * p) / 2 ** n) : 1; }
print(`\nOnly right with the memory: ${won}. Only right without: ${lost}. Exact McNemar p = ${p < 0.0001 ? "< 0.0001" : p.toFixed(4)}.\n\nMarks`);
const mark = (n, met, text) => print(`${n}. ${met ? "met" : "MISSED"}: ${text}`), moved = (n) => ids.filter((i) => got[n][i].moved && !wish(rows[i])).length, bad = (n) => count(n, (d) => !d.right && !holds(d))[0], exact = (n) => count(n, right, only)[0], un = (n) => ids.filter((i) => got[n][i].unasked.length).length, yes = (n) => ids.filter((i) => ["right", "wrong"].includes(got[n][i].x.verdict)).length;
const least = process.argv[4] === "fifth" ? 10 : 0, more = (100 * (count("on", right)[0] - count("off", right)[0])) / rows.length; mark(1, won > lost && p < 0.05 && more >= least, `${won} won, ${lost} lost, ${more.toFixed(1)} points more (at least ${least})`); mark(2, !yes("on") && moved("on") <= moved("off"), `${yes("on")} verdicts on typed sentences; the experiment changed without a wish ${moved("on")} times, ${moved("off")} without the memory`); mark(3, bad("on") < bad("off"), `${bad("on")} wrong answers and actions, ${bad("off")} without`); mark(4, exact("on") >= exact("off") && !un("on"), `${exact("on")} wishes exact, ${exact("off")} without; ${un("on")} times a value moved that was not named`);
const share = (is, keep) => { const [a, b] = count("on", is, keep); return a / b; }, target = (name, x, want, below) => print(`- ${name}: ${(100 * x).toFixed(1)}%, target ${below ? "below " : ""}${want}%: ${(below ? 100 * x < want : 100 * x >= want) ? "reached" : "not reached"}`);
print("\nTargets of reakha"); target("messages", share(right), 85); target("whole conversations", whole("on") / groups.length, 60); target("English", share(right, (r) => r.lang === "en"), 90); target("Bengali", share(right, (r) => r.lang === "bn"), 85); target("Banglish", share(right, (r) => r.lang === "bl"), 80); target("wrong answers", share((d) => !d.right && !holds(d)), 5, true);
print("\nEvery miss with the memory, and every message that only the version without it got right");
for (const i of ids) if (!got.on[i].right) { const d = got.on[i], r = rows[i]; print(`- ${r.n} ${r.group} ${r.lang}${got.off[i].right ? " LOST" : ""}: “${r.q}” wanted ${r.label}, got ${d.x.kind}${d.x.topic ? ` ${d.x.topic}` : ""}${d.x.tells ? ` tells ${d.x.tells}` : ""}${d.x.propose ? ` ${JSON.stringify(d.x.propose)}` : ""}`); }
writeFileSync(process.argv[3], JSON.stringify(got)); writeFileSync(process.argv[3].replace(".json", ".md"), report.join("\n") + "\n");
