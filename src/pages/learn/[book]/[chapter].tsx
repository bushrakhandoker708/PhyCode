import type { GetStaticPaths, GetStaticProps } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import ClaimLab from "@/components/Learn/ClaimLab";
import Debugger from "@/components/Learn/Debugger";
import Explorer from "@/components/Learn/Explorer";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import Maths from "@/components/Learn/Maths";
import NoteBox from "@/components/Learn/NoteBox";
import QuestionCard from "@/components/Learn/QuestionCard";
import PhiHelp from "@/components/Phi/PhiHelp";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import { chapterByKey, chapterPath, CHAPTERS, STEPS, type StepId } from "@/learn/chapters";
import { claimById } from "@/learn/claims";
import { conceptById } from "@/learn/concepts";
import { equationById, starts } from "@/learn/equations";
import { questionById } from "@/learn/questions";
import { statusOf, useLearn } from "@/learn/store";

const stepIn = (path: string): StepId => STEPS.find(({ id }) => id === path.split("#")[1])?.id ?? "learn";

export default function ChapterPage({ id }: { id: string }) {
  const { book, chapter, key } = chapterByKey(id)!;
  const { asPath } = useRouter();
  const learn = useLearn();
  const { data, visit, finishStep, predict, addCards, answer } = learn;
  const equation = equationById(chapter.equation)!;
  // The server does not know the part after #, so the first drawing is always "learn".
  const [step, setStep] = useState<StepId>("learn");
  const [values, setValues] = useState(() => starts(equation));
  const [seen, setSeen] = useState<boolean[]>([]);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const top = useRef<HTMLDivElement>(null);
  const shownStep = useRef<string | null>(null);

  useEffect(() => setStep(stepIn(asPath)), [asPath]);
  useEffect(() => {
    setValues(starts(equation));
    setSeen([]);
    setResults({});
  }, [equation]);
  const at = STEPS.findIndex((item) => item.id === step);
  useEffect(() => {
    visit({ href: chapterPath(book, chapter, step), title: chapter.title, detail: `${book.title}, step ${at + 1} of ${STEPS.length}: ${STEPS[at].name}` });
    // Move to the content only when the student changes step, not when the chapter first opens.
    const here = `${chapterPath(book, chapter, "learn")}:${step}`;
    if (shownStep.current && shownStep.current.split(":")[0] === here.split(":")[0] && shownStep.current !== here) {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    }
    shownStep.current = here;
  }, [book, chapter, step, at, visit]);

  const finished = (s: StepId) => Boolean(data?.steps[key]?.includes(s));
  const guess = data?.predictions[key];
  const prediction = guess === undefined ? undefined : chapter.predict.options[guess];
  const answers = Object.keys(results).length;
  usePhiContext(
    useMemo(
      () => ({
        chapter: { title: chapter.title, step: STEPS[at].name }, equation: equation.id, concept: chapter.concept, prediction, values: step === "experiment" ? values : undefined,
        unsaved: step === "review" && answers > 0 && answers < chapter.assessment.length ? `You answered ${answers} of ${chapter.assessment.length} questions.` : undefined,
      }),
      [chapter, equation, at, step, values, prediction, answers]
    )
  );
  const move = (next: typeof values) => {
    setValues(next);
    setSeen((old) => chapter.experiment.goal.map(({ done }, i) => old[i] || done(next)));
  };
  const visited = chapter.experiment.goal.map((_, i) => Boolean(seen[i]));
  const allVisited = visited.every(Boolean);
  const assessed = chapter.assessment.every((q) => q in results);
  const claim = claimById(chapter.claim)!;
  const next = STEPS[at + 1];
  const nextChapter = CHAPTERS[CHAPTERS.findIndex((item) => item.key === key) + 1];
  const cardIds = chapter.cards.map((_, i) => `chapter:${key}:${i}`);
  const kept = cardIds.filter((card) => data?.cards.some((c) => c.id === card)).length;

  // A student may always go on. The tick only appears when the step was really done.
  const ready: Record<StepId, boolean> = { learn: true, predict: guess !== undefined, experiment: allVisited || finished("experiment"), code: finished("code"), verify: finished("verify") || Boolean(data?.claims[chapter.claim]), review: assessed || finished("review") };
  const missing: Record<StepId, string> = { learn: "", predict: "Choose an answer first.", experiment: "Visit every value in the list to finish this step.", code: "Repair the function to finish this step.", verify: "Reach a verdict and answer the last question to finish this step.", review: "Answer the questions to finish the chapter." };
  const goals: Record<StepId, string> = {
    learn: `Read until you can answer this: ${chapter.question}`,
    predict: "Say what you expect, before you see it.",
    experiment: chapter.experiment.task,
    code: "Repair the function until it agrees with the equation.",
    verify: "Decide whether the AI is right, and show the evidence.",
    review: `Answer ${chapter.assessment.length} new questions alone.`,
  };
  const leave = () => ready[step] && finishStep(key, step);

  return (
    <LearnFrame
      title={chapter.title}
      lead={chapter.question}
      path={[{ name: "Learn", href: "/learn" }, { name: book.title, href: "/learn" }]}
      goal={goals[step]}
      reading={step === "learn"}
    >
      <div className="lesson grid grid-cols-1 gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] xl:gap-12">
        <div className="around lg:sticky lg:top-28 lg:self-start">
          <nav aria-label="Steps of this chapter">
            <ol className="flex flex-wrap gap-2 lg:block lg:space-y-1">
              {STEPS.map(({ id: s, name }, i) => (
                <li key={s}>
                  <Link href={`#${s}`} scroll={false} aria-current={s === step ? "step" : undefined} className={`flex min-h-[44px] items-center gap-3 rounded border px-3 lg:w-full ${s === step ? "border-action bg-elevated" : "border-transparent hover:bg-elevated"}`}>
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${finished(s) ? "bg-success text-onAction" : s === step ? "bg-action text-onAction" : "border border-line text-muted"}`} aria-hidden="true">
                      {finished(s) ? "✓" : i + 1}
                    </span>
                    <span className={s === step ? "" : "max-sm:hidden"}>{name}</span>
                    {finished(s) && <span className="sr-only">, done</span>}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <div className="mt-10 hidden lg:block">
            <NoteBox learn={learn} where={`${book.title}: ${chapter.title}`} href={chapterPath(book, chapter)} />
          </div>
        </div>

        <div ref={top} tabIndex={-1} className="min-w-0 scroll-mt-28 outline-none">
          <p className="text-muted" role="status">
            Step {at + 1} of {STEPS.length}
          </p>
          <h2 className="mb-6 text-4xl">{STEPS[at].name}</h2>

          {step === "learn" && (
            <div className="grid grid-cols-1 gap-14 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="max-w-[68ch] text-xl leading-[1.75]">
                <section>
                  <h3 className="text-3xl">After this chapter you can</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {chapter.goals.map((goal) => (
                      <li key={goal}>{goal}</li>
                    ))}
                  </ul>
                  <p className="mt-4 text-base text-muted">
                    It helps to know:{" "}
                    {chapter.needs.map((need, i) => (
                      <React.Fragment key={need}>
                        {i > 0 && ", "}
                        <Link href={conceptById(need).href} className="text-link underline underline-offset-4">
                          {conceptById(need).name}
                        </Link>
                        {data && statusOf(data, need).status === "Needs review" && " (needs review)"}
                      </React.Fragment>
                    ))}
                  </p>
                </section>
                {chapter.sections.map(({ title, text, maths }) => (
                  <section key={title} className="mt-14">
                    <h3 className="text-4xl">{title}</h3>
                    {text.map((line) => (
                      <p key={line} className="mt-4">
                        {line}
                      </p>
                    ))}
                    {maths?.map(({ left, right, note }) => (
                      <figure key={`${left}${right}`} className="mt-7 rounded-lg bg-surface/85 px-6 py-6">
                        <span className="text-4xl">
                          <Maths left={left} right={right} />
                        </span>
                        {note && <figcaption className="mt-3 text-lg leading-relaxed text-muted">{note}</figcaption>}
                      </figure>
                    ))}
                  </section>
                ))}
                <PhiHelp className="mt-8" asks={[{ label: "Explain this simply", intent: "simple", arg: chapter.concept }, { label: "Test my understanding", intent: "test", arg: chapter.concept }, { label: "Let me teach Phi", intent: "lessons" }]} />
              </div>
              <div className="space-y-12 text-lg leading-relaxed">
                <section>
                  <h3 className="text-2xl">The letters</h3>
                  <dl className="mt-3 space-y-2">
                    <div className="flex justify-between gap-4">
                      <dt>
                        <Maths right={equation.left} /> {equation.result}
                      </dt>
                      <dd className="text-muted">{equation.unit}</dd>
                    </div>
                    {equation.vars.map(({ id: v, name, unit }) => (
                      <div key={v} className="flex justify-between gap-4">
                        <dt>
                          <Maths right={v} /> {name}
                        </dt>
                        <dd className="text-muted">{unit}</dd>
                      </div>
                    ))}
                  </dl>
                  <h4 className="mt-5 font-sans text-base font-semibold">True only if</h4>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
                    {equation.assumptions.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
                {chapter.examples.map(({ title, given, steps, answer: result }) => (
                  <section key={title}>
                    <h3 className="text-2xl">Example: {title}</h3>
                    <p className="mt-2">{given}</p>
                    <details className="mt-2">
                      <summary className="min-h-[44px] cursor-pointer py-2.5 font-semibold text-link">Try it on paper, then see the steps</summary>
                      <ol className="list-decimal space-y-1 pl-5">
                        {steps.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ol>
                      <p className="mt-3 font-medium">{result}</p>
                    </details>
                  </section>
                ))}
                <section>
                  <h3 className="text-2xl">Many people think</h3>
                  <dl className="mt-3 space-y-4">
                    {chapter.misconceptions.map(({ wrong, right }) => (
                      <div key={wrong}>
                        <dt className="text-danger">“{wrong}”</dt>
                        <dd className="mt-1">{right}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
            </div>
          )}

          {step === "predict" && (
            <section className={`${PANEL} max-w-4xl`}>
              <p className="text-2xl leading-relaxed">{chapter.predict.text}</p>
              <p className="mt-2 text-muted">A wrong guess is useful. You will test it in the next step.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {chapter.predict.options.map((option, i) => (
                  <button key={option} type="button" aria-pressed={guess === i} onClick={() => predict(key, i)} className={`${secondaryAction} ${guess === i ? "!border-link !bg-elevated" : ""}`}>
                    {option}
                  </button>
                ))}
              </div>
              {guess !== undefined && (
                <p className="mt-5" role="status">
                  Your prediction is kept: <strong>{chapter.predict.options[guess]}</strong>. Now see what the experiment says.
                </p>
              )}
            </section>
          )}

          {step === "experiment" && (
            <>
              <Explorer equation={equation} values={values} onChange={move}>
                <div>
                  <h3 className="text-3xl">Visit every value</h3>
                  <ul className="mt-4 space-y-2 text-xl" data-testid="goals">
                    {chapter.experiment.goal.map(({ text }, i) => (
                      <li key={text} className={visited[i] ? "text-success" : ""}>
                        <span aria-hidden="true">{visited[i] ? "✓ " : "○ "}</span>
                        {text}
                        {visited[i] && <span className="sr-only">, done</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              </Explorer>
              {allVisited && (
                <section className={`${PANEL} mt-6 max-w-3xl`} role="status">
                  <h3 className="text-2xl">What you saw</h3>
                  <p className="mt-2 text-lg">{chapter.experiment.found}</p>
                  {guess !== undefined && (
                    <p className="mt-3">
                      You predicted “{chapter.predict.options[guess]}”. {guess === chapter.predict.right ? "That fits." : `The experiment says “${chapter.predict.options[chapter.predict.right]}”.`} {chapter.predict.why}
                    </p>
                  )}
                </section>
              )}
            </>
          )}

          {step === "code" && (
            <>
              <p className="mb-8 max-w-prose text-xl leading-relaxed">{chapter.code.intro}</p>
              <Debugger equation={equation} start={chapter.code.start} learn={learn} place={`chapter:${key}`} onAgree={() => finishStep(key, "code")} />
            </>
          )}

          {step === "verify" && <ClaimLab claim={claim} learn={learn} onFinish={() => finishStep(key, "verify")} />}

          {step === "review" && (
            <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-2">
              <div className="space-y-6">
                <section className={PANEL}>
                  <h3 className="text-2xl">In short</h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-lg">
                    {chapter.summary.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
                <section className={PANEL}>
                  <h3 className="text-2xl">{kept === cardIds.length ? "These cards are in your revision" : "Keep it"}</h3>
                  <ul className="mt-3 list-disc space-y-1 pl-5">
                    {chapter.cards.map(({ front }) => (
                      <li key={front}>{front}</li>
                    ))}
                  </ul>
                  {kept < cardIds.length ? (
                    <button type="button" className={`${secondaryAction} mt-4`} onClick={() => addCards(chapter.cards.map((card, i) => ({ ...card, id: cardIds[i], source: "chapter", concept: chapter.concept, href: chapterPath(book, chapter), from: chapter.title })))}>
                      Add these {cardIds.length} cards to my revision
                    </button>
                  ) : (
                    <Link href="/review#due" className={TEXT_LINK}>
                      Open my revision
                    </Link>
                  )}
                </section>
                <section>
                  <h3 className="text-2xl">Read more</h3>
                  <ul className="mt-2">
                    {chapter.references.map(({ name, href }) => (
                      <li key={href}>
                        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-link underline underline-offset-4">
                          {name} <span className="sr-only">(new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
              <div className="space-y-6">
                <p className="text-lg">Answer these alone. Your first answer is the one that counts.</p>
                {chapter.assessment.map((q, i) => {
                  const question = questionById(q)!;
                  return (
                    <QuestionCard
                      key={q}
                      question={question}
                      exam
                      label={`Question ${i + 1} of ${chapter.assessment.length}`}
                      onAnswer={(right) => {
                        answer(question, right);
                        const all = { ...results, [q]: right };
                        setResults(all);
                        if (chapter.assessment.every((item) => item in all)) finishStep(key, "review");
                      }}
                    />
                  );
                })}
                {assessed && (
                  <section className={`${PANEL} !border-success/60`} role="status">
                    <h3 className="text-2xl">
                      {Object.values(results).filter(Boolean).length} of {chapter.assessment.length} right
                    </h3>
                    <p className="mt-2">{Object.values(results).every(Boolean) ? "You answered new questions without help." : "Read the reasons above. The ones you missed come back in your revision."}</p>
                  </section>
                )}
              </div>
            </div>
          )}

          <div className="mt-14 flex flex-wrap items-center gap-4">
            {next ? (
              <Link href={`#${next.id}`} scroll={false} onClick={leave} className={primaryAction}>
                {STEPS[at].next}
              </Link>
            ) : (
              <Link href={nextChapter ? chapterPath(nextChapter.book, nextChapter.chapter) : "/review"} className={primaryAction}>
                {nextChapter ? `Next chapter: ${nextChapter.chapter.title}` : "Open my revision"}
              </Link>
            )}
            {at > 0 && (
              <Link href={`#${STEPS[at - 1].id}`} scroll={false} className={secondaryAction}>
                Back to {STEPS[at - 1].name.toLowerCase()}
              </Link>
            )}
            {!ready[step] && <p className="text-muted">{missing[step]}</p>}
          </div>
          <div className="mt-10 lg:hidden">
            <NoteBox learn={learn} where={`${book.title}: ${chapter.title}`} href={chapterPath(book, chapter)} />
          </div>
        </div>
      </div>
    </LearnFrame>
  );
}

export const getStaticPaths: GetStaticPaths = () => ({ paths: CHAPTERS.map(({ book, chapter }) => ({ params: { book: book.id, chapter: chapter.id } })), fallback: false });
export const getStaticProps: GetStaticProps = ({ params }) => ({ props: { id: `${params!.book}/${params!.chapter}` } });
