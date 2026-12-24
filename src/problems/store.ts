import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import type { CodeMistake } from "./mistakes";

/**
 * What a learner has done on the problems: solved ids, the last draft of each, and the problem they opened last.
 * Kept in this browser for each account or for the guest, like the mission. No points, ranks or streaks.
 */
export interface ProblemsData {
  solved: string[];
  code: Record<string, string>;
  last?: string;
  /** Submissions made, per problem, and the submission that first solved it. */
  tries?: Record<string, number>;
  solvedOn?: Record<string, number>;
  /** Problems where a hint or the solution was opened, and problems first solved with neither. */
  helped?: Record<string, boolean>;
  alone?: Record<string, boolean>;
  /** The Mistake Laboratory: problems got wrong first, what the check saw, and their later follow-ups. */
  mistakes?: Record<string, CodeMistake>;
}
const EMPTY: ProblemsData = { solved: [], code: {}, tries: {}, solvedOn: {} };
const key = (owner: string) => `phycode-problems-v1:${owner}`;

/** This learner's records as they are now, for code outside a page, such as Phi. */
export const readProblems = (owner: string) => read(owner);

function read(owner: string): ProblemsData {
  try {
    const raw = JSON.parse(localStorage.getItem(key(owner)) ?? "null");
    if (raw && Array.isArray(raw.solved) && raw.code && typeof raw.code === "object") return { ...EMPTY, ...raw };
  } catch {}
  return EMPTY;
}

/** Steps of the escape mission count as solved problems when the mission says so. */
function missionSolved(owner: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(`phycode-mission-v1:escape-from-earth:${owner}`) ?? "null");
    const out: string[] = [];
    if (raw?.attempts?.some((a: { correct?: boolean }) => a.correct)) out.push("escape-from-earth");
    if (raw?.transfer?.some((a: { correct?: boolean }) => a.correct)) out.push("planet-with-air");
    return out;
  } catch {
    return [];
  }
}

export function useProblems() {
  const { user, loading } = useAuth();
  const owner = user?.uid ?? "guest";
  const [data, setData] = useState<ProblemsData>(EMPTY);
  const [mission, setMission] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (loading) return;
    setData(read(owner));
    setMission(missionSolved(owner));
    setReady(true);
  }, [owner, loading]);
  const change = useCallback(
    (update: (d: ProblemsData) => ProblemsData) =>
      setData((d) => {
        const next = update(d);
        try {
          localStorage.setItem(key(owner), JSON.stringify(next));
        } catch {}
        return next;
      }),
    [owner],
  );
  const solved = (id: string) => data.solved.includes(id) || mission.includes(id);
  return { data, change, ready, solved };
}
