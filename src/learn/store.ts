import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import type { Counterexample, Diagnosis } from "./diagnose.ts";
import { describePoint } from "./diagnose.ts";
import type { ConceptId, Equation } from "./equations.ts";
import { show } from "./expr.ts";
import type { Question } from "./questions.ts";
import { dayOf, newSchedule, review, type Grade, type Schedule } from "./schedule.ts";

/**
 * What a student did on the learning pages. It stays in this browser, under the student's own id or "guest",
 * so two students on one computer never see each other's work.
 */
export interface Mistake {
  id: string;
  rule: string;
  title: string;
  kind: string;
  concept: ConceptId;
  equation: string;
  /** The short expression. Never the whole program. */
  wrote: string;
  what: string;
  evidence: string;
  first: string;
  last: string;
  times: number;
  hints: number;
  /** The same test passed after the student changed the code. */
  repaired: boolean;
  /** The highest help level that Phi gave: 0 none, 5 the whole solution. */
  help?: number;
  /** First answer to a new question about the same idea. */
  alone: "right" | "wrong" | null;
  dismissed: boolean;
}
export interface Card extends Schedule {
  id: string;
  source: "mistake" | "chapter" | "own";
  concept?: ConceptId;
  /** Where the card comes from. */
  href?: string;
  from: string;
  front: string;
  back: string;
  history: { day: string; grade: Grade }[];
}
export interface Answer {
  question: string;
  concept: ConceptId;
  right: boolean;
  /** The first try counts as evidence. Later tries are practice. */
  first: boolean;
  /** Answered after a hint. It is practice, and never counts as “alone”. */
  helped?: true;
  day: string;
}
/** An idea the student explained to Phi. */
export interface Taught {
  lesson: string;
  day: string;
  clear: string[];
  missing: string[];
}
export interface Note {
  id: string;
  where: string;
  href: string;
  text: string;
  day: string;
}
export interface LearnData {
  v: 1;
  steps: Record<string, string[]>;
  predictions: Record<string, number>;
  claims: Record<string, { day: string; right: boolean }>;
  last: { href: string; title: string; detail: string } | null;
  mistakes: Mistake[];
  cards: Card[];
  answers: Answer[];
  notes: Note[];
  /** Suggestions the student put away, with the day on which they did. They may come back the day after. */
  hidden: Record<string, string>;
  taught: Taught[];
}

const helped = new Set<string>();
/** Phi gave a hint on this question, so the next answer to it counts as practice. */
export const markHelped = (question: string) => helped.add(question);
export const wasHelped = (question: string) => helped.has(question);

const EMPTY: LearnData = { v: 1, steps: {}, predictions: {}, claims: {}, last: null, mistakes: [], cards: [], answers: [], notes: [], hidden: {}, taught: [] };
const keyOf = (owner: string) => `phycode-learn-v1:${owner}`;
const CHANGED = "phycode-learn";

function read(owner: string): LearnData {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(owner)) ?? "null");
    if (saved?.v !== 1) return EMPTY;
    const list = (value: unknown) => (Array.isArray(value) ? value : []);
    return { ...EMPTY, ...saved, mistakes: list(saved.mistakes), cards: list(saved.cards), answers: list(saved.answers), notes: list(saved.notes), taught: list(saved.taught) };
  } catch {
    return EMPTY; // Blocked or damaged storage. The pages still work, and nothing is kept.
  }
}

