import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import {
  primaryAction,
  secondaryAction,
} from "@/components/Feedback/StatusPanel";
import { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import { problem } from "@/problems/catalog";
import { FOLLOWUPS, followUpFor } from "@/problems/followups";
import {
  daysUntil,
  inputsOf,
  isDue,
  nextDue,
  passedAlone,
  recommend,
  remembered,
  SCHEDULE_DAYS,
  type CodeMistake,
} from "@/problems/mistakes";
import { useProblems as useStore, type ProblemsData } from "@/problems/store";

// The 3D player reads this browser's settings, so it is drawn only in the browser.
const CaseWorld = dynamic(() => import("@/components/Labs/CaseWorld"), {
  ssr: false,
  loading: () => <div className="h-full rounded bg-paper" />,
});

const dateOf = (t: number) =>
  new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** A small picture of the experiment. Braking is a frame of a real replay; the others are the lab cards. */
const PICTURE: Record<string, string> = {
  "latest-brake": "/problems/braking.jpg",
  "braking-distance": "/problems/braking.jpg",
  "kinetic-energy": "/labs/cards/kinetic-energy.webp",
  "escape-from-earth": "/labs/earth-small.webp",
  "clear-the-wall": "/labs/cards/projectile.webp",
};

/** The ideas that the Mistake Laboratory follows, each with the problems that practise it. */
const IDEAS = [
  {
    name: "Braking distance",
    first: ["latest-brake", "braking-distance"],
    followUp: "safe-speed",
  },
  {
    name: "Kinetic energy",
    first: ["kinetic-energy"],
    followUp: "sprint-energy",
  },
  {
    name: "Binary search",
    first: ["escape-from-earth", "clear-the-wall"],
    followUp: "smallest-speeds",
  },
];

/** Where the learner stands on one idea, in words, from the records alone. */
function standing(idea: (typeof IDEAS)[number], d: ProblemsData) {
  const records = idea.first
    .map((id) => d.mistakes?.[id])
    .filter((m): m is CodeMistake => Boolean(m));
  const kept = Math.max(0, ...records.map(passedAlone));
  const solved = idea.first.filter((id) => d.solved.includes(id));
  const fresh = d.alone?.[idea.followUp] && d.solved.includes(idea.followUp);
  const open = records.find((m) => !m.repairedAt);
  const start = problem(idea.first[0]);
  const go = (id: string) => problem(id)?.mission?.href ?? `/solve/${id}`;
  if (kept >= SCHEDULE_DAYS.length)
    return { state: "Remembered over two weeks", action: null };
  if (kept > 0 || (fresh && !records.length))
    return {
      state: "Shown alone in a new situation",
      action: {
        label: "Practise again",
        href: `/solve/${idea.followUp}?fresh=1`,
      },
    };
  if (open)
    return {
      state: "A test still fails",
      action: { label: "Repair it", href: go(open.id) },
    };
  if (solved.length) {
    const helped =
      records.some((m) => m.helped) || solved.some((id) => d.helped?.[id]);
    return {
      state: helped ? "Solved with help" : "Solved on your own",
      action: {
        label: "Test it alone",
        href: `/solve/${idea.followUp}?fresh=1`,
      },
    };
  }
  if (idea.first.some((id) => d.code[id]))
    return {
      state: "Started",
      action: { label: "Continue", href: go(idea.first[0]) },
    };
  return {
    state: "Not tried yet",
    action: start ? { label: "Start", href: go(start.id) } : null,
  };
}

/** The learner's own counts. Follow-ups count only when solved with no hint and no solution opened. */
function counts(d: ProblemsData, now: number) {
  const list = Object.values(d.mistakes ?? {});
  const reviewed = list.reduce((n, m) => n + passedAlone(m), 0);
  const unrecorded = FOLLOWUPS.filter(
    (f) =>
      d.alone?.[f.id] &&
      d.solved.includes(f.id) &&
      !f.followUpOf?.some((id) => d.mistakes?.[id]),
  ).length;
  return [
    { label: "Problems solved", value: d.solved.length },
    {
      label: "Mistakes repaired",
      value: list.filter((m) => m.repairedAt).length,
    },
    { label: "Follow-ups passed alone", value: reviewed + unrecorded },
    { label: "Due today", value: list.filter((m) => isDue(m, now)).length },
  ];
}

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
      <div className="flex items-center gap-4">
        {PICTURE[m.id] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={PICTURE[m.id]}
            alt=""
            width={160}
            height={90}
            className="h-[72px] w-[128px] shrink-0 rounded object-cover sm:h-[90px] sm:w-[160px]"
            data-testid="mistake-picture"
          />
        )}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-link">
            {dateOf(m.at)} · {p.idea}
          </p>
          <h3 className="text-3xl">{p.title}</h3>
        </div>
      </div>
      <div className="space-y-1 text-lg">
        <p>
          <strong>What went wrong.</strong> {m.what}
        </p>
        <p data-testid="mistake-cause">
          <strong>Why.</strong>{" "}
          {m.cause ??
            "Not sure why. The check saw the result, not the reason, so nothing is guessed here."}
        </p>
        <p data-testid="mistake-repair">
          <strong>Repaired.</strong>{" "}
          {m.repairedAt
            ? `Yes, on ${dateOf(m.repairedAt)}, on attempt ${m.tries ?? "?"}, ${m.helped ? "after opening a hint or the solution" : "without hints or the solution"}.`
            : "Not yet."}
        </p>
        {remembered(m) && (
          <p data-testid="mistake-remembered">
            <strong>What Phi remembers.</strong> {remembered(m)}
          </p>
        )}
      </div>
      {(m.first || m.fixed || m.reviews.length > 0) && (
        <details className="text-base" data-testid="mistake-code">
          <summary className="min-h-[44px] cursor-pointer content-center text-lg underline decoration-action underline-offset-4">
            Your code{m.reviews.length ? " and later tries" : ""}
          </summary>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {m.first && (
              <div>
                <p className="font-semibold">First, wrong</p>
                <pre className="mt-1 overflow-x-auto rounded bg-paper p-3 font-mono text-sm">
                  {m.first}
                </pre>
              </div>
            )}
            {m.fixed && (
              <div>
                <p className="font-semibold">Repaired</p>
                <pre className="mt-1 overflow-x-auto rounded bg-paper p-3 font-mono text-sm">
                  {m.fixed}
                </pre>
              </div>
            )}
          </div>
          {m.reviews.length > 0 && (
            <ul className="mt-3 space-y-1" data-testid="mistake-reviews">
              {m.reviews.map((r) => (
                <li key={r.at}>
                  Follow-up on {dateOf(r.at)}:{" "}
                  {r.alone ? "solved alone" : "solved with help"}
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
      <div className="flex flex-wrap gap-3">
        {!m.repairedAt && (
          <Link
            href={p.mission?.href ?? `/solve/${p.id}`}
            className={primaryAction}
          >
            Repair it
          </Link>
        )}
        {p.world && m.test && (
          <button
            type="button"
            className={secondaryAction}
            aria-expanded={replay}
            onClick={() => setReplay(!replay)}
            data-testid="mistake-replay"
          >
            {replay ? "Hide the replay" : "▶ Watch the mistake again"}
          </button>
        )}
      </div>
      {replay && p.world && m.test && (
        <div className="h-[340px] overflow-hidden rounded sm:h-[420px]">
          <CaseWorld
            world={p.world}
            inputs={inputsOf(p, m.test)}
            answer={m.test.got as never}
            expected={m.test.expected as never}
            autoOpen
            fill="picture"
            table={false}
          />
        </div>
      )}
      {next && m.repairedAt && (
        <div
          className="space-y-2 border-t border-line pt-4"
          data-testid="mistake-next"
        >
          <p className="text-lg">
            <strong>What next.</strong>{" "}
            {next.title
              .replace(/^Follow-up: the /, "The ")
              .replace(/^Follow-up: /, "")}
            : {next.situation} Same idea, new situation, no hints on the first
            try.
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
              <Link
                href={`/solve/${next.id}?fresh=1`}
                className={days === 0 ? primaryAction : secondaryAction}
                data-testid="mistake-try"
              >
                {days === 0 ? "Start the follow-up" : "Try it now"}
              </Link>
              {days > 0 && (
                <span className="text-base text-muted">
                  Trying early counts as a review today.
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** The Mistake Laboratory, inside the Journal: the problems this learner got wrong, kept in this browser. */
export default function MistakeLab() {
  const { data, ready } = useStore();
  const [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);
  if (!ready || !now) return null;
  const list = Object.values(data.mistakes ?? {}).sort(
    (a, b) =>
      (nextDue(a) ?? Infinity) - (nextDue(b) ?? Infinity) || b.at - a.at,
  );
  return (
    <section
      id="code-mistakes"
      className="mb-16 scroll-mt-28"
      aria-labelledby="lab-title"
    >
      <h2 id="lab-title" className="text-4xl">
        Mistake Laboratory
      </h2>
      <p className="mb-5 mt-2 max-w-3xl text-lg">
        Code you got wrong first. PhyCode keeps what the check saw, then brings
        the same idea back in a new problem after 1, 3, 7 and 14 days. That
        schedule is a starting point we are testing, not a proven best. Kept in
        this browser.
      </p>
      <Overview data={data} now={now} />
      <h3 className="mb-4 mt-10 text-3xl">Your mistakes</h3>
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

/** The top of the Journal: one next step, four counts, and where each idea stands. */
function Overview({ data, now }: { data: ProblemsData; now: number }) {
  const rec = recommend(data, (id) => problem(id)?.title, now);
  return (
    <div className="space-y-8">
      {rec && (
        <div
          className="max-w-3xl rounded-lg border border-action p-5"
          data-testid="journal-recommend"
        >
          <p className="text-sm font-semibold uppercase tracking-wider text-link">
            Recommended for you
          </p>
          <p className="mt-2 text-lg">{rec.text}</p>
          <Link
            href={rec.href}
            className={`${primaryAction} mt-3`}
            data-testid="journal-recommend-go"
          >
            {rec.label} →
          </Link>
        </div>
      )}
      <dl
        className="grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4"
        data-testid="journal-counts"
      >
        {counts(data, now).map(({ label, value }) => (
          <div key={label} className={`${PANEL} !p-4`}>
            <dt className="text-base text-muted">{label}</dt>
            <dd className="text-4xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="text-3xl">Your ideas</h3>
        <ul
          className="mt-3 max-w-3xl divide-y divide-line"
          data-testid="journal-ideas"
        >
          {IDEAS.map((idea) => {
            const { state, action } = standing(idea, data);
            return (
              <li
                key={idea.name}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <span className="text-lg">
                  <strong>{idea.name}</strong> · {state}
                </span>
                {action && (
                  <Link href={action.href} className={TEXT_LINK}>
                    {action.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
