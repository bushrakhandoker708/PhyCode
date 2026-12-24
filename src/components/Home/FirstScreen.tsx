import Link from "next/link";
import React, { useEffect, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import SearchBox from "@/components/Learn/SearchBox";
import { loadDaily } from "@/components/Mystery/DailyCase";
import { caseOf, cleanProgress, solved } from "@/learn/daily-cases";
import { dayNumber } from "@/learn/mysteries";
import type { Recommendation } from "@/problems/mistakes";

const LINE = "underline decoration-line underline-offset-4 hover:text-link hover:decoration-action";
const Ask: React.FC<{ children: string }> = ({ children }) => <Link href={`/search?q=${encodeURIComponent(children)}`} className="whitespace-nowrap py-2 text-ink underline decoration-line underline-offset-4 hover:text-link hover:decoration-action">“{children}”</Link>;

/** One line about the mystery of the day. The day is the one of the visitor, so it is filled in the browser. */
const Mystery: React.FC = () => {
  const [today, setToday] = useState<{ question: string; done: boolean } | null>(null);
  useEffect(() => {
    const day = dayNumber();
    try {
      setToday({ question: caseOf(day).family.question, done: solved(cleanProgress(loadDaily()[String(day)])) });
    } catch {}
  }, []);
  return (
    <Link href="/mystery" className="group flex min-h-[64px] flex-wrap items-center gap-x-6 gap-y-1 border-t border-line/70 bg-[#04060a]/70 px-5 py-3 backdrop-blur-sm sm:px-10 max-lg:py-5 xl:px-14 lg:pr-28" data-testid="hero-mystery">
      <span className="font-semibold text-link">Today&apos;s Scientific Mystery</span>
      <span className="min-w-0 flex-1 basis-80 leading-snug" data-testid="hero-mystery-text">{today ? (today.done ? "Solved. A new one comes tomorrow." : today.question) : "\u00a0"}</span>
      <span className="font-semibold underline decoration-action underline-offset-4 group-hover:text-link">{today?.done ? "See your result" : "Solve it in three minutes"} →</span>
    </Link>
  );
};

/**
 * The first screen for everybody without an account, as one picture: what PhyCode is and a question to ask on the left, the featured
 * mission in the night sky on the right, and the mystery of the day along the foot. `gap` is the free sky in which the rocket flies.
 */
const FirstScreen: React.FC<{ gap: React.RefObject<HTMLDivElement>; next: Recommendation | null; begin: string; strong: boolean; children: React.ReactNode }> = ({ gap, next, begin, strong, children }) => (
  <div className="pointer-events-none relative flex min-h-[inherit] flex-col">
    <div className="grid flex-1 gap-x-10 px-5 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] xl:gap-x-16 xl:px-14">
      <div className="pointer-events-auto flex flex-col justify-center py-7 lg:py-6">
        <h1 id="hero" className="text-[clamp(2.7rem,min(5.2vw,9.6svh),5.25rem)] leading-[1.02]">
          <span className="block">Ask why.</span>
          <span className="block">Discover how.</span>
          <span className="block text-link">Write the code.</span>
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed">Explore the science behind everyday life through interactive experiments, intelligent guidance and programming challenges.</p>
        <h2 className="mt-5 font-sans text-lg font-semibold lg:mt-6">What are you curious about today?</h2>
        <SearchBox big label="What are you curious about today?" className="mt-2 w-full max-w-xl" />
        <p className="mt-2 max-w-xl leading-relaxed text-muted max-lg:leading-loose">
          Search anything from <Ask>Why does it rain?</Ask> to <Ask>How do rockets escape Earth?</Ask>
        </p>
        {next && (
          <p className="mt-3 max-w-xl border-l-2 border-action pl-3 leading-snug" data-testid="home-next">
            {next.text} <Link href={next.href} className="font-semibold text-link underline underline-offset-4" data-testid="home-next-go">{next.label} →</Link>
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/learn" className={`${secondaryAction} text-lg max-sm:!px-4`} data-testid="hero-explore">Explore PhyCode</Link>
          <Link href={begin} className={`${strong ? primaryAction : secondaryAction} text-lg max-sm:!px-4`} data-testid="hero-begin">Start coding</Link>
        </div>
        <p className="mt-3">
          No account required. <span className="text-muted">Progress saved on this device. <Link href="/demo" className={LINE} data-testid="hero-demo">90-second tour</Link></span>
        </p>
      </div>
      <div className="flex min-w-0 flex-col max-lg:pb-6 lg:py-6">
        <div className="pointer-events-auto max-lg:border-t max-lg:border-line/70 max-lg:pt-6">
          <p className="font-semibold text-link">Today&apos;s featured mission</p>
          <h2 className="mt-1 text-[clamp(1.9rem,3vw,2.75rem)] leading-tight">Can your code escape Earth?</h2>
        </div>
        <div ref={gap} className="min-h-[clamp(14rem,34svh,20rem)] flex-1 lg:min-h-[12rem]" />
        <div className="pointer-events-auto">{children}</div>
      </div>
    </div>
    <div className="pointer-events-auto"><Mystery /></div>
  </div>
);
export default FirstScreen;