function write(owner: string, data: LearnData) {
  try {
    localStorage.setItem(keyOf(owner), JSON.stringify(data));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Null until the browser's storage was read. Every change reads the latest copy first, so two tabs do not undo each other. */
export function useLearn() {
  const { user, loading } = useAuth();
  const owner = user?.uid ?? "guest";
  const [data, setData] = useState<LearnData | null>(null);

  useEffect(() => {
    if (loading) return;
    const load = () => setData(read(owner));
    load();
    window.addEventListener(CHANGED, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(CHANGED, load);
      window.removeEventListener("storage", load);
    };
  }, [owner, loading]);

  const change = useCallback((edit: (now: LearnData) => LearnData) => write(owner, edit(read(owner))), [owner]);

  const actions = useMemo(
    () => ({
      visit: (last: LearnData["last"]) => change((d) => ({ ...d, last })),
      finishStep: (chapter: string, step: string) => change((d) => ({ ...d, steps: { ...d.steps, [chapter]: Array.from(new Set([...(d.steps[chapter] ?? []), step])) } })),
      predict: (chapter: string, option: number) => change((d) => ({ ...d, predictions: { ...d.predictions, [chapter]: option } })),
      finishClaim: (claim: string, right: boolean) => change((d) => (d.claims[claim] ? d : { ...d, claims: { ...d.claims, [claim]: { day: dayOf(new Date()), right } } })),
      /** The same mistake in the same expression is one record, however often it happens. */
      recordMistake: (equation: Equation, diagnosis: Diagnosis, seen: Counterexample | null) => {
        const wrote = (diagnosis.wrote ?? "").slice(0, 120);
        const id = `${equation.id}:${diagnosis.rule}:${wrote.replace(/\s+/g, "")}`;
        const today = dayOf(new Date());
        const evidence = seen ? `At ${describePoint(equation, seen.point)} the code gave ${show(seen.got)}. The equation gives ${show(seen.expected)}.` : "Python stopped before it gave a value.";
        change((d) => {
          const old = d.mistakes.find((m) => m.id === id);
          const next: Mistake = {
            id, rule: diagnosis.rule, title: diagnosis.title, kind: diagnosis.kind, concept: diagnosis.concept, equation: equation.id, wrote, what: diagnosis.what, evidence,
            first: old?.first ?? today, last: today, times: (old?.times ?? 0) + 1, hints: old?.hints ?? 0, repaired: false, alone: old?.alone ?? null, dismissed: false,
          };
          return { ...d, mistakes: [next, ...d.mistakes.filter((m) => m.id !== id)].slice(0, 200) };
        });
        return id;
      },
      updateMistake: (id: string, part: Partial<Mistake>) => change((d) => ({ ...d, mistakes: d.mistakes.map((m) => (m.id === id ? { ...m, ...part } : m)) })),
      forgetMistake: (id: string) => change((d) => ({ ...d, mistakes: d.mistakes.filter((m) => m.id !== id) })),
      addCards: (cards: Pick<Card, "id" | "source" | "concept" | "href" | "from" | "front" | "back">[]) =>
        change((d) => {
          const fresh = cards.filter(({ id }) => !d.cards.some((c) => c.id === id));
          return { ...d, cards: [...d.cards, ...fresh.map((card) => ({ ...card, ...newSchedule(new Date()), history: [] }))] };
        }),
      gradeCard: (id: string, grade: Grade) =>
        change((d) => ({ ...d, cards: d.cards.map((c) => (c.id === id ? { ...c, ...review(c, grade, new Date()), history: [...c.history, { day: dayOf(new Date()), grade }] } : c)) })),
      deleteCard: (id: string) => change((d) => ({ ...d, cards: d.cards.filter((c) => c.id !== id) })),
      answer: (question: Question, right: boolean) =>
        change((d) => ({ ...d, answers: [...d.answers, { question: question.id, concept: question.concept, right, first: !helped.has(question.id) && !d.answers.some((a) => a.question === question.id), ...(helped.has(question.id) && { helped: true as const }), day: dayOf(new Date()) }].slice(-1000) })),
      saveNote: (where: string, href: string, text: string) =>
        change((d) => {
          const others = d.notes.filter((n) => n.href !== href);
          return { ...d, notes: text.trim() ? [{ id: newId(), where, href, text, day: dayOf(new Date()) }, ...others] : others };
        }),
      teach: (taught: Taught) => change((d) => ({ ...d, taught: [taught, ...d.taught.filter((old) => old.lesson !== taught.lesson)] })),
      forgetTaught: (lesson: string) => change((d) => ({ ...d, taught: d.taught.filter((old) => old.lesson !== lesson) })),
      hide: (suggestion: string) => change((d) => ({ ...d, hidden: { ...d.hidden, [suggestion]: dayOf(new Date()) } })),
      clear: () => change(() => EMPTY),
    }),
    [change]
  );

  /** Work done before signing in, offered to a student whose own record is still empty. */
  const [guest, setGuest] = useState(false);
  useEffect(() => {
    setGuest(Boolean(user && data && !hasWork(data) && hasWork(read("guest"))));
  }, [user, data]);
  const bringGuestWork = useCallback(() => {
    if (write(owner, read("guest"))) write("guest", EMPTY);
  }, [owner]);

  return { data, owner, guestWork: guest, bringGuestWork, ...actions };
}

export const hasWork = (d: LearnData) => Boolean(d.last || d.mistakes.length || d.cards.length || d.answers.length || d.notes.length || Object.keys(d.steps).length);

export type Learn = ReturnType<typeof useLearn>;

export const dueCards = (d: LearnData, now = new Date()) => d.cards.filter(({ due }) => due <= dayOf(now)).sort((a, b) => a.due.localeCompare(b.due));
/** Still worth the student's time: not repaired, or not yet answered alone. */
export const openMistakes = (d: LearnData) => d.mistakes.filter((m) => !m.dismissed && (!m.repaired || m.alone !== "right"));

export type Status = "Not explored" | "Practising" | "Needs review" | "Shown alone";

/** Only from things that happened: first answers without help, and mistakes that are still open. */
export function statusOf(d: LearnData, concept: ConceptId): { status: Status; why: string } {
  const open = openMistakes(d).find((m) => m.concept === concept);
  if (open) return { status: "Needs review", why: `Open mistake: ${open.title}` };
  const firsts = d.answers.filter((a) => a.concept === concept && a.first);
  const last = firsts[firsts.length - 1];
  if (last && !last.right) return { status: "Needs review", why: "Your last new question on this was wrong" };
  if (last) return { status: "Shown alone", why: `${firsts.filter((a) => a.right).length} of ${firsts.length} new questions right at the first try` };
  if (d.mistakes.some((m) => m.concept === concept) || d.cards.some((c) => c.concept === concept)) return { status: "Practising", why: "You have worked on this" };
  return { status: "Not explored", why: "Nothing recorded yet" };
}
