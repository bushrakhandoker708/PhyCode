import { useEffect, useState } from "react";

export interface LabBook {
  missions: { name: string; task: string; href: string; done: boolean }[];
  runs: number;
  /** Anything at all saved by the lab in this browser. */
  started: boolean;
}

/** What the Gravity Lab saved in this browser (lab/saved.js). It is not part of the account. Null until it is read. */
export function useLabBook(): LabBook | null {
  const [book, setBook] = useState<LabBook | null>(null);
  useEffect(() => {
    let session: Record<string, unknown> = {};
    try {
      session = JSON.parse(localStorage.getItem("phycode-orbit-lab-v1") ?? "{}")?.session ?? {};
    } catch {} // Blocked or damaged storage reads as an empty lab book. The lab does the same.
    const runs = Number(session.runs) || 0;
    const missions = [
      { name: "Orbit lab", task: "Find the law that only works at one distance", href: "/gravity.html", done: !!(session.orbitPassed && session.transferCorrect) },
      { name: "Escape speed", task: "Find the speed that never comes back", href: "/gravity.html#escape", done: !!session.escapeSolved },
      { name: "AI audit", task: "Catch the answer that looks right", href: "/gravity.html#blind", done: !!session.auditSolved },
    ];
    setBook({ missions, runs, started: runs > 0 || missions.some(({ done }) => done) || !!session.escapeAttempts || !!session.auditAttempts });
  }, []);
  return book;
}
