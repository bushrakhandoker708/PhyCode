// Scores the search. Run: node --no-warnings --experimental-strip-types tests/search/score.mjs <questions file> <module of the search>
// The module must export `probe(question)`, giving { sure: boolean, subjects: string[] }: the subjects of the results in the order shown,
// and whether the page presents the first one as the answer (false: it says that it has no answer, whatever related links it offers).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const read = (file) =>
  fs.readFileSync(file, "utf8").split(/\r?\n/).filter((line) => line.trim() && !line.startsWith("#")).map((line) => {
    const [kind, style, text, want] = line.split(" | ").map((part) => part.trim());
    return { kind, style, text, want: want === "-" ? [] : want.split(",").map((one) => one.trim()) };
  });
export function score(rows, probe) {
  const out = rows.map((row) => {
    const { sure, subjects } = probe(row.text);
    const first = sure && row.want.includes(subjects[0]);
    return { ...row, sure, got: subjects.slice(0, 3), first, three: subjects.slice(0, 3).some((one) => row.want.includes(one)), honest: !sure, misleading: sure && !row.want.includes(subjects[0]) };
  });
  const count = (list, key) => `${list.filter((row) => row[key]).length}/${list.length}`;
  const of = (kind) => out.filter((row) => row.kind === kind);
  return {
    rows: out,
    core: { rightFirst: count(of("core"), "first"), rightInThree: count(of("core"), "three"), saidNo: count(of("core"), "honest"), misleading: count(of("core"), "misleading") },
    open: { rightFirst: count(of("open"), "first"), saidNo: count(of("open"), "honest"), misleading: count(of("open"), "misleading") },
    outside: { saidNo: count(of("outside"), "honest"), misleading: count(of("outside"), "misleading") },
    styles: Object.fromEntries([...new Set(of("core").map((row) => row.style))].map((style) => [style, count(of("core").filter((row) => row.style === style), "first")])),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [questions, module] = process.argv.slice(2);
  const { probe } = await import(pathToFileURL(path.resolve(module)).href);
  const { rows, ...sums } = score(read(questions), probe);
  for (const row of rows.filter((one) => (one.kind === "core" ? !one.first : one.misleading))) console.log(`${row.misleading ? "MISLEADING" : row.three ? "in top three" : "missed"} [${row.style}] ${row.text} -> ${row.got.join(", ") || "nothing"}`);
  console.log(JSON.stringify(sums, null, 1));
}
