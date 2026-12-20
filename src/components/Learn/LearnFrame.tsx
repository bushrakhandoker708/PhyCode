import React, { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";

/** A quiet sheet. It stands out by its tone, so it needs no frame. */
export const PANEL = "rounded-lg bg-surface/85 p-6 sm:p-8";
export const TEXT_LINK = "inline-flex min-h-[44px] items-center font-semibold underline decoration-action decoration-2 underline-offset-8 hover:text-link";

/** The one thing to do now. There is never more than one on a page. */
const Goal: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mb-8 flex items-start gap-5 rounded-lg bg-action px-5 py-4 text-onAction sm:mb-10 sm:px-8 sm:py-5" data-testid="goal">
    <svg viewBox="0 0 40 40" className="mt-0.5 h-10 w-10 shrink-0 max-sm:hidden" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
      <circle cx="20" cy="20" r="17" />
      <circle cx="20" cy="20" r="9" />
      <circle cx="20" cy="20" r="2.5" fill="currentColor" />
    </svg>
    <p className="text-lg font-medium leading-snug sm:text-2xl">
      <span className="block text-base font-semibold">Your goal now</span>
      {children}
    </p>
  </div>
);

/** Every learning page says where the student is, what it is for, and how to go back. `reading` offers the same text without anything around it. */
const LearnFrame: React.FC<{ title: string; lead?: React.ReactNode; path?: { name: string; href: string }[]; aside?: React.ReactNode; goal?: React.ReactNode; reading?: boolean; children: React.ReactNode }> = ({ title, lead, path = [], aside, goal, reading = false, children }) => {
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
      <main className="px-5 pb-20 pt-6 sm:px-10 xl:px-14">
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
        <header className="flex flex-wrap items-end justify-between gap-6 pb-10 pt-4">
          <div className="max-w-4xl">
            <h1 className="text-5xl leading-none sm:text-7xl">{title}</h1>
            {lead && <p className="mt-5 max-w-3xl text-lg leading-relaxed sm:text-xl">{lead}</p>}
          </div>
          {aside}
          {reading && (
            <button type="button" aria-pressed={calm} onClick={() => setCalm(!calm)} className={`min-h-[46px] rounded px-5 font-semibold ${calm ? "sticky top-4 z-50 bg-elevated text-ink" : "bg-surface/85 text-link hover:bg-elevated"}`}>
              {calm ? "Leave reading mode" : "Reading mode"}
            </button>
          )}
        </header>
        {goal && <Goal>{goal}</Goal>}
        {children}
      </main>
      <div className="around">
        <Footer />
      </div>
    </div>
  );
};

export default LearnFrame;
