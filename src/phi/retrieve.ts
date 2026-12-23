import outline from "../data/outline.json" with { type: "json" };
import { CHAPTERS, chapterPath } from "../learn/chapters.ts";
import { CLAIMS } from "../learn/claims.ts";
import { EVERYDAY, SUBJECTS, subjectById, type Key } from "./registry.ts";
import { onlyEnglish, t, type T } from "./words.ts";

/**
 * Finds the passage of PhyCode that answers a question. Plain word search (BM25) over passages that are in the site, with their source.
 * It can only return text that is written in PhyCode. When too many words of the question are unknown here, it returns nothing.
 */
export interface Passage {
  id: string;
  key?: Key;
  say: T;
  source: { title: string; href: string | null };
  kind: "everyday" | "chapter" | "misconception" | "example" | "subject" | "claim" | "coding";
  /**
   * What the text is. A claim to test is never said as a fact: its passage says the checked answer first, then names the claim as one to test.
   * simplified: true inside the stated model (no air, a point mass…). pointer: only says where to look.
   */
  trust: "fact" | "simplified" | "claim" | "pointer";
  /** For a claim: its id, so a follow-up like "how do I fix it?" knows what "it" is. */
  claim?: string;
  words: string;
}

const STOP = new Set("difference between a an the is are was be been am do does did doing done i me my you your it its this that these those of to in on at for from with and or but if then so as by how what why when where which who whom can could would should will shall may might about into than there here just really also very much many some any get gets got have has had please tell explain mean means way let us we he she they them his her their not no yes one more fix fixed fixing repair".split(" "));
const BN_STOP = new Set("কি কী কেন কীভাবে কিভাবে কোন কোথায় এর এই ওই সেই যে যা তা আর ও এবং বা না হয় হবে হলে করে করো কর বলো বোঝাও দাও আমি আমার আমাকে তুমি তোমার একটা একটি মানে জন্য থেকে সঙ্গে সাথে কত আছে".split(" "));
const SAME: Record<string, string> = { boat: "ship", astronaut: "astronaut", lorry: "truck", sea: "water", ocean: "water", pool: "water", stone: "rock", rock: "rock", heavier: "heavy", lighter: "light", quicker: "fast", faster: "fast", speed: "speed", fell: "fall", fallen: "fall", thrown: "throw", threw: "throw", broke: "broken", bent: "bend", bend: "bend", planet: "planet", satellite: "satellite", deeper: "deep", depth: "deep", weigh: "weight", colour: "color", coloured: "color", iron: "steel", earth: "earth", none: "none", goes: "go", going: "go", kg: "kg" };

const stem = (word: string) => {
  const base = SAME[word] ?? (word.length > 4 ? word.replace(/(ing|ed|es|s)$/, (end, _, at) => (at < 3 ? end : "")).replace(/(.)\1$/, "$1") : word.length > 3 ? word.replace(/([^s])s$/, "$1") : word);
  return SAME[base] ?? base;
};
const stemBn = (word: string) => (word.length > 3 ? word.replace(/(গুলোর|গুলো|টার|টা|ের|েই|তে|কে|য়ে|ে|র)$/, "") : word);
export const tokens = (text: string) => [
  ...(text.toLowerCase().replace(/(^|\s)\/\/(?=\s|$)/g, " integer division ").replace(/(^|\s)\/(?=\s|$)/g, " slash ").match(/[a-z0-9]+(?:\.\d+)?|\^|\/\/|%/g) ?? []).filter((word) => !STOP.has(word)).map(stem),
  ...(text.match(/[\u0980-\u09FF]+/g) ?? []).filter((word) => !BN_STOP.has(word)).map(stemBn),
];

type Branch = { title: string; slug?: string; children?: Branch[] };
/** The coding book lives in the database. Here are only its titles, so Phi can name the page and open it, and says nothing about its content. */
const coding = (nodes: Branch[], path: string[] = []): { title: string; path: string[]; slug?: string }[] => nodes.flatMap(({ title, slug, children = [] }) => [{ title, path, slug }, ...coding(children, [...path, title])]);

