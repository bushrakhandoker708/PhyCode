import Link from "next/link";
import React from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame from "@/components/Learn/LearnFrame";
import SearchBox from "@/components/Learn/SearchBox";
import { BOOKS, chapterPath, STEPS } from "@/learn/chapters";
import { CONCEPTS, conceptById } from "@/learn/concepts";
import { stepsDone } from "@/learn/next";
import { statusOf, useLearn, type Status } from "@/learn/store";

const TONE: Record<Status, string> = { "Not explored": "text-muted", Practising: "text-accent", "Needs review": "text-amber", "Shown alone": "text-success" };

export default function LearnPage() {
  const { data } = useLearn();
  return (
    <LearnFrame title="Learn" lead="Pick a chapter. Each one has six short steps: learn, predict, experiment, code, verify and review." aside={<SearchBox />}>
      <ul className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {BOOKS.map((book) => (
          <li key={book.id} className="flex flex-col border border-line bg-surface/70 p-6">
            <h2 className="text-3xl leading-tight">{book.title}</h2>
            <p className="mt-2 text-muted">{book.about}</p>
            {book.chapters.map((chapter) => {
              const done = data ? stepsDone(data, `${book.id}/${chapter.id}`) : 0;
              return (
                <div key={chapter.id} className="mt-5 border-t border-line pt-5">
                  <h3 className="text-2xl">{chapter.title}</h3>
                  <p className="mt-1 text-lg">{chapter.question}</p>
                  <p className="mt-2 text-sm text-muted">
                    About {chapter.minutes} minutes{done > 0 && `. ${done} of ${STEPS.length} steps done`}
                  </p>
                  <Link href={chapterPath(book, chapter)} className={`${primaryAction} mt-4`}>
                    {done === STEPS.length ? "Read it again" : done ? "Continue this chapter" : "Start this chapter"}
                  </Link>
                </div>
              );
            })}
            <p className="mt-auto pt-6 text-sm text-muted">Not written yet: {book.planned.join(", ")}.</p>
          </li>
        ))}
      </ul>

      <section className="mt-16" aria-labelledby="map">
        <h2 id="map" className="text-4xl">What builds on what</h2>
        <p className="mt-2 max-w-prose text-muted">Stuck on something? Look at what it needs first. The status comes only from your own answers and mistakes in this browser.</p>
        <ul className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2 xl:grid-cols-4" data-testid="concepts">
          {CONCEPTS.map((concept) => {
            const state = data ? statusOf(data, concept.id) : null;
            return (
              <li key={concept.id} className="border-t border-line">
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
