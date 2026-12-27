import type { GetStaticProps } from "next";
import Head from "next/head";
import React from "react";
import Navbar from "@/components/Navbar/Navbar";
import FilmPlayer from "@/components/Films/FilmPlayer";
import type { FilmFolder } from "@/films/folder";
import Link from "next/link";
import { MOMENTS } from "@/films/moments";

/**
 * Every film in public/films, each in the plain player. Nothing loads until a film is played.
 * The films are explanations drawn from the same simulations as the site; they are not a learner's own run.
 */
export const getStaticProps: GetStaticProps<{ films: FilmFolder[] }> = async () => {
  const { allFilms } = await import("@/films/folder");
  return { props: { films: allFilms() } };
};

export default function Films({ films }: { films: FilmFolder[] }) {
  return (
    <>
      <Head>
        <title>Films | PhyCode</title>
        <meta name="description" content="Short narrated films about the physics and the algorithms behind PhyCode's problems, with captions and transcripts." />
      </Head>
      <Navbar />
      <main id="main" className="mx-auto max-w-5xl px-4 pb-24 pt-28 sm:px-6" data-testid="films">
        <h1 className="text-5xl leading-tight">Films</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          Short narrated explanations, each with captions and a transcript. A film starts downloading only when you press play, and on a phone or a slow connection the smaller file is used first.
          Each one is drawn from a simulation, but a film is an explanation, not your own run: to see what your code does, open a problem.
        </p>
        {films.length === 0 ? (
          <p className="mt-10 text-lg" data-testid="films-none">No films are here yet.</p>
        ) : (
          <ul className="mt-10 space-y-14">
            {films.map((f) => (
              <li key={f.name} aria-labelledby={`film-${f.name}`}>
                <h2 id={`film-${f.name}`} className="mb-4 text-3xl">{f.title}</h2>
                <FilmPlayer film={f} />
                {MOMENTS[f.name] && (
                  <p className="mt-3 text-lg">
                    After the film: <Link href={MOMENTS[f.name].go.href} className="font-semibold text-link underline underline-offset-4" data-testid="film-next">{MOMENTS[f.name].go.name.en} →</Link>
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        <section className="mt-14" aria-labelledby="orbit-lesson">
          <h2 id="orbit-lesson" className="mb-4 text-3xl">Always falling</h2>
          <a href="/lessons/always-falling/index.html" className="group block" data-testid="film-orbit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lessons/always-falling/PhyCode-YouTube-16x9.jpg" alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover" />
            <span className="mt-3 block text-lg">Why doesn&apos;t a satellite hit Earth? A two-minute lesson with Phi that stops twice for your prediction. <span className="font-semibold text-link underline underline-offset-4">Open the lesson →</span></span>
          </a>
        </section>
        <p className="mt-16 text-muted">Narration voice: Kokoro-82M (Apache 2.0), made on the developer&apos;s computer. Credits: see the project&apos;s credits page in the repository.</p>
      </main>
    </>
  );
}
