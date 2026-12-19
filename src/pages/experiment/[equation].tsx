import type { GetStaticPaths, GetStaticProps } from "next";
import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Explorer from "@/components/Learn/Explorer";
import LearnFrame, { PANEL } from "@/components/Learn/LearnFrame";
import NoteBox from "@/components/Learn/NoteBox";
import QuestionCard from "@/components/Learn/QuestionCard";
import PhiHelp from "@/components/Phi/PhiHelp";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import { CHAPTERS, chapterPath } from "@/learn/chapters";
import { CLAIMS } from "@/learn/claims";
import { EQUATIONS, equationById, pythonFor, starts, valueOf } from "@/learn/equations";
import { describePoint } from "@/learn/diagnose";
import { show } from "@/learn/expr";
import { questionsOn } from "@/learn/questions";
import { useLearn } from "@/learn/store";

export default function EquationPage({ id }: { id: string }) {
  const equation = equationById(id)!;
  const learn = useLearn();
  const { visit, answer } = learn;
  const [values, setValues] = useState(() => starts(equation));
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    setValues(starts(equation));
    setAsked(0);
    visit({ href: `/experiment/${equation.id}`, title: equation.title, detail: "Equation" });
  }, [equation, visit]);

  usePhiContext(useMemo(() => ({ equation: equation.id, concept: equation.concept, values }), [equation, values]));

  const questions = questionsOn(equation.concept);
  const question = questions[asked % questions.length];
  const chapter = CHAPTERS.find((item) => item.chapter.equation === equation.id);
  const claim = CLAIMS.find((item) => item.concept === equation.concept);
  const { example } = equation;
  const at = EQUATIONS.indexOf(equation);
  const next = EQUATIONS[(at + 1) % EQUATIONS.length];
  return (
    <LearnFrame title={equation.title} lead={equation.about} path={[{ name: "Experiment", href: "/experiment" }]}>
      <Explorer equation={equation} values={values} onChange={setValues}>
        <p className="mt-6 border-t border-line pt-5">
          <strong>Try this. </strong>
          {equation.look}
        </p>
        <PhiHelp className="mt-4" asks={[{ label: "Explain this simply", intent: "simple", arg: equation.concept }, { label: "Show me the evidence", intent: "evidence" }]} />
      </Explorer>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className={PANEL}>
          <h2 className="text-2xl">True only if</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {equation.assumptions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h2 className="mt-6 text-2xl">Easy mistakes</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {equation.mistakes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
        <section className={PANEL}>
          <h2 className="text-2xl">A worked example</h2>
          <p className="mt-3 text-lg">{example.story}</p>
          <p className="mt-3 font-mono">{describePoint(equation, equation.vars.map(({ id: v }) => example.values[v]))}</p>
          <p className="mt-3">
            {equation.left} = <strong className="font-mono text-lg">{show(valueOf(equation, example.values))}</strong> {equation.unit}
          </p>
          <button type="button" onClick={() => setValues(example.values)} className={`${secondaryAction} mt-4`}>
            Put these numbers in the experiment
          </button>
        </section>
        <section className={PANEL}>
          <h2 className="text-2xl">In Python</h2>
          <pre className="night mt-3 overflow-x-auto rounded bg-paper p-4 font-mono">{pythonFor(equation)}</pre>
          <p className="mt-3 text-muted">Write it yourself, without looking. PhyCode tests it against the equation.</p>
          <Link href={`/practice/debug?model=${equation.id}`} className={`${primaryAction} mt-4`}>
            Write it in Python
          </Link>
        </section>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <QuestionCard question={question} label="Check yourself" onAnswer={(right) => answer(question, right)} next={questions.length > 1 ? { text: "Try another question", go: () => setAsked(asked + 1) } : undefined} />
        <div className="space-y-6">
          <section className={PANEL}>
            <h2 className="text-2xl">Where to go from here</h2>
            <ul className="mt-2">
              {chapter && (
                <li>
                  <Link href={chapterPath(chapter.book, chapter.chapter)} className="inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4">
                    Read the chapter: {chapter.chapter.title}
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
