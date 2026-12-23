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

/** True when a guest did something worth keeping in this mission. */
const started = (d: MissionData | null) => Boolean(d && (d.done.length || d.launches.length || d.attempts.length || d.transfer.length || d.code));
const load = (mission: string, owner: string): MissionData | null => {
  try {
    const text = localStorage.getItem(key(mission, owner));
    return text ? { ...EMPTY, ...JSON.parse(text) } : null;
  } catch {
    return null;
  }
};
const save = (mission: string, owner: string, data: MissionData) => {
  try {
    localStorage.setItem(key(mission, owner), JSON.stringify(data));
  } catch {} // Blocked storage: the mission still works until the page closes.
};

/**
 * One student's mission progress. On signing in, a guest's progress moves to the account when the account has none here.
 * When both have progress, nothing is overwritten: the student chooses which to keep (see `guest` and `chooseGuest`).
 * Signing out or switching account loads that person's own progress; nothing of the previous person stays on screen.
 */
export function useMission(mission: string, demo?: Partial<MissionData>) {
  const { user, loading } = useAuth();
  // The guided demo keeps its example progress apart, so it never touches the student's own.
  const owner = demo ? "demo" : user?.uid ?? "guest";
  const [data, setData] = useState<MissionData>(EMPTY);
  const [ready, setReady] = useState(false);
  const [guest, setGuest] = useState<MissionData | null>(null);
  useEffect(() => {
    if (loading) return;
    setReady(false);
    let mine = load(mission, owner) ?? (demo ? { ...EMPTY, ...demo } : null);
    const before = owner === "guest" || owner === "demo" ? null : load(mission, "guest");
    setGuest(null);
    if (before && started(before)) {
      if (!started(mine)) {
        // Nothing here for the account yet: the guest's work becomes the account's.
        mine = before;
        save(mission, owner, before);
        try {
          localStorage.removeItem(key(mission, "guest"));
        } catch {}
      } else setGuest(before);
    }
    setData(mine ?? EMPTY);
    setReady(true);
    // The demo's example progress is fixed for the page's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mission, owner, loading]);
  const change = useCallback(
    (part: Partial<MissionData> | ((now: MissionData) => Partial<MissionData>)) =>
      setData((now) => {
        const next = { ...now, ...(typeof part === "function" ? part(now) : part) };
        save(mission, owner, next);
        return next;
      }),
    [mission, owner],
  );
  const reset = useCallback(() => {
    try {
      localStorage.removeItem(key(mission, owner));
    } catch {}
    setData(demo ? { ...EMPTY, ...demo } : EMPTY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mission, owner]);
  /** The student's choice when both the guest and the account had progress. The other copy is removed. */
  const chooseGuest = useCallback(
    (take: boolean) => {
      if (!guest) return;
      if (take) {
        save(mission, owner, guest);
        setData(guest);
      }
      try {
        localStorage.removeItem(key(mission, "guest"));
      } catch {}
      setGuest(null);
    },
    [guest, mission, owner],
  );
  return { data, change, reset, ready, owner, guest, chooseGuest };
}
