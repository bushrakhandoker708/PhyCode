/**
 * The Journal's record, sorted by the kind of evidence it is: solved on your own, solved with help, a mistake that
 * came back, remembered days later, and an idea used in a new situation. Each line is one thing the learner did,
 * with where it happened. No percentages, no mastery estimate: there is no data to fit one, and counts say enough.
 * Pure functions over the stored records, so the page and the tests share them.
 */
import { CONCEPTS, INVESTIGATION_IDEAS } from "../problems/concepts.ts";
import type { ProblemsData } from "../problems/store.ts";
import type { Discovery } from "./discoveries.ts";
import { INVESTIGATION_PAGES } from "./today.ts";

export type EvidenceKind = "alone" | "helped" | "repeated" | "recall" | "transfer";
export const EVIDENCE_TEXT: Record<EvidenceKind, { title: string; means: string }> = {
  alone: { title: "Solved on your own", means: "No hint and no solution opened." },
  helped: { title: "Solved with help", means: "A hint or the solution was opened first." },
  repeated: { title: "Mistakes that came back", means: "Wrong several times before the repair, or needing help again when the idea returned." },
  recall: { title: "Remembered later", means: "A follow-up solved on your own, at least a day after the repair." },
  transfer: { title: "Used in a new situation", means: "The idea solved somewhere it was not taught." },
};
export const EVIDENCE_ORDER: EvidenceKind[] = ["alone", "helped", "repeated", "recall", "transfer"];

export interface EvidenceLine {
  text: string;
  href: string;
  at?: number;
}
export type JournalRecord = Record<EvidenceKind, EvidenceLine[]>;

type Part = Pick<Discovery, "id" | "title" | "href" | "finished" | "hints" | "solution" | "transfer" | "reviews">;

const DAY = 86_400_000;
const days = (ms: number) => Math.max(1, Math.round(ms / DAY));
const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

/** Sorts what this browser holds into the five kinds. */
export function recordOf(data: ProblemsData, found: Part[], title: (id: string) => string | undefined): JournalRecord {
  const out: JournalRecord = { alone: [], helped: [], repeated: [], recall: [], transfer: [] };
  const name = (id: string) => title(id) ?? id;
  const problem = (id: string) => `/solve/${id}`;

  for (const id of data.solved) {
    const helped = data.helped?.[id] && !data.alone?.[id];
    const tries = data.tries?.[id];
    const line = { href: problem(id), at: data.solvedOn?.[id] };
    if (helped) out.helped.push({ ...line, text: `${name(id)}: solved after opening a hint or the solution.` });
    else out.alone.push({ ...line, text: `${name(id)}: solved on your own${tries ? `, in ${tries} ${tries === 1 ? "submission" : "submissions"}` : ""}.` });
  }

  for (const m of Object.values(data.mistakes ?? {})) {
    const again = m.reviews.filter((r) => !r.alone);
    if ((m.tries ?? 0) >= 3) out.repeated.push({ href: problem(m.id), at: m.at, text: `${name(m.id)}: wrong ${m.tries! - 1} times before the repair.` });
    if (again.length) out.repeated.push({ href: problem(m.id), at: again[again.length - 1].at, text: `${name(m.id)}: the idea came back and needed help ${times(again.length)}.` });
    for (const r of m.reviews.filter((r) => r.alone)) {
      if (m.repairedAt && r.at - m.repairedAt >= DAY) out.recall.push({ href: problem(m.id), at: r.at, text: `${name(m.id)}: the follow-up solved on your own, ${days(r.at - m.repairedAt)} days after the repair.` });
    }
  }

  for (const d of found) {
    if (d.finished) {
      if (d.hints > 0 || d.solution) out.helped.push({ href: d.href, at: d.finished, text: `${d.title}: finished after ${d.solution ? "opening the solution" : `${d.hints} ${d.hints === 1 ? "hint" : "hints"}`}.` });
      else out.alone.push({ href: d.href, at: d.finished, text: `${d.title}: finished without a hint.` });
    }
    if (d.transfer?.right) out.transfer.push({ href: d.href, at: d.transfer.at, text: `${d.title}: the new situation solved ${d.transfer.alone ? "on your own" : "with help"}.` });
    for (const r of d.reviews.filter((r) => r.alone)) {
      if (d.finished && r.at - d.finished >= DAY) out.recall.push({ href: d.href, at: r.at, text: `${d.title}: its follow-up solved on your own, ${days(r.at - d.finished)} days later.` });
    }
  }
  for (const k of EVIDENCE_ORDER) out[k].sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  return out;
}

export interface NextInvestigation {
  title: string;
  href: string;
  why: string;
}

/**
 * One investigation to do next, and the reason, from the record only: an idea whose mistake came back comes first,
 * then an idea solved only with help, then the first investigation not yet started. Null when all are finished.
 */
export function nextInvestigation(data: ProblemsData, found: Part[], title: (id: string) => string | undefined): NextInvestigation | null {
  const finished = new Set(found.filter((d) => d.finished).map((d) => d.id));
  const open = INVESTIGATION_PAGES.filter((p) => !finished.has(p.id));
  if (!open.length) return null;
  const ideaOf = (problemId: string) => CONCEPTS.filter((c) => c.problems.includes(problemId)).map((c) => c.id);
  const pageFor = (idea: string) => open.find((p) => INVESTIGATION_IDEAS[p.id]?.includes(idea));
  const ideaName = (idea: string) => CONCEPTS.find((c) => c.id === idea)?.name ?? idea;

  // An idea that went wrong more than once.
  for (const m of Object.values(data.mistakes ?? {})) {
    const came = (m.tries ?? 0) >= 3 || m.reviews.some((r) => !r.alone);
    if (!came) continue;
    for (const idea of ideaOf(m.id)) {
      const page = pageFor(idea);
      if (page) return { title: page.title, href: page.href, why: `Your mistake in ${title(m.id) ?? m.id} came back. This investigation builds the same idea (${ideaName(idea)}) from a prediction, step by step.` };
    }
  }
  // An idea solved only with help.
  for (const id of data.solved) {
    if (!(data.helped?.[id] && !data.alone?.[id])) continue;
    for (const idea of ideaOf(id)) {
      const page = pageFor(idea);
      if (page) return { title: page.title, href: page.href, why: `You solved ${title(id) ?? id} with help. This investigation works on the same idea (${ideaName(idea)}) so you can show it on your own.` };
    }
  }
  const started = open.find((p) => found.some((d) => d.id === p.id));
  if (started) return { title: started.title, href: started.href, why: "You started it and have not finished it yet." };
  return { title: open[0].title, href: open[0].href, why: found.length || data.solved.length ? "You have not tried this investigation yet." : "A first investigation: about ten minutes, no account needed." };
}
