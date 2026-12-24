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
    <LearnFrame title="Missions" lead="Physics that needs an algorithm, mistakes to find in scientific code, and problems to solve.">
      <section aria-labelledby="missions" className="mb-14">
        <h2 id="missions" className="text-4xl">Missions</h2>
        <p className="mt-2 max-w-3xl text-lg text-muted">Each mission starts with a real phenomenon, explains its physics, and ends with an algorithm that you write and then use alone on a new problem.</p>
        <Link href="/mission/escape-from-earth" className="mt-6 grid gap-6 rounded-lg bg-surface/85 p-6 hover:text-link sm:grid-cols-[auto_1fr] sm:p-8" data-testid="mission-card">
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <circle cx="40" cy="80" r="30" fill="#5E8FA8" />
            <path d="M52 52 Q 80 20 116 10" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <path d="M52 52 Q 70 36 74 60 Q 76 74 66 78" fill="none" stroke="#F4A684" strokeWidth="3" strokeDasharray="4 4" />
          </svg>
          <span>
            <span className="block text-sm font-semibold uppercase tracking-wide text-link">Gravitation · binary search · medium</span>
            <span className="mt-1 block text-3xl font-semibold">Escape from Earth</span>
            <span className="mt-2 block max-w-3xl text-lg text-ink">Launch rockets, learn why escape speed ignores the rocket&apos;s mass, discover binary search, write it, watch it close the gap while the rockets fly, then solve a planet with air alone.</span>
          </span>
        </Link>
        <Link href="/mission/last-signal" className="mt-4 grid gap-6 rounded-lg bg-surface/85 p-6 hover:text-link sm:grid-cols-[auto_1fr] sm:p-8" data-testid="mission-card-rover">
          <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
            <rect x="10" y="10" width="100" height="100" rx="6" fill="#3a3320" />
            <circle cx="45" cy="45" r="10" fill="#141810" />
            <circle cx="78" cy="70" r="8" fill="#141810" />
            <path d="M24 96 L24 70 L60 70 L60 30 L96 30" fill="none" stroke="#f2c84b" strokeWidth="5" strokeLinejoin="round" />
            <circle cx="24" cy="96" r="7" fill="#5E8FA8" />
            <rect x="89" y="23" width="14" height="14" fill="#c9573a" />
          </svg>
          <span>
            <span className="block text-sm font-semibold uppercase tracking-wide text-link">Energy · graph search · hard</span>
            <span className="mt-1 block text-3xl font-semibold">The Last Signal</span>
            <span className="mt-2 block max-w-3xl text-lg text-ink">Guide a lunar rover to its base on the least battery. Watch depth-first, breadth-first, greedy, Dijkstra and A* search the same terrain, then program your own search and see it explore.</span>
          </span>
        </Link>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link href="/arena" className="rounded-lg bg-surface/85 p-6 hover:text-link" data-testid="mission-card-arena">
            <span className="block text-sm font-semibold uppercase tracking-wide text-link">Challenge a friend</span>
            <span className="mt-1 block text-2xl font-semibold">Arena</span>
            <span className="mt-2 block text-lg text-ink">The same conditions for both of you. Send a link with your solution and replay both runs together.</span>
          </Link>
          <Link href="/demo" className="rounded-lg bg-surface/85 p-6 hover:text-link" data-testid="mission-card-demo">
            <span className="block text-sm font-semibold uppercase tracking-wide text-link">New here · 90 seconds</span>
            <span className="mt-1 block text-2xl font-semibold">The quick tour</span>
            <span className="mt-2 block text-lg text-ink">Run a wrong answer, watch the car, step through the code, repair it and try to break your repair.</span>
          </Link>
        </div>
      </section>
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
        {!user && <p className="mt-6 text-muted">This older list runs code on a server, so it needs an account. Everything else on PhyCode works without one: <Link href="/problems" className="underline">the problems with 3D replays</Link> and the missions run in your browser and keep your progress there.</p>}
      </div>
    </LearnFrame>
  );
}
