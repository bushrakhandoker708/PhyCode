import { useCallback, useEffect, useMemo, useState } from "react";
import { equationById, valueOf } from "../learn/equations.ts";
import type { Env } from "../learn/expr.ts";
import { dayOf } from "../learn/schedule.ts";

/**
 * What a student did in one laboratory world, as plain data. The page draws it, and Phi can read it with `readLab`.
 * It stays in this browser, under the student's id or "guest", like the rest of the learning record.
 */
export type Mode = "play" | "lab" | "code";
export interface Try {
  values: Env;
  /** What the student expected before the run, in the unit of the result. */
  guess: number | null;
  guess2?: number | null;
  /** What the student expected in play: below the goal (-1), on it (0) or above it (1). Null when they only wanted to see. */
  bet?: number | null;
  /** From the equation. */
  result: number;
  goal: number | null;
  hit: boolean | null;
  mode: Mode;
  day: string;
}
export interface LabRecord {
  v: 1;
  id: string;
  mode: Mode;
  goal: number | null;
  tries: Try[];
  /** Goals that were reached. */
  won: number[];
  code: string | null;
  /** The student found the rule in their own tries. */
  rule?: boolean;
  /** When the last try was made, in milliseconds. Older records have none. */
  last?: number;
}
const keyOf = (owner: string, id: string) => `phycode-lab-v1:${owner}:${id}`;
const empty = (id: string): LabRecord => ({ v: 1, id, mode: "play", goal: null, tries: [], won: [], code: null });

export function readLab(owner: string, id: string): LabRecord {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(owner, id)) ?? "null");
    if (saved?.v !== 1 || !Array.isArray(saved.tries) || !Array.isArray(saved.won)) return empty(id);
    return { ...empty(id), ...saved };
  } catch {
    return empty(id);
  }
}

/** The variables that changed between two tries, for a fair comparison and for Phi. */
export const changedBetween = (a: Try, b: Try) => Object.keys(b.values).filter((key) => a.values[key] !== b.values[key]);

export function useLab(owner: string, id: string) {
  const [record, setRecord] = useState<LabRecord>(() => empty(id));
  useEffect(() => setRecord(readLab(owner, id)), [owner, id]);
  const change = useCallback(
    (edit: (now: LabRecord) => LabRecord) =>
      setRecord((now) => {
        const next = edit(now);
        try {
          localStorage.setItem(keyOf(owner, id), JSON.stringify(next));
        } catch {} // Blocked storage: the world still works, and nothing is kept.
        return next;
      }),
    [owner, id],
  );
  return useMemo(
    () => ({
      record,
      patch: (part: Partial<LabRecord>) => change((now) => ({ ...now, ...part })),
      add: (values: Env, guess: number | null, goal: number | null, within: number, mode: Mode, bet: number | null = null, fair = true) =>
        change((now) => {
          const result = valueOf(equationById(id)!, values);
          const hit = goal === null ? null : fair && Math.abs(result - goal) <= within + 1e-9;
          return { ...now, last: Date.now(), tries: [...now.tries, { values, guess, ...(mode === "play" ? { bet } : {}), result, goal, hit, mode, day: dayOf(new Date()) }].slice(-40), won: hit && !now.won.includes(goal!) ? [...now.won, goal!] : now.won };
        }),
    }),
    [record, change, id],
  );
}
