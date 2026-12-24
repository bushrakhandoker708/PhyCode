import Link from "next/link";
import React from "react";
import { JOURNEY_PROBLEMS, JOURNEY_STAGES, journeyMinutesLeft, journeyStage } from "@/problems/journey";

/** Where the learner is in the /try journey, what is done, what is next and how much is left. Shown only on the journey. */
const JourneyBar: React.FC<{ problemId: string; solved: (id: string) => boolean; failed: boolean }> = ({ problemId, solved, failed }) => {
  const now = journeyStage(problemId, solved, failed);
  const at = JOURNEY_STAGES.findIndex((s) => s.id === now);
  const done = JOURNEY_PROBLEMS.filter((q) => solved(q.id)).length;
  const left = journeyMinutesLeft(solved);
  return (
    <nav aria-label="Your progress in the challenge" className="border-b border-line px-4 py-2" data-testid="journey-bar">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm sm:text-base">
        {JOURNEY_STAGES.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1" aria-current={i === at ? "step" : undefined} data-testid={`journey-${s.id}`} data-state={i < at ? "done" : i === at ? "now" : "later"}>
            <span className={`rounded px-2 py-0.5 ${i === at ? "bg-action font-semibold text-onAction" : i < at ? "text-link" : "text-muted"}`}>
              {i < at ? "✓ " : ""}
              {s.name}
            </span>
            {i < JOURNEY_STAGES.length - 1 && <span aria-hidden="true" className="text-muted">→</span>}
          </li>
        ))}
        <li className="ml-auto text-muted" data-testid="journey-left">
          {done} of 3 solved{left ? ` · about ${left} min left` : ""} · <Link href="/try" className="underline">Challenge page</Link>
        </li>
      </ol>
      <p className="mt-1 text-sm">
        <span className="sr-only">Now: </span>
        {JOURNEY_STAGES[at].what}
      </p>
    </nav>
  );
};
export default JourneyBar;
