import Head from "next/head";
import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import RoverCompare from "@/components/Home/RoverCompare";
import Navbar from "@/components/Navbar/Navbar";
import { DEMO_PROBLEM, DEMO_QUERY, DEMO_STEPS } from "@/problems/demo";

/**
 * A short front door for anyone, judges included: three of PhyCode's real features, one click each.
 * Nothing here is scripted or set up for a demonstration: each link opens the same page every learner uses.
 */
const WAYS = [
  {
    id: "escape",
    icon: "🚀",
    title: "Escape Earth",
    what: "Find the minimum escape speed using binary search. Ten test launches, then your strategy in Python.",
    href: "/investigate/escape-earth",
    go: "Launch",
    note: "Escape is decided by orbital energy in a simple two-body model, with no air.",
  },
  {
    id: "investigate",
    icon: "🧠",
    title: "Break my algorithm",
    what: "Give Phi a faulty solution and watch it investigate: it picks the test that tells the most, then asks you.",
    href: "/phi-investigates",
    go: "Investigate",
    note: "A search run by the physics engine, not a language model. Starts with a wrong energy formula.",
  },
  {
    id: "rover",
    icon: "🌙",
    title: "Rescue the rover",
    what: "Discover why travelling further can save energy: two searches drive the same Moon map at once.",
    href: "#rescue",
    go: "Rescue",
    note: "Both routes are the ones the searches really find on the map of the Last Signal mission.",
  },
] as const;

export default function DemoPage() {
  return (
    <div className="learn min-h-screen text-ink">
      <Head>
        <title>What happens when your code meets physics? | PhyCode</title>
      </Head>
      <div className="around">
        <Navbar />
      </div>
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-10">
        <p className="text-sm font-semibold uppercase tracking-wider text-link">No account · no tutorial</p>
        <h1 className="mt-2 font-heading text-5xl leading-tight sm:text-6xl">What happens when your code meets physics?</h1>
        <p className="mt-4 text-xl">Three experiments. No account. Start immediately.</p>

        <ul className="mt-8 grid gap-4 md:grid-cols-3" data-testid="demo-ways">
          {WAYS.map((w, i) => (
            <li key={w.id} className="flex flex-col rounded-lg border border-line bg-surface/85 p-5" data-testid={`demo-way-${w.id}`}>
              <h2 className="font-heading text-3xl">
                <span aria-hidden="true">{w.icon} </span>
                {w.title}
              </h2>
              <p className="mt-2 flex-1 text-lg">{w.what}</p>
              <Link href={w.href} className={`${i === 0 ? primaryAction : secondaryAction} mt-4`} data-testid={`demo-go-${w.id}`}>
                {w.go} →
              </Link>
              <p className="mt-3 text-sm text-muted">{w.note}</p>
            </li>
          ))}
        </ul>

        <p className="mt-6 text-lg" data-testid="demo-more">
          <Link href="/ai-evidence" className="font-semibold text-link underline" data-testid="demo-research">
            See how the AI works
          </Link>
          {" · "}
          <Link href="/experiment" className="font-semibold text-link underline">
            Explore all laboratories
          </Link>
          {" · "}
          <Link href="/research" className="font-semibold text-link underline" data-testid="demo-evidence">
            View evaluation results
          </Link>
        </p>

        <section id="rescue" className="mt-12 scroll-mt-24">
          <RoverCompare />
          <p className="mt-3 text-lg">
            <Link href="/mission/last-signal" className="font-semibold text-link underline">
              Write the search yourself in the Last Signal mission
            </Link>
          </p>
        </section>

        <h2 className="mt-12 font-heading text-3xl">More to try</h2>
        <ul className="mt-3 max-w-3xl list-disc space-y-2 pl-6 text-lg">
          <li>
            <Link href="/mission/escape-from-earth?demo=1" className="font-semibold text-link underline" data-testid="demo-go-phi">
              Phi Diagnose: two explanations of the same wrong code get different help
            </Link>
            . A small text classifier we trained, running in your browser. The explanations are examples written by the PhyCode team, not real students, and Phi can be wrong.
          </li>
          <li>
            <Link href={`/solve/kinetic-energy?${DEMO_QUERY}`} className="font-semibold text-link underline" data-testid="demo-go-break">
              Ask Phi to break code that passes every test
            </Link>
            . Phi&apos;s cases come from rules and a search, not a language model.
          </li>
          <li>
            <Link href={`/solve/${DEMO_PROBLEM}?${DEMO_QUERY}`} className="font-semibold text-link underline" data-testid="demo-start">
              The missing 14 metres: a 90-second braking tour
            </Link>
            . Starts from one labelled example answer; nothing is saved.
          </li>
        </ul>

        <details className="mt-6 max-w-3xl">
          <summary className="min-h-[44px] cursor-pointer py-2.5 font-medium">What happens in the missing 14 metres</summary>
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
