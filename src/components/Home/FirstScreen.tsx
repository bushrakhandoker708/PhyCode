import { GuideStart } from "@/components/Phi/Guide";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { usePhi } from "@/components/Phi/PhiProvider";
import { callPhi } from "@/phi/alive";
import { loadDaily } from "@/components/Mystery/DailyCase";
import { caseOf, cleanProgress, solved } from "@/learn/daily-cases";
import { dayNumber } from "@/learn/mysteries";
import type { Recommendation } from "@/problems/mistakes";


/*
 * Two pendulums for a pendulum mystery. The period grows with the square root of the length and does not depend on the weight:
 * the longer string (2.25 times as long) swings 1.5 times as slowly. Its bob is drawn smaller, as in the question. Decorative.
 */
const SWING = `@keyframes swing { from { transform: rotate(18deg) } to { transform: rotate(-18deg) } }
.swing-a { transform-origin: 14px 2px; animation: swing 0.8s ease-in-out infinite alternate; }
.swing-b { transform-origin: 34px 2px; animation: swing 1.2s ease-in-out infinite alternate; }`;
const Pendulums: React.FC = () => (
  <svg viewBox="0 0 48 44" className="h-10 w-11 shrink-0" aria-hidden="true" data-testid="hero-pendulums">
    <style>{SWING}</style>
    <line x1="4" y1="2" x2="44" y2="2" stroke="#8D824F" strokeWidth="1.5" />
    <g className="swing-a"><line x1="14" y1="2" x2="14" y2="16" stroke="#d9d4c3" strokeWidth="1" /><circle cx="14" cy="18" r="4" fill="#e2b33c" /></g>
    <g className="swing-b"><line x1="34" y1="2" x2="34" y2="38" stroke="#d9d4c3" strokeWidth="1" /><circle cx="34" cy="39.5" r="2.5" fill="#efe6c8" /></g>
  </svg>
);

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
      {today && /pendulum/i.test(today.question) && <Pendulums />}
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
const FirstScreen: React.FC<{ gap: React.RefObject<HTMLDivElement>; next: Recommendation | null; begin: string; strong: boolean; children: React.ReactNode }> = ({ gap, next, children }) => {
  const { open } = usePhi();
  return (
  <div className="pointer-events-none relative flex min-h-[inherit] flex-col">
    <div className="grid flex-1 gap-x-10 px-5 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] xl:gap-x-16 xl:px-14">
      <div className="pointer-events-auto flex flex-col justify-center py-7 lg:py-6">
        <h1 id="hero" className="text-[clamp(2.6rem,min(5vw,9.2svh),5rem)] leading-[1.04]">
          What if your code could <span className="text-link">change the universe?</span>
        </h1>
        <p className="mt-4 max-w-xl text-xl leading-relaxed">Launch a rocket. Predict a collision. Find a rover&apos;s way home. Learn physics and algorithms by watching your Python code come alive.</p>
        {next && (
          <p className="mt-4 max-w-xl border-l-2 border-action pl-3 leading-snug" data-testid="home-next">
            {next.text} <Link href={next.href} className="font-semibold text-link underline underline-offset-4" data-testid="home-next-go">{next.label} →</Link>
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <GuideStart className={`${primaryAction} text-lg max-sm:!px-4`} />
          <button type="button" onClick={() => callPhi() || open()} className={`${secondaryAction} text-lg max-sm:!px-4`} data-testid="hero-phi">Meet Phi</button>
        </div>
        <p className="mt-3 text-muted">
          No account needed.{" "}
          <Link href="/#start" className="font-semibold text-link underline underline-offset-4" data-testid="hero-demo">See the three experiments</Link>
          {" · "}
          <Link href="/mission/escape-from-earth" className="font-semibold text-link underline underline-offset-4" data-testid="hero-mission">Launch your first rocket</Link>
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
};
export default FirstScreen;
