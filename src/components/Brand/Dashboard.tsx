import Link from "next/link";
import React from "react";
import FittedName from "@/components/Brand/FittedName";
import OrbitStage from "@/components/Brand/OrbitStage";
import ProgressHead from "@/components/Brand/ProgressHead";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { useLabBook } from "@/hooks/useLabBook";
import { hasDraft } from "@/lib/drafts";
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
  const solved = problems.filter(({ id }) => student?.solved.includes(id));
  const open = student ? problems.filter(({ id, link }) => !student.solved.includes(id) && !link) : [];
  const draft = open.find(({ id }) => hasDraft(uid, id));
  const next = draft ?? open[0];
  const mission = lab?.missions.find(({ done }) => !done);
  const latest = student && problems.find(({ id }) => id === student.solved[student.solved.length - 1]);
  const starred = problems.filter(({ id }) => student?.starred.includes(id));
  const ready = student && problems.length > 0;
  // Nothing done anywhere yet: show the way in, instead of a "welcome back".
  const isNew = Boolean(student && lab && !lab.started && !draft && !student.solved.length);
  const first = [
    { title: "Try the Gravity Lab", text: "See how a program can look right and still be wrong. You can start without writing code.", href: "/gravity.html" },
    { title: "Learn to code", text: "Short lessons in order, from your first loop.", href: "/dsa" },
    ...(next ? [{ title: next.title, text: `A good first problem. ${next.difficulty}, ${next.category}.`, href: problemPath(next.id) }] : []),
  ];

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
              <p className="text-lg text-muted">New here? Follow these steps in order.</p>
              <ol className="mt-4 space-y-3">
                {first.map(({ title, text, href }, i) => (
                  <li key={href}>
                    <a href={href} className={`group flex items-center gap-5 rounded border p-4 transition-colors ${i ? "border-line hover:border-action" : "border-action bg-surface/80 hover:bg-elevated"}`}>
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-semibold ${i ? "border border-line text-muted" : "bg-action text-on-action"}`} aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading text-2xl leading-tight group-hover:text-link">{title}</span>
                        <span className="mt-1 block text-muted">{text}</span>
                      </span>
                      <span className={i ? "text-muted" : "font-semibold text-link"}>{i ? "→" : "Start"}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <>
              <div className="mt-8 border-l-2 border-action pl-6" data-testid="next-step">
                {studentFailed ? (
                  <p role="status" className="text-lg text-danger">
                    We could not load your progress. Refresh to see it.
                  </p>
                ) : next ? (
                  <>
                    <p className="text-muted">{draft ? "Your code is waiting in" : solved.length ? "Next in your journal" : "A good first problem"}</p>
                    <p className="font-heading text-4xl leading-tight">{next.title}</p>
                    <p className="mt-1 text-muted">
                      {next.difficulty}, {next.category}
                    </p>
                  </>
                ) : ready && mission ? (
                  <>
                    <p className="text-muted">Every open problem is solved. Next, in the Gravity Lab</p>
                    <p className="font-heading text-4xl leading-tight">{mission.name}</p>
                    <p className="mt-1 text-muted">{mission.task}</p>
                  </>
                ) : (
                  <p className="text-lg text-muted">{student ? "The roadmap has lessons for every level." : "Opening your journal…"}</p>
                )}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                {next ? (
                  <Link className={primaryAction} href={problemPath(next.id)}>
                    {draft || solved.length ? "Continue" : "Start"}: {next.title}
                  </Link>
                ) : (
                  ready &&
                  mission && (
                    <a className={primaryAction} href={mission.href}>
                      Open {mission.name}
                    </a>
                  )
                )}
                <Link className={secondaryAction} href="/dsa">
                  DSA roadmap
                </Link>
              </div>
            </>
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

      <div className="grid border-t border-line lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,3fr)]" data-testid="journal">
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
      </div>
    </>
  );
};

export default Dashboard;
