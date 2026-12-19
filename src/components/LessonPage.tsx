import Head from "next/head";
import Link from "next/link";
import React from "react";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar/Navbar";

/** The frame every built-in lesson shares. Stored articles use the same measurements. */
const LessonPage: React.FC<{ title: string; note?: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <div className="min-h-screen text-ink">
    <Head>
      <title>{`${title} - PhyCode`}</title>
    </Head>
    <Navbar />
    <main className="page mx-auto min-h-screen max-w-4xl border-x border-line px-4 pb-20 pt-8 sm:px-12">
      <nav aria-label="Breadcrumb">
        <Link href="/dsa" className="inline-flex min-h-[44px] items-center gap-2 font-medium text-link hover:underline">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" /> All topics
        </Link>
      </nav>
      <h1 className="mb-6 mt-4 break-words text-5xl leading-none lg:text-6xl">{title}</h1>
      {note && <p className="mb-6 text-sm text-muted">{note}</p>}
      {children}
    </main>
  </div>
);

export default LessonPage;
