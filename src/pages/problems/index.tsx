import Link from "next/link";
import React, { useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame from "@/components/Learn/LearnFrame";
import { LISTED as PROBLEMS, problem, type Difficulty } from "@/problems/catalog";
import { useProblems } from "@/problems/store";

const LEVELS: (Difficulty | "All")[] = ["All", "Easy", "Medium", "Hard"];
const href = (id: string) => problem(id)?.mission?.href ?? `/solve/${id}`;

/** The list of physics problems: the reason to come back. Title, the real situation, level, the idea, and whether it is solved. */
export default function ProblemsPage() {
  const { data, ready, solved } = useProblems();
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("All");
  const shown = PROBLEMS.filter((p) => level === "All" || p.difficulty === level);
  const next = PROBLEMS.find((p) => !solved(p.id));
  const last = data.last ? problem(data.last) : undefined;
  const count = PROBLEMS.filter((p) => solved(p.id)).length;
  return (
    <LearnFrame title="Problems" lead="Each problem is one function, taken from a real situation. Run it on the examples, submit it to the hidden tests, and see where it fails.">
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3" data-testid="problems-continue">
        {ready && last && !solved(last.id) ? (
          <Link href={href(last.id)} className={primaryAction}>
            Continue: {last.title}
          </Link>
        ) : (
          next && (
            <Link href={href(next.id)} className={primaryAction}>
              {count ? "Next problem" : "Start here"}: {next.title}
            </Link>
          )
        )}
        {ready && <p className="text-muted">{count} of {PROBLEMS.length} solved in this browser.</p>}
      </div>
      <div role="group" aria-label="Show problems by level" className="mb-4 flex flex-wrap gap-2">
        {LEVELS.map((l) => (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)} className={`min-h-[40px] rounded-full border px-4 ${level === l ? "border-action text-link" : "border-line"}`}>
            {l}
          </button>
        ))}
      </div>
      <ol className="divide-y divide-line border-y border-line" data-testid="problem-list">
        {shown.map((p) => (
          <li key={p.id}>
            <Link href={href(p.id)} className="grid gap-1 py-4 hover:text-link sm:grid-cols-[2rem_1fr_auto] sm:items-baseline sm:gap-4">
              <span aria-label={ready && solved(p.id) ? "Solved" : "Not solved"} className="text-link">
                {ready && solved(p.id) ? "✓" : "○"}
              </span>
              <span>
                <span className="block text-xl font-semibold">{p.title}</span>
                <span className="block text-ink/85">{p.situation}</span>
              </span>
              <span className="text-sm text-muted sm:text-right">
                <span className={p.difficulty === "Easy" ? "text-link" : p.difficulty === "Hard" ? "text-ink" : ""}>{p.difficulty}</span> · {p.idea}
                {p.mission && <span className="block">In the mission</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-6 max-w-3xl text-sm text-muted">
        Every problem is checked by hidden tests written with a reference solution in Python, which is itself tested. Hints outside the mission are written by hand: Phi Diagnose was trained only on Escape from Earth.
      </p>
    </LearnFrame>
  );
}
