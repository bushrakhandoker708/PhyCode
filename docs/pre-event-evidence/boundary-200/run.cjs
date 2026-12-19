// The original 200-case boundary benchmark, 19 Dec 2026. Do not edit cases.json.
// node docs/pre-event-evidence/boundary-200/run.cjs            measures lab/physics.js
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "../../.."), file = path.join(__dirname, "cases.json");
if (process.argv[2] === "--create") {
  if (fs.existsSync(file)) throw Error("The benchmark is frozen.");
  let seed = 99; const random = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
  const cases = Array.from({ length: 200 }, (_, i) => { const from = 110000 + Math.floor(random() * 280000); return { id: i, seed: i, from, to: from + 3 }; });
  fs.writeFileSync(file, JSON.stringify({ meaning: "gravity(r) returns 0 for from/100000 <= r < to/100000 and 1/r**2 elsewhere", cases }, null, 1) + "\n");
}
const text = fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n"), { cases } = JSON.parse(text);
const { experiment } = require(path.join(root, "lab/physics.js")), forest = require(path.join(root, "lab/forest.json"));
const spellings = { decimal: (n) => String(n / 1e5), fraction: (n) => `${n}/100000`, product: (n) => `${n}*0.00001` };
console.log("cases.json sha256", crypto.createHash("sha256").update(text).digest("hex"));
for (const [name, write] of Object.entries(spellings)) {
  const found = cases.filter((c) => {
    const f = (r) => (r >= c.from / 1e5 && r < c.to / 1e5 ? 0 : 1 / r ** 2);
    return !experiment(f, 1, forest, c.seed, `def gravity(r):\n    if ${write(c.from)} <= r < ${write(c.to)}:\n        return 0\n    return 1/r**2`).pass;
  }).length;
  console.log(name.padEnd(9), found, "of", cases.length);
}
