import React from "react";
import Head from "next/head";
import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";

export const PANEL = "border border-line bg-surface/70 p-5 sm:p-6";
export const TEXT_LINK = "inline-flex min-h-[44px] items-center font-semibold underline decoration-action decoration-2 underline-offset-8 hover:text-link";

/** Every learning page says where the student is, what it is for, and how to go back. */
const LearnFrame: React.FC<{ title: string; lead?: React.ReactNode; path?: { name: string; href: string }[]; aside?: React.ReactNode; children: React.ReactNode }> = ({ title, lead, path = [], aside, children }) => (
  <div className="min-h-screen">
    <Head>
      <title>{`${title} - PhyCode`}</title>
    </Head>
    <Navbar />
    <main className="px-5 pb-20 pt-6 sm:px-10 xl:px-14">
      {path.length > 0 && (
        <nav aria-label="Breadcrumb">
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
      <header className="flex flex-wrap items-end justify-between gap-6 pb-8 pt-4">
        <div className="max-w-3xl">
          <h1 className="text-5xl leading-none sm:text-6xl">{title}</h1>
          {lead && <p className="mt-4 text-lg leading-relaxed">{lead}</p>}
        </div>
        {aside}
      </header>
      {children}
    </main>
    <Footer />
  </div>
);

export default LearnFrame;
