// New boundary families, written on 23 Dec 2026 after the fraction and product repair, so the repair was not tuned on them.
// node docs/evidence-2026-12-23/boundary-new/run.cjs --create   makes cases.json once
// node docs/evidence-2026-12-23/boundary-new/run.cjs            measures lab/physics.js
// "scaled" moves the comparison instead of the edge (r*100000 < n). The checker does not solve comparisons, so it is expected to miss these.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "../../.."), file = path.join(__dirname, "cases.json");
if (process.argv[2] === "--create") {
  if (fs.existsSync(file)) throw Error("The cases are frozen.");
  let seed = 2026; const random = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
  const cases = Array.from({ length: 100 }, (_, i) => { const from = 105000 + Math.floor(random() * 290000); return { id: i, seed: 1000 + i, from, to: from + 2 + Math.floor(random() * 4) }; });
  fs.writeFileSync(file, JSON.stringify({ meaning: "gravity(r) returns 0 for from/100000 <= r < to/100000 and 1/r**2 elsewhere", cases }, null, 1) + "\n");
  process.exit(0);
}
const text = fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n"), { cases } = JSON.parse(text);
const { experiment } = require(path.join(root, "lab/physics.js")), forest = require(path.join(root, "lab/forest.json"));
const families = {
  bracketed: (lo, hi) => `if (${lo})/(100000) <= r < (${hi})/(100000):`,
  sum: (lo, hi) => `if 1 + ${lo - 100000}/100000 <= r < 1 + ${hi - 100000}/100000:`,
  difference: (lo, hi) => `if 4 - ${400000 - lo}/100000 <= r < 4 - ${400000 - hi}/100000:`,
  "two steps": (lo, hi) => `if ${lo}/1000/100 <= r < ${hi}/1000/100:`,
  scaled: (lo, hi) => `if ${lo} <= r*100000 < ${hi}:`,
};
console.log("cases.json sha256", crypto.createHash("sha256").update(text).digest("hex"));
for (const [name, write] of Object.entries(families)) {
  const found = cases.filter((c) => {
    // The fault uses the same arithmetic as the spelling, so its edge is the number Python would compute.
    const edge = (n) => ({ bracketed: n / 100000, sum: 1 + (n - 100000) / 100000, difference: 4 - (400000 - n) / 100000, "two steps": n / 1000 / 100, scaled: n / 100000 })[name];
    const f = name === "scaled" ? (r) => (c.from <= r * 100000 && r * 100000 < c.to ? 0 : 1 / r ** 2) : (r) => (r >= edge(c.from) && r < edge(c.to) ? 0 : 1 / r ** 2);
    return !experiment(f, 1, forest, c.seed, `def gravity(r):\n    ${write(c.from, c.to)}\n        return 0\n    return 1/r**2`).pass;
  }).length;
  console.log(name.padEnd(11), found, "of", cases.length);
}