const PASSAGES: Passage[] = [
  ...EVERYDAY.map(({ id, ask, say }, i) => ({ id: `everyday:${i}`, key: subjectById(id)!.key, say, kind: "everyday" as const, trust: "simplified" as const, source: { title: subjectById(id)!.home?.title ?? "Phi's word list", href: subjectById(id)!.home?.href ?? null }, words: `${ask} ${ask} ${say.en} ${say.bn}` })),
  ...SUBJECTS.map(({ key, name, what, example, wrong, home }) => ({ id: key, key, say: what, kind: "subject" as const, trust: "fact" as const, source: { title: home?.title ?? "Phi's word list", href: home?.href ?? null }, words: `${name.en} ${name.en} ${name.bn} ${what.en} ${what.bn} ${example.en} ${wrong.en}` })),
  ...CHAPTERS.flatMap(({ book, chapter }) => {
    const key = `concept:${chapter.concept}` as Key;
    const source = (step: "learn" | "review", title: string) => ({ title: `${chapter.title}: ${title}`, href: chapterPath(book, chapter, step) });
    return [
      ...chapter.sections.map((part, i) => ({ id: `${chapter.id}:section:${i}`, key, say: onlyEnglish(part.text.join(" ")), kind: "chapter" as const, trust: "fact" as const, source: source("learn", part.title), words: `${part.title} ${part.title} ${part.text.join(" ")}` })),
      ...chapter.misconceptions.map(({ wrong, right }, i) => ({ id: `${chapter.id}:wrong:${i}`, key, say: onlyEnglish(right), kind: "misconception" as const, trust: "fact" as const, source: source("learn", "a common wrong idea"), words: `${wrong} ${right}` })),
      ...chapter.examples.map(({ title, given, steps, answer }, i) => ({ id: `${chapter.id}:example:${i}`, key, say: onlyEnglish(`${given} ${steps.join(" ")} ${answer}`), kind: "example" as const, trust: "simplified" as const, source: source("learn", title), words: `${title} ${given} ${answer}` })),
    ];
  }),
  ...CLAIMS.map(({ id, title, claim, concept, keywords, answer }) => ({ id: `claim:${id}`, key: `concept:${concept}` as Key, claim: id, say: t(`${answer} To see it for yourself, there is an experiment with a claim to test. It is not a fact until it is tested: “${claim}”`, `${answer} নিজে দেখতে চাইলে একটা পরীক্ষা আছে। এই দাবিটা পরীক্ষা না করা পর্যন্ত সত্য নয়: “${claim}”`), kind: "claim" as const, trust: "claim" as const, source: { title, href: `/experiment/claims/${id}` }, words: `${title} ${claim} ${keywords}` })),
  ...coding(outline as unknown as Branch[]).map(({ title, path }, i) => ({ id: `coding:${i}`, say: t(`The coding book has a page with this title: ${[...path, title].join(", ")}. I have not read its text, so I only take you there.`, `কোডিং বইয়ে এই নামে একটা পাতা আছে: ${[...path, title].join(", ")}। আমি এর লেখা পড়িনি, শুধু নিয়ে যেতে পারি।`), kind: "coding" as const, trust: "pointer" as const, source: { title: path[0] ?? title, href: "/dsa" }, words: title })),
];

interface Doc {
  passage: Passage;
  count: Map<string, number>;
  size: number;
}
const DOCS: Doc[] = PASSAGES.map((passage) => {
  const list = tokens(passage.words);
  const count = new Map<string, number>();
  for (const word of list) count.set(word, (count.get(word) ?? 0) + 1);
  return { passage, count, size: list.length };
});
const MEAN = DOCS.reduce((sum, { size }) => sum + size, 0) / DOCS.length;
const FOUND = new Map<string, number>();
for (const { count } of DOCS) count.forEach((_, word) => FOUND.set(word, (FOUND.get(word) ?? 0) + 1));
const rarity = (word: string) => Math.log(1 + (DOCS.length - (FOUND.get(word) ?? 0) + 0.5) / ((FOUND.get(word) ?? 0) + 0.5));

export interface Hit {
  passage: Passage;
  score: number;
  /** How much of the question's meaning the passage covers, from 0 to 1. Unknown words count fully against it. */
  covers: number;
}
export function retrieve(question: string, { most = 3, kinds }: { most?: number; kinds?: Passage["kind"][] } = {}): Hit[] {
  const asked = Array.from(new Set(tokens(question)));
  if (!asked.length) return [];
  const all = asked.reduce((sum, word) => sum + rarity(word), 0);
  return DOCS.filter(({ passage }) => !kinds || kinds.includes(passage.kind))
    .map(({ passage, count, size }) => {
      let score = 0;
      let covered = 0;
      for (const word of asked) {
        const n = count.get(word);
        if (!n) continue;
        covered += rarity(word);
        score += (rarity(word) * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * size) / MEAN));
      }
      return { passage, score, covers: covered / all };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score * b.covers - a.score * a.covers)
    .slice(0, most);
}
/** Below this, Phi says that it does not know. Set with the practice questions of tests/phi-talk.mjs, before the held ones were run. */
export const ENOUGH = 0.6;
export const PASSAGE_COUNT = PASSAGES.length;
