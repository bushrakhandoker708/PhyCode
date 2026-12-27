import Link from "next/link";
import { useRouter } from "next/router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Maths from "@/components/Learn/Maths";
import QuestionCard from "@/components/Learn/QuestionCard";
import { claimById } from "@/learn/claims";
import { conceptById } from "@/learn/concepts";
import { equationById } from "@/learn/equations";
import { show, parse } from "@/learn/expr";
import { questionById } from "@/learn/questions";
import { useLearn } from "@/learn/store";
import { actionById } from "@/phi/actions";
import type { Context, Mood, Option, Reply, Source } from "@/phi/brain";
import { nameOf, subjectBy } from "@/phi/registry";
import type { Worked } from "@/phi/tools";
import { t, type Lang, type T } from "@/phi/words";
import PhiAvatar from "./PhiAvatar";
import PhiPicture from "./PhiPicture";
import WatchNext from "./Video";
import { useClear } from "./useClear";
import { isFound } from "@/phi/partner";
import { usePhiContext, usePhiState, useQuill, type AiAnswer, type Entry, type Settings } from "./PhiProvider";
import { LOOKS, moodToPose, type Look } from "@/phi/quill";
import { KNOWS, starters } from "@/phi/starters";
import { SURPRISES } from "@/phi/play";
import PhiPlay from "./PhiPlay";
import { aliveOn, calling } from "@/phi/alive";
import { stop as silence } from "@/phi/voice";
import VoiceButton, { DeviceVoice, useReadAloud, useVoice } from "./Voice";

/** Bengali first when both are wanted. A text without a translation stays English. */
export const Say: React.FC<{ text: T; language: Lang }> = ({ text, language }) => {
  if (language === "en" || !text.bn) return <span lang="en">{text.en}</span>;
  if (language === "bn") return <span lang="bn">{text.bn}</span>;
  return (
    <>
      <span lang="bn">{text.bn}</span>
      <span lang="en" className="block text-muted">{text.en}</span>
    </>
  );
};
/** One line of text for a button or a label. */
const word = (text: T, language: Lang) => (language === "en" || !text.bn ? text.en : text.bn);

/** Where an answer comes from, said only when it is more than written text. The header says the rest, once. */
const SOURCES: Record<Exclude<Source, "guide" | "offline">, T> = {
  engine: t("Calculated by PhyCode", "PhyCode এর নিজের হিসাব"),
  reference: t("Verified reference calculation", "যাচাই করা হিসাব"),
  ai: t("AI-generated explanation. It can be wrong.", "AI এর লেখা ব্যাখ্যা। ভুল থাকতে পারে।"),
};
const MARKS = { yes: ["✓", t("Clear", "পরিষ্কার"), "text-success"], part: ["◐", t("Partial", "আংশিক"), "text-amber"], no: ["○", t("Missing", "বাদ গেছে"), "text-muted"], unclear: ["?", t("Unclear", "অস্পষ্ট"), "text-danger"] } as const;
export const LANGUAGES: { id: Settings["language"]; name: string; about: string }[] = [
  { id: "auto", name: "Automatic", about: "Phi answers in the language you write" }, { id: "en", name: "English", about: "" }, { id: "bn", name: "বাংলা", about: "" }, { id: "both", name: "বাংলা + English", about: "" },
];

export const DEPTHS: { id: Settings["depth"]; name: string; about: string }[] = [
  { id: "simple", name: "Very simple", about: "Everyday words and a comparison" }, { id: "school", name: "School", about: "A short, exact answer" }, { id: "university", name: "University", about: "With the equation and what it assumes" },
  { id: "derivation", name: "Derivation", about: "Where the equation comes from, if Phi has it" }, { id: "research", name: "Research", about: "With sources, limits and what Phi does not know" },
];

/** These pages draw a world of their own, so no second 3D picture is opened beside it; or they ask for a password or for concentration. */
const WORLDS = /^\/(experiment|investigate|mission|labs|mystery|solve|problems|demo|films|try|practice|arena|review|login|logout|register|forgot-password|auth)(\/|$)/;

const CHIP = "min-h-[40px] rounded-full border border-[#8D824F]/70 bg-paper/60 px-4 py-1.5 text-left text-[0.95rem] font-medium transition-colors hover:border-link hover:bg-action/10 hover:text-link";
const TOOL = "flex min-h-[40px] items-center rounded border border-transparent px-2 text-sm text-muted hover:border-line hover:text-link";
const QUIET = "min-h-[44px] px-2 text-sm text-muted underline-offset-4 hover:text-link hover:underline";

/** What Phi uses, in words that a student can check. */
const describe = (part: string, seen: Partial<Context>): string | null => {
  switch (part) {
    case "chapter": return seen.chapter ? `${seen.chapter.title}, ${seen.chapter.step.toLowerCase()}` : null;
    case "concept": return seen.equation || !seen.concept ? null : conceptById(seen.concept).name;
    case "equation": return equationById(seen.equation ?? "")?.title ?? null;
    case "values": return seen.values ? `Sliders: ${(equationById(seen.equation ?? "")?.vars ?? []).map(({ id, symbol }) => `${symbol} = ${show(seen.values![id])}`).join(", ")}` : null;
    case "prediction": return seen.prediction ? `Your prediction: ${seen.prediction}` : null;
    case "code": return seen.code ? (seen.code.report ? "Your code and its last test" : "Your code, not tested yet") : null;
    case "claim": return seen.claim ? `Claim: ${claimById(seen.claim.id)?.title}, ${seen.claim.tests} ${seen.claim.tests === 1 ? "test" : "tests"}` : null;
    case "run": return seen.run ? `Your last run: ${seen.run.title}` : null;
    case "selection": return seen.selection ? `Marked: “${seen.selection.length > 40 ? `${seen.selection.slice(0, 40)}…` : seen.selection}”` : null;
    default: return null;
  }
};

