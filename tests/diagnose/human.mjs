/**
 * Scores Phi Diagnose on explanations written by real people. Their words stay in tests/diagnose/real/, which Git ignores.
 *
 *   node --no-warnings --experimental-strip-types tests/diagnose/human.mjs import answers.csv   (Google Forms, or a .txt with "1. … 2. … 3. … 4. …" per person, blank line between people)
 *   … fill in label_a (and label_b, by a second person working alone, and final where they differ) in real/labels.csv
 *   … human.mjs freeze      writes the fingerprint and the counts, no words. Commit that file.
 *   … human.mjs score       refuses changed or uncommitted labels, then scores once.
 *
 * Nobody sees Phi's choice before the labels are frozen: import and freeze never run a method.
 * --dir= and --out= are for the test.
 */
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allowedFor, ACTION_IDS } from "../../src/mission/mentor.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const flag = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const [command, input] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const dir = flag("dir") ?? path.join(here, "real");
const out = flag("out") ?? path.join(here, "../../docs/evidence-2026-12-24/diagnose");
const at = { answers: path.join(dir, "answers.json"), labels: path.join(dir, "labels.csv"), freeze: path.join(out, "human-freeze.json"), result: path.join(out, "human-result.json") };
const stop = (why) => { console.error(why); process.exit(1); };
const read = (file) => fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");

/** What each code on the form does, as the mission's own judge names it. */
const FINDING = { 1: "wrong-way", 2: "stops-early", 3: "slow-search" };

export function csv(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], row = rows[rows.length - 1];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else if (c === '"') quoted = false;
      else row[row.length - 1] += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.filter((row) => row.some((cell) => cell.trim()));
}
const cell = (text) => `"${String(text).replace(/"/g, '""')}"`;

function people(file) {
  const text = read(file);
  if (!/\.csv$/i.test(file)) {
    return text.split(/\r?\n\s*\r?\n/).filter((block) => block.trim()).map((block) => {
      const said = {};
      let q = 0;
      for (const line of block.split(/\r?\n/)) {
        const start = /^\s*([1-4])\s*[.):]\s*(.*)$/.exec(line);
        if (start) said[(q = Number(start[1]))] = start[2];
        else if (q) said[q] += ` ${line.trim()}`;
      }
      return said;
    });
  }
  const [head, ...rows] = csv(text);
  const column = {};
  head.forEach((title, k) => {
    const q = /python do you know/i.test(title) ? 4 : /^\s*(?:code\s*)?([1-3])\s*(?:[.):]|$)/i.exec(title)?.[1];
    if (q) column[q] ??= k;
  });
  if (![1, 2, 3].every((q) => q in column)) stop(`The columns for codes 1, 2 and 3 were not found. Start their titles with "1.", "2." and "3.". Titles: ${head.join(" | ")}`);
  const consent = head.findIndex((title) => /18 or over/i.test(title));
  // Every other column, such as a time or an e-mail address, is left behind here.
  return rows.filter((row) => consent < 0 || row[consent]?.trim()).map((row) => Object.fromEntries(Object.entries(column).map(([q, k]) => [q, row[k] ?? ""])));
}

const loadLabels = () => {
  const answers = JSON.parse(read(at.answers)).rows;
  const [head, ...rows] = csv(read(at.labels));
  const col = (name) => head.indexOf(name);
  const by = Object.fromEntries(rows.map((row) => [row[col("id")], row]));
  const labelled = answers.map((answer) => {
    const row = by[answer.id] ?? stop(`${answer.id} is missing from labels.csv`);
    const [a, b, final] = ["label_a", "label_b", "final"].map((name) => (row[col(name)] ?? "").trim().toLowerCase());
    for (const label of [a, b, final]) if (label && !ACTION_IDS.includes(label)) stop(`${answer.id}: "${label}" is not one of ${ACTION_IDS.join(", ")}`);
    if (!a) stop(`${answer.id} has no label_a yet`);
    if (b && a !== b && !final) stop(`${answer.id}: the two people disagree, so "final" is needed`);
    return { ...answer, a, b, expect: final || a };
  });
  const sha256 = crypto.createHash("sha256").update(JSON.stringify(labelled.map(({ id, person, finding, text, expect }) => [id, person, finding, text, expect]))).digest("hex");
  return { labelled, sha256 };
};

