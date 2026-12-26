import type { GetStaticPaths, GetStaticProps } from "next";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Lab from "@/components/Labs/Lab";
import Explorer from "@/components/Learn/Explorer";
import LearnFrame from "@/components/Learn/LearnFrame";
import NoteBox from "@/components/Learn/NoteBox";
import QuestionCard from "@/components/Learn/QuestionCard";
import PhiHelp from "@/components/Phi/PhiHelp";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import { readLab } from "@/labs/session";
import { JOINED, labEquation, TASKS } from "@/labs/tasks";
import { CHAPTERS, chapterPath } from "@/learn/chapters";
import { CLAIMS } from "@/learn/claims";
import { EQUATIONS, equationById, pythonFor, starts, valueOf, type Equation } from "@/learn/equations";
import { describePoint } from "@/learn/diagnose";
import { show, type Env } from "@/learn/expr";
import { questionsOn } from "@/learn/questions";
import { useLearn } from "@/learn/store";

const goalFor = ({ result, vars }: Equation) => {
  const list = vars.map(({ name }) => name.charAt(0).toLowerCase() + name.slice(1));
  const said = list.length > 1 ? `${list.slice(0, -1).join(", ")} or ${list[list.length - 1]}` : list[0];
  return `Find out what happens to the ${result.charAt(0).toLowerCase() + result.slice(1)} when you change the ${said}.`;
};

/** A link from one experiment to another starts a new page. The numbers of the old one do not fit the new equation. */
export default function EquationPage({ id }: { id: string }) {
  return <OneEquation key={id} id={id} />;
}

function OneEquation({ id }: { id: string }) {
  const equation = equationById(id)!;
  const learn = useLearn();
  const { visit, answer, owner } = learn;
  const world = JOINED.includes(id) ? TASKS[id] : null;
  // The 3D world and the graph under it use the same numbers, unless the world has other sizes than the equation page.
  const apart = Boolean(world?.vars);
  const [values, setValues] = useState(() => (world && !apart ? world.start : starts(equation)));
  const [own, setOwn] = useState(() => world?.start ?? {});
  const [outside, setOutside] = useState(0);
  const [open, setOpen] = useState(!world);
  const [asked, setAsked] = useState(0);
  const change = useCallback((next: Env) => (setValues((old) => ({ ...old, ...next })), setOutside((n) => n + 1)), []);
  useEffect(() => {
    setValues(world && !apart ? world.start : starts(equation));
    setOwn(world?.start ?? {});
    setAsked(0);
    visit({ href: `/experiment/${equation.id}`, title: equation.title, detail: "Equation" });
  }, [equation, visit, world, apart]);
  // The graph gives the answer of the challenge away, so it waits for the first try.
  useEffect(() => setOpen(!world || readLab(owner, id).tries.length > 0), [world, owner, id]);

  usePhiContext(useMemo(() => ({ equation: equation.id, concept: equation.concept, values: Object.fromEntries(equation.vars.map((v) => [v.id, (apart ? own : values)[v.id]])) }), [equation, values, own, apart]));

  const questions = questionsOn(equation.concept);
  const question = questions[asked % questions.length];
  const chapter = CHAPTERS.find((item) => item.chapter.equation === equation.id);
  const claim = CLAIMS.find((item) => item.concept === equation.concept);
  const { example } = equation;
  const at = EQUATIONS.indexOf(equation);
  const next = EQUATIONS[(at + 1) % EQUATIONS.length];
  return (
    <LearnFrame title={equation.title} lead={equation.about} path={[{ name: "Laboratory", href: "/experiment" }]} goal={goalFor(equation)} hero={world && (
      // Phi looks for this name to show the experiment and its sliders.
      <div data-testid="explorer">
        <Lab key={id} equation={labEquation(id)} values={apart ? own : values} onChange={apart ? setOwn : setValues} owner={owner} outside={outside} onTry={() => setOpen(true)} />
      </div>
    )}>
      {!open && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3" data-testid="maths-closed">
          <button type="button" onClick={() => setOpen(true)} className={secondaryAction}>
            Show the equation and its graph
          </button>
          <p className="text-lg text-muted">They give the answer away, so try the challenge first.</p>
        </div>
      )}
      {open && <Explorer key={id} equation={equation} values={values} onChange={change}>
        <h3 className="text-3xl">Try this</h3>
        <p className="mt-3 text-xl leading-relaxed">{equation.look}</p>
        <PhiHelp className="mt-4" asks={[{ label: "Explain this simply", intent: "simple", arg: equation.concept }, { label: "Show me the evidence", intent: "evidence" }]} />
      </Explorer>}

      <div className="mt-20 grid grid-cols-1 gap-x-16 gap-y-12 text-lg leading-relaxed lg:grid-cols-2">
        <section>
          <h2 className="text-3xl">True only if</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {equation.assumptions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-3xl">Easy mistakes</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {equation.mistakes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-3xl">A worked example</h2>
          <p className="mt-3">{example.story}</p>
          <p className="mt-3 font-mono">{describePoint(equation, equation.vars.map(({ id: v }) => example.values[v]))}</p>
          <p className="mt-3">
            {equation.left} = <strong className="font-mono text-lg">{show(valueOf(equation, example.values))}</strong> {equation.unit}
          </p>
          <button type="button" onClick={() => (change(example.values), setOpen(true), !apart && window.scrollTo({ top: 0, behavior: "smooth" }))} className={`${secondaryAction} mt-4`}>
            Put these numbers in the experiment
          </button>
        </section>
        <section>
          <h2 className="text-3xl">In Python</h2>
          <pre className="night mt-3 overflow-x-auto rounded bg-paper p-4 font-mono">{pythonFor(equation)}</pre>
          <p className="mt-3 text-muted">Write it yourself, without looking. PhyCode tests it against the equation.</p>
          <Link href={`/practice/debug?model=${equation.id}`} className={`${primaryAction} mt-4`}>
            Write it in Python
          </Link>
        </section>
      </div>

      <div className="mt-16 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <QuestionCard question={question} label="Check yourself" onAnswer={(right) => answer(question, right)} next={questions.length > 1 ? { text: "Try another question", go: () => setAsked(asked + 1) } : undefined} />
        <div className="space-y-8">
          <section>
            <h2 className="text-3xl">Where to go from here</h2>
            <ul className="mt-2">
              {chapter && (
                <li>
                  <Link href={chapterPath(chapter.book, chapter.chapter)} className="inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4">
                    Read the chapter: {chapter.chapter.title}
                  </Link>
                </li>
              )}
              {(equation.id === "velocity" || equation.id === "displacement") && (
                <li>
                  <Link href={`/experiment/motion?eq=${encodeURIComponent(equation.id === "velocity" ? "v = u + a t" : "s = u t + 1/2 a t^2")}`} className="inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4">
                    See its graphs and its derivative, step by step
                  </Link>
                </li>
              )}
              {claim && (
                <li>
                  <Link href={`/experiment/claims/${claim.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4">
                    Test an AI claim: {claim.title}
                  </Link>
                </li>
              )}
              <li>
                <Link href={`/experiment/${next.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4">
                  Next equation: {next.title}
                </Link>
              </li>
            </ul>
          </section>
          <NoteBox learn={learn} where={equation.title} href={`/experiment/${equation.id}`} />
        </div>
      </div>
    </LearnFrame>
  );
}

export const getStaticPaths: GetStaticPaths = () => ({ paths: EQUATIONS.map(({ id }) => ({ params: { equation: id } })), fallback: false });
export const getStaticProps: GetStaticProps = ({ params }) => ({ props: { id: params!.equation } });
