/**
 * What a learner has shown they understand, idea by idea, from their own problem records in this browser.
 * Plain rules on evidence, not a statistical model: there is not yet enough real learning data to fit or check one.
 * Nothing is guessed. An idea with no evidence says so.
 */
import type { ProblemsData } from "./store.ts";

export interface Concept {
  id: string;
  name: string;
  /** The problems whose result is evidence for this idea. */
  problems: string[];
}

export const CONCEPTS: Concept[] = [
  { id: "squares", name: "Squares in a formula (½·m·v²)", problems: ["kinetic-energy", "sprint-energy"] },
  { id: "v-squared", name: "Stopping distance grows with v²", problems: ["braking-distance", "safe-speed", "wet-road"] },
  { id: "reaction", name: "Reaction time and the too-late case", problems: ["latest-brake", "safe-speed", "wet-road", "thousand-cars"] },
  { id: "roots", name: "Square roots: time to fall", problems: ["fall-time"] },
  { id: "projectile", name: "Projectile motion", problems: ["clear-the-wall"] },
  { id: "binary-search", name: "Binary search on a yes-or-no boundary", problems: ["escape-from-earth", "planet-with-air", "floating-fluid", "smallest-speeds"] },
  { id: "window", name: "A sliding window over an array", problems: ["fastest-athlete"] },
  { id: "sweep", name: "Sorting, then one sweep", problems: ["detect-collision"] },
  { id: "dijkstra", name: "Shortest paths (Dijkstra)", problems: ["satellite-rescue"] },
  { id: "bfs", name: "Breadth-first search", problems: ["flooded-station"] },
  { id: "dp", name: "Dynamic programming", problems: ["fuel-planning"] },
  { id: "events", name: "Event simulation: collisions one at a time", problems: ["billiard-line"] },
  { id: "geometry", name: "Angles and distances", problems: ["closest-seeds"] },
];

/** From least to most shown. */
export type Level = "none" | "trying" | "helped" | "alone" | "remembered";
export const LEVEL_TEXT: Record<Level, string> = {
  none: "No evidence yet",
  trying: "Got it wrong, not solved yet",
  helped: "Solved with a hint or the solution",
  alone: "Solved on your own",
  remembered: "Remembered later, on your own",
};

export interface ConceptState {
  concept: Concept;
  level: Level;
  /** Each line is one fact from the record, with the problem it came from. */
  evidence: { problem: string; text: string; at?: number }[];
  /** The one next step for this idea, and the problem it opens. */
  next: { text: string; problem?: string };
}

const rank: Level[] = ["none", "trying", "helped", "alone", "remembered"];

