import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import { SCHEDULE_DAYS } from "@/problems/mistakes";

/**
 * A personal discovery: what one learner predicted in an investigation, what their own experiment showed,
 * the coding mistake the check found and how it was repaired, whether help was used, and how the new situation went.
 * Everything is written by the investigation pages from the learner's own actions and the checker's results.
 * Nothing is filled in for them: a field the learner has not reached stays empty, and the Journal says so.
 * Kept in this browser only, per account or for the guest. No points, ranks or streaks.
 */
export interface Discovery {
  /** The investigation, such as "escape-earth", "stop-the-car" or "car-and-truck". */
  id: string;
  /** Its question, as the investigation shows it. */
  title: string;
  /** Where to carry on, such as "/investigate/stop-the-car". */
  href: string;
  started: number;
  updated: number;
  /** The learner's prediction in their own words or chosen option, and whether the experiment agreed. */
  prediction?: { said: string; right: boolean };
  /** What the simulation showed for the learner's own run, in one sentence with its numbers. */
  observed?: string;
  /** The idea behind it, in one sentence, such as "Energy grows with the square of speed." */
  principle?: string;
  /** The first wrong code, what the check saw, and the code that passed. */
  mistake?: { what: string; code?: string; fixed?: string };
  /** Hints opened in this investigation, and whether the full solution was shown. */
  hints: number;
  solution: boolean;
  /** The new situation at the end: whether it was right, and whether it was done without hints. */
  transfer?: { right: boolean; alone: boolean; at: number };
  /** Set when the learner reached the end. Unfinished ones are offered to resume. */
  finished?: number;
  /** The follow-up problem built on the same idea, and each later time it was solved. */
  next?: string;
  reviews: { at: number; alone: boolean }[];
}

const DAY = 24 * 60 * 60 * 1000;
/** The follow-up problem for each investigation when the page names none: a new situation on the same idea. */
export const FOLLOW_UP: Record<string, string> = { "escape-earth": "smallest-speeds", "stop-the-car": "wet-road", "car-and-truck": "sprint-energy" };
const key = (owner: string) => `phycode-discoveries-v1:${owner}`;
const EVENT = "phycode-discoveries";
const startOfDay = (t: number) => new Date(new Date(t).toDateString()).getTime();

export function readDiscoveries(owner: string): Record<string, Discovery> {
  try {
    const raw = JSON.parse(localStorage.getItem(key(owner)) ?? "null");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
  } catch {}
  return {};
}

function write(owner: string, all: Record<string, Discovery>) {
  try {
    localStorage.setItem(key(owner), JSON.stringify(all));
  } catch {}
  window.dispatchEvent(new CustomEvent(EVENT));
}

/** What changes in one save. Arrays and counters are handled by the helpers below. */
export type DiscoveryPart = Partial<Omit<Discovery, "id" | "started" | "updated" | "reviews" | "hints">> & {
  title: string;
  href: string;
  /** Hints opened since the last save, added to the count. */
  moreHints?: number;
};

/** Saves part of a discovery for this owner, keeping what was saved before. A prediction is kept from the first time only. */
export function saveDiscovery(owner: string, id: string, part: DiscoveryPart, now = Date.now()): Discovery {
  const all = readDiscoveries(owner);
  const old = all[id];
  const { moreHints = 0, ...rest } = part;
  const next: Discovery = {
    ...old,
    ...rest,
    reviews: old?.reviews ?? [],
    // The first prediction is what the learner really thought; trying again later does not rewrite it.
    prediction: old?.prediction ?? rest.prediction,
    // The first wrong code stays the first; the repair can arrive later.
    mistake: old?.mistake ? { ...old.mistake, fixed: rest.mistake?.fixed ?? old.mistake.fixed } : rest.mistake,
    solution: Boolean(old?.solution || rest.solution),
    hints: (old?.hints ?? 0) + moreHints,
    finished: old?.finished ?? rest.finished,
    next: rest.next ?? old?.next ?? FOLLOW_UP[id],
    id,
    started: old?.started ?? now,
    updated: now,
  };
  all[id] = next;
  write(owner, all);
  return next;
}

/** Whether the learner used help anywhere in the investigation. */
export const helped = (d: Discovery) => d.hints > 0 || d.solution || (d.transfer ? !d.transfer.alone : false);

/** When the follow-up is due: 1, 3, 7 and 14 days after the investigation ends, like the Mistake Laboratory. */
export function nextDue(d: Discovery): number | null {
  if (!d.finished || !d.next) return null;
  const alone = d.reviews.filter((r) => r.alone).length;
  if (alone >= SCHEDULE_DAYS.length) return null;
  const last = d.reviews[d.reviews.length - 1];
  if (last && !last.alone) return startOfDay(last.at) + DAY;
  return startOfDay(last?.at ?? d.finished) + SCHEDULE_DAYS[alone] * DAY;
}
export const isDue = (d: Discovery, now = Date.now()) => {
  const due = nextDue(d);
  return due !== null && due <= now;
};

/** Called when a problem is solved: a due follow-up of a discovery counts as one review. */
export function reviewed(owner: string, problem: string, alone: boolean, now = Date.now()) {
  const all = readDiscoveries(owner);
  let changed = false;
  for (const d of Object.values(all)) {
    if (d.next === problem && isDue(d, now)) {
      d.reviews = [...d.reviews, { at: now, alone }];
      changed = true;
    }
  }
  if (changed) write(owner, all);
}

/** Counts the Journal shows: each one is a thing the learner did, never a score. */
export function progressOf(list: Discovery[], now = Date.now()) {
  return {
    investigated: list.filter((d) => d.finished).length,
    repaired: list.filter((d) => d.finished && (d.prediction?.right === false || d.mistake?.fixed)).length,
    alone: list.filter((d) => d.transfer?.right && d.transfer.alone).length,
    unfinished: list.filter((d) => !d.finished).length,
    due: list.filter((d) => isDue(d, now)).length,
  };
}

/** This learner's discoveries, newest first, and a save for one investigation. */
export function useDiscoveries() {
  const { user, loading } = useAuth();
  const owner = user?.uid ?? "guest";
  const [all, setAll] = useState<Record<string, Discovery>>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (loading) return;
    const load = () => setAll(readDiscoveries(owner));
    load();
    setReady(true);
    window.addEventListener(EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [owner, loading]);
  const save = useCallback((id: string, part: DiscoveryPart) => saveDiscovery(owner, id, part), [owner]);
  const list = Object.values(all).sort((a, b) => b.updated - a.updated);
  return { list, get: (id: string) => all[id], save, ready, owner };
}
