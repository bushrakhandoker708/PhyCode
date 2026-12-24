/** How often Phi is right when it chooses to teach, and how often it teaches. Same sentences for every method. --json saves the numbers. */
import fs from "node:fs";
import { diagnose } from "../../src/mission/diagnoseModel.ts";
import { lexical } from "../../src/mission/mentor.ts";
const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), "utf8"));
const set = process.argv.find((a) => a.startsWith("--set="))?.slice(6) ?? "benchmark3";
const { rows } = read(`./${set}.json`);
const methods = { keywords: (r) => ({ step: lexical(r.text, r.finding) }) };
for (const v of [2, 3]) { const model = read(`../../public/models/phi-diagnose-v${v}.json`); methods[`v${v}`] = (r) => diagnose(model, r.text, r.finding); }
const n = (list, test) => list.filter(test).length, pct = (a, b) => `${a}/${b} (${((100 * a) / b).toFixed(1)}%)`;
const picks = {}, out = { set, sentences: rows.length, methods: {} };
for (const [name, read] of Object.entries(methods)) {
  const got = (picks[name] = rows.map((r) => ({ ...r, d: read(r), got: read(r).step })));
  const taught = got.filter((r) => r.got !== "clarify"), asked = got.filter((r) => r.got === "clarify"), should = asked.filter((r) => r.expect !== "clarify");
  const right = n(taught, (r) => r.got === r.expect);
  const by = (key) => Object.fromEntries([...new Set(rows.map((r) => r[key]))].map((id) => [id, `${n(got, (r) => r[key] === id && r.got === r.expect)}/${n(got, (r) => r[key] === id)}`]));
  out.methods[name] = {
    right: pct(n(got, (r) => r.got === r.expect), rows.length), rightWhenTaught: pct(right, taught.length), coverage: pct(taught.length, rows.length),
    clarificationRate: pct(asked.length, rows.length), wrongTeaching: pct(taught.length - right, rows.length), askedNeedlessly: should.length, taughtWhenItShouldAsk: n(taught, (r) => r.expect === "clarify"),
    ...(name === "keywords" ? {} : { rightReasonAmongTheTwoOffered: pct(n(should, (r) => r.d.two?.includes(r.expect)), should.length) }), byStep: by("expect"), byLanguage: by("lang"),
  };
}
const good = (name, i) => picks[name][i].got === picks[name][i].expect;
const ideas = [...new Set(rows.map((r) => r.idea))].map((id) => rows.reduce((s, r, i) => s + (r.idea === id ? good("v3", i) - good("v2", i) : 0), 0));
let seed = 7;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const draws = Array.from({ length: 10000 }, () => ideas.reduce((s) => s + ideas[Math.floor(random() * ideas.length)], 0)).sort((a, b) => a - b);
out.v3AgainstV2 = { repaired: n(rows.map((_, i) => i), (i) => good("v3", i) && !good("v2", i)), broken: n(rows.map((_, i) => i), (i) => !good("v3", i) && good("v2", i)), netGain95: [draws[250], draws[9750]], note: "whole ideas drawn again, 10,000 times" };
console.log(JSON.stringify(out, null, 1));
if (process.argv.includes("--misses")) for (const r of picks.v3.filter((r) => r.got !== r.expect)) console.log(r.idea, r.lang, r.text, "|", r.expect, ">", r.got, r.d.reason ?? "", r.d.two ?? "");
if (process.argv.includes("--json")) fs.writeFileSync(new URL(`../../docs/evidence-2026-12-24/diagnose/${set}-selective.json`, import.meta.url), JSON.stringify(out, null, 1) + "\n");
