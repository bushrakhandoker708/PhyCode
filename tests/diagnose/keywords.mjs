// The keyword method's step for every training sentence, as JSON, for tests/diagnose/research.py.
import fs from "node:fs";
import { lexical } from "../../src/mission/mentor.ts";
const { rows } = JSON.parse(fs.readFileSync(new URL("./train3.json", import.meta.url), "utf8"));
console.log(JSON.stringify(rows.map((r) => lexical(r.text, r.finding))));
