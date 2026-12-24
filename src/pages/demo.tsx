import Head from "next/head";
import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Navbar from "@/components/Navbar/Navbar";
import { DEMO_PROBLEM, DEMO_QUERY, DEMO_STEPS } from "@/problems/demo";

/**
 * A short front door for anyone, judges included: three of PhyCode's real features, one click each.
 * Nothing here is scripted or set up for a demonstration: each link opens the same page every learner uses.
 */
const WAYS = [
  {
    id: "collision",
    title: "Prevent a collision",
    shows: "Visual debugging",
    what: "Run a braking answer that forgets the driver's reaction time. Watch the car hit the barrier, step through the code, repair it, then try to break your repair.",
    href: `/solve/${DEMO_PROBLEM}?${DEMO_QUERY}`,
    go: "Start the 90-second tour",
    note: "Starts from one labelled example answer. Nothing from the tour is saved.",
  },
  {
    id: "escape",
    title: "Escape Earth",
    shows: "Binary search",
    what: "1,024 possible launch speeds and 10 test launches: find the slowest one that escapes Earth, then turn your strategy into Python.",
    href: "/investigate/escape-earth",
    go: "Open Escape Earth",
    note: "Escape is decided by orbital energy in a simple two-body model, with no air.",
  },
  {
    id: "phi",
    title: "Challenge Phi",
    shows: "AI misconception detection",
    what: "Two explanations of the same wrong code get different help. Then write your own reason and see which misconception Phi's small trained model finds in it.",
    href: "/mission/escape-from-earth?demo=1",
    go: "Challenge Phi",
    note: "The two explanations are examples written by the PhyCode team, not real students. Phi can be wrong.",
  },
] as const;

export default function DemoPage() {
  return (
    <div className="learn min-h-screen text-ink">
      <Head>
        <title>Can you break the laws of physics with one line of Python? | PhyCode</title>
      </Head>
      <div className="around">
        <Navbar />
      </div>
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-10">
        <p className="text-sm font-semibold uppercase tracking-wider text-link">No account · no tutorial</p>
        <h1 className="mt-2 font-heading text-5xl leading-tight sm:text-6xl">Can you break the laws of physics with one line of Python?</h1>
        <p className="mt-4 text-xl">Write code. Watch the consequences. Discover what went wrong.</p>

        <ul className="mt-8 grid gap-4 md:grid-cols-3" data-testid="demo-ways">
          {WAYS.map((w, i) => (
            <li key={w.id} className="flex flex-col rounded-lg border border-line bg-surface/85 p-5" data-testid={`demo-way-${w.id}`}>
              <p className="text-sm font-semibold uppercase tracking-wider text-link">{w.shows}</p>
              <h2 className="mt-1 font-heading text-3xl">{w.title}</h2>
              <p className="mt-2 flex-1 text-lg">{w.what}</p>
              <Link href={w.href} className={`${i === 0 ? primaryAction : secondaryAction} mt-4`} data-testid={i === 0 ? "demo-start" : `demo-go-${w.id}`}>
                {w.go} →
              </Link>
              <p className="mt-3 text-sm text-muted">{w.note}</p>
            </li>
          ))}
        </ul>

        <details className="mt-10 max-w-3xl">
          <summary className="min-h-[44px] cursor-pointer py-2.5 font-medium">What happens in the 90-second tour</summary>
          <ol className="mt-2 grid gap-3 sm:grid-cols-2" data-testid="demo-plan">
            {DEMO_STEPS.map((s, i) => (
              <li key={s.id} className="rounded-lg border border-line p-4 text-lg">
                <span className="font-semibold text-link">{i + 1}.</span> {s.label} <span className="text-base text-muted">· about {s.seconds} s</span>
              </li>
            ))}
          </ol>
        </details>

        <p className="mt-8 max-w-3xl text-base text-muted">
          These are the same pages every learner uses. Your code runs in your browser, the replays and line traces come from your own run, and the checks are rules written for each problem.{" "}
          <Link href="/try" className="underline">
            Or take the full 8-minute challenge
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
