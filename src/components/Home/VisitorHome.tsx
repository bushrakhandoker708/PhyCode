import Head from "next/head";
import Link from "next/link";
import React from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import EscapeHero from "@/components/Flight/EscapeHero";
import { useHunt } from "@/components/Flight/useHunt";
import Footer from "@/components/Footer";
import SearchBox from "@/components/Learn/SearchBox";
import Navbar from "@/components/Navbar/Navbar";
import { usePhi } from "@/components/Phi/PhiProvider";
import { callPhi } from "@/phi/alive";
import { journeyHref } from "@/problems/journey";
import RoverCompare from "./RoverCompare";
import TodayCard from "./TodayCard";
import { CollisionPreview, PhiPreview, RoverCodePreview } from "./WayPreviews";

/** Where "Start coding" leads: the braking problem, where a wrong answer can be watched in 3D. */
export const BEGIN = journeyHref("latest-brake");
const TEXT = "underline decoration-line underline-offset-4 hover:text-link hover:decoration-action";
const WAYS: [string, string, string | null, string][] = [
  ["Experiment", "Change a variable and watch the physics answer, in 3D.", "/experiment", "Open the laboratory"],
  ["Code", "Run a solution in Python and watch your own answer drive the rover, the car or the rocket.", "/problems", "See the problems"],
  ["Ask Phi", "Show Phi your code. Explore a counterexample, investigate the physics and discover what went wrong.", null, "Ask Phi"],
];
const PREVIEWS: Record<string, React.ReactNode> = { Experiment: <CollisionPreview />, Code: <RoverCodePreview />, "Ask Phi": <PhiPreview /> };
const GROUPS: [string, [string, string][]][] = [
  ["Learn", [["Learn a concept", "/learn"], ["Films", "/films"], ["Today's scientific mystery", "/mystery"], ["90-second tour", "/demo"]]],
  ["Practise", [["Problems", "/problems"], ["Missions", "/practice"], ["Coding roadmap", "/dsa"]]],
  ["Improve", [["Your Journal", "/review"], ["My code gives the wrong result", "/practice/debug"], ["Revise for an exam", "/review#session"], ["Test an AI answer", "/experiment/claims/inverse-square"]]],
];

/** The home page for everybody without an account: one headline, the featured mission, three ways in, and then everything else. */
export default function VisitorHome() {
  const { hunt, shoot, again } = useHunt();
  const { open } = usePhi();
  return (
    <div className="min-h-screen">
      <Head>
        <title>PhyCode - What if your code could change the universe?</title>
      </Head>
      <Navbar />
      {/* One background from the night sky at the top to the wall at the foot of the page. */}
      <main className="overflow-x-clip bg-[linear-gradient(to_bottom,#04060a_0,#04060a_calc(100svh),rgb(4_6_10/0.86)_55%,rgb(4_6_10/0))]">
        <EscapeHero guest name="" hunt={hunt} shoot={shoot} again={again} begin={BEGIN} />
        <div className="space-y-20 py-20 lg:space-y-28 lg:py-24">
          <section className="px-5 sm:px-10 xl:px-14" aria-labelledby="ways">
            <h2 id="ways" className="text-4xl leading-tight sm:text-5xl">Three ways in</h2>
            <ul className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-3" data-testid="ways">
              {WAYS.map(([title, text, href, label]) => (
                <li key={title} className="flex flex-col border-t border-line pt-5">
                  {PREVIEWS[title]}
                  <h3 className="text-3xl text-link">{title}</h3>
                  <p className="mt-2 max-w-sm flex-1 text-lg leading-relaxed">{text}</p>
                  {href ? (
                    <Link href={href} className={`${secondaryAction} mt-4 self-start text-lg`}>{label} →</Link>
                  ) : (
                    <button type="button" onClick={() => callPhi() || open()} className={`${secondaryAction} mt-4 self-start text-lg`}>{label} →</button>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <RoverCompare className="px-5 sm:px-10 xl:px-14" />
          <TodayCard className="px-5 sm:px-10 xl:px-14" />
          <section className="px-5 sm:px-10 xl:px-14" aria-labelledby="everything">
            <h2 id="everything" className="text-4xl leading-tight sm:text-5xl">Explore everything</h2>
            <SearchBox big label="Search a question" className="mt-6 w-full max-w-xl" />
            <div className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-3" data-testid="intents">
              {GROUPS.map(([group, links]) => (
                <div key={group} className="border-t border-line pt-4">
                  <h3 className="text-2xl text-link">{group}</h3>
                  <ul className="mt-2 text-lg">
                    {links.map(([title, href]) => (
                      <li key={href}><Link href={href} className={`inline-flex min-h-[44px] items-center ${TEXT}`}>{title}</Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
