import outline from "@/data/outline.json";
import { CHAPTERS, chapterPath } from "./chapters.ts";
import { CLAIMS } from "./claims.ts";
import { EQUATIONS } from "./equations.ts";
import type { LearnData } from "./store.ts";

export interface Hit {
  kind: "Chapter" | "Equation" | "AI claim" | "Tool" | "Coding lesson" | "Your mistake" | "Your note";
  title: string;
  text: string;
  href: string;
  words: string;
}

// Words that say nothing about the subject.
const STOP = new Set("a an and are as at be by can do does for from how i if in is it its me my of on or so that the this to was what when where which who why will with you your work works happen happens mean means calculate find".split(" "));
// What students write, and the word our pages use.
const SAME: Record<string, string> = { floats: "float", floating: "float", sinks: "sink", objects: "object", orbits: "orbit", collapses: "collapse", falling: "fall", falls: "fall", faster: "fast", bug: "wrong", error: "wrong", incorrect: "wrong", broken: "wrong", formula: "code", program: "code", python: "code", planets: "planet", satellites: "satellite", changes: "change", forces: "force", angles: "angle", thrown: "throw", exam: "revise", revision: "revise", flashcards: "revise", flashcard: "revise" };

export const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9=^/*+]+/)
    .filter((word) => word.length > 1 && !STOP.has(word))
    .map((word) => SAME[word] ?? word);

type OutlineNode = { title: string; slug?: string; children?: OutlineNode[] };
const lessons = (outline as unknown as OutlineNode[]).map(({ title }) => title);

const FIXED: Hit[] = [
  ...CHAPTERS.map(({ book, chapter }) => ({ kind: "Chapter" as const, title: chapter.title, text: `${book.title}. ${chapter.question}`, href: chapterPath(book, chapter), words: `${chapter.keywords} ${chapter.goals.join(" ")} ${chapter.summary.join(" ")}` })),
  ...EQUATIONS.map((e) => ({ kind: "Equation" as const, title: e.title, text: e.about, href: `/experiment/${e.id}`, words: `${e.keywords} ${e.look}` })),
  ...CLAIMS.map((c) => ({ kind: "AI claim" as const, title: c.title, text: c.claim, href: `/experiment/claims/${c.id}`, words: c.keywords })),
  { kind: "Tool", title: "Why is my code wrong?", text: "Test a Python function against the physics and see where it goes wrong.", href: "/practice/debug", words: "code wrong debug mistake result python fix bracket power xor zero" },
  { kind: "Tool", title: "Gravity Lab", text: "Write the force law and watch the orbit.", href: "/gravity.html", words: "orbit gravity collapse simulation lab planet escape speed satellite" },
  { kind: "Tool", title: "Revision session", text: "Cards and questions that fit the time you have.", href: "/review", words: "revise exam review cards mistakes forget remember" },
  ...lessons.map((title) => ({ kind: "Coding lesson" as const, title, text: "In the coding roadmap.", href: "/dsa", words: "data structure algorithm coding" })),
];

export const KNOWN_QUESTIONS = ["Why do objects float?", "How does gravity change with distance?", "What is acceleration?", "Why does my orbit collapse?", "How do I calculate kinetic energy?", "Why is my Python formula incorrect?"];

/** Counts matching words. A word in the title counts three times. The student's own notes and mistakes are searched only in this browser. */
export function search(text: string, data: LearnData | null): Hit[] {
  const asked = Array.from(new Set(wordsOf(text)));
  if (!asked.length) return [];
  const own: Hit[] = data
    ? [
        ...data.mistakes.map((m) => ({ kind: "Your mistake" as const, title: m.title, text: m.evidence, href: "/review#mistakes", words: `${m.wrote} ${m.what}` })),
        ...data.notes.map((n) => ({ kind: "Your note" as const, title: n.where, text: n.text.slice(0, 160), href: n.href, words: n.text })),
      ]
    : [];
  const points = (hit: Hit) => {
    const title = wordsOf(hit.title);
    const body = new Set(wordsOf(`${hit.words} ${hit.text}`));
    const matches = (word: string, list: string[]) => list.some((other) => other === word || (word.length > 3 && other.startsWith(word)));
    return asked.reduce((sum, word) => sum + (matches(word, title) ? 3 : 0) + (matches(word, Array.from(body)) ? 1 : 0), 0);
  };
  return [...FIXED, ...own]
    .map((hit) => ({ hit, score: points(hit) }))
    // With equal words, a chapter explains more than a single equation.
    .map(({ hit, score }) => ({ hit, score: score && score + (hit.kind === "Chapter" ? 2 : 0) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map(({ hit }) => hit);
}
