import Link from "next/link";
import React, { useState } from "react";
import { feedback, LESSONS } from "@/labs/feedback";
import type { Run } from "@/labs/physics";
import { equationById } from "@/learn/equations";

/** What a finished challenge run teaches: the numbers, a question, and hints for those who ask. The guess is judged by itself. */
const Result: React.FC<{ box: React.RefObject<HTMLDivElement>; id: string; run: Run; goal: number; won: boolean; fair: boolean; end: string; guess: { right: boolean; text: string } | null; before: string | null; compare?: () => void }> = ({ box, id, run, goal, won, fair, end, guess, before, compare }) => {
  const [open, setOpen] = useState(0);
  const f = feedback(id, run, goal);
  const lesson = LESSONS[id];
  return (
    <div ref={box} className="pop pointer-events-auto mb-3 rounded-lg bg-surface/95 p-4 text-lg shadow-xl overflow-y-auto max-sm:-mr-16 max-sm:max-h-[46svh] max-sm:text-base sm:absolute sm:bottom-full sm:left-6 sm:mb-0 sm:max-h-[calc(100svh-26rem)] sm:w-[29rem]" data-testid="outcome" role="status">
      <strong className={`block font-heading text-2xl font-normal leading-tight sm:text-3xl ${won ? "text-success" : ""}`}>{won ? "On target." : !fair ? "More than one thing was changed." : f.title ?? `${end}.`}</strong>
      <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
        {f.rows.slice(0, won ? 2 : 3).map(([name, value]) => (
          <div key={name}><dt className="text-sm text-muted">{name}</dt><dd className="whitespace-nowrap font-mono">{value}</dd></div>
        ))}
      </dl>
      {guess && <p className={`mt-2 ${guess.right ? "text-success" : "text-muted"}`} data-testid="guess">{guess.right ? "✓ You predicted this." : `You predicted “${guess.text}”.`}</p>}
      {before && <p className="mt-1 text-base text-muted max-sm:hidden">{before}</p>}
      {won ? (
        <div className="mt-3" data-testid="then">{lesson.then(run)} {compare && <button type="button" onClick={compare} className="mt-2 mr-4 min-h-[44px] rounded bg-elevated px-4 font-semibold hover:text-link" data-testid="compare-open">Watch both side by side</button>}<Link href={`/experiment/${lesson.next}`} className="whitespace-nowrap text-link underline underline-offset-4">{equationById(lesson.next)?.title} →</Link></div>
      ) : (
        <>
          <p className="mt-3">{fair ? f.ask : "Start again and change only one."}</p>
          {open > 0 && <p className="mt-2 border-l-2 border-action pl-3" data-testid="hint">{f.hints[open - 1]}</p>}
          {open < f.hints.length && <button type="button" onClick={() => setOpen(open + 1)} className="mt-1 min-h-[44px] text-link underline underline-offset-4" data-testid="more-hint">{open === 0 ? "Show me a hint" : open === f.hints.length - 1 ? "Show me the answer" : "One more hint"}</button>}
          {compare && <button type="button" onClick={compare} className="mt-1 ml-5 min-h-[44px] text-link underline underline-offset-4" data-testid="compare-open">Compare with the try before</button>}
        </>
      )}
    </div>
  );
};
export default Result;
