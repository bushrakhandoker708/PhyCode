import Link from "next/link";
import React from "react";
import FittedName from "@/components/Brand/FittedName";
import OrbitStage from "@/components/Brand/OrbitStage";
import ProgressHead from "@/components/Brand/ProgressHead";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import IntentPicker from "@/components/Learn/IntentPicker";
import { useLabBook } from "@/hooks/useLabBook";
import { hasDraft } from "@/lib/drafts";
import { suggestions, type Suggestion } from "@/learn/next";
import { dayOf } from "@/learn/schedule";
import { hasWork, useLearn } from "@/learn/store";
import type { Student } from "@/lib/problems";
import type { DBProblem } from "@/utils/types/problem";

const COLUMN = "border-line py-10 max-lg:border-t max-lg:first:border-0 lg:border-l lg:px-10 lg:first:border-0 lg:first:pl-0 lg:last:pr-0";
const TEXT_LINK = "inline-flex min-h-[44px] items-center font-semibold text-ink underline decoration-action decoration-2 underline-offset-8 hover:text-link";
const problemPath = (id: string) => `/problems/${encodeURIComponent(id)}`;

interface DashboardProps {
  uid: string;
  name: string;
  problems: DBProblem[];
  student: Student | null;
  studentFailed: boolean;
}

