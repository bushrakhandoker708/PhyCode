import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { MissionFeedbackForm } from "@/components/Pilot/Feedback";
import Navbar from "@/components/Navbar/Navbar";
import { useProblems } from "@/problems/store";
import { journeyHref } from "@/problems/journey";

/**
 * The eight-minute challenge for testers: three real problems as one investigation, then optional questions.
 * A step shows as done only when this browser's own record says the problem was solved.
 */
// The player reads this browser's settings, so it is drawn only in the browser.
const CaseWorld = dynamic(() => import("@/components/Labs/CaseWorld"), { ssr: false, loading: () => <div className="h-full rounded-lg bg-paper" /> });

const STEPS = [
  { id: "kinetic-energy", stage: "Understand", title: "Calculate the car's kinetic energy", minutes: 2, what: "One line of Python. If you are unsure, submit anyway: a wrong answer can be watched in 3D." },
  { id: "latest-brake", stage: "Investigate", title: "Find the latest safe braking time", minutes: 4, what: "If a test fails, press “Watch why your solution failed” and see your car next to the right one. Then fix your code." },
  { id: "braking-distance", stage: "Demonstrate", title: "Work out a braking distance on your own", minutes: 2, what: "A new braking problem. Try it without hints or the solution: the page records whether you opened them." },
];
/** The preview is a real replay of one answer to the braking problem, labelled as such. */
const PREVIEW = { v: 20, D: 60, a: 8 };

export default function TryPage() {
  const { ready, solved } = useProblems();
  const done = STEPS.map((s) => ready && solved(s.id));
  const next = STEPS.findIndex((_, i) => !done[i]);
  const all = next < 0;
  return (
    <div className="learn min-h-screen text-ink">
      <Head>
        <title>Can your code prevent a collision? - PhyCode</title>
      </Head>
      <div className="around">
        <Navbar />
      </div>
      <main className="px-5 pb-20 pt-8 sm:px-10 xl:px-14">
        <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" aria-labelledby="challenge-title">
          <div className="space-y-5">
            <p className="text-sm font-semibold uppercase tracking-wider text-link">8-minute challenge · 3 coding problems · No account needed</p>
            <h1 id="challenge-title" className="font-heading text-5xl leading-tight sm:text-6xl">
              Can your code prevent a collision?
            </h1>
            <p className="text-xl">
              A car is travelling at 72 km/h. A barrier is 60 metres ahead. Can you write the function that tells the driver the last moment to brake?
            </p>
            <div className="flex flex-wrap items-center gap-4">
              {all ? (
                <p className="text-lg text-link">All three solved. Thank you. The questions are below.</p>
              ) : (
                <Link href={journeyHref(STEPS[next].id)} className={primaryAction} data-testid="try-start">
                  {next === 0 ? "Start the challenge →" : `Continue: step ${next + 1} →`}
                </Link>
              )}
              <span className="text-base text-muted">Your code runs in your own browser. The minutes are estimates.</span>
            </div>
          </div>
          <figure className="space-y-2">
            <div className="h-[300px] overflow-hidden rounded-lg sm:h-[380px] lg:h-[460px]">
              <CaseWorld world="latest-brake" inputs={PREVIEW} answer={2} expected={1.05} autoOpen fill="picture" table={false} />
            </div>
            <figcaption className="text-sm text-muted">A real replay of one wrong answer, 2.0 s: the solid car is that answer, the golden car is the right one.</figcaption>
          </figure>
        </section>

        <ol className="mt-12 grid gap-4 md:grid-cols-3" data-testid="try-steps">
          {STEPS.map((s, i) => (
            <li key={s.id} className={`flex flex-col gap-3 rounded-lg border p-5 ${i === next ? "border-action" : "border-line"}`} data-testid={`try-step-${i + 1}`}>
              <p className="flex items-center gap-3">
                <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-semibold ${done[i] ? "border-action bg-action text-onAction" : "border-line"}`}>
                  {done[i] ? "✓" : `0${i + 1}`}
                </span>
                <span className="font-semibold uppercase tracking-wider text-link">{s.stage}</span>
                <span className="ml-auto text-base text-muted">about {s.minutes} min</span>
              </p>
              <h2 className="text-2xl">{s.title}</h2>
              <p className="flex-1 text-lg">{s.what}</p>
              {done[i] ? (
                <p className="text-link">Solved in this browser.</p>
              ) : (
                <Link href={journeyHref(s.id)} className={i === next ? primaryAction : secondaryAction} data-testid={`try-open-${i + 1}`}>
                  Open step {i + 1}
                </Link>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-base text-muted">Each problem leads straight to the next one. The bar at the top shows where you are.</p>

        <section className="mt-12 max-w-3xl space-y-3 rounded-lg border border-line p-5" data-testid="try-diagnose" aria-labelledby="diagnose-title">
          <h2 id="diagnose-title" className="text-3xl">
            Same wrong code, two different reasons <span className="text-lg text-muted">· optional, about 3 minutes</span>
          </h2>
          <p className="text-lg">
            In the Escape mission, a search returns the wrong end of the gap. One learner stopped at the wrong moment; another thinks the lower speed is safer. Phi Diagnose reads
            why you think the code is right, in your own words, and picks a different next step for each reason. It runs in your browser and is experimental: on 150 new test
            sentences in English, Bengali and Banglish, frozen before it was trained, it chose to teach in 98 cases and was right in 89 of them. In the other 52 it asked a question instead. All of them were
            written with AI help, not by students, and no result from real students exists yet.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/mission/escape-from-earth?demo=1" className={secondaryAction} data-testid="try-diagnose-open">
              Try Phi Diagnose with your own words
            </Link>
            <Link href="/prove-phi-wrong" className={secondaryAction} data-testid="try-prove-wrong">
              Can you prove Phi wrong?
            </Link>
          </div>
        </section>

        <section id="results" className="mt-12 max-w-3xl space-y-3" data-testid="try-step-4" aria-labelledby="questions">
          <h2 id="questions" className="text-3xl">
            Then tell us what happened <span className="text-lg text-muted">· optional, about 2 minutes</span>
          </h2>
          <p className="text-lg">Every question can be skipped. Please do not write your name or email.</p>
          <MissionFeedbackForm mission="quick-path" />
        </section>
      </main>
    </div>
  );
}