/** A formula that cannot be read is shown as it is written. It must never take the page down: a saved conversation would do so every time. */
const drawable = (left: string | undefined, right: string) => {
  try {
    parse(right);
    if (left && !/^\w+$/.test(left)) parse(left);
    return true;
  } catch {
    return false;
  }
};

const Quiz: React.FC<{ entry: number; id: string }> = ({ entry, id }) => {
  const { answerQuiz } = usePhiState();
  const learn = useLearn();
  const question = questionById(id);
  const [answered, setAnswered] = useState(false);
  // Phi's own question is part of the talk. It is closed when the answer was given.
  usePhiContext(useMemo(() => ({ question: { id, exam: false, answered } }), [id, answered]));
  if (!question) return null;
  return (
    <div className="mt-3">
      <QuestionCard
        question={question}
        label="On your own"
        quiet
        onAnswer={(right) => {
          learn.answer(question, right);
          setAnswered(true);
          answerQuiz(entry);
        }}
      />
    </div>
  );
};

const Buttons: React.FC<{ options: Option[]; language: Lang }> = ({ options, language }) => {
  const { ask, act, go } = usePhiState();
  if (!options.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {options.map((option, i) => {
        const label = word(option.label, language);
        const leaves = option.href ?? (option.act && actionById(option.act)?.href);
        return (
          <button key={i} type="button" className={CHIP} onClick={() => (option.act ? act(option.act) : option.href ? go(option.href) : option.ask && ask(option.ask, label))}>
            {label}
            {leaves && <span aria-hidden="true"> →</span>}
          </button>
        );
      })}
    </div>
  );
};

/** A question on a physics word. It is practice: PhyCode has no lesson on it, so it is not put in the record. */
const TermQuiz: React.FC<{ entry: number; id: string; language: Lang }> = ({ entry, id, language }) => {
  const { answerQuiz } = usePhiState();
  const [chosen, setChosen] = useState<number | null>(null);
  const quiz = subjectBy(`term:${id}`)?.quiz;
  if (!quiz) return null;
  return (
    <section className="mt-3 border border-line p-4" data-testid="term-quiz" aria-label="Practice question">
      <p className="font-medium"><Say text={quiz.ask} language={language} /></p>
      <div className="mt-3 grid gap-2">
        {quiz.options.map((option, i) => (
          <button key={option.en} type="button" disabled={chosen !== null} onClick={() => (setChosen(i), answerQuiz(entry))} className={`min-h-[44px] rounded border px-3 py-2 text-left enabled:hover:border-link ${chosen === null ? "border-[#8D824F]" : i === quiz.right ? "border-success" : i === chosen ? "border-danger" : "border-line text-muted"}`}>
            {word(option, language)}
            {chosen !== null && i === quiz.right && <span className="float-right text-sm text-success">{word(t("Right", "ঠিক"), language)}</span>}
            {chosen === i && i !== quiz.right && <span className="float-right text-sm text-danger">{word(t("Your answer", "তোমার উত্তর"), language)}</span>}
          </button>
        ))}
      </div>
      <div role="status">{chosen !== null && <p className="mt-3"><Say text={quiz.why} language={language} /></p>}</div>
    </section>
  );
};

const Working: React.FC<{ worked: Worked; language: Lang }> = ({ worked, language }) => (
  <section className="mt-3 border border-line p-4" data-testid="phi-worked" aria-label="Calculation">
    <p className="font-medium"><Say text={worked.title} language={language} /></p>
    {worked.given.length > 0 && <p className="mt-1 text-sm text-muted">{worked.given.join(", ")}</p>}
    {worked.steps.length > 0 && (
      <ol className="mt-2 overflow-x-auto font-mono text-sm">
        {worked.steps.map(({ text, value }, i) => <li key={i} className="py-0.5">{text} = {show(value)}</li>)}
      </ol>
    )}
    <p className="mt-2 text-lg font-semibold text-link">{worked.result}</p>
    {worked.assume.map((line, i) => <p key={i} className="mt-1 text-sm text-muted"><Say text={line} language={language} /></p>)}
  </section>
);

/** The text of an answer, for the clipboard. */
const plain = (reply: Reply, ai: AiAnswer | undefined, language: Lang) =>
  [...reply.say.map((text) => word(text, language)), ai?.text, ...(reply.maths ?? []).map(({ left, right, note }) => `${left ? `${left} = ` : ""}${right}${note ? `  (${word(note, language)})` : ""}`), reply.code, reply.worked?.result].filter(Boolean).join("\n");

const Sources: React.FC<{ list: { title: string; href: string | null }[]; numbered?: boolean }> = ({ list, numbered }) => {
  const { go } = usePhiState();
  const outside = (href: string) => /^https:\/\//.test(href);
  return (
    <ul className="mt-2 text-sm text-muted" data-testid="phi-sources">
      {list.map(({ title, href }, i) => (
        <li key={title}>
          {numbered ? `[${i + 1}] ` : "From: "}
          {!href ? title : outside(href) ? <a href={href} target="_blank" rel="noreferrer noopener" className="text-link underline underline-offset-4">{title}</a> : <button type="button" onClick={() => go(href)} className="min-h-[32px] text-left text-link underline underline-offset-4">{title}</button>}
        </li>
      ))}
    </ul>
  );
};