/** `offer` says which problems may be suggested: follow-ups wait for the Mistake Laboratory's own schedule. */
export function conceptStates(
  data: ProblemsData,
  isSolved: (id: string) => boolean,
  title: (id: string) => string | undefined,
  offer: (id: string) => boolean = () => true,
): ConceptState[] {
  return CONCEPTS.map((concept) => {
    let level: Level = "none";
    const evidence: ConceptState["evidence"] = [];
    const raise = (l: Level) => {
      if (rank.indexOf(l) > rank.indexOf(level)) level = l;
    };
    for (const id of concept.problems) {
      const name = title(id) ?? id;
      const solved = isSolved(id);
      const mistake = data.mistakes?.[id];
      if (mistake) {
        evidence.push({ problem: id, text: `${name}: got it wrong first. ${mistake.cause ? `Cause the check proved: ${mistake.cause}` : `What the check saw: ${mistake.what}`}`, at: mistake.at });
        if (!solved) raise("trying");
        const alone = mistake.reviews.filter((r) => r.alone);
        if (alone.length) {
          evidence.push({ problem: id, text: `${name}: the follow-up solved on your own ${alone.length === 1 ? "once" : `${alone.length} times`}, after the repair.`, at: alone[alone.length - 1].at });
          raise("remembered");
        }
      }
      if (solved) {
        const helped = data.helped?.[id] && !data.alone?.[id];
        evidence.push({ problem: id, text: `${name}: solved ${helped ? "with a hint or the solution" : "on your own"}${data.tries?.[id] ? `, in ${data.tries[id]} ${data.tries[id] === 1 ? "submission" : "submissions"}` : ""}.` });
        raise(helped ? "helped" : "alone");
      } else if (data.tries?.[id] && !mistake) {
        evidence.push({ problem: id, text: `${name}: tried ${data.tries[id]} ${data.tries[id] === 1 ? "time" : "times"}, not solved yet.` });
        raise("trying");
      }
    }
    const open = concept.problems.find((id) => !isSolved(id) && offer(id));
    const trying = concept.problems.find((id) => data.mistakes?.[id] && !isSolved(id)) ?? concept.problems.find((id) => data.tries?.[id] && !isSolved(id));
    const next: ConceptState["next"] =
      level === "none"
        ? { text: "Try the first problem on this idea.", problem: concept.problems.find(offer) }
        : level === "trying"
          ? { text: "Watch the replay of your failing case, then try again. Hints open one at a time.", problem: trying }
          : level === "helped"
            ? open
              ? { text: "Show it without help: a new problem on the same idea.", problem: open }
              : { text: "Solve it again later without opening a hint." }
            : open
              ? { text: "Take the idea somewhere new.", problem: open }
              : { text: "Every problem you can open on this idea is solved. Try to break your solution:", problem: concept.problems.find((id) => isSolved(id) && offer(id)) };
    return { concept, level, evidence, next };
  }).filter((s) => s.level !== "none" || s.next.problem);
}

/** The ideas each investigation is evidence for. */
export const INVESTIGATION_IDEAS: Record<string, string[]> = {
  "escape-earth": ["binary-search"],
  "stop-the-car": ["reaction", "v-squared"],
  "car-and-truck": ["squares"],
};

/** The part of a discovery the map reads; see src/learn/discoveries.ts. */
interface Found {
  id: string;
  title: string;
  finished?: number;
  updated: number;
  prediction?: { right: boolean };
  mistake?: { fixed?: string };
  hints: number;
  solution: boolean;
  transfer?: { right: boolean; alone: boolean; at: number };
  reviews: { at: number; alone: boolean }[];
}

/** Adds what the learner's investigations showed to each idea, with the same plain rules: one fact per line, the strongest level wins. */
export function withDiscoveries(states: ConceptState[], found: Found[]): ConceptState[] {
  return states.map((s) => {
    const mine = found.filter((d) => INVESTIGATION_IDEAS[d.id]?.includes(s.concept.id));
    if (!mine.length) return s;
    let level = s.level;
    const raise = (l: Level) => {
      if (rank.indexOf(l) > rank.indexOf(level)) level = l;
    };
    const evidence = [...s.evidence];
    for (const d of mine) {
      const helped = d.hints > 0 || d.solution;
      if (!d.finished) {
        evidence.push({ problem: d.id, text: `${d.title}: started, not finished yet.`, at: d.updated });
        raise("trying");
        continue;
      }
      const parts = [
        d.prediction ? (d.prediction.right ? "your prediction held" : "your experiment overturned your prediction") : "",
        d.mistake ? (d.mistake.fixed ? "you repaired your code" : "your code is not repaired yet") : "",
        d.transfer ? (d.transfer.right ? (d.transfer.alone ? "you solved the new situation on your own" : "you solved the new situation with help") : "the new situation is not solved yet") : "",
      ].filter(Boolean);
      evidence.push({ problem: d.id, text: `${d.title}: finished${helped ? " with hints" : ""}${parts.length ? `; ${parts.join("; ")}` : ""}.`, at: d.finished });
      if (d.mistake && !d.mistake.fixed) raise("trying");
      else if (d.transfer?.right && d.transfer.alone && !helped) raise("alone");
      else raise("helped");
      if (d.reviews.some((r) => r.alone)) raise("remembered");
    }
    return { ...s, level, evidence };
  });
}
