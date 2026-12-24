import Head from "next/head";
import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Navbar from "@/components/Navbar/Navbar";
import { DEMO_PROBLEM, DEMO_QUERY, DEMO_STEPS } from "@/problems/demo";

/** The 90-second route for judges and first visits: the real app, starting from one labelled example answer. */
export default function DemoPage() {
  return (
    <div className="learn min-h-screen text-ink">
      <Head>
        <title>PhyCode in 90 seconds</title>
      </Head>
      <div className="around">
        <Navbar />
      </div>
      <main className="mx-auto max-w-4xl space-y-8 px-5 pb-20 pt-10">
        <p className="text-sm font-semibold uppercase tracking-wider text-link">90 seconds · no account · nothing saved</p>
        <h1 className="font-heading text-5xl leading-tight sm:text-6xl">Other platforms tell you that your code failed. PhyCode shows you why.</h1>
        <p className="text-xl">You start with an example answer to a braking problem that forgets the driver&apos;s reaction time. Run it, watch the car, step through the code, repair it, then try to break your repair.</p>
        <Link href={`/solve/${DEMO_PROBLEM}?${DEMO_QUERY}`} className={primaryAction} data-testid="demo-start">
          Start the tour →
        </Link>
        <ol className="grid gap-3 sm:grid-cols-2" data-testid="demo-plan">
          {DEMO_STEPS.map((s, i) => (
            <li key={s.id} className="rounded-lg border border-line p-4 text-lg">
              <span className="font-semibold text-link">{i + 1}.</span> {s.label} <span className="text-base text-muted">· about {s.seconds} s</span>
            </li>
          ))}
        </ol>
        <p className="text-base text-muted">
          Everything after the starting code is the real product: your code runs in your browser, the replay and the line trace come from that run, and the checks come from rules written for the problem.{" "}
          <Link href="/try" className="underline">Or take the full 8-minute challenge</Link>.
        </p>
        <Link href="/mission/escape-from-earth?demo=1" className={secondaryAction}>Or see how Phi tells two students apart</Link>
      </main>
    </div>
  );
}
