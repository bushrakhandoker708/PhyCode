import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";

/**
 * What a student did in a mission. It stays in this browser under the student's own id or "guest",
 * like the rest of the learning data, so two students on one computer never see each other's work.
 */
export interface Attempt {
  at: string;
  correct: boolean;
  efficient: boolean;
  calls: number;
  findings: string[];
  /** Help shown before this attempt: 0 none, 1 a question, 2 a hint, 3 the worked solution. */
  help: number;
}
export interface MissionData {
  stage: number;
  done: number[];
  prediction?: { choice: string; why: string };
  launches: { v: number; degrees: number; outcome: string }[];
  massAnswer?: string;
  probes: { v: number; ok: boolean }[];
  phiAnswer?: string;
  code?: string;
  attempts: Attempt[];
  help: number;
  sawSolution?: boolean;
  transferCode?: string;
  transfer: Attempt[];
  monotonic?: string;
  explanations: { at: string; text: string; action?: string; mode?: string; chosenBy?: string; unsure?: boolean }[];
}
const EMPTY: MissionData = { stage: 1, done: [], launches: [], probes: [], attempts: [], help: 0, transfer: [], explanations: [] };
const key = (mission: string, owner: string) => `phycode-mission-v1:${mission}:${owner}`;

export function useMission(mission: string) {
  const { user, loading } = useAuth();
  const owner = user?.uid ?? "guest";
  const [data, setData] = useState<MissionData>(EMPTY);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (loading) return;
    try {
      setData({ ...EMPTY, ...JSON.parse(localStorage.getItem(key(mission, owner)) ?? "null") });
    } catch {
      setData(EMPTY);
    }
    setReady(true);
  }, [mission, owner, loading]);
  const change = useCallback(
    (part: Partial<MissionData> | ((now: MissionData) => Partial<MissionData>)) =>
      setData((now) => {
        const next = { ...now, ...(typeof part === "function" ? part(now) : part) };
        try {
          localStorage.setItem(key(mission, owner), JSON.stringify(next));
        } catch {} // Blocked storage: the mission still works until the page closes.
        return next;
      }),
    [mission, owner],
  );
  const reset = useCallback(() => {
    try {
      localStorage.removeItem(key(mission, owner));
    } catch {}
    setData(EMPTY);
  }, [mission, owner]);
  return { data, change, reset, ready };
}
