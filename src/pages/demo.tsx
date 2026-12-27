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
    title: "The missing 14 metres",
    asks: "Why did my car crash when my calculation said it would stop?",
    what: "Run a braking answer that forgets the driver's 0.7 s reaction. Watch the car hit the barrier, step through the code, repair it, then watch the replay again.",
    href: `/solve/${DEMO_PROBLEM}?${DEMO_QUERY}`,
    go: "Run the broken code",
    note: "Starts from one labelled example answer. Nothing from the tour is saved.",
  },
  {
    id: "escape",
    title: "Escape Earth",
    asks: "Can you search 1,024 launch speeds in ten attempts?",
    what: "Find the slowest speed that escapes Earth with ten test launches, then turn your strategy into a binary search in Python and watch it fly.",
    href: "/investigate/escape-earth",
    go: "Open Escape Earth",
    note: "Escape is decided by orbital energy in a simple two-body model, with no air.",
  },
  {
    id: "break",
    title: "Break my algorithm",
    asks: "Can your program survive an experiment you never considered?",
    what: "Run code that passes every test. Ask Phi to break it: Phi tries new cases and shrinks the first failure to the smallest one. Repair it and try again.",
    href: `/solve/kinetic-energy?${DEMO_QUERY}`,
    go: "Run code that passes",
    note: "Starts from one labelled example answer. Phi's cases come from rules, not a language model.",
  },
] as const;

export default function DemoPage() {
  return (
    <div className="learn min-h-screen text-ink">
      <Head>
        <title>What happens when your code meets the laws of physics? | PhyCode</title>
      </Head>
      <div className="around">
        <Navbar />
      </div>
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-10">
        <p className="text-sm font-semibold uppercase tracking-wider text-link">No account · no tutorial</p>
        <h1 className="mt-2 font-heading text-5xl leading-tight sm:text-6xl">What happens when your code meets the laws of physics?</h1>
        <p className="mt-4 text-xl">Write an algorithm. Watch its consequences. Discover what went wrong.</p>

        <ul className="mt-8 grid gap-4 md:grid-cols-3" data-testid="demo-ways">
          {WAYS.map((w, i) => (
            <li key={w.id} className="flex flex-col rounded-lg border border-line bg-surface/85 p-5" data-testid={`demo-way-${w.id}`}>
              <h2 className="font-heading text-3xl">{w.title}</h2>
              <p className="mt-1 text-lg font-semibold text-link">{w.asks}</p>
              <p className="mt-2 flex-1 text-lg">{w.what}</p>
              <Link href={w.href} className={`${i === 0 ? primaryAction : secondaryAction} mt-4`} data-testid={i === 0 ? "demo-start" : `demo-go-${w.id}`}>
                {w.go} →
              </Link>
              <p className="mt-3 text-sm text-muted">{w.note}</p>
            </li>
          ))}
        </ul>

        <details className="mt-10 max-w-3xl">
          <summary className="min-h-[44px] cursor-pointer py-2.5 font-medium">What happens in the missing 14 metres</summary>
          <ol className="mt-2 grid gap-3 sm:grid-cols-2" data-testid="demo-plan">
            {DEMO_STEPS.map((s, i) => (
              <li key={s.id} className="rounded-lg border border-line p-4 text-lg">
                <span className="font-semibold text-link">{i + 1}.</span> {s.label} <span className="text-base text-muted">· about {s.seconds} s</span>
              </li>
            ))}
          </ol>
        </details>

        <p className="mt-8 max-w-3xl text-lg">
          And the AI part:{" "}
          <Link href="/mission/escape-from-earth?demo=1" className="font-semibold text-link underline" data-testid="demo-go-phi">
            two explanations of the same wrong code get different help from Phi
          </Link>
          . This is Phi Diagnose, a small text classifier we trained, running in your browser. The explanations are examples written by the PhyCode team, not real students, and Phi can be wrong.
        </p>

        <p className="mt-4 max-w-3xl text-lg">
          <Link href="/phi-investigates" className="font-semibold text-link underline" data-testid="demo-investigates">
            Watch Phi investigate a wrong program
          </Link>
          : a search that chooses the test case which best separates the possible mistakes, then asks you instead of guessing.
        </p>

        <p className="mt-4 max-w-3xl text-lg">
          <Link href="/research" className="font-semibold text-link underline" data-testid="demo-research">
            How Phi investigates mistakes, the approaches we compared and what it still gets wrong
          </Link>
          .
        </p>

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
