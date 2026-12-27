import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame from "@/components/Learn/LearnFrame";
import { Cloud, Float, Orbit, Push, Sunflower } from "@/components/Learn/Previews";
import SearchBox from "@/components/Learn/SearchBox";
import { BOOKS, chapterPath, STEPS } from "@/learn/chapters";
import { CONCEPTS, conceptById } from "@/learn/concepts";
import { INVESTIGATIONS } from "@/learn/discover";
import { stepsDone } from "@/learn/next";
import { statusOf, useLearn, type Status } from "@/learn/store";
import { recommend } from "@/problems/mistakes";
import { problem } from "@/problems/catalog";
import { useProblems } from "@/problems/store";

const TONE: Record<Status, string> = { "Not explored": "text-muted", Practising: "text-accent", "Needs review": "text-amber", "Shown alone": "text-success" };

/** Questions the search answers, or sends straight to the page that does. Each was checked to give a sure result. */
const ASK = [
  { q: "Why does it rain?", href: "/why/rain" },
  { q: "Why do clouds float?", href: "/why/clouds-float" },
  { q: "Why do rockets escape?", href: "/search?q=Why%20do%20rockets%20escape%3F" },
  { q: "Why do ships float?", href: "/search?q=Why%20do%20ships%20float%3F" },
  { q: "Why do sunflower seeds spiral?", href: "/search?q=Why%20do%20sunflower%20seeds%20spiral%3F" },
  { q: "Why does thunder come after lightning?", href: "/why/thunder" },
];

const LESSONS = [
  { title: "Escape Earth in 10 launches", what: "1,024 launch speeds, 10 tests: find the slowest one that escapes.", href: "/investigate/escape-earth" },
  { title: "Can you stop before the barrier?", what: "Choose when to brake, then find the latest safe moment for any speed.", href: "/investigate/stop-the-car" },
  { title: "Can a smaller car hit harder than a truck?", what: "Predict which carries more energy, then find out why.", href: "/investigate/car-and-truck" },
];

const PREVIEW: Record<string, React.ReactNode> = { gravitation: <Orbit />, mechanics: <Push />, fluids: <Float /> };
const SKILL: Record<string, { code: string; href: string }> = {
  gravitation: { code: "Binary search in the Escape mission", href: "/mission/escape-from-earth" },
  mechanics: { code: "Conditions in the braking problem", href: "/solve/latest-brake" },
  fluids: { code: "Binary search for the floating fluid", href: "/solve/floating-fluid" },
};

