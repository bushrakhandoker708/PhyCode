import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL } from "@/components/Learn/LearnFrame";
import { MissionFeedbackForm } from "@/components/Pilot/Feedback";
import { useProblems } from "@/problems/store";

/**
 * The short path for testers: two real problems and a few questions, about eight minutes in all.
 * A step shows as done only when this browser's own record says the problem was solved.
 */
const STEPS = [
  {
    id: "kinetic-energy",
    title: "Energy of a moving car",
    minutes: 2,
    what: "Write one line of Python for the energy of a moving car. If you are unsure, submit anyway: a wrong answer can be watched in 3D.",
  },
  {
    id: "latest-brake",
    title: "Emergency braking",
    minutes: 4,
    what: "Find the last moment a driver can decide to brake and still stop before the barrier. If a test fails, press “Watch why your solution failed”, then fix your code. Come back to this page when it is solved.",
  },
];

export default function TryPage() {
  const { ready, solved } = useProblems();
  const done = STEPS.map((s) => ready && solved(s.id));
  const nextStep = STEPS.findIndex((_, i) => !done[i]);
  return (
    <LearnFrame
      title="Try PhyCode in about 8 minutes"
      lead="Two short coding problems and three questions. No account needed, and your code runs in your own browser. The minutes are estimates."
      compact
    >
      <ol className="max-w-3xl space-y-5" data-testid="try-steps">
        {STEPS.map((s, i) => (
          <li key={s.id} className={`${PANEL} flex flex-wrap items-start gap-4`} data-testid={`try-step-${i + 1}`}>
            <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-lg font-semibold ${done[i] ? "border-action bg-action text-onAction" : "border-line"}`}>
              {done[i] ? "✓" : i + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="text-2xl">
                {s.title} <span className="text-base text-muted">· about {s.minutes} minutes</span>
              </h2>
              <p className="text-lg">{s.what}</p>
              {done[i] ? (
                <p className="text-link">Solved in this browser.</p>
              ) : (
                <Link href={`/solve/${s.id}`} className={i === nextStep ? primaryAction : secondaryAction} data-testid={`try-open-${i + 1}`}>
                  Open {s.title}
                </Link>
              )}
            </div>
          </li>
        ))}
        <li className={`${PANEL} space-y-3`} data-testid="try-step-3">
          <h2 className="text-2xl">
            Tell us what happened <span className="text-base text-muted">· about 2 minutes</span>
          </h2>
          <p className="text-lg">Every question can be skipped. Please do not write your name or email. You can stop at any time.</p>
          <MissionFeedbackForm mission="quick-path" />
        </li>
      </ol>
    </LearnFrame>
  );
}
