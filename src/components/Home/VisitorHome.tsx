import Head from "next/head";
import Link from "next/link";
import React from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import EscapeHero from "@/components/Flight/EscapeHero";
import { useHunt } from "@/components/Flight/useHunt";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";
import Seeds from "@/components/Problems/Seeds";
import { LISTED } from "@/problems/catalog";
import { journeyHref } from "@/problems/journey";
import { useProblems } from "@/problems/store";
import BrakeStory from "./BrakeStory";
import TalkToPhi from "./TalkToPhi";
import TodayCard from "./TodayCard";

/** Where "Start coding" leads: the braking problem, where a wrong answer can be watched in 3D. */
export const BEGIN = journeyHref("latest-brake");
const TEXT = "underline decoration-line underline-offset-4 hover:text-link hover:decoration-action";
const STEPS: [string, React.ReactNode][] = [
  ["Write", "A few lines of Python about something real: a car, a rocket, a flooded station."],
  ["Watch", "Your own answer drives the car. When it goes wrong, step through it line by line."],
  ["Fix", <>Repair it yourself. Your <Link href="/review" className={TEXT}>Journal</Link> keeps the mistake, and a day later a new problem asks for the same idea.</>],
];
const DOORS = [
  ["Learn a concept", "/learn"],
  ["Try the 3D experiments", "/experiment"],
  ["My code gives the wrong result", "/practice/debug"],
  ["Test an AI answer", "/experiment/claims/inverse-square"],
  ["Revise for an exam", "/review#session"],
  ["Coding roadmap", "/dsa"],
];

/** The home page for everybody without an account: one story, one large headline, nothing to sign up for. */
export default function VisitorHome() {
  const { hunt, shoot, again } = useHunt();
  const { ready, solved } = useProblems();
  const lit = LISTED.map((p) => ready && solved(p.id));
  const count = lit.filter(Boolean).length;
  return (
    <div className="min-h-screen">
      <Head>
        <title>PhyCode - Ask why. Discover how. Write the code.</title>
      </Head>
      <Navbar />
      {/* One background from the night sky at the top to the wall at the foot of the page. */}
      <main className="overflow-x-clip bg-[linear-gradient(to_bottom,#04060a_0,#04060a_calc(100svh),rgb(4_6_10/0.86)_55%,rgb(4_6_10/0))]">
        <EscapeHero guest name="" hunt={hunt} shoot={shoot} again={again} begin={BEGIN} />
        <div className="space-y-24 py-20 lg:space-y-36 lg:py-28">
          <TodayCard className="px-5 sm:px-10 xl:px-14" />
          <TalkToPhi className="px-5 sm:px-10 xl:px-14" />
          <BrakeStory write={BEGIN} />
          <section className="px-5 sm:px-10 xl:px-14" aria-labelledby="how">
            <h2 id="how" className="sr-only">How it works</h2>
            <ol className="grid gap-x-12 gap-y-8 md:grid-cols-3" data-testid="how">
              {STEPS.map(([title, text]) => (
                <li key={title} className="border-t border-line pt-5">
                  <h3 className="text-3xl text-link">{title}</h3>
                  <p className="mt-2 max-w-sm text-lg leading-relaxed">{text}</p>
                </li>
              ))}
            </ol>
          </section>
          <section className="px-5 sm:px-10 xl:px-14" aria-labelledby="begin">
            <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
              <Seeds lit={lit} size={132} />
              <div>
                <h2 id="begin" className="text-4xl leading-tight sm:text-5xl">{count ? "Go on growing it." : "Now you."}</h2>
                <p className="mt-2 text-lg">{count ? `${count} of ${lit.length} problems solved, one seed for each.` : "One seed lights up for each problem you solve."}</p>
                <Link href={count ? "/problems" : BEGIN} className={`${primaryAction} mt-5 text-lg`} data-testid="begin-again">Start coding →</Link>
                <p className="mt-2 text-muted">No account required. Progress saved on this device.</p>
              </div>
            </div>
            <h3 className="mt-14 font-sans text-base font-semibold text-muted">Or go straight to</h3>
            <ul className="mt-1 flex flex-wrap gap-x-7 text-lg" data-testid="intents">
              {DOORS.map(([title, href]) => (
                <li key={href}><Link href={href} className={`inline-flex min-h-[44px] items-center ${TEXT}`}>{title}</Link></li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
