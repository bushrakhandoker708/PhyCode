import Link from "next/link";
import React from "react";
import { PANEL } from "@/components/Learn/LearnFrame";
import { useProblems } from "@/problems/store";
import { whenSaid } from "@/problems/mistakes";

/**
 * The braking mistake as a continuing story, built only from this learner's own record:
 * what happened, then the same idea on a wet road, then for 1,000 cars. Nothing appears without a braking mistake on record.
 */
const STEPS = [
  { id: "wet-road", when: "Next", title: "Can your algorithm survive a wet road?", what: "The brakes give less grip. Your repaired function is the place to start.", skill: "A condition changes" },
  { id: "thousand-cars", when: "After that", title: "One car was easy. What about 1,000?", what: "Find the first car in a line that cannot stop in time.", skill: "Many inputs" },
];

const ReturnJourney: React.FC = () => {
  const { data, ready, solved } = useProblems();
  const m = ready ? data.mistakes?.["latest-brake"] : undefined;
  if (!m) return null;
  const now = Date.now();
  return (
    <section aria-labelledby="return-journey" className={`${PANEL} space-y-5`} data-testid="return-journey">
      <h2 id="return-journey" className="text-3xl">Your braking story</h2>
      <ol className="space-y-4">
        <li className="border-l-2 border-line pl-4" data-testid="return-then">
          <p className="text-sm font-semibold uppercase tracking-wider text-link">{whenSaid(m.at, now)}</p>
          <p className="text-lg">{m.what}</p>
          <p className="text-lg">
            {m.repairedAt
              ? `You repaired the braking function on attempt ${m.tries ?? "?"}${m.helped ? ", after opening a hint or the solution" : ", without hints"}.`
              : "It is not repaired yet. "}
            {!m.repairedAt && <Link href="/solve/latest-brake" className="font-semibold text-link underline">Repair it first</Link>}
          </p>
        </li>
        {STEPS.map((s) => {
          const done = solved(s.id);
          return (
            <li key={s.id} className={`border-l-2 pl-4 ${done ? "border-action" : "border-line"}`} data-testid={`return-${s.id}`} data-state={done ? "done" : "open"}>
              <p className="text-sm font-semibold uppercase tracking-wider text-link">
                {s.when} · {s.skill}
              </p>
              <p className="text-xl font-semibold">{s.title}</p>
              <p className="text-lg">{s.what}</p>
              {done ? (
                <p className="text-link">Solved.</p>
              ) : (
                <Link href={`/solve/${s.id}?fresh=1`} className="font-semibold text-link underline" data-testid={`return-open-${s.id}`}>
                  {m.repairedAt ? "Start it" : "Start it anyway"}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-base text-muted">Built from what this browser recorded about your own braking answer. Solving these also counts as a review of that mistake.</p>
    </section>
  );
};
export default ReturnJourney;
