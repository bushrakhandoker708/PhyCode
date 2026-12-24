import Link from "next/link";
import React, { useEffect, useState } from "react";
import EscapeHero from "@/components/Flight/EscapeHero";
import { useHunt } from "@/components/Flight/useHunt";
import { guessedToday, mysteryOf } from "@/learn/daily";
import { dueCards, useLearn } from "@/learn/store";
import { found, rangeOf } from "@/mission/hunt";
import { useMission } from "@/mission/store";
import { PROBLEMS } from "@/problems/catalog";
import { useProblems } from "@/problems/store";

const STAGES = ["Discover", "Understand the physics", "Discover the algorithm", "Implement", "Visualise", "Transfer"];
const LINK = "mt-2 inline-flex min-h-[44px] items-center font-heading text-2xl leading-tight hover:text-link";
const Part: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="border-t border-line pt-5">
    <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.2em] text-muted">{title}</h2>
    {children}
  </section>
);

/**
 * The signed-in home: the Earth and its investigation, then where you left off, today's mystery, one problem, and what you found.
 * Every number on it comes from a real simulation or from this student's saved work.
 */
export default function Observatory({ name }: { name: string }) {
  const { data, ready } = useMission("escape-from-earth");
  const { data: learn } = useLearn();
  const { data: work, ready: known, solved } = useProblems();
  const { hunt, shoot, again } = useHunt();
  const mystery = mysteryOf();
  const [played, setPlayed] = useState(false);
  useEffect(() => setPlayed(guessedToday(mystery.id)), [mystery.id]);

  const started = ready && (data.launches.length > 0 || data.stage > 1);
  const finished = data.transfer.some(({ correct }) => correct);
  const best = data.attempts.filter(({ correct }) => correct).map(({ calls }) => calls);
  const due = learn ? dueCards(learn).length : 0;
  // The one they opened last, if it is not solved yet, or else the first that is not solved.
  const next = known ? PROBLEMS.find((p) => p.id === work.last && !solved(p.id)) ?? PROBLEMS.find((p) => !solved(p.id)) : undefined;
  const done = known ? PROBLEMS.filter((p) => solved(p.id)) : [];
  const [low, high] = rangeOf(hunt);
  const finds = [
    found(hunt) && `A launch must be faster than ${low.toFixed(1)} km/s to leave the Earth. ${high.toFixed(1)} km/s is enough.`,
    best.length > 0 && `Your best search needed ${Math.min(...best)} simulations on four worlds.`,
    done.length > 0 && `You solved ${done.length} ${done.length === 1 ? "problem" : "problems"}, last on the list: ${done[done.length - 1].title}.`,
  ].filter(Boolean) as string[];

  return (
    <>
      <EscapeHero name={name} hunt={hunt} shoot={shoot} again={again} />
      <div className="grid gap-x-12 gap-y-10 px-5 py-12 sm:px-10 md:grid-cols-2 xl:px-14">
        <Part title="Continue your investigation">
          <Link href="/mission/escape-from-earth" className={LINK} data-testid="observatory-mission">
            {finished ? "Play Escape from Earth again" : started ? "Continue Escape from Earth" : "Escape from Earth, in Python"} →
          </Link>
          {started && !finished && (
            <p className="text-muted" data-testid="resume">
              Step {data.stage} of 6: {STAGES[data.stage - 1]}
            </p>
          )}
          {due > 0 && (
            <Link href="/review" className="inline-flex min-h-[44px] items-center text-link underline underline-offset-4">
              {due} {due === 1 ? "card" : "cards"} to review
            </Link>
          )}
        </Part>
        <Part title="Today's scientific mystery">
          <Link href={mystery.href} className={LINK} data-testid="mystery">
            {mystery.question} {played ? <span className="ml-3 text-base text-muted">played ✓</span> : <span className="ml-3 text-link">→</span>}
          </Link>
        </Part>
        <Part title="Recommended programming challenge">
          {next ? (
            <Link href={next.mission?.href ?? `/solve/${next.id}`} className={LINK} data-testid="recommended">
              {next.title} →
            </Link>
          ) : known ? (
            <p className="mt-2 text-lg">You solved every problem.</p>
          ) : null}
        </Part>
        <Part title="Your scientific discoveries">
          {finds.length ? (
            <ul className="mt-2 space-y-2 text-lg" data-testid="discoveries">
              {finds.map((text) => <li key={text}>{text}</li>)}
            </ul>
          ) : (
            <p className="mt-2 text-lg text-muted">Nothing yet. What you find out will be written here.</p>
          )}
        </Part>
      </div>
    </>
  );
}
