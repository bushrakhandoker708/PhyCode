import Link from "next/link";
import React, { useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import CardDraft, { FIELD } from "@/components/Learn/CardDraft";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import QuestionCard from "@/components/Learn/QuestionCard";
import MistakeLab from "@/components/Problems/MistakeLab";
import ConceptMap from "@/components/Problems/ConceptMap";
import ReturnJourney from "@/components/Problems/ReturnJourney";
import Discoveries from "@/components/Learn/Discoveries";
import Today from "@/components/Learn/Today";
import RecordKinds from "@/components/Learn/RecordKinds";
import ForgetBrowser from "@/components/Learn/ForgetBrowser";
import { CHAPTERS } from "@/learn/chapters";
import { equationById } from "@/learn/equations";
import { freshQuestion, session, type SessionItem } from "@/learn/next";
import type { Question } from "@/learn/questions";
import { review, type Grade } from "@/learn/schedule";
import { dueCards, hasWork, openMistakes, useLearn, wasHelped, type Card, type Learn, type Mistake } from "@/learn/store";

const GRADES: { grade: Grade; name: string }[] = [{ grade: "again", name: "I forgot" }, { grade: "hard", name: "Hard" }, { grade: "good", name: "Good" }, { grade: "easy", name: "Easy" }];
const inDays = (n: number) => (n === 1 ? "tomorrow" : `in ${n} days`);
const dateOf = (day: string) => new Date(`${day}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

const Flashcard: React.FC<{ card: Card; onGrade: (grade: Grade) => void }> = ({ card, onGrade }) => {
  const [open, setOpen] = useState(false);
  return (
    <section className={PANEL} data-testid="flashcard">
      <p className="text-sm text-link">{card.from}</p>
      <p className="mt-2 whitespace-pre-line text-xl leading-relaxed">{card.front}</p>
      {open ? (
        <>
          <p className="mt-5 whitespace-pre-line border-t border-line pt-5 text-lg" role="status">{card.back}</p>
          <p className="mt-6 text-muted">How well did you know it?</p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-4">
            {GRADES.map(({ grade, name }) => (
              <button key={grade} type="button" onClick={() => onGrade(grade)} className={`${secondaryAction} flex-col !px-3`}>
                {name}
                <span className="text-sm font-normal text-muted">{inDays(review(card, grade, new Date()).interval)}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={`${primaryAction} mt-6`}>
          Show the answer
        </button>
      )}
    </section>
  );
};

const answerAfter = (learn: Learn, question: Question, right: boolean, mistake?: Mistake) => {
  learn.answer(question, right);
  if (mistake && !wasHelped(question.id) && (mistake.alone !== "right" || right)) learn.updateMistake(mistake.id, { alone: right ? "right" : "wrong" });
};

/** One thing at a time, from a list made when the session starts. */
const Session: React.FC<{ items: SessionItem[]; learn: Learn; onEnd: () => void }> = ({ items, learn, onEnd }) => {
  const [at, setAt] = useState(0);
  const [score, setScore] = useState({ right: 0, questions: 0, cards: 0 });
  const item = items[at];
  if (!item)
    return (
      <section className={`${PANEL} max-w-3xl !border-success/60`} role="status">
        <h2 className="text-3xl">Session finished</h2>
        <p className="mt-3 text-lg">
          {score.cards > 0 && `${score.cards} ${score.cards === 1 ? "card" : "cards"} reviewed. `}
          {score.questions > 0 && `${score.right} of ${score.questions} questions right.`}
        </p>
        <p className="mt-2 text-muted">{score.right < score.questions ? "The questions you missed come back in your next session." : "A session shows what you remember today. Cards come back later to check again."}</p>
        <button type="button" onClick={onEnd} className={`${primaryAction} mt-5`}>
          Back to my revision
        </button>
      </section>
    );
  return (
    <div className="max-w-3xl space-y-4" data-testid="session">
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted" role="status">
          {at + 1} of {items.length}
        </p>
        <button type="button" onClick={onEnd} className="min-h-[44px] text-muted underline underline-offset-4 hover:text-link">
          Stop this session
        </button>
      </div>
      {item.kind === "card" ? (
        <Flashcard
          key={item.card.id}
          card={item.card}
          onGrade={(grade) => {
            learn.gradeCard(item.card.id, grade);
            setScore({ ...score, cards: score.cards + 1 });
            setAt(at + 1);
          }}
        />
      ) : (
        <QuestionCard
          key={item.question.id}
          question={item.question}
          label={item.why}
          onAnswer={(right) => {
            answerAfter(learn, item.question, right, item.mistake);
            setScore({ ...score, right: score.right + Number(right), questions: score.questions + 1 });
          }}
          next={{ text: at + 1 < items.length ? "Show me the next one" : "See my result", go: () => setAt(at + 1) }}
        />
      )}
    </div>
  );
};

const MistakeItem: React.FC<{ mistake: Mistake; learn: Learn }> = ({ mistake, learn }) => {
  const [view, setView] = useState<"question" | "card" | null>(null);
  // Kept while the student reads the answer, although the record has already changed.
  const [question] = useState(() => (learn.data ? freshQuestion(learn.data, mistake) : undefined));
  const equation = equationById(mistake.equation);
  return (
    <li className="border-t border-line py-6" data-testid="mistake">
      <div className="grid grid-cols-1 gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <h3 className="text-2xl">{mistake.title}</h3>
          <p className="mt-1 text-sm text-muted">
            {equation?.title}. {mistake.times === 1 ? `Seen once, on ${dateOf(mistake.last)}` : `Seen ${mistake.times} times, last on ${dateOf(mistake.last)}`}
            {mistake.hints > 0 && `. ${mistake.hints} ${mistake.hints === 1 ? "hint" : "hints"} used`}
          </p>
          {mistake.wrote && <p className="mt-3 overflow-x-auto font-mono text-lg">{mistake.wrote}</p>}
          <p className="mt-2">{mistake.evidence}</p>
          <p className="mt-2 text-muted">{mistake.what}</p>
        </div>
        <div>
          <ul className="space-y-1">
            <li className={mistake.repaired ? "text-success" : "text-amber"}>{mistake.repaired ? "✓ You repaired the code" : "○ Not repaired yet"}</li>
            <li className={mistake.alone === "right" ? "text-success" : "text-amber"}>{mistake.alone === "right" ? "✓ New question answered alone" : mistake.alone === "wrong" ? "○ The new question was wrong" : "○ New question not answered yet"}</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {!mistake.repaired && (
              <Link href={`/practice/debug?model=${mistake.equation}`} className={primaryAction}>
                Repair my code
              </Link>
            )}
            {question && (
              <button type="button" aria-expanded={view === "question"} onClick={() => setView(view === "question" ? null : "question")} className={mistake.repaired && mistake.alone !== "right" ? primaryAction : secondaryAction}>
                Try a new question
              </button>
            )}
            <button type="button" aria-expanded={view === "card"} onClick={() => setView(view === "card" ? null : "card")} className={secondaryAction}>
              Make a card
            </button>
          </div>
          <div className="mt-2 flex gap-6 text-sm text-muted">
            <button type="button" onClick={() => learn.updateMistake(mistake.id, { dismissed: !mistake.dismissed })} className="min-h-[44px] underline underline-offset-4 hover:text-link">
              {mistake.dismissed ? "Suggest it again" : "Do not suggest this"}
            </button>
            <button type="button" onClick={() => learn.forgetMistake(mistake.id)} className="min-h-[44px] underline underline-offset-4 hover:text-link">
              Delete
            </button>
          </div>
        </div>
      </div>
      {view === "question" && question && (
        <div className="mt-4 max-w-3xl">
          <QuestionCard question={question} onAnswer={(right) => answerAfter(learn, question, right, mistake)} />
        </div>
      )}
      {view === "card" && (
        <div className="mt-4 max-w-4xl">
          <CardDraft learn={learn} mistake={mistake} />
        </div>
      )}
    </li>
  );
};

export default function ReviewPage() {
  const learn = useLearn();
  const { data, guestWork, bringGuestWork, addCards, deleteCard, clear } = learn;
  const [minutes, setMinutes] = useState(5);
  const [about, setAbout] = useState("");
  const [items, setItems] = useState<SessionItem[] | null>(null);
  const [own, setOwn] = useState({ front: "", back: "" });
  const [sure, setSure] = useState(false);

  if (!data)
    return (
      <LearnFrame title="Journal">
        <p role="status" className="text-muted">Opening your revision…</p>
      </LearnFrame>
    );
  if (items)
    return (
      <LearnFrame title="Revision session" path={[{ name: "Journal", href: "/review" }]}>
        <Session items={items} learn={learn} onEnd={() => setItems(null)} />
      </LearnFrame>
    );

  const due = dueCards(data);
  const open = openMistakes(data);
  const closed = data.mistakes.filter((m) => !open.includes(m));
  const chapter = CHAPTERS.find(({ key }) => key === about)?.chapter;
  const planned = session(data, minutes, chapter);
  const cards = planned.filter(({ kind }) => kind === "card").length;
  const plan = [cards && `${cards} ${cards === 1 ? "card" : "cards"}`, planned.length - cards && `${planned.length - cards} ${planned.length - cards === 1 ? "question" : "questions"}`].filter(Boolean).join(" and ");

  return (
    <LearnFrame title="Journal" lead="Your mistakes, cards and notes. They are the best list of what to study, because you made it.">
      {guestWork && (
        <section className={`${PANEL} mb-8 flex flex-wrap items-center justify-between gap-4`}>
          <p>You worked in this browser before you signed in. Is that work yours?</p>
          <button type="button" onClick={bringGuestWork} className={secondaryAction}>
            Yes, add it to my account in this browser
          </button>
        </section>
      )}
      <Today />
      <RecordKinds />
      <Discoveries />
      <ReturnJourney />
      <MistakeLab />
      <ConceptMap />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section id="session" className={`${PANEL} scroll-mt-28 !border-action lg:p-8`}>
          <h2 className="text-4xl">How much time do you have?</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            {[5, 15, 30].map((time) => (
              <button key={time} type="button" aria-pressed={minutes === time} onClick={() => setMinutes(time)} className={`${secondaryAction} ${minutes === time ? "!border-link !bg-elevated" : ""}`}>
                {time} minutes
              </button>
            ))}
          </div>
          <label className="mt-5 block text-muted">
            What is it for?
            <select value={about} onChange={(event) => setAbout(event.target.value)} className="mt-1 block min-h-[48px] w-full max-w-md rounded border border-[#8D824F] bg-surface px-4 text-ink">
              <option value="">Everything, my weak points first</option>
              {CHAPTERS.map(({ key, chapter: c }) => (
                <option key={key} value={key}>
                  A test on: {c.title}
                </option>
              ))}
            </select>
          </label>
          <p className="mt-5 text-lg" role="status">
            {planned.length ? `This session: ${plan}.` : "You have answered every question on this. Choose another subject, or come back when a card is due."}
          </p>
          {planned.length > 0 && (
            <button type="button" onClick={() => setItems(planned)} className={`${primaryAction} mt-4`}>
              Start my {minutes}-minute session
            </button>
          )}
        </section>
        <section id="due" className={`${PANEL} scroll-mt-28 lg:p-8`}>
          <h2 className="text-3xl">{due.length ? `${due.length} ${due.length === 1 ? "card is" : "cards are"} due today` : "No cards are due today"}</h2>
          {due.length > 0 ? (
            <button type="button" onClick={() => setItems(due.map((card) => ({ kind: "card", card, minutes: 1 })))} className={`${primaryAction} mt-4`}>
              Review my cards
            </button>
          ) : (
            <p className="mt-2 text-muted">
              {data.cards.length ? `The next one comes on ${dateOf(data.cards.map((c) => c.due).sort()[0])}.` : "Cards come from your own mistakes and from the chapters."}
            </p>
          )}
          <p className="mt-5 text-sm text-muted">You see a card again after 1 day, then 6, then longer each time you remember it. This is SM-2, a simple published method from 1987.</p>
        </section>
      </div>

      <section id="mistakes" className="mt-16 scroll-mt-28" aria-labelledby="mistakes-title">
        <h2 id="mistakes-title" className="mb-4 text-4xl">My mistakes</h2>
        {open.length ? (
          <ul>
            {open.map((mistake) => (
              <MistakeItem key={mistake.id} mistake={mistake} learn={learn} />
            ))}
          </ul>
        ) : (
          <div className="border-t border-line py-6">
            <p className="text-lg">{closed.length ? "No open mistakes." : "Nothing here yet. When your code gives wrong physics, PhyCode keeps the mistake here, so you can learn from it."}</p>
            <Link href="/practice/debug" className={TEXT_LINK}>
              Check some code
            </Link>
          </div>
        )}
        {closed.length > 0 && (
          <details className="border-t border-line py-4">
            <summary className="min-h-[44px] cursor-pointer py-2.5 font-medium">Finished or set aside ({closed.length})</summary>
            <ul>
              {closed.map((mistake) => (
                <MistakeItem key={mistake.id} mistake={mistake} learn={learn} />
              ))}
            </ul>
          </details>
        )}
      </section>

      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2">
        <section aria-labelledby="cards-title">
          <h2 id="cards-title" className="text-4xl">My cards</h2>
          <ul className="mt-4" data-testid="cards">
            {data.cards.map((card) => (
              <li key={card.id} className="flex items-start justify-between gap-4 border-t border-line py-4">
                <div>
                  <p className="whitespace-pre-line">{card.front}</p>
                  <p className="mt-1 text-sm text-muted">
                    {card.from}. Next: {dateOf(card.due)}
                  </p>
                </div>
                <button type="button" onClick={() => deleteCard(card.id)} aria-label={`Delete the card: ${card.front}`} className="min-h-[44px] shrink-0 text-sm text-muted underline underline-offset-4 hover:text-link">
                  Delete
                </button>
              </li>
            ))}
          </ul>
          <details className="border-t border-line py-4" open={!data.cards.length}>
            <summary className="min-h-[44px] cursor-pointer py-2.5 font-medium">Write my own card</summary>
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                addCards([{ id: `own:${Date.now()}`, source: "own", from: "Written by you", front: own.front.trim(), back: own.back.trim() }]);
                setOwn({ front: "", back: "" });
              }}
            >
              <label className="block text-sm text-muted">
                Question
                <textarea rows={2} value={own.front} onChange={(e) => setOwn({ ...own, front: e.target.value })} className={FIELD} />
              </label>
              <label className="block text-sm text-muted">
                Answer
                <textarea rows={2} value={own.back} onChange={(e) => setOwn({ ...own, back: e.target.value })} className={FIELD} />
              </label>
              <button type="submit" disabled={!own.front.trim() || !own.back.trim()} className={`${secondaryAction} disabled:opacity-60`}>
                Save my card
              </button>
            </form>
          </details>
        </section>

        <section aria-labelledby="notes-title">
          <h2 id="notes-title" className="text-4xl">My notes</h2>
          <ul className="mt-4" data-testid="notes">
            {data.notes.map((note) => (
              <li key={note.id} className="border-t border-line py-4">
                <Link href={note.href} className="font-semibold text-link underline underline-offset-4">
                  {note.where}
                </Link>
                <p className="mt-1 whitespace-pre-line">{note.text}</p>
              </li>
            ))}
            {!data.notes.length && <li className="border-t border-line py-4 text-muted">Every chapter and equation has a place for notes. They are collected here.</li>}
          </ul>
          <p className="mt-2">
            <a href="/gravity.html#review" className={TEXT_LINK}>
              Open my Gravity Lab notebook
            </a>
          </p>
        </section>
      </div>

      {hasWork(data) && (
        <section className="mt-14 border-t border-line pt-6 text-muted">
          <p>Everything on this page is kept in this browser only. It is not in your account, and nobody else can see it.</p>
          {sure ? (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="text-danger">Delete all steps, mistakes, cards and notes? This cannot be undone.</p>
              <button type="button" onClick={() => (clear(), setSure(false))} className={secondaryAction}>
                Delete everything
              </button>
              <button type="button" onClick={() => setSure(false)} className={secondaryAction}>
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setSure(true)} className="min-h-[44px] underline underline-offset-4 hover:text-link">
              Delete my learning history
            </button>
          )}
        </section>
      )}
      <ForgetBrowser />
    </LearnFrame>
  );
}
