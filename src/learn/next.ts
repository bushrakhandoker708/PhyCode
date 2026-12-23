import { CHAPTERS, chapterPath, STEPS, type Chapter } from "./chapters.ts";
import { CLAIMS } from "./claims.ts";
import { conceptById } from "./concepts.ts";
import type { ConceptId } from "./equations.ts";
import { AFTER, QUESTIONS, questionById, type Question } from "./questions.ts";
import type { RuleId } from "./diagnose.ts";
import { dayOf } from "./schedule.ts";
import { dueCards, openMistakes, type Card, type LearnData, type Mistake } from "./store.ts";

/** What to do next, and the reason in words. Every entry comes from something that really happened, or says that it is a first suggestion. */
export interface Suggestion {
  id: string;
  title: string;
  why: string;
  action: string;
  href: string;
}

export const stepsDone = (d: LearnData, key: string) => STEPS.filter(({ id }) => d.steps[key]?.includes(id)).length;

/** A new question about the same mistake. Ones that were never answered come first. */
export const freshQuestion = (d: LearnData, mistake: Mistake): Question | undefined => {
  const options = (AFTER[mistake.rule as RuleId] ?? []).map((id) => questionById(id)!);
  return options.find((q) => !d.answers.some((a) => a.question === q.id)) ?? options[0];
};

const weak = (d: LearnData, concept: ConceptId) => openMistakes(d).find((m) => m.concept === concept);

export function suggestions(d: LearnData, now = new Date()): Suggestion[] {
  const out: Suggestion[] = [];
  const started = CHAPTERS.find(({ key }) => stepsDone(d, key) > 0 && stepsDone(d, key) < STEPS.length);
  const open = openMistakes(d);
  const due = dueCards(d, now);

  if (started) {
    const { book, chapter, key } = started;
    // A prerequisite with an open mistake comes first: the chapter needs it.
    const blocked = chapter.needs.map((need) => weak(d, need)).find(Boolean);
    const step = STEPS.find(({ id }) => !d.steps[key]?.includes(id))!;
    if (blocked && step.id !== "learn" && step.id !== "code")
      out.push({ id: `need:${blocked.id}`, title: conceptById(blocked.concept).name, why: `${chapter.title} uses this, and you have an open mistake in it: “${blocked.title}”.`, action: "Practise this first", href: `/practice/debug?model=${blocked.equation}` });
    out.push({ id: `chapter:${key}`, title: `${book.title}: ${chapter.title}`, why: `You finished ${stepsDone(d, key)} of ${STEPS.length} steps. Next is “${step.name}”.`, action: `Continue ${chapter.title.charAt(0).toLowerCase()}${chapter.title.slice(1)}`, href: chapterPath(book, chapter, step.id) });
  }
  if (due.length) out.push({ id: "cards", title: due.length === 1 ? "1 card is due" : `${due.length} cards are due`, why: "You learned these before. A short look now helps you keep them.", action: "Review my cards", href: "/review#due" });
  if (open.length) {
    const [m] = open;
    out.push({ id: `mistake:${m.id}`, title: m.title, why: m.repaired ? "You repaired this. Now answer a new question on it without help." : `You wrote ${m.wrote || "this"} and have not repaired it yet.`, action: "Review my mistake", href: "/review#mistakes" });
  }
  if (d.last && !d.last.href.startsWith("/learn")) out.push({ id: `last:${d.last.href}`, title: d.last.title, why: `You were here last. ${d.last.detail}.`, action: "Go back there", href: d.last.href });
  const fresh = CHAPTERS.find(({ key }) => stepsDone(d, key) === 0);
  if (!started && fresh) out.push({ id: `chapter:${fresh.key}`, title: fresh.chapter.title, why: stepsDone(d, CHAPTERS[0].key) ? `You finished the chapter before it. This one answers: ${fresh.chapter.question}` : `A good first chapter. It answers: ${fresh.chapter.question}`, action: "Open this chapter", href: chapterPath(fresh.book, fresh.chapter) });
  const claim = CLAIMS.find(({ id }) => !d.claims[id]);
  if (claim) out.push({ id: `claim:${claim.id}`, title: claim.title, why: `An AI might say: “${claim.claim}” Is it right?`, action: "Test this claim", href: `/experiment/claims/${claim.id}` });
  const seen = new Set<string>();
  return out.filter(({ id, href }) => d.hidden[id] !== dayOf(now) && !seen.has(href) && seen.add(href));
}

export type SessionItem = { kind: "card"; card: Card; minutes: number } | { kind: "question"; question: Question; mistake?: Mistake; why: string; minutes: number };
const CARD = 0.75;
const QUESTION = 1;

/** A revision session that fits the time. Order: due cards, questions on open mistakes, then questions never answered before. */
export function session(d: LearnData, minutes: number, chapter?: Chapter): SessionItem[] {
  const concepts = chapter && [chapter.concept, ...chapter.needs];
  const fits = (concept?: ConceptId) => !concepts || (concept !== undefined && concepts.includes(concept));
  const wanted: SessionItem[] = [
    ...dueCards(d).filter((card) => fits(card.concept)).map((card) => ({ kind: "card" as const, card, minutes: CARD })),
    ...openMistakes(d).filter((m) => fits(m.concept)).flatMap((mistake) => {
      const question = freshQuestion(d, mistake);
      return question ? [{ kind: "question" as const, question, mistake, why: `Because of your mistake “${mistake.title}”`, minutes: QUESTION }] : [];
    }),
  ];
  const used = new Set(wanted.flatMap((item) => (item.kind === "question" ? [item.question.id] : [])));
  const answered = (q: Question) => d.answers.filter((a) => a.question === q.id);
  const rest = QUESTIONS.filter((q) => fits(q.concept) && !used.has(q.id));
  const missed = rest.filter((q) => answered(q).length && !answered(q)[answered(q).length - 1].right);
  const unseen = rest.filter((q) => !answered(q).length);
  wanted.push(...missed.map((question) => ({ kind: "question" as const, question, why: "You missed this one before", minutes: QUESTION })), ...unseen.map((question) => ({ kind: "question" as const, question, why: "New to you", minutes: QUESTION })));

  const out: SessionItem[] = [];
  const seen = new Set<string>();
  let left = minutes;
  for (const item of wanted) {
    const id = item.kind === "card" ? item.card.id : item.question.id;
    if (item.minutes > left || seen.has(id)) continue;
    seen.add(id);
    out.push(item);
    left -= item.minutes;
  }
  return out;
}