if (command === "import") {
  if (!input) stop("Which file? human.mjs import answers.csv");
  if (fs.existsSync(at.labels)) stop(`${at.labels} exists already. Move it away first, so no labels are lost.`);
  const all = people(input);
  const rows = all.flatMap((said, k) => [1, 2, 3].filter((q) => said[q]?.trim()).map((q) => ({ person: k + 1, code: q, finding: FINDING[q], text: said[q].trim(), python: said[4]?.trim() || null, script: /[\u0980-\u09FF]/.test(said[q]) ? "bengali" : "latin" })));
  if (!rows.length) stop("No answers were found in that file.");
  rows.sort((a, b) => crypto.createHash("md5").update(a.text + a.person).digest("hex").localeCompare(crypto.createHash("md5").update(b.text + b.person).digest("hex")));
  rows.forEach((row, i) => (row.id = `h${String(i + 1).padStart(3, "0")}`));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(at.answers, JSON.stringify({ about: "Real people's words. Never commit, never train on them. They explain a given wrong code, not their own.", rows }, null, 1));
  fs.writeFileSync(at.labels, "\uFEFF" + ["id,code,may_choose,text,label_a,label_b,final", ...rows.map((row) => [row.id, row.code, allowedFor(row.finding).join(" / "), row.text, "", "", ""].map(cell).join(","))].join("\n") + "\n");
  console.log(`${rows.length} answers from ${new Set(rows.map((row) => row.person)).size} people, shuffled. Now label ${at.labels}. Phi has not read them.`);
} else if (command === "freeze") {
  if (fs.existsSync(at.freeze)) stop(`${at.freeze} exists already. A frozen set is not changed.`);
  const { labelled, sha256 } = loadLabels();
  const both = labelled.filter((row) => row.b);
  const agree = both.filter((row) => row.a === row.b).length / (both.length || 1);
  const chance = ACTION_IDS.reduce((sum, id) => sum + (both.filter((row) => row.a === id).length / (both.length || 1)) * (both.filter((row) => row.b === id).length / (both.length || 1)), 0);
  const count = (key) => labelled.reduce((sum, row) => ({ ...sum, [row[key]]: (sum[row[key]] ?? 0) + 1 }), {});
  fs.writeFileSync(at.freeze, JSON.stringify({
    about: "Fingerprint of real people's explanations and their human labels, made before any method read them. The words are not published.",
    sha256, answers: labelled.length, people: new Set(labelled.map((row) => row.person)).size, codes: count("code"), labels: count("expect"), script: count("script"),
    outsideAllowed: labelled.filter((row) => !allowedFor(row.finding).includes(row.expect)).length,
    secondLabeller: both.length ? { answers: both.length, agreement: Number(agree.toFixed(3)), kappa: chance < 1 ? Number(((agree - chance) / (1 - chance)).toFixed(3)) : null } : null,
  }, null, 1) + "\n");
  console.log(`Frozen: ${labelled.length} answers. Commit ${at.freeze}, then run score.`);
} else if (command === "score") {
  if (!fs.existsSync(at.freeze)) stop("Freeze the labels first.");
  const frozen = JSON.parse(read(at.freeze));
  const { labelled, sha256 } = loadLabels();
  if (frozen.sha256 !== sha256) stop("The answers or labels changed after they were frozen. Nothing was scored.");
  if (!flag("dir")) {
    let committed = "";
    try { committed = execFileSync("git", ["show", `HEAD:./${path.basename(at.freeze)}`], { cwd: out, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { /* not committed */ }
    if (!committed.includes(sha256)) stop("Commit the freeze file first, so the date is on record.");
  }
  const { METHODS, STEPS, difference, measure, model, table } = await import("./methods.mjs");
  const rows = labelled.map((row) => ({ ...row, idea: row.person }));
  const groups = [["bengali", "Bengali letters"], ["latin", "Latin letters"], ["1", "Code 1"], ["2", "Code 2"], ["3", "Code 3"]];
  const results = {}, picks = {};
  for (const [name, method] of Object.entries(METHODS)) {
    picks[name] = rows.map(method);
    results[name] = { all: measure(rows, picks[name]) };
    for (const [id] of groups) {
      const part = rows.flatMap((row, i) => (row.script === id || String(row.code) === id ? [i] : []));
      if (part.length) results[name][id] = measure(part.map((i) => rows[i]), part.map((i) => picks[name][i]));
    }
  }
  const [words, , , combined] = Object.keys(METHODS);
  const gain = difference(rows, picks[combined], picks[words]);
  console.log(`Real people: ${frozen.answers} answers from ${frozen.people} people. Model v${model.version}. Not to be mixed with the synthetic results.\n`);
  console.log(table(results, groups));
  console.log("\nPhi minus keywords, 95% range drawing whole people", gain);
  console.log("Phi: rows are the human label, columns Phi's choice", STEPS.join(" "));
  results[combined].all.confusion.rowsTruthColumnsChosen.forEach((row, i) => console.log(STEPS[i].padEnd(10), row.map((n) => String(n).padStart(3)).join(" ")));
  if (frozen.people < 30) console.log(`\nOnly ${frozen.people} people: too few for a general claim. Report the counts, not only a percentage.`);
  fs.writeFileSync(at.result, JSON.stringify({ about: "Real people explaining a given wrong code, scored after the labels were frozen. Separate from every synthetic result. No words are included.", frozen, model: { version: model.version, trained: model.trained }, results, phiMinusKeywords: gain }, null, 1) + "\n");
} else stop("Use import, freeze or score.");
