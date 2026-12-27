import type { GetStaticPaths, GetStaticProps } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import Maths from "@/components/Learn/Maths";
import QuestionCard from "@/components/Learn/QuestionCard";
import { PICTURES } from "@/components/Lessons";
import { WatchNext } from "@/components/Phi/Video";
import { LESSONS, STAGES, lessonById, lessonKey, lessonPath, type StageId } from "@/learn/lessons";
import { useLearn } from "@/learn/store";

const Walk = dynamic(() => import("@/components/Lessons/CodeStages").then((m) => m.Walk), { ssr: false });
const Write = dynamic(() => import("@/components/Lessons/CodeStages").then((m) => m.Write), { ssr: false });
const Hunt = dynamic(() => import("@/components/Lessons/CodeStages").then((m) => m.Hunt), { ssr: false });
/** The 3D place where the same law can be tried. */
const LABS: Record<string, { href: string; name: string }> = {
  "kinetic-energy": { href: "/experiment/kinetic-energy", name: "Try it in the 3D lab" },
  braking: { href: "/solve/latest-brake", name: "Drive it in the 3D world" },
  "binary-search": { href: "/mission/escape-from-earth", name: "Launch it in the 3D mission" },
};
const stageIn = (path: string): StageId => STAGES.find(({ id }) => id === path.split("#")[1])?.id ?? "discover";