/** The first half of the home page: what to do next, and what this student has really done. */
const Dashboard: React.FC<DashboardProps> = ({ uid, name, problems, student, studentFailed }) => {
  const lab = useLabBook();
  const { data, hide } = useLearn();
  const solved = problems.filter(({ id }) => student?.solved.includes(id));
  const open = student ? problems.filter(({ id, link }) => !student.solved.includes(id) && !link) : [];
  const draft = open.find(({ id }) => hasDraft(uid, id));
  const next = draft ?? open[0];
  const mission = lab?.missions.find(({ done }) => !done);
  const latest = student && problems.find(({ id }) => id === student.solved[student.solved.length - 1]);
  const starred = problems.filter(({ id }) => student?.starred.includes(id));
  const ready = student && problems.length > 0;
  // Nothing done anywhere yet: ask what they came for, instead of a "welcome back" and a row of zeros.
  const isNew = Boolean(student && lab && data && !lab.started && !draft && !student.solved.length && !hasWork(data));
  const coding: Suggestion[] = next
    ? [{
        id: `problem:${next.id}`,
        title: next.title,
        why: draft ? "Your code for this problem is waiting, not yet submitted." : `${solved.length ? "You solved the problems before it" : "A good first coding problem"}. ${next.difficulty}, ${next.category}.`,
        action: draft ? "Go back to my code" : "Open this problem",
        href: problemPath(next.id),
      }]
    : [];
  const missions: Suggestion[] = mission ? [{ id: `lab:${mission.name}`, title: `Gravity Lab: ${mission.name}`, why: `${mission.task}. ${lab?.started ? "You have already started in the lab." : "You can start without writing code."}`, action: "Open this mission", href: mission.href }] : [];
  const today = dayOf(new Date());
  const learned = data ? suggestions(data) : [];
  const waiting = ([...(draft ? coding : []), ...learned, ...missions, ...(draft ? [] : coding)]).filter(({ id }) => data?.hidden[id] !== today);
  const [top, ...others] = data && (student || studentFailed) ? waiting : [];

  return (
    <>
      <section className="grid gap-x-12 gap-y-12 pb-12 pt-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:pb-16 lg:pt-12">
        <div className="flex flex-col justify-center [container-type:inline-size]">
          <h1 className="text-[min(5.5rem,16.4cqi)] leading-none">
            {isNew ? "Welcome" : "Welcome back"}{name ? "," : "."}
            {name && (
              <>
                {" "}
                <em className="mt-2 block">
                  <FittedName name={name} />
                </em>
              </>
            )}
          </h1>

          {isNew ? (
            <div className="mt-8" data-testid="next-step">
              <h2 className="text-3xl leading-tight">What are you trying to understand today?</h2>
              <IntentPicker className="mt-4" />
            </div>
          ) : (
            <div className="mt-8 border-l-2 border-action pl-6" data-testid="next-step">
              {top ? (
                <>
                  <p className="text-muted">What to do next</p>
                  <h2 className="mt-1 text-4xl leading-tight">{top.title}</h2>
                  <p className="mt-2 text-lg">{top.why}</p>
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <a className={primaryAction} href={top.href}>
                      {top.action}
                    </a>
                    <button type="button" className="min-h-[44px] text-muted underline underline-offset-4 hover:text-link" onClick={() => hide(top.id)}>
                      Not today
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-lg text-muted">{ready && data ? "Nothing is waiting for you." : "Opening your journal…"}</p>
              )}
              {studentFailed && (
                <p role="status" className="mt-4 text-danger">
                  We could not load your progress. Refresh to see it.
                </p>
              )}
            </div>
          )}
          {!name && student && (
            <p className="mt-5 text-muted">
              What should we call you?{" "}
              <Link href="/profile#details" className="font-semibold text-link underline underline-offset-4">
                Add your name
              </Link>
            </p>
          )}
        </div>

        <OrbitStage />
      </section>

      {!isNew && others.length > 0 && (
        <section className="border-t border-line py-10" aria-labelledby="also">
          <h2 id="also" className="text-4xl">Or one of these</h2>
          <ul className="mt-5 grid gap-5 md:grid-cols-3" data-testid="also">
            {others.slice(0, 3).map(({ id, title, why, action, href }) => (
              <li key={id} className="flex flex-col border border-line bg-surface/70 p-5">
                <h3 className="text-2xl leading-tight">{title}</h3>
                <p className="mb-4 mt-2 text-muted">{why}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4">
                  <a href={href} className={TEXT_LINK}>
                    {action}
                  </a>
                  <button type="button" onClick={() => hide(id)} aria-label={`Not today: ${title}`} className="min-h-[44px] text-sm text-muted hover:text-link">
                    Not today
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!isNew && <div className="grid border-t border-line lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,3fr)]" data-testid="journal">
        <section className={COLUMN} aria-labelledby="coding">
          <h2 id="coding" className="text-4xl">
            Problems solved
          </h2>
          {ready ? (
            <div className="mt-6 flex items-center gap-6" data-testid="progress">
              <ProgressHead total={problems.length} done={solved.length} className="h-36 w-36 shrink-0" />
              <div>
                <p className="text-4xl font-semibold leading-none">
                  {solved.length} <span className="text-2xl text-muted">of {problems.length}</span>
                </p>
                <p className="mt-3 text-muted">{solved.length ? "Each gold seed is a problem you solved." : "Each seed turns gold when you solve a problem."}</p>
                {latest && (
                  <p className="mt-3">
                    <span className="text-muted">Latest: </span>
                    <Link href={problemPath(latest.id)} className="font-semibold text-link underline-offset-4 hover:underline">
                      {latest.title}
                    </Link>
                    {student.lastSolved && <span className="text-muted">, {student.lastSolved.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</span>}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-6 text-muted">{studentFailed ? "We could not load this." : student ? "The list of problems is not here yet." : "Loading…"}</p>
          )}
        </section>

        <section className={COLUMN} aria-labelledby="laboratory">
          <h2 id="laboratory" className="text-4xl">
            Laboratory notes
          </h2>
          {lab && (
            <>
              <ol className="mt-5" data-testid="missions">
                {lab.missions.map(({ name: title, task, href, done }) => (
                  <li key={title} className="border-b border-line last:border-0">
                    <a href={href} className="group flex items-center gap-4 py-3">
                      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" strokeWidth="1.8" aria-hidden="true">
                        <circle cx="12" cy="12" r="9.5" stroke={done ? "#E2B943" : "#ADA783"} strokeDasharray={done ? undefined : "2.4 3"} />
                        {done && <path d="M7.5 12.4l3 3 6-6.6" stroke="#E2B943" />}
                      </svg>
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading text-2xl leading-tight group-hover:text-link">{title}</span>
                        <span className="block text-muted">{task}</span>
                      </span>
                      <span className={`text-sm ${done ? "text-link" : "text-muted"}`}>{done ? "Done" : "Open"}</span>
                    </a>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-muted">
                {lab.runs ? `${lab.runs} ${lab.runs === 1 ? "experiment" : "experiments"} run. ` : lab.started ? "" : "No experiments yet. "}
                These notes are saved in this browser, not in your account.
              </p>
              {lab.started && (
                <a href="/gravity.html#review" className={TEXT_LINK}>
                  Open the lab book
                </a>
              )}
            </>
          )}
        </section>

        <section className={COLUMN} aria-labelledby="kept">
          <h2 id="kept" className="text-4xl">
            Kept for later
          </h2>
          {starred.length ? (
            <ul className="mt-5">
              {starred.slice(0, 5).map(({ id, title, link }) => (
                <li key={id} className="border-b border-line last:border-0">
                  <a href={link ?? problemPath(id)} className="flex min-h-[52px] items-center py-2 font-heading text-2xl leading-tight hover:text-link">
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-muted">{studentFailed ? "We could not load this." : student ? "Star a problem and it waits for you here." : "Loading…"}</p>
          )}
          {starred.length > 5 && (
            <Link href="/profile#progress" className={TEXT_LINK}>
              See all {starred.length}
            </Link>
          )}
        </section>
      </div>}
    </>
  );
};

export default Dashboard;
