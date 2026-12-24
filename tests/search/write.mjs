// A second writer for search questions: Gemma on this computer, which knows neither the search nor the other test files.
// node tests/search/write.mjs <dev|final|last> <out file>      Labels are the subject that was asked for; a person or a second reader checks them.
import fs from "node:fs";
const [mode, file] = process.argv.slice(2);
const WHO = { dev: ["a 14-year-old school student", "a parent helping with homework"], final: ["a curious 11-year-old", "a first-year university student in a hurry"], last: ["a science club member aged 16", "an adult who left school long ago and is curious"] }[mode];
const ABOUT = {
  rain: "how rain forms and why it rains", escape: "the speed a rocket needs to leave the Earth for good", braking: "how far or how late a car can brake before it hits something",
  buoyancy: "why things float or sink in water", sunflower: "the spiral pattern of sunflower seeds and the golden angle", orbit: "why the Moon and satellites stay in orbit",
  gravity: "what gravity is and how it changes with distance or on other planets", energy: "kinetic energy and how it depends on speed", force: "force, mass and acceleration",
  projectile: "how far a thrown ball goes and the best angle", pressure: "pressure deep under water", momentum: "momentum in collisions", "free-fall": "how things fall and whether heavy things fall faster",
  thunder: "why thunder comes after lightning", "clouds-float": "why clouds stay up in the sky", "sliding-window": "finding the largest sum of several consecutive days in a list with code",
  "binary-search": "the binary search algorithm", "dijkstra,a-star": "finding the cheapest or shortest route on a map with an algorithm", bfs: "searching a grid level by level with code", return: "a Python function that gives back None",
};
const NONE = { open: "everyday science that is NOT about rain, clouds, thunder, gravity, orbits, rockets, cars, floating, pressure, momentum, energy, force, throwing, falling, sunflowers or programming (for example biology, chemistry, weather, the body, light, electricity)",
  outside: "things that are not science questions at all: shopping, sport results, travel, recipes, songs, private advice. Half of them should contain one of the words rain, escape, brake, float, sunflower, gravity, orbit, pressure, energy or force in an unrelated meaning" };
const ask = async (about, who, seed, n) => {
  const prompt = `You are ${who}. Write ${n} different things you would type into a search box about: ${about}.
Give ${n} in English, ${n} in Bengali script, and ${n} in Bengali written with Latin letters (Banglish, as in chat messages).
Vary them: full questions, short words, casual messages, and everyday situations that never name the scientific term. One of the English ones has a typing mistake. No answers.
Reply as JSON: {"en": [...], "bn": [...], "banglish": [...]}`;
  const r = await fetch("http://127.0.0.1:11434/api/chat", { method: "POST", body: JSON.stringify({ model: "gemma4:e4b-it-qat", stream: false, think: false, options: { seed, temperature: 1 }, messages: [{ role: "user", content: prompt }],
    format: { type: "object", properties: Object.fromEntries(["en", "bn", "banglish"].map((k) => [k, { type: "array", items: { type: "string" } }])), required: ["en", "bn", "banglish"] } }) });
  return JSON.parse((await r.json()).message.content);
};
const lines = [`# kind | style | question | subjects that count as right. Written by Gemma 4 on this computer as ${WHO.join(" and ")}, ${mode} set.`], seen = new Set();
const jobs = [...Object.entries(ABOUT).map(([k, v]) => ["core", k, v, 3]), ...Object.entries(NONE).map(([k, v]) => [k, "-", v, 6])];
for (const [i, [kind, want, about, n]] of jobs.entries()) {
  const got = await ask(about, WHO[i % 2], ({ dev: 100, final: 900, last: 1700 })[mode] + i, n).catch((e) => (console.error(want, e.message), {}));
  for (const style of ["en", "bn", "banglish"]) for (const q of (got[style] ?? []).slice(0, n)) {
    const text = q.replace(/[|\n]/g, " ").trim();
    if (text && !seen.has(text)) { seen.add(text); lines.push(`${kind} | ${style} | ${text} | ${want}`); }
  }
}
fs.writeFileSync(file, lines.join("\n") + "\n");
console.log(lines.length - 1);