/** Short by default: the paragraphs that make up about three sentences. The rest waits behind "Tell me more". */
const shortOf = (reply: Reply) => {
  let sentences = 0;
  return Math.max(1, reply.say.findIndex((text) => (sentences += (text.en.match(/[.!?](\s|$)/g) ?? [text.en]).length) >= 3) + 1 || reply.say.length);
};
/** What Phi's voice reads: the lines of the answer that are on the screen, in one language. */
const heard = (entry: Extract<Entry, { from: "phi" }>, tongue: "en" | "bn") => [...entry.reply.say.slice(0, shortOf(entry.reply)).map((text) => word(text, tongue)), ...(entry.ai?.text.split("\n") ?? [])];

const Answer: React.FC<{ entry: Extract<Entry, { from: "phi" }>; last: boolean }> = ({ entry: { id, reply, ai, again, vote, kept, done }, last }) => {
  const { settings, usage, askAi, thinking, online, context, mark, keep, ask } = usePhiState();
  const [copied, setCopied] = useState(false);
  const [more, setMore] = useState(false);
  const shown = shortOf(reply);
  const language: Lang = settings.language === "auto" ? reply.tongue ?? "en" : settings.language;
  const aiCan = Boolean(usage?.ready && usage.left > 0 && online && thinking === null && !(context.question?.exam && !context.question.answered) && !(context.seek && !isFound(context.seek)));
  const canAsk = last && !ai && aiCan && !["exam", "greet", "topic", "stop", "again", "thanks", "partner"].includes(reply.intent);
  const source = ai ? "ai" : reply.source === "guide" || reply.source === "offline" ? null : reply.source;
  const copy = async () => {
    await navigator.clipboard?.writeText(plain(reply, ai, language)).then(() => setCopied(true), () => {});
  };
  return (
    <div className="phi-bubble mr-4 rounded-[14px] rounded-tl-[4px] border border-line/60 bg-paper/55 px-4 py-3" data-testid="phi-answer" data-entry={id}>
      <div className="space-y-2">
        {reply.say.slice(0, shown).map((text, i) => (
          <p key={i}>
            <Say text={text} language={language} />
          </p>
        ))}
        {reply.say.length > shown && (
          <>
            <div hidden={!more} className="space-y-2">
              {reply.say.slice(shown).map((text, i) => (
                <p key={i}>
                  <Say text={text} language={language} />
                </p>
              ))}
            </div>
            {!more && (
              <button type="button" className="min-h-[44px] text-sm font-semibold text-link underline underline-offset-4" onClick={() => setMore(true)} data-testid="phi-more">
                Tell me more
              </button>
            )}
          </>
        )}
        {ai && <p className="whitespace-pre-wrap">{ai.text}</p>}
      </div>
      {ai?.conflict && (
        <p className="mt-2 border border-danger/60 p-3 text-danger" role="alert">
          This answer contains a formula that disagrees with the physics engine. Trust the engine and test it.
        </p>
      )}
      {ai && ai.sources.length > 0 && <Sources list={ai.sources} numbered />}
      {ai && ai.facts.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="min-h-[44px] cursor-pointer py-2.5 font-medium">Show me the evidence</summary>
          <p className="text-muted">Calculated by PhyCode, not by the AI:</p>
          <ul className="list-disc pl-5">
            {ai.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </details>
      )}
      {reply.maths?.map(({ left, right, note }, i) => (
        <figure key={i} className="mt-3">
          <span className={reply.maths!.length > 2 ? "text-xl" : "text-2xl"}>
            {drawable(left, right) ? <Maths left={left} right={right} /> : `${left ? `${left} = ` : ""}${right}`}
          </span>
          {note && (
            <figcaption className="text-sm text-muted">
              <Say text={note} language={language === "both" ? "bn" : language} />
            </figcaption>
          )}
        </figure>
      ))}
      {reply.code && <pre className="mt-3 overflow-x-auto rounded border border-line bg-paper/80 p-3 font-mono text-sm" tabIndex={0} aria-label="Python" data-testid="phi-code">{reply.code}</pre>}
      {reply.worked && <Working worked={reply.worked} language={language} />}
      {reply.picture && (
        <figure className="phi-picture mt-3 border border-line p-3" data-testid="phi-picture">
          <PhiPicture picture={reply.picture} language={language} />
        </figure>
      )}
      {reply.table && (
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison">
          <table className="w-full min-w-[22rem] border-collapse text-left text-sm" data-testid="phi-table">
            <thead>
              <tr>{reply.table.head.map((cell, i) => <th key={i} scope="col" className="border-b border-line py-2 pr-3 font-semibold">{word(cell, language)}</th>)}</tr>
            </thead>
            <tbody>
              {reply.table.rows.map(([name, ...cells], i) => (
                <tr key={i} className="align-top">
                  <th scope="row" className="border-b border-line py-2 pr-3 font-medium text-muted">{word(name, language)}</th>
                  {cells.map((cell, n) => <td key={n} className="border-b border-line py-2 pr-3">{word(cell, language)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {reply.steps?.map(({ title, lines, wrong }, i) => (
        <div key={i} className="mt-3">
          <p className="text-sm text-muted">{word(title, language)}</p>
          <ol className="mt-1 overflow-x-auto font-mono text-sm">
            {lines.map(({ text, value }, n) => (
              <li key={n}>
                {text} = <span className={n === lines.length - 1 ? (wrong ? "font-semibold text-danger" : "font-semibold text-success") : ""}>{show(value)}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
      {reply.marks && (
        <ul className="mt-3 space-y-1" data-testid="phi-marks">
          {reply.marks.map(({ id: one, name, mark: how, quote }) => (
            <li key={one} className="flex gap-2">
              <span className={MARKS[how][2]} aria-hidden="true">{MARKS[how][0]}</span>
              <span>
                {word(name, language)}: <span className={MARKS[how][2]}>{word(MARKS[how][1], language)}</span>
                {quote && <span className="block text-sm text-muted">“{quote}”</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {reply.quiz && (last || !done) && <Quiz key={reply.quiz} entry={id} id={reply.quiz} />}
      {reply.termQuiz && (last || !done) && <TermQuiz key={reply.termQuiz} entry={id} id={reply.termQuiz} language={language} />}
      {reply.video && (last || !done) && <WatchNext small topic={reply.video.topic} minutes={reply.video.minutes} />}
      {reply.keep && (
        <section className="mt-3 border border-line p-4" data-testid="phi-keep">
          {reply.keep.kind === "card" ? (
            <>
              <p className="font-medium">{reply.keep.front}</p>
              <p className="mt-2 border-t border-line pt-2">{reply.keep.back}</p>
            </>
          ) : (
            <p>{reply.keep.text}</p>
          )}
          <button type="button" disabled={kept} onClick={() => keep(id)} className="mt-3 min-h-[44px] rounded bg-action px-4 font-semibold text-onAction enabled:hover:bg-actionHover disabled:opacity-70">
            {kept ? word(t("Kept", "রাখা হয়েছে"), language) : word(t("Keep", "রাখো"), language)}
          </button>
        </section>
      )}
      {reply.sources && <Sources list={reply.sources} />}
      {last && reply.act && <Buttons options={[{ label: t("Show me", "দেখাও"), act: reply.act }]} language={language} />}
      {last && <Buttons options={reply.options} language={language} />}
      {again !== undefined && aiCan && (
        <button type="button" onClick={() => askAi(again)} className={`${CHIP} mt-2`}>{word(t("Try again", "আবার চেষ্টা করো"), language)}</button>
      )}
      {canAsk && (
        <button type="button" onClick={() => askAi(id)} className={`${reply.stuck ? `${CHIP} !border-accent` : TOOL} mt-2`}>
          {`Ask the AI model (${usage!.left} left today)`}
        </button>
      )}
      {source && <p className="mt-2 text-xs text-muted" data-testid="phi-source">{word(SOURCES[source], language)}{ai?.model && ` (${ai.model})`}</p>}
      {(last || ai) && (
        <div className="-ml-2 mt-1 flex flex-wrap items-center" role="group" aria-label="This answer">
          <button type="button" className={TOOL} onClick={copy}>{word(copied ? t("Copied", "কপি হয়েছে") : t("Copy", "কপি"), language)}</button>
          <button type="button" className={TOOL} aria-pressed={vote === "yes"} onClick={() => mark(id, { vote: "yes" })}>{vote === "yes" && "✓ "}{word(t("Helpful", "কাজে লেগেছে"), language)}</button>
          <button
            type="button"
            className={TOOL}
            aria-pressed={vote === "no"}
            onClick={() => {
              mark(id, { vote: "no" });
              if (!ai && reply.topic && reply.topic !== "code" && vote !== "no") ask({ intent: "confused", arg: reply.topic }, word(t("That did not help", "এটা কাজে লাগেনি"), language));
            }}
          >
            {vote === "no" && "✓ "}{word(t("Not helpful", "কাজে লাগেনি"), language)}
          </button>
          {last && reply.extras && reply.extras.length > 0 && (
            <details className="open:w-full" data-testid="phi-more">
              <summary className={`${TOOL} w-fit cursor-pointer`}>{word(t("More ways", "আরও উপায়"), language)}</summary>
              <Buttons options={reply.extras} language={language} />
            </details>
          )}
        </div>
      )}
    </div>
  );
};

const MET = "phycode-phi-met";
const recall = () => {
  try {
    return localStorage.getItem(MET) === "yes";
  } catch {
    return false;
  }
};
const remember = () => {
  try {
    localStorage.setItem(MET, "yes");
  } catch {}
};

const Panel: React.FC<{ mood: Mood }> = ({ mood }) => {
  const quill = useQuill();
  const phi = usePhiState();
  const { close, settings, change, talk, forget, seen, removed, toggle, ask, leaving, stay, go, usage, online, thinking, context, playing, play } = phi;
  const { state, old, begin, reopen, stop } = phi;
  const language: Lang = settings.language === "auto" ? state.tongue : settings.language;
  const [wide, setWide] = useState(false);
  // The first time on this device Phi says hello and offers three ways. Later it goes straight to the questions.
  const [met, setMet] = useState(() => recall() || !settings.speaksFirst);
  useEffect(() => void (talk.length && remember()), [talk.length]);
  const [surprise, setSurprise] = useState<number | null>(null);
  const testing = Boolean(context.question?.exam && !context.question.answered);
  // Where the living Phi can stand on the page, the play is with Phi itself.
  const { pathname } = useRouter();
  const living = aliveOn() && !calling.broken && !WORLDS.test(pathname) && settings.size === "full";
  const game = quill.on && !quill.hidden && !testing;
  const menu = useRef<HTMLDetailsElement>(null);
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const latest = talk[talk.length - 1];
  const newest = latest?.id;
  const { speaking } = useVoice();
  const reply = latest?.from === "phi" ? latest : null;
  // An answer that has no translation is shown in English, so it is read in English.
  const spoken = (language === "en" ? "en" : reply && !reply.reply.say.every((line) => line.bn) ? "en" : "bn") as "en" | "bn";
  const lines = reply ? heard(reply, spoken) : [];
  useReadAloud(newest, testing ? [] : lines);
  useEffect(() => void (testing && silence()), [testing]);
  /** Quill listens while somebody writes. It is never delighted here: nothing that was typed is a checked result. */
  const pose = thinking !== null ? "thinking" : text.trim() ? "curious" : speaking && moodToPose(mood) !== "unsure" ? "explaining" : moodToPose(mood);

  const top = useRef<HTMLElement>(null);
  // On a touch screen the keyboard would jump up, so there only the panel is focused.
  useEffect(() => (window.matchMedia("(pointer: fine)").matches ? field.current : top.current)?.focus({ preventScroll: true }), []);
  useEffect(() => {
    // The newest answer starts at the top of the panel, so its first line is read first.
    const answer = log.current?.querySelector<HTMLElement>(`[data-entry="${newest}"]`);
    if (log.current && answer) log.current.scrollTop = answer.offsetTop - 72;
    else if (log.current && newest === undefined) log.current.scrollTop = 0;
  }, [newest]);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-phi-wide", wide);
    return () => document.documentElement.removeAttribute("data-phi-wide");
  }, [wide]);

  const send = () => {
    const question = text.trim();
    if (!question) return;
    setText("");
    ask({ text: question });
  };
  const uses = Object.keys(seen).flatMap((part) => {
    const what = describe(part, seen);
    return what ? [{ part: part as Parameters<typeof toggle>[0], what }] : [];
  });

  const waiting = state.doing?.kind !== "teach" && state.paused[state.paused.length - 1];
  const topic = state.topic === "code" ? t("Your code", "তোমার কোড") : state.topic ? nameOf(subjectBy(state.topic)!) : null;
  const status = !online ? t("Offline. Phi's own help still works.", "অফলাইন। ফাইয়ের নিজের সহায়তা চলবে।")
    : usage?.ready && usage.left > 0 ? t(`AI connected, ${usage.left} left today`, `AI যুক্ত আছে, আজ আর ${usage.left} বার`)
    : usage?.ready ? t("Limited mode. AI is used up for today, the rest works.", "সীমিত মোড। আজকের AI শেষ, বাকি সব চলবে।")
    : t("Written guidance here. Phi Diagnose, the on-device AI, reads your reasoning in missions.", "এখানে লেখা সহায়তা। মিশনে ফাই ডায়াগনোজ (ডিভাইসের AI) তোমার যুক্তি পড়ে।");
  const titleOf = (entries: Entry[]) => entries.flatMap((entry) => (entry.from === "student" ? [entry.text] : []))[0] ?? "Talk";
  const choose = (what: () => void) => () => {
    menu.current?.removeAttribute("open");
    what();
    field.current?.focus({ preventScroll: true });
  };

  return (
    <aside ref={top} tabIndex={-1} data-phi="panel" aria-label="Phi, learning companion" className="phi-panel flex flex-col border-line text-ink outline-none" onKeyDown={(event) => event.key === "Escape" && close()}>
      <div className="phi-handle mx-auto mt-2 h-1 w-10 rounded-full bg-line min-[700px]:hidden" aria-hidden="true" />
      <header className="flex items-center gap-2 px-4 pb-2 pt-3">
        {quill.on ? !quill.hidden && <PhiAvatar speaking={speaking} pose={pose} place="mark" size={44} reducedMotion={quill.quiet} /> : <PhiAvatar mood={mood} className="h-11 w-11 shrink-0" />}
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-2xl leading-none">Phi</h2>

        </div>
        <label className="text-xs text-muted">
          <span className="sr-only">Language</span>
          <select value={settings.language} onChange={(event) => change({ language: event.target.value as Settings["language"] })} className="min-h-[40px] max-w-[6.5rem] rounded-full border border-line bg-paper/60 px-2 text-xs text-ink">
            {LANGUAGES.map(({ id, name }) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={choose(begin)} disabled={!talk.length} aria-label="New conversation" title="New conversation" className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-muted hover:bg-action/10 hover:text-link disabled:opacity-30">
          <span aria-hidden="true">＋</span>
        </button>
        <button type="button" onClick={() => setWide(!wide)} aria-pressed={wide} className="hidden h-11 w-11 items-center justify-center rounded border border-transparent text-xl hover:border-link min-[900px]:flex" aria-label={wide ? "Make the panel narrow" : "Make the panel wide"} title={wide ? "Narrow" : "Wide"}>
          <span aria-hidden="true">{wide ? "⇥" : "⇤"}</span>
        </button>
        <button type="button" onClick={close} className="flex h-11 w-11 items-center justify-center rounded border border-transparent text-2xl hover:border-link" aria-label="Close Phi">
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <p className={`flex items-start gap-1.5 px-4 pb-2 pl-[4.25rem] text-xs leading-snug text-muted ${playing ? "hidden" : ""}`} data-testid="phi-usage">
        <span aria-hidden="true" className={`mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full ${!online ? "bg-muted" : usage?.ready && usage.left > 0 ? "bg-accent" : "bg-action"}`} />
        {word(status, language)}
      </p>
      {!testing && !playing && <VoiceButton lines={lines} tongue={spoken} className="px-4 pb-2" />}
      {!testing && !playing && <DeviceVoice lines={lines} tongue={spoken} className="px-4 pb-1" />}

      {!playing && (topic || waiting) && (
        <div className="mx-4 mb-1 flex flex-wrap items-center justify-between gap-x-3 rounded-full bg-paper/50 px-3 text-sm" data-testid="phi-topic">
          <p className="py-2">{topic ? <><span className="text-muted">{word(t("Topic:", "বিষয়:"), language)}</span> {word(topic, language)}</> : word(t("No topic now", "এখন কোনো বিষয় নেই"), language)}</p>
          {waiting && <button type="button" className="min-h-[40px] text-link underline underline-offset-4" onClick={() => ask({ intent: "resume" }, word(t("Return to it", "ওটায় ফিরে যাই"), language))}>{word(t(`Waiting: ${waiting.name.en}`, `অপেক্ষায়: ${waiting.name.bn}`), language)}</button>}
        </div>
      )}
      {!playing && uses.length > 0 && (
        <details className="border-b border-line/60 px-4 text-sm" data-testid="phi-context">
          <summary className="min-h-[44px] cursor-pointer py-3 text-muted">
            Phi looks at {uses.length - removed.length} {uses.length - removed.length === 1 ? "thing" : "things"} on this page
          </summary>
          <ul className="pb-3">
            {uses.map(({ part, what }) => (
              <li key={part}>
                <label className="flex min-h-[36px] cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={!removed.includes(part)} onChange={() => toggle(part)} className="h-5 w-5 accent-link" />
                  <span className="min-w-0 break-words">{what}</span>
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div ref={log} role="log" aria-live={playing ? "off" : "polite"} aria-label={playing ? "Play" : "Conversation"} tabIndex={0} className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
        {playing && <PhiPlay language={language} back={() => (play(false), setMet(true))} />}
        {!playing && talk.length === 0 && (
          <div className="flex min-h-full flex-col justify-end">
            <div className="phi-welcome mb-5 flex flex-col items-start gap-3">
              {quill.on ? !quill.hidden && <PhiAvatar speaking={speaking} pose={pose} place="figure" size={112} reducedMotion={quill.quiet} className={met ? "max-[699px]:hidden" : "max-[359px]:hidden"} /> : <PhiAvatar mood={mood} className="h-16 w-16" />}
              <p className="font-heading text-3xl leading-tight" data-testid={game && !met ? "phi-greeting" : undefined}>{game && !met ? word(t("Hi, I’m Phi. Want to ask something or play for a minute?", "হাই, আমি ফাই। কিছু জিজ্ঞেস করবে, নাকি এক মিনিট খেলবে?"), language) : word(t("What shall we work out?", "কী নিয়ে ভাবব?"), language)}</p>
              {(met || !game) && <><p className="text-base text-muted max-[699px]:hidden">
                <Say text={t("Ask about this page, your code or an equation. Or teach me something.", "এই পাতা, তোমার কোড বা একটা সূত্র নিয়ে জিজ্ঞেস করো। অথবা আমাকে কিছু শেখাও।")} language={language} />
              </p>
              <p className="text-base text-muted"><Say text={KNOWS} language={language} /></p></>}
              {uses.length > 0 && <p className="text-sm text-muted">{word(t("I can see:", "আমি দেখছি:"), language)} {uses.filter(({ part }) => !removed.includes(part)).map(({ what }) => what).join(" · ") || "–"}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {context.selection && <button type="button" className={CHIP} onClick={() => ask({ intent: "selection" }, `“${context.selection}”`)}>{word(t("Explain the text I marked", "চিহ্নিত লেখাটা বোঝাও"), language)}</button>}
              {game && !met && <button type="button" className={`${CHIP} !min-h-[48px] !text-lg`} data-testid="phi-ask-page" onClick={() => (remember(), setMet(true), field.current?.focus({ preventScroll: true }))}>{word(t("Ask about this page", "এই পাতা নিয়ে জিজ্ঞেস করো"), language)}</button>}
              {(met || !game) && starters(context).map(({ label, ask: exact }) => (
                <button key={label.en} type="button" className={CHIP} data-testid="phi-starter" onClick={() => ask(exact ?? { text: word(label, language) }, word(label, language))}>
                  {word(label, language)}
                </button>
              ))}
              {game && <button type="button" className={`${CHIP} ${met ? "" : "!min-h-[48px] !text-lg"}`} data-testid="phi-play" onClick={() => (remember(), living ? ((calling.wanted = true), close()) : play(true))}>{word(t("Play with Phi", "ফাই এর সাথে খেলো"), language)}</button>}
              {game && <button type="button" className={`${CHIP} ${met ? "" : "!min-h-[48px] !text-lg"}`} data-testid="phi-surprise" onClick={() => (remember(), setSurprise((n) => (n === null ? new Date().getMinutes() % SURPRISES.length : (n + 1) % SURPRISES.length)))}>{word(surprise === null ? t("Surprise me", "চমকে দাও") : t("Another surprise", "আরেকটা চমক"), language)}</button>}
            </div>
            {game && surprise !== null && (
              <div ref={(box) => void box?.scrollIntoView({ block: "nearest" })} className="mt-4 rounded-lg border border-line bg-paper/50 p-4" role="status" data-testid="phi-surprise-card">
                <p className="text-xl leading-snug"><Say text={SURPRISES[surprise].ask} language={language} /></p>
                <button type="button" className={`${CHIP} mt-3 !min-h-[48px] !border-link !text-lg`} onClick={() => go(SURPRISES[surprise].href)} data-testid="phi-surprise-go">{word(SURPRISES[surprise].go, language)}</button>
              </div>
            )}
          </div>
        )}
        {!playing && talk.map((entry, i) =>
          entry.from === "student" ? (
            <p key={entry.id} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-[14px] rounded-br-[4px] bg-action/90 px-4 py-2 text-onAction">
              <span className="sr-only">You: </span>
              {entry.text}
            </p>
          ) : (
            <Answer key={entry.id} entry={entry} last={i === talk.length - 1} />
          )
        )}
        {thinking !== null && (
          <p role="status" className="flex items-center gap-3 text-muted">
            <span className="phi-dots" aria-hidden="true"><i /><i /><i /></span>
            Waiting for the AI model…
            <button type="button" className={CHIP} onClick={stop}>Stop</button>
          </p>
        )}
      </div>

      {leaving && (
        <div role="alertdialog" aria-label="Leave this page?" className="border-t border-amber/70 bg-elevated px-4 py-3">
          <p>{context.unsaved} It is lost when you leave this page.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className={CHIP} autoFocus onClick={stay}>Stay here</button>
            <button type="button" className={CHIP} onClick={() => go(leaving.href, leaving.target)}>Leave</button>
          </div>
        </div>
      )}

      <form
        className={`px-3 pb-2 pt-2 ${playing ? "hidden" : ""}`}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <div className="flex items-end gap-1 rounded-[24px] border border-[#8D824F]/80 bg-paper/80 py-1 pl-4 pr-1 transition-colors focus-within:border-link focus-within:shadow-[0_0_0_3px_rgb(var(--accent)/0.18)]">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Your question or explanation</span>
            <textarea
              ref={field}
              rows={1}
              maxLength={1000}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                const box = event.target;
                box.style.height = "auto";
                box.style.height = `${Math.min(box.scrollHeight, 160)}px`;
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                event.preventDefault();
                send();
              }}
              placeholder={word(t("Ask, or explain it to me", "জিজ্ঞেস করো, অথবা আমাকে বোঝাও"), language)}
              className="block max-h-40 min-h-[44px] w-full resize-none bg-transparent py-2.5 placeholder:text-muted focus:outline-none"
            />
          </label>
          <button type="submit" disabled={!text.trim()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-action text-onAction transition-transform hover:bg-actionHover active:scale-95 disabled:opacity-40" aria-label={word(t("Send", "পাঠাও"), language)}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between px-1">
          <details ref={menu} className="relative">
            <summary className={`${QUIET} flex cursor-pointer list-none items-center gap-1`}><span aria-hidden="true">⋯</span><span>{word(t("Menu", "মেনু"), language)}</span></summary>
            <div className="absolute bottom-full left-0 z-10 w-72 rounded-[14px] border border-line bg-elevated p-2 shadow-xl" data-testid="phi-menu">
              {old.length > 0 && <p className="px-2 pt-1 text-xs text-muted">Earlier talks in this tab</p>}
              {old.map(({ id, entries }) => (
                <button key={id} type="button" className={`${TOOL} w-full truncate text-left`} onClick={choose(() => reopen(id))}>{titleOf(entries)}</button>
              ))}
              <label className="flex min-h-[44px] items-center justify-between gap-2 px-2 text-sm text-muted">
                Depth
                <select value={settings.depth} onChange={(event) => change({ depth: event.target.value as Settings["depth"] })} className="min-h-[40px] rounded border border-[#8D824F] bg-surface px-2 text-ink">
                  {DEPTHS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              {quill.on && (
                <label className="flex min-h-[44px] items-center justify-between gap-2 px-2 text-sm text-muted">
                  Picture
                  <select value={settings.look} onChange={(event) => quill.set(event.target.value as Look)} className="min-h-[40px] rounded border border-[#8D824F] bg-surface px-2 text-ink" data-testid="phi-look">
                    {LOOKS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  </select>
                </label>
              )}
              <Link href="/phi" className={TOOL}>Settings and memory</Link>
              <button type="button" className={`${TOOL} w-full text-left`} onClick={() => change({ size: "small" })}>Make Phi small</button>
              {(talk.length > 0 || old.length > 0) && <button type="button" className={`${TOOL} w-full text-left`} onClick={choose(forget)}>Delete all talks</button>}
            </div>
          </details>
          <span className="text-xs text-muted">{word(t("Enter to send", "Enter চাপলে যাবে"), language)}</span>
        </div>
      </form>
    </aside>
  );
};

/** The living Phi is its own piece of code and comes after the page. Until then, and wherever it cannot come, the flat one is there. */
let PhiAlive: typeof import("./alive/PhiAlive").default | null = null;

/** The button on every page, the one sentence beside it, and the panel. */
const PhiDock: React.FC = () => {
  const { ready, isOpen, open, close, settings, change, talk, hello, quietly, ask, thinking, online, context, state } = usePhiState();
  const router = useRouter();
  const button = useRef<HTMLButtonElement>(null);
  const was = useRef(false);
  const { up, tucked } = useClear(button, ready && !isOpen, aliveOn());
  const quill = useQuill();
  const [flat, setFlat] = useState(false);
  const [settled, setSettled] = useState(false);
  // Without 3D the flat one comes back, and what was asked for still happens.
  const noBody = useCallback(() => {
    calling.broken = true;
    setFlat(true);
    if (calling.wanted) (calling.wanted = false), open();
  }, [open]);
  // The page comes first: the model is asked for when the browser has nothing better to do.
  useEffect(() => {
    if (!aliveOn()) return;
    let gone = false;
    const wait = setTimeout(async () => {
      try {
        PhiAlive ??= (await import("./alive/PhiAlive")).default;
        if (!gone) setSettled(true);
      } catch {
        if (!gone) noBody();
      }
    }, 1200);
    return () => {
      gone = true;
      clearTimeout(wait);
    };
  }, [noBody]);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-phi-open", isOpen);
    // The living Phi may still be on its way. Then its button takes the focus when it is here.
    if (was.current && !isOpen) button.current ? button.current.focus({ preventScroll: true }) : (calling.focus = true);
    was.current = isOpen;
  }, [isOpen]);
  useEffect(() => {
    if (flat && calling.focus && document.activeElement === document.body) button.current?.focus({ preventScroll: true });
  }, [flat]);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      // A question that was tapped is gone, and the focus with it. Escape closes the panel then as well.
      if (event.key === "Escape" && isOpen && document.activeElement === document.body) return close();
      if (!event.altKey || !event.shiftKey || event.code !== "KeyP") return;
      event.preventDefault();
      if (isOpen) close();
      else open();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });

  // The pages of the administrator show other people's data. Phi is not there.
  if (!ready || router.pathname.startsWith("/admin")) return null;
  const last = talk[talk.length - 1];
  const mood: Mood = thinking !== null ? "thinking" : !online ? "offline" : isOpen ? (last?.from === "phi" ? last.reply.mood : "idle") : hello ? "investigating" : "idle";
  if (isOpen) return <Panel mood={mood} />;
  if (settings.size === "hidden") return null;
  // The problem workspace has its own Phi button in its top bar, so nothing floats over its buttons.
  if (router.pathname.startsWith("/solve/")) return null;

  // The editor keeps its own buttons in the right corner.
  const side = router.pathname.startsWith("/problems/") ? "left-3 items-start" : "right-3 items-end sm:right-5";
  const left = side.startsWith("left");
  // Up to the first place that covers no control; half out at the edge when there is none.
  const moved = { transform: up || tucked ? `translate(${tucked ? (left ? "-55%" : "55%") : "0"}, ${-up}px)` : undefined };
  const glide = "transition-transform duration-200 motion-reduce:transition-none";
  if (settings.size === "small")
    return (
      <button ref={button} type="button" onClick={() => (change({ size: "full" }), open())} aria-label="Open Phi, learning companion" aria-keyshortcuts="Alt+Shift+P" data-phi="dock" style={moved} className={`fixed bottom-24 z-40 h-11 w-7 border border-line bg-surface font-heading text-xl text-link ${glide} ${left ? "left-0" : "right-0"}`}>
        Φ
      </button>
    );
  const language: Lang = settings.language === "auto" ? state.tongue : settings.language;
  // Phi is in the page itself there, so the button has only its name: never two birds in one view.
  const inPage = aliveOn() && /^\/(phi-investigates|investigate|experiment\/(rover|electricity|second-law))(\/|$)/.test(router.pathname === "/experiment/[equation]" ? router.asPath.split(/[?#]/)[0] : router.pathname);
  if (aliveOn() && settled && PhiAlive && !flat && quill.on && !quill.hidden && !hello && !inPage && !WORLDS.test(router.pathname))
    return <PhiAlive dock={button} language={language} left={left} up={up} tucked={tucked} ask={open} failed={noBody} />;
  return (
    <div className={`fixed bottom-3 z-40 flex flex-col gap-2 sm:bottom-5 ${glide} ${side}`} style={moved} data-phi="dock">
      {hello ? (
        <section aria-label="Phi noticed something" role="status" className="bg-surface w-[min(20rem,calc(100vw-1.5rem))] border border-action p-4" data-testid="phi-notice">
          <p>
            <Say text={hello} language={language} />
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={CHIP} onClick={() => ask({ intent: "why" }, word(t("Show me", "দেখাও"), language))}>{word(t("Show me", "দেখাও"), language)}</button>
            <button type="button" className={QUIET} onClick={quietly}>{word(t("Let me try alone", "একাই চেষ্টা করি"), language)}</button>
          </div>
        </section>
      ) : (
        context.selection && (
          <button type="button" className={`${CHIP} sheet`} onMouseDown={(event) => event.preventDefault()} onClick={() => ask({ intent: "selection" }, `“${context.selection}”`)}>
            {word(t("Explain the text I marked", "চিহ্নিত লেখাটা বোঝাও"), language)}
          </button>
        )
      )}
      <button ref={button} type="button" onClick={open} onFocus={() => void (calling.focus = true)} onBlur={() => void (calling.focus = false)} aria-label="Open Phi, learning companion" aria-keyshortcuts="Alt+Shift+P" title="Phi (Alt+Shift+P)" className="rounded-full shadow-[0_10px_26px_-10px_rgb(0_0_0/0.9)]">
        {!quill.on ? <PhiAvatar mood={mood} /> : tucked ? <span className={`flex items-center rounded-full border border-action bg-surface font-heading text-xl text-link ${inPage ? "h-12 w-[92px]" : "h-14 w-14"} ${left ? "justify-end pr-3" : "pl-3"}`}>Φ</span> : inPage ? <span className="flex h-12 w-[92px] items-center justify-center rounded-full border border-action bg-surface text-[17px] font-semibold text-link shadow-lg">{word(t("Ask Phi", "ফাই"), language)}</span> : quill.hidden ? <span className="flex h-14 min-w-14 items-center justify-center rounded-full border border-line bg-surface px-4 font-heading text-xl text-link">Φ</span> : <PhiAvatar pose={moodToPose(mood)} place="mark" size={56} reducedMotion={quill.quiet} />}
      </button>
    </div>
  );
};

export default PhiDock;
