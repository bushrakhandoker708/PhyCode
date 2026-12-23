import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL } from "@/components/Learn/LearnFrame";
import { useAuth } from "@/components/Auth/AuthProvider";
import ProblemsTable from "@/components/ProblemsTable/ProblemsTable";
import { useLibrary } from "@/hooks/useLibrary";

export default function PracticePage() {
  const { user } = useAuth();
  const { library, student } = useLibrary(user?.uid);
  return (
    <LearnFrame title="Practice" lead="Find mistakes in scientific code, solve problems, or learn to program from the first loop.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className={`${PANEL} !border-action lg:p-8`}>
          <h2 className="text-4xl">Why is my code wrong?</h2>
          <p className="mt-3 max-w-prose text-lg">Paste a physics function. PhyCode runs it, finds the first input where the physics breaks, and shows how Python read your line.</p>
          <Link href="/practice/debug" className={`${primaryAction} mt-5`}>
            Check my code
          </Link>
        </section>
        <section className={`${PANEL} lg:p-8`}>
          <h2 className="text-4xl">Learn to program</h2>
          <p className="mt-3 max-w-prose text-lg">A roadmap through data structures and algorithms (DSA): ways to store information, and steps to work on it.</p>
          <Link href="/dsa" className={`${secondaryAction} mt-5`}>
            Open the coding roadmap
          </Link>
        </section>
      </div>
      <div className="mt-14 border-t border-line pt-12">
        <ProblemsTable library={library} solved={student?.solved ?? []} starred={student?.starred ?? []} />
        {!user && <p className="mt-6 text-muted">You can read every problem. Sign in to run your code and keep your results.</p>}
      </div>
    </LearnFrame>
  );
}