export default function LearnPage() {
  const { data } = useLearn();
  const problems = useProblems();
  const next = problems.ready ? recommend(problems.data, (id) => problem(id)?.title) : null;
  return (
    <LearnFrame
      title="Learn"
      hero={
        <section className="px-5 pb-4 pt-10 sm:px-10 xl:px-14" aria-labelledby="curious">
          <p className="text-sm font-semibold uppercase tracking-wider text-link">Learn · part of the Laboratory</p>
          <h1 id="curious" className="mt-2 max-w-4xl text-5xl leading-[1.02] sm:text-7xl">
            What are you curious about today?
          </h1>
          <p className="mt-4 max-w-2xl text-lg sm:text-xl">Ask in English or Bengali. PhyCode answers from checked sources, shows you the physics, and gives you code to write.</p>
          <SearchBox big className="mt-6 w-full max-w-2xl" label="What are you curious about today?" />
          <ul className="mt-5 flex max-w-4xl flex-wrap gap-2" aria-label="Questions to try" data-testid="learn-ask">
            {ASK.map(({ q, href }) => (
              <li key={q}>
                <Link href={href} className="inline-flex min-h-[40px] items-center rounded-full border border-line px-4 text-base hover:border-action hover:text-link">
                  {q}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5"><Link href="/films" className="inline-flex min-h-[44px] items-center gap-2 text-lg text-link underline underline-offset-4" data-testid="learn-films"><span aria-hidden="true">▶</span> Watch the films: short narrated explanations with captions</Link></p>
        </section>
      }
    >
      {next && (
        <section className="mb-14 grid max-w-5xl items-center gap-6 rounded-lg bg-surface/85 p-6 sm:grid-cols-[1fr_auto] sm:p-8" aria-labelledby="continue" data-testid="learn-continue">
          <div>
            <h2 id="continue" className="text-sm font-semibold uppercase tracking-wider text-link">
              Continue your investigation
            </h2>
            <p className="mt-2 text-2xl leading-snug">{next.text}</p>
            <p className="mt-2 text-sm text-muted">From your own record in this browser.</p>
          </div>
          <Link href={next.href} className={primaryAction}>
            {next.label} →
          </Link>
        </section>
      )}

      <section aria-labelledby="questions" className="max-w-6xl">
        <h2 id="questions" className="text-4xl">
          Start from a question
        </h2>
        <div className="mt-6 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Link href="/why/rain" className="group block rounded-lg bg-surface/85 p-5" data-testid="learn-rain">
            <Cloud />
            <p className="mt-3 text-sm font-semibold uppercase tracking-wider text-link">Water cycle · Sliding window · about 15 minutes</p>
            <p className="mt-1 font-heading text-3xl group-hover:text-link">Why does it rain?</p>
            <p className="mt-1 text-lg">Make a cloud, find the drop the air cannot hold up, then find the rainiest week in Python.</p>
          </Link>
          <ul className="divide-y divide-line border-y border-line">
            {INVESTIGATIONS.filter((i) => i.id !== "rain").map((i) => (
              <li key={i.id}>
                <Link href={`/why/${i.id}`} className="group block py-4">
                  <span className="block font-heading text-2xl group-hover:text-link">{i.question}</span>
                  <span className="mt-1 block text-muted">{i.answer.split(". ")[0]}.</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-16 max-w-6xl" aria-labelledby="lessons">
        <h2 id="lessons" className="text-4xl">
          Investigations
        </h2>
        <p className="mt-2 max-w-prose text-muted">Each starts with an experiment you control and ends with code that you write.</p>
        <ul className="mt-4 grid gap-x-8 sm:grid-cols-3" data-testid="learn-lessons">
          {LESSONS.map((l) => (
            <li key={l.href} className="border-t border-line">
              <Link href={l.href} className="group block py-4">
                <span className="block font-heading text-2xl group-hover:text-link">{l.title}</span>
                <span className="mt-1 block text-muted">{l.what}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 max-w-6xl" aria-labelledby="orbit-lesson">
        <h2 id="orbit-lesson" className="text-4xl">
          Watch and predict
        </h2>
        <a href="/lessons/always-falling/index.html" className="group mt-4 block border-t border-line py-4" data-testid="learn-orbit">
          <span className="block font-heading text-2xl group-hover:text-link">Always falling: why doesn&apos;t a satellite hit Earth?</span>
          <span className="mt-1 block text-muted">A two-minute film with Phi that stops twice for your prediction, then an orbit you can move.</span>
        </a>
      </section>

      <section className="mt-16 max-w-6xl" aria-labelledby="universe">
        <h2 id="universe" className="text-4xl">
          Explore the collections
        </h2>
        <p className="mt-2 max-w-prose text-muted">Each chapter has six short steps: learn, predict, experiment, code, verify and review.</p>
        <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2" data-testid="learn-books">
          {BOOKS.map((book) => (
            <li key={book.id} className="flex flex-col rounded-lg bg-surface/85 p-5 sm:p-6">
              <div className="overflow-hidden rounded">{PREVIEW[book.id]}</div>
              <h3 className="mt-4 text-3xl leading-tight">{book.title}</h3>
              <p className="mt-1 text-muted">{book.about}</p>
              {book.chapters.map((chapter) => {
                const done = data ? stepsDone(data, `${book.id}/${chapter.id}`) : 0;
                return (
                  <div key={chapter.id} className="mt-4">
                    <p className="font-heading text-2xl">{chapter.title}</p>
                    <p className="mt-1 text-lg">{chapter.question}</p>
                    <p className="mt-2 text-sm text-muted">
                      About {chapter.minutes} minutes · {done} of {STEPS.length} steps done
                      {SKILL[book.id] && (
                        <>
                          {" "}
                          · Code:{" "}
                          <Link href={SKILL[book.id].href} className="underline underline-offset-4 hover:text-link">
                            {SKILL[book.id].code}
                          </Link>
                        </>
                      )}
                    </p>
                    <Link href={chapterPath(book, chapter)} className={`${done ? secondaryAction : primaryAction} mt-4`}>
                      {done === STEPS.length ? "Read it again" : done ? "Continue this chapter" : "Start this chapter"}
                    </Link>
                  </div>
                );
              })}
            </li>
          ))}
          <li className="flex flex-col rounded-lg bg-surface/85 p-5 sm:p-6">
            <div className="overflow-hidden rounded">
              <Sunflower />
            </div>
            <h3 className="mt-4 text-3xl leading-tight">Mathematics in Nature</h3>
            <p className="mt-1 text-muted">Why a sunflower turns by 137.5° between seeds.</p>
            <p className="mt-4 text-lg">Change the angle and watch the seeds crowd or spread, then measure it in Python.</p>
            <p className="mt-2 text-sm text-muted">
              Code:{" "}
              <Link href="/solve/closest-seeds" className="underline underline-offset-4 hover:text-link">
                nested loops in the tightest spot of a sunflower
              </Link>
            </p>
            <Link href="/experiment/nature" className={`${primaryAction} mt-4`}>
              Open the experiment
            </Link>
          </li>
        </ul>
      </section>

      <section className="mt-16" aria-labelledby="map">
        <h2 id="map" className="text-4xl">
          What builds on what
        </h2>
        <p className="mt-2 max-w-prose text-muted">Stuck on something? Look at what it needs first. The status comes only from your own answers and mistakes in this browser.</p>
        <ul className="mt-6 grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="concepts">
          {CONCEPTS.map((concept) => {
            const state = data ? statusOf(data, concept.id) : null;
            return (
              <li key={concept.id}>
                <Link href={concept.href} className="group block h-full py-4">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-heading text-2xl group-hover:text-link">{concept.name}</span>
                    {state && <span className={`shrink-0 text-sm ${TONE[state.status]}`}>{state.status}</span>}
                  </span>
                  <span className="block">{concept.about}</span>
                  <span className="mt-1 block text-sm text-muted">
                    {concept.needs.length ? `Needs: ${concept.needs.map((id) => conceptById(id).name).join(", ")}` : "You can start here"}
                    {state && state.status !== "Not explored" && `. ${state.why}`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </LearnFrame>
  );
}
