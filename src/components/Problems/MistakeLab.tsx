import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import { problem } from "@/problems/catalog";
import { followUpFor } from "@/problems/followups";
import { daysUntil, inputsOf, nextDue, passedAlone, SCHEDULE_DAYS, type CodeMistake } from "@/problems/mistakes";
import { useProblems } from "@/problems/store";

// The 3D player reads this browser's settings, so it is drawn only in the browser.
const CaseWorld = dynamic(() => import("@/components/Labs/CaseWorld"), { ssr: false, loading: () => <div className="h-full rounded bg-paper" /> });

const dateOf = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** One remembered mistake: what went wrong, how it was repaired, the replay, and the follow-up with its date. */
function Record({ m, now }: { m: CodeMistake; now: number }) {
  const p = problem(m.id);
  const next = followUpFor(m.id);
  const [replay, setReplay] = useState(false);
  if (!p) return null;
  const due = nextDue(m);
  const passed = passedAlone(m);
  const done = Boolean(m.repairedAt) && due === null;
  const days = due === null ? 0 : daysUntil(due, now);
  return (
    <li className={`${PANEL} space-y-4`} data-testid="mistake-record">
      <p className="text-sm font-semibold uppercase tracking-wider text-link">
        {dateOf(m.at)} · {p.idea}
      </p>
      <h3 className="text-3xl">{p.title}</h3>
      <div className="space-y-1 text-lg">
        <p>
          <strong>What went wrong.</strong> {m.what}
        </p>
        <p data-testid="mistake-cause">
          <strong>Why.</strong> {m.cause ?? "Not sure why. The check saw the result, not the reason, so nothing is guessed here."}
        </p>
        <p data-testid="mistake-repair">
          <strong>Repaired.</strong>{" "}
          {m.repairedAt
            ? `Yes, on ${dateOf(m.repairedAt)}, on attempt ${m.tries ?? "?"}, ${m.helped ? "after opening a hint or the solution" : "without hints or the solution"}.`
            : "Not yet."}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {!m.repairedAt && (
          <Link href={p.mission?.href ?? `/solve/${p.id}`} className={primaryAction}>
            Repair it
          </Link>
        )}
        {p.world && m.test && (
          <button type="button" className={secondaryAction} aria-expanded={replay} onClick={() => setReplay(!replay)} data-testid="mistake-replay">
            {replay ? "Hide the replay" : "▶ Watch the mistake again"}
          </button>
        )}
      </div>
      {replay && p.world && m.test && (
        <div className="h-[340px] overflow-hidden rounded sm:h-[420px]">
          <CaseWorld world={p.world} inputs={inputsOf(p, m.test)} answer={m.test.got as never} expected={m.test.expected as never} autoOpen fill="picture" table={false} />
        </div>
      )}
      {next && m.repairedAt && (
        <div className="space-y-2 border-t border-line pt-4" data-testid="mistake-next">
          <p className="text-lg">
            <strong>What next.</strong> {next.title.replace(/^Follow-up: the /, "The ").replace(/^Follow-up: /, "")}: {next.situation} Same idea, new situation, no hints on the first try.
          </p>
          <p className="text-base" data-testid="mistake-due">
            {done
              ? `Remembered: solved alone ${passed} times, after 1, 3, 7 and 14 days.`
              : days === 0
                ? `Due today. Solved alone so far: ${passed} of ${SCHEDULE_DAYS.length}.`
                : `Comes back on ${dateOf(due!)}, in ${days} ${days === 1 ? "day" : "days"}. Solved alone so far: ${passed} of ${SCHEDULE_DAYS.length}.`}
          </p>
          {!done && (
            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/solve/${next.id}?fresh=1`} className={days === 0 ? primaryAction : secondaryAction} data-testid="mistake-try">
                {days === 0 ? "Start the follow-up" : "Try it now"}
              </Link>
              {days > 0 && <span className="text-base text-muted">Trying early counts as a review today.</span>}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** The Mistake Laboratory, inside the Journal: the problems this learner got wrong, kept in this browser. */
export default function MistakeLab() {
  const { data, ready } = useProblems();
  const [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);
  if (!ready || !now) return null;
  const list = Object.values(data.mistakes ?? {}).sort((a, b) => (nextDue(a) ?? Infinity) - (nextDue(b) ?? Infinity) || b.at - a.at);
  return (
    <section id="code-mistakes" className="mb-16 scroll-mt-28" aria-labelledby="lab-title">
      <h2 id="lab-title" className="text-4xl">
        Mistake Laboratory
      </h2>
      <p className="mb-5 mt-2 max-w-3xl text-lg">
        Code you got wrong first. PhyCode keeps what the check saw, then brings the same idea back in a new problem after 1, 3, 7 and 14 days. That
        schedule is a starting point we are testing, not a proven best. Kept in this browser.
      </p>
      {list.length ? (
        <ul className="space-y-6">
          {list.map((m) => (
            <Record key={m.id} m={m} now={now} />
          ))}
        </ul>
      ) : (
        <p className={`${PANEL} text-lg`} data-testid="mistake-empty">
          Nothing here yet. When a submission to{" "}
          <Link href="/solve/kinetic-energy" className={TEXT_LINK}>
            Energy of a moving car
          </Link>
          ,{" "}
          <Link href="/solve/latest-brake" className={TEXT_LINK}>
            Emergency braking
          </Link>{" "}
          or{" "}
          <Link href="/solve/clear-the-wall" className={TEXT_LINK}>
            Clear the wall
          </Link>{" "}
          fails, it is kept here with a follow-up for later.
        </p>
      )}
    </section>
  );
}