function LessonBody({ id }: { id: string }) {
  const lesson = lessonById(id)!;
  const key = lessonKey(id);
  const { asPath, push } = useRouter();
  const { data, visit, finishStep, predict, answer } = useLearn();
  const [stage, setStage] = useState<StageId>("discover");
  const [View, setView] = useState<Awaited<ReturnType<(typeof PICTURES)[string]>> | null>(null);
  const [mine, setMine] = useState<number | undefined>();
  const [knobs, setKnobs] = useState(lesson.knobs.map((k) => k.start));
  const [goals, setGoals] = useState<boolean[]>(lesson.visualise.goals.map(({ done }) => done(lesson.knobs.map((k) => k.start))));
  const [caught, setCaught] = useState<number[]>([]);
  const [answered, setAnswered] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [video, setVideo] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLDivElement>(null);
  // The answer is a moving picture, so it must be on the screen when it starts.
  useEffect(() => {
    if (mine !== undefined) film.current?.scrollIntoView({ block: "nearest" });
  }, [mine]);
  const before = useRef<StageId | null>(null);
  useEffect(() => {
    let live = true;
    PICTURES[id]().then((v) => live && setView(v));
    return () => {
      live = false;
    };
  }, [id]);
  useEffect(() => setStage(stageIn(asPath)), [asPath]);
  useEffect(() => {
    // A link to a stage that is typed or opened on the same page.
    const jump = () => setStage(stageIn(window.location.href));
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, []);
  const at = STAGES.findIndex((s) => s.id === stage);
  useEffect(() => {
    visit({ href: lessonPath(id, stage), title: lesson.title, detail: `Lesson, step ${at + 1} of ${STAGES.length}: ${STAGES[at].name}` });
    if (before.current && before.current !== stage) {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    }
    before.current = stage;
  }, [id, lesson, stage, at, visit]);
  const finished = (s: StageId) => Boolean(data?.steps[key]?.includes(s));
  const move = useCallback((next: number[]) => {
    setKnobs(next);
    setGoals((old) => lesson.visualise.goals.map(({ done }, i) => old[i] || done(next)));
  }, [lesson]);
  const all = goals.every(Boolean);
  useEffect(() => {
    if (all) finishStep(key, "visualise");
  }, [all, finishStep, key]);
  const understood = useCallback(() => finishStep(key, "understand"), [finishStep, key]);
  const next = STAGES[at + 1];
  const go = () => {
    if (stage === "discover") finishStep(key, "discover");
    if (next) void push(`#${next.id}`, undefined, { scroll: false });
  };
  const lab = LABS[id];
  const waits = stage === "predict" && mine === undefined;
  return (
    <LearnFrame title={lesson.title} compact path={[{ name: "Learn", href: "/learn" }]}>
      <nav aria-label="Stages of this lesson" className="mb-5">
        <ol className="flex flex-wrap gap-y-1 sm:gap-x-1">
          {STAGES.map((s, i) => (
            <li key={s.id}>
              <Link href={`#${s.id}`} scroll={false} aria-current={s.id === stage ? "step" : undefined} data-testid={`stage-${s.id}`} className={`flex min-h-[44px] items-center gap-2 rounded px-1 text-lg sm:px-3 ${s.id === stage ? "bg-elevated text-link" : "text-muted hover:bg-elevated hover:text-ink"}`}>
                <span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-semibold ${finished(s.id) ? "bg-success text-onAction" : s.id === stage ? "bg-action text-onAction" : "border border-line"}`}>{finished(s.id) ? "✓" : i + 1}</span>
                <span className={s.id === stage ? "" : "max-sm:sr-only"}>{s.name}</span>{finished(s.id) && <span className="sr-only">, done</span>}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <div ref={top} tabIndex={-1} className="mx-auto max-w-6xl scroll-mt-24 space-y-6 outline-none" data-testid={`lesson-${stage}`}>
        <h2 className="max-w-4xl text-3xl leading-tight sm:text-4xl">{stage === "discover" ? lesson.discover.title : stage === "predict" ? lesson.predict.text : stage === "understand" ? (id === "binary-search" ? "Follow the search, one launch at a time" : "Build the equation, one moment at a time") : stage === "master" ? "Now alone" : STAGES[at].goal}</h2>
        {!View && at < 4 && <p className="text-lg" role="status">Loading the picture…</p>}
        {View && stage === "discover" && (
          <>
            <View.Open reveal={false} />
            <div className="max-w-3xl space-y-3 text-xl leading-relaxed">{lesson.discover.say.map((s) => <p key={s}>{s}</p>)}</div>
          </>
        )}
        {View && stage === "predict" && (
          <>
            <div className="flex flex-wrap gap-3" role="group" aria-label="Your prediction">
              {lesson.predict.options.map((o, i) => (
                <button key={o} type="button" disabled={mine !== undefined} aria-pressed={mine === i} onClick={() => (setMine(i), predict(key, i), finishStep(key, "predict"))} data-testid={`predict-${i}`} className={`min-h-[56px] rounded border-2 px-6 text-xl ${mine === undefined ? "border-line hover:border-action" : i === lesson.predict.right ? "border-success bg-success/15" : i === mine ? "border-danger" : "border-line opacity-60"}`}>{o}</button>
              ))}
            </div>
            <div className="min-h-[3.5rem] max-w-3xl text-xl" role="status">{mine === undefined ? <p className="text-muted">Choose before you see it. A wrong guess costs nothing.</p> : <p><strong className={mine === lesson.predict.right ? "text-success" : "text-link"}>{mine === lesson.predict.right ? "Yes. " : `It is ${lesson.predict.options[lesson.predict.right]}. `}</strong>{lesson.predict.why}</p>}</div>
            <div ref={film}><View.Open key={String(mine)} reveal={mine !== undefined} chosen={mine} /></div>
          </>
        )}
        {View && stage === "visualise" && (
          <>
            <p className="max-w-4xl text-xl">{lesson.visualise.say}</p>
            <View.Play knobs={knobs} set={move} />
            <ul className="grid gap-x-8 gap-y-1 text-lg sm:grid-cols-2" aria-label="Try these">{lesson.visualise.goals.map((g, i) => <li key={g.text} className={goals[i] ? "text-success" : ""}><span aria-hidden="true">{goals[i] ? "✓" : "○"}</span> {g.text}{goals[i] && <span className="sr-only">, done</span>}</li>)}</ul>
            {all && <p className="max-w-4xl rounded-lg bg-surface/85 p-5 text-xl" role="status">{lesson.visualise.found}</p>}
          </>
        )}
        {View && stage === "understand" && (
          <>
            <View.Story onEnd={understood} />
            {lesson.proof && (
              <details className={PANEL}>
                <summary className="min-h-[44px] cursor-pointer text-xl">{lesson.proof.title}</summary>
                <ol className="mt-4 space-y-4">{lesson.proof.steps.map((s) => <li key={s.say} className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_18rem]"><span className="text-lg">{s.say}</span>{s.right && <Maths left={s.left} right={s.right} className="text-2xl" />}</li>)}</ol>
              </details>
            )}
            <details className={PANEL}>
              <summary className="min-h-[44px] cursor-pointer text-xl">When is this true?</summary>
              <ul className="mt-3 list-disc space-y-1 pl-6 text-lg">{lesson.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
            </details>
          </>
        )}
        {stage === "implement" && (
          <>
            <Walk lesson={lesson} />
            <section className={PANEL} aria-label="Your turn"><h3 className="mb-3 text-2xl">Your turn</h3><Write task={lesson.task} praise="You have written your own scientific program. Your progress is saved on this device." onSolved={() => finishStep(key, "implement")} /></section>
          </>
        )}
        {stage === "investigate" && lesson.bugs.map((bug, i) => (i === 0 || caught.includes(i - 1)) && (
          <div key={bug.title} className={PANEL}><Hunt task={lesson.task} bug={bug} onDone={() => { const now = Array.from(new Set([...caught, i])); setCaught(now); if (now.length === lesson.bugs.length) finishStep(key, "investigate"); }} /></div>
        ))}
        {stage === "master" && (
          <>
            {lesson.questions.map((question, i) => (i === 0 || answered.includes(lesson.questions[i - 1].id)) && <QuestionCard key={question.id} question={question} onAnswer={(right) => (setAnswered([...answered, question.id]), answer(question, right))} />)}
            <section className={PANEL} aria-label={lesson.master.title}><h3 className="mb-3 text-2xl">{lesson.master.title}</h3><Write task={lesson.master} praise="Nobody showed you this one. Your progress is saved on this device." onSolved={() => (setSolved(true), finishStep(key, "master"))} /></section>
            <section className={PANEL} aria-label="What to keep">
              <h3 className="text-2xl">{solved ? "You can do this now" : "What to keep"}</h3>
              <ul className="mt-3 list-disc space-y-1 pl-6 text-lg">{lesson.summary.map((s) => <li key={s}>{s}</li>)}</ul>
              <p className="mt-4 flex flex-wrap gap-x-8"><Link href={`/solve/${lesson.problem.id}`} className={TEXT_LINK}>Solve: {lesson.problem.title}</Link><Link href="/learn" className={TEXT_LINK}>Back to Learn</Link></p>
              <details className="mt-3"><summary className="min-h-[44px] cursor-pointer text-lg text-link">Read more</summary><ul className="space-y-1 text-lg">{lesson.references.map((r) => <li key={r.href}><a href={r.href} target="_blank" rel="noreferrer" className="text-link underline underline-offset-4">{r.name}</a>. {r.for}.</li>)}</ul></details>
            </section>
            <WatchNext topic={id} />
          </>
        )}
        {video && stage !== "master" && <div id="lesson-video" className="scroll-mt-24"><WatchNext topic={id} /></div>}
        <div className="flex flex-wrap items-center gap-4 pt-2">
          {next && <button type="button" onClick={go} disabled={waits} className={stage === "discover" || finished(stage) || mine !== undefined && stage === "predict" ? primaryAction : secondaryAction} data-testid="stage-next">{stage === "discover" ? "Make a prediction" : finished(stage) || stage === "predict" ? `Go on: ${next.name}` : `Skip to: ${next.name}`}</button>}
          {(stage === "visualise" || stage === "understand" || stage === "master") && <Link href={lab.href} className={TEXT_LINK} data-testid="to-lab">{lab.name}</Link>}
          {stage !== "master" && !video && <button type="button" className={TEXT_LINK} onClick={() => (setVideo(true), setTimeout(() => document.getElementById("lesson-video")?.scrollIntoView({ block: "start" }), 50))} data-testid="lesson-video-open">Watch a video on this</button>}
        </div>
      </div>
    </LearnFrame>
  );
}
export default function LessonPage({ id }: { id: string }) {
  return <LessonBody key={id} id={id} />;
}
export const getStaticPaths: GetStaticPaths = () => ({ paths: LESSONS.map(({ id }) => ({ params: { id } })), fallback: false });
export const getStaticProps: GetStaticProps = ({ params }) => ({ props: { id: params!.id } });
