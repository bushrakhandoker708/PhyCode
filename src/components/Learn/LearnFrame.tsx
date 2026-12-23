import React, { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";

/** A quiet sheet. It stands out by its tone, so it needs no frame. */
export const PANEL = "rounded-lg bg-surface/85 p-6 sm:p-8";
export const TEXT_LINK = "inline-flex min-h-[44px] items-center font-semibold underline decoration-action decoration-2 underline-offset-8 hover:text-link";

/** The one thing to do now, in one line. There is never more than one on a page. */
const Goal: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mb-6 flex items-center gap-3 text-xl sm:text-2xl" data-testid="goal">
    <svg viewBox="0 0 40 40" className="h-6 w-6 shrink-0 text-link" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden="true">
      <circle cx="20" cy="20" r="16" />
      <circle cx="20" cy="20" r="7" />
    </svg>
    <span>
      <span className="sr-only">Your goal now: </span>
      {children}
    </span>
  </p>
);

/** Every learning page says where the student is, what it is for, and how to go back. `reading` offers the same text without anything around it. A `hero` fills the first screen and brings its own heading and goal. */
const LearnFrame: React.FC<{ title: string; lead?: React.ReactNode; path?: { name: string; href: string }[]; aside?: React.ReactNode; goal?: React.ReactNode; reading?: boolean; compact?: boolean; hero?: React.ReactNode; children: React.ReactNode }> = ({ title, lead, path = [], aside, goal, reading = false, compact = false, hero, children }) => {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    if (!reading) setCalm(false);
  }, [reading]);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-reading", calm);
    const leave = (event: KeyboardEvent) => event.key === "Escape" && setCalm(false);
    if (calm) window.addEventListener("keydown", leave);
    return () => {
      document.documentElement.removeAttribute("data-reading");
      window.removeEventListener("keydown", leave);
    };
  }, [calm]);
  return (
    <div className="learn min-h-screen">
      <Head>
        <title>{`${title} - PhyCode`}</title>
      </Head>
      <div className="around">
        <Navbar />
      </div>
      <main>
        {hero}
        <div className="px-5 pb-20 pt-6 sm:px-10 xl:px-14">
        {path.length > 0 && (
          <nav aria-label="Breadcrumb" className="around">
            <ol className="flex flex-wrap items-center gap-x-2 text-muted">
              {path.map(({ name, href }) => (
                <li key={name} className="flex items-center gap-2">
                  <Link href={href} className="inline-flex min-h-[44px] items-center hover:text-link hover:underline">
                    {name}
                  </Link>
                  <span aria-hidden="true">/</span>
                </li>
              ))}
              <li aria-current="page" className="text-ink">
                {title}
              </li>
            </ol>
          </nav>
        )}
        <header className={`flex flex-wrap items-end justify-between gap-6 pt-2 ${compact ? "pb-4" : "pb-10"}`}>
          <div className="max-w-4xl">
            {!hero && <h1 className={`leading-none ${compact ? "text-4xl sm:text-5xl" : "text-5xl sm:text-7xl"}`}>{title}</h1>}
            {lead && <p className="mt-5 max-w-3xl text-lg leading-relaxed sm:text-xl">{lead}</p>}
          </div>
          {aside}
          {reading && (
            <button type="button" aria-pressed={calm} onClick={() => setCalm(!calm)} className={`min-h-[46px] rounded px-5 font-semibold ${calm ? "sticky top-4 z-50 bg-elevated text-ink" : "bg-surface/85 text-link hover:bg-elevated"}`}>
              {calm ? "Leave reading mode" : "Reading mode"}
            </button>
          )}
        </header>
        {goal && !hero && <Goal>{goal}</Goal>}
        {children}
        </div>
      </main>
      <div className="around">
        <Footer />
      </div>
    </div>
  );
};

export default LearnFrame;
