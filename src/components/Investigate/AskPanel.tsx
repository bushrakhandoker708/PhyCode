import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { usePhiState, useQuill } from "@/components/Phi/PhiProvider";
import VoiceButton, { DeviceVoice, useReadAloud, useVoice } from "@/components/Phi/Voice";
import { poseOf } from "@/phi/pose";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { clock, tight, type Answer, type Chat, type Entry, type Stage } from "@/investigate/chat";
import type { Quest } from "@/investigate/propose";
import { t, type T } from "@/phi/words";
import type { Tongue } from "./AskPictures";
import Answers, { Verdict } from "./Answers";
import { Numbers, type Num } from "./Numbers";
import { OPTION, QUIET, useFocusRoom } from "./frame";

export interface Changed {
  id: string;
  name?: T;
  was?: T;
  now?: T;
  /** Something that the page had to set as well. It is said, never done silently. */
  note?: T;
}
/** Everything that differs between the pages where a learner can ask: E is their experiment, A an action that passed the check. */
export interface Kit<E, A> {
  title: T;
  /** Stands beside the title: the second of the film, or the speed of the launch. */
  mark: string;
  first: T[];
  next: T[];
  undo: T;
  ask: (words: string, chat: Chat<E>) => Answer | Promise<Answer>;
  /** The only way from a proposal to an action. */
  check: (propose: unknown, chat: Chat<E>) => { ok: true; action: A } | { ok: false; why: T };
  /** What the action does to the experiment and the picture. One step back and comparing again are the same everywhere, so the panel does them. `fresh`: a new result belongs under this answer. */
  apply: (action: A, chat: Chat<E>) => { experiment: E | null; stage: Stage; fresh?: boolean; then?: () => void };
  changes: (experiment: E) => Changed[];
  /** The original and the changed run, for the comparison under an answer. */
  names: (experiment: E, lang: Tongue) => [string, string];
  /** The same experiment against the untouched original. */
  original?: (experiment: E) => E;
  /** Shows an experiment again from its start. */
  run?: (experiment: E) => void;
  /** The numbers that can be tapped, what a new value proposes, and what it leaves alone. */
  numbers?: (experiment: E | null) => Num[];
  set?: (id: string, value: number) => unknown;
  /** Phi's notes after a tapped number, so that "why?" is about this change. */
  hear?: (id: string, value: number, chat: Chat<E>) => unknown;
  stays?: (experiment: E, id: string) => T;
  prediction?: (experiment: E) => Quest;
  /** The run on the screen has come to its end. */
  over?: (experiment: E) => boolean;
  result: (experiment: E, lang: Tongue) => React.ReactNode;
  quests: (experiment: E) => Quest[];
  /** An older experiment in one line. */
  line: (experiment: E, lang: Tongue) => string;
}

/** Phi asks back. The right answer was calculated from the two runs. */
const Back: React.FC<{ quests: Quest[]; lang: Tongue; names: [string, string] }> = ({ quests, lang, names }) => {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const q = quests[at];
  if (!q) return null;
  return (
    <div className="space-y-3 border-t border-line pt-4" data-testid="ask-back">
      <p className="text-lg font-semibold leading-snug">{q.ask[lang]}</p>
      <Answers key={at} list={q.choices.map((c) => ({ ...c, text: c.text[lang], says: c.says[lang] }))} picked={picked} pick={setPicked} label={t("Your answer", "তোমার উত্তর")[lang]} testId={(id) => `ask-choice-${id}`} saysId="ask-choice-says" lang={lang} names={names} />
      {q.choices.find((c) => c.id === picked)?.right && at + 1 < quests.length && <button type="button" className={QUIET} onClick={() => (setAt(at + 1), setPicked(null))} data-testid="ask-back-next">{t("One more question", "আরেকটা প্রশ্ন")[lang]}</button>}
    </div>
  );
};

/** The learner said it first. The verdict waits for the end of the run, and so does everything that would give it away. */
const Guess: React.FC<{ quest: Quest; guess?: string; over: boolean; pick: (id: string) => void; lang: Tongue; children: React.ReactNode }> = ({ quest, guess, over, pick, lang, children }) => {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!guess || !over || seen) return;
    const timer = setTimeout(() => setSeen(true), 150);
    return () => clearTimeout(timer);
  }, [guess, over, seen]);
  return (
    <>
      <div className="space-y-3" data-testid="ask-predict" data-seen={seen}>
        <p className="text-lg font-semibold">{quest.ask[lang]}</p>
        <Answers list={quest.choices.map((c) => ({ ...c, text: c.text[lang], says: c.says[lang] }))} picked={guess} pick={pick} waiting={!seen} disabled={Boolean(guess)} last label={quest.ask[lang]} testId={(id) => `predict-${id}`} saysId="predict-says" lang={lang} />
      </div>
      {seen && children}
    </>
  );
};

/** What differs from the original, number by number, and the way back. */
const Changes: React.FC<{ list: Changed[]; lang: Tongue; undo: () => void; reset: () => void; whole: string }> = ({ list, lang, undo, reset, whole }) => (
  <section className="space-y-1" aria-label={t("What you changed", "তুমি যা বদলেছ")[lang]} data-testid="ask-changes">
    <ul className="space-y-1">{list.map((c) => <li key={c.id} className="text-lg" data-id={c.id}>{c.note ? <><span className="text-muted">{t("Also set by Phi", "ফাই আরও ঠিক করেছে")[lang]}: </span>{c.note[lang]}</> : <><span className="text-muted">{t("Changed", "বদলেছে")[lang]}: </span>{c.name![lang]} <span className="font-mono"><s className="text-muted">{c.was![lang]}</s> → <strong className="text-link">{c.now![lang]}</strong></span></>}</li>)}</ul>
    <p className="text-base text-muted">{t("Everything else is as it was.", "বাকি সব আগের মতোই আছে।")[lang]}</p>
    <p className="flex flex-wrap gap-x-4"><button type="button" className={QUIET} onClick={undo} data-testid="ask-undo">{t("Undo one step", "এক ধাপ ফিরে যাও")[lang]}</button><button type="button" className={QUIET} onClick={reset} data-testid="ask-reset">{whole}</button></p>
  </section>
);

/** Quill beside the title. A typed sentence is never judged, so it never makes the bird happy. */
const FACE = { thinking: "thinking", asking: "curious", unsure: "unsure", explaining: "explaining", right: "ready" } as const;
/** The learner asks about what they see. Phi's words are written; what happens is checked and calculated. */
export default function AskPanel<E, A extends { do: string }>({ kit, chat, change }: { kit: Kit<E, A>; chat: Chat<E>; change: (edit: (c: Chat<E>) => Chat<E>) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const live = useRef(true);
  const { entries, lang, experiment } = chat;
  const quill = useQuill();
  useFocusRoom();
  const { close: closePhi } = usePhiState();
  useEffect(() => {
    live.current = true;
    closePhi(); // One talk at a time.
    if (window.matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true });
    return () => void (live.current = false);
  }, []);
  const last = entries[entries.length - 1];
  const { speaking } = useVoice();
  // The voice reads the answer that is on the screen, once it is there. A run that waits for a prediction says nothing yet.
  const done = last && !last.pending ? (last.refused ? [last.refused[lang]] : last.answer?.says.map((s) => tight(s[last.answer!.lang] || s.en)) ?? []) : [];
  const spoken = last?.answer?.says.some((s) => !s[last.answer!.lang]) ? "en" : last?.answer?.lang ?? lang;
  useReadAloud(last && done.length ? last.id : undefined, done);
  useEffect(() => {
    const entry = list.current?.querySelector<HTMLElement>("[data-last]");
    if (entry && list.current) list.current.scrollTop = entry.offsetTop;
  }, [last?.id, last?.answer]);

  const back = () => {
    const was = chat.past[chat.past.length - 1] ?? null;
    return { experiment: was, stage: { kind: was ? "cars" : "film" } as Stage, fresh: Boolean(was), then: was ? () => kit.run?.(was) : undefined };
  };
  const against = () => {
    const both = experiment && (kit.original?.(experiment) ?? experiment);
    return { experiment: both, stage: { kind: "cars" } as Stage, fresh: true, then: () => both && kit.run?.(both) };
  };
  const undo = () => {
    const { experiment: was, stage, then } = back();
    change((c) => ({ ...c, experiment: was, past: c.past.slice(0, -1), stage }));
    then?.();
  };
  const ask = async (words: string) => {
    const asked = words.trim().slice(0, 300);
    if (!asked || busy) return;
    const id = Date.now();
    setText("");
    setBusy(true);
    change((c) => ({ ...c, entries: [...c.entries, { id, asked }].slice(-30) }));
    const answer = await Promise.resolve().then(() => kit.ask(asked, chat)).catch(() => null);
    if (!live.current) return;
    setBusy(false);
    const checked = answer?.propose ? kit.check(answer.propose, chat) : null;
    const act = checked?.ok ? checked.action : null;
    const done = !act ? null : act.do === "undo" ? back() : act.do === "compare_original" ? against() : kit.apply(act, chat);
    const past = !act || !done ? null : act.do === "undo" ? chat.past.slice(0, -1) : done.experiment === null ? [] : done.fresh && experiment && act.do !== "compare_original" ? [...chat.past, experiment].slice(-20) : null;
    change((c) => ({
      ...c, lang: answer?.lang ?? c.lang, talk: answer ? answer.talk : c.talk, ...(done ? { experiment: done.experiment, stage: done.stage } : {}), ...(past ? { past } : {}),
      entries: c.entries.map((e) => (e.id === id ? { ...e, answer: answer ?? undefined, failed: !answer, refused: checked && !checked.ok ? checked.why : undefined, experiment: done?.fresh ? done.experiment ?? undefined : undefined } : e)),
    }));
    done?.then?.();
  };
  /** A tapped number: the same check as for words. With a prediction the run waits for it. */
  const put = (id: string, value: number, predict: boolean): T | null => {
    const checked = kit.check(kit.set!(id, value), chat);
    if (!checked.ok) return checked.why;
    const done = kit.apply(checked.action, chat);
    const next = done.experiment;
    const now = kit.numbers!(experiment).find((x) => x.id === id)!;
    if (!next) return null;
    const talk = kit.hear?.(id, value, chat) ?? chat.talk;
    const line = `${now.name[lang]}: ${now.value} → ${Number(value.toFixed(2))} ${now.unit}`;
    const said: Entry<E> = { id: Date.now(), asked: line, answer: { says: [kit.stays!(next, id)], lang, talk }, ...(predict ? { pending: next, guess: "" } : { experiment: next }) };
    change((c) => ({ ...c, talk, entries: [...c.entries, said].slice(-30), ...(predict ? {} : { experiment: next, past: experiment ? [...c.past, experiment].slice(-20) : c.past, stage: done.stage }) }));
    if (!predict) done.then?.();
    return null;
  };
  const say = (e: Entry<E>, guess: string) => {
    const next = e.pending;
    if (!next) return;
    change((c) => ({ ...c, experiment: next, past: experiment ? [...c.past, experiment].slice(-20) : c.past, stage: { kind: "cars" }, entries: c.entries.map((x) => (x.id === e.id ? { ...x, guess, pending: undefined, experiment: next } : x)) }));
    kit.run?.(next);
  };
  const wish = chat.wish;
  const asked = useRef<string | null>(null);
  useEffect(() => {
    if (!wish || asked.current === wish) return;
    asked.current = wish;
    change((c) => ({ ...c, wish: null }));
    void ask(wish);
  });
  const newest = entries.filter((e) => e.experiment).pop()?.id;
  const choose = last?.answer?.choose?.map((c) => ({ label: c.label[lang], text: c.text }));
  // Questions that Phi surely answers. They stay beside the text field, also when all of them were asked before.
  const all = experiment ? kit.next : kit.first;
  const fresh = all.filter((c) => !entries.some((e) => e.asked === c.en || e.asked === c.bn));
  const chips = choose ?? (fresh.length ? fresh : all.filter((c) => last?.asked !== c.en && last?.asked !== c.bn)).map((c) => ({ label: c[lang], text: c[lang] }));
  const inside = Boolean(choose) || !last;
  const row = <div className={inside ? "flex flex-wrap gap-2" : `-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:thin] sm:-mx-6 sm:px-6 ${chat.edit ? "max-lg:hidden" : ""}`} role="group" aria-label={t("Questions you can ask", "যা জিজ্ঞেস করতে পারো")[lang]}>{chips.map((c) => <button key={c.label} type="button" disabled={busy} className={`${OPTION} !min-h-[44px] !px-3 !py-1 !text-base ${inside ? "" : "shrink-0 whitespace-nowrap"}`} onClick={() => void ask(c.text)} data-testid="ask-chip">{c.label}</button>)}</div>;
  const earlier = entries.slice(0, -1);
  const entry = (e: Entry<E>) => (
          <article key={e.id} data-last={e === last ? "" : undefined} className="space-y-3" data-testid="ask-entry">
            <div className={e === last ? "sticky -top-3 z-10 -mx-4 [@media(max-height:640px)]:static border-b border-line bg-[#0f110b] px-4 py-2 sm:-mx-6 sm:px-6" : ""}><p className="ml-auto w-fit max-w-[92%] rounded border border-line bg-[#17170f] px-3 py-1.5 text-lg leading-snug" data-testid="ask-asked">{e.asked}</p></div>
            {e.failed && <p className="text-lg" role="status">{t("That did not work. Ask me once more.", "কাজ হলো না। আরেকবার জিজ্ঞেস করো।")[lang]}</p>}
            {e.answer && !e.pending && (
              <div className="space-y-3" role="status" data-testid="ask-says">
                {!e.refused && e.answer.verdict && e.answer.verdict !== "open" && <Verdict right={e.answer.verdict === "right"} text={e.asked} lang={e.answer.lang} />}
                {!e.refused && e.answer.says.map((s, k) => <p key={k} className="text-lg leading-relaxed">{tight(s[e.answer!.lang] || s.en)}</p>)}
                {e.refused && <p className="text-lg leading-relaxed" data-testid="ask-refused">{e.refused[lang]}</p>}
                {e.answer.maths?.map((m, k) => <p key={k} className="text-lg"><span className="font-mono text-link">{m.left} = {m.right}</span>{m.note && <span className="text-muted">, {m.note[e.answer!.lang]}</span>}</p>)}
                {e.answer.challenge && <Link href={e.answer.challenge.href} className={`${primaryAction} w-fit`} data-testid="ask-challenge">{e.answer.challenge.title}</Link>}
                {!e.refused && <p className="text-base text-muted">{t("Written answer", "লেখা উত্তর")[lang]}{e.answer.source ? ` · ${e.answer.source.title}, ${clock(e.answer.source.start)}` : ""}</p>}
              </div>
            )}
            {e.pending && kit.prediction && <Guess quest={kit.prediction(e.pending)} guess="" over={false} pick={(id) => say(e, id)} lang={lang}>{null}</Guess>}
            {e.experiment && e.id === newest && experiment && (() => {
              const shown = <>{kit.result(experiment, lang)}<Back quests={kit.quests(experiment)} lang={lang} names={kit.names(experiment, lang)} /></>;
              return <React.Fragment key={JSON.stringify(experiment)}>{e.guess && kit.prediction ? <Guess quest={kit.prediction(e.experiment)} guess={e.guess} over={kit.over?.(experiment) ?? true} pick={() => {}} lang={lang}>{shown}</Guess> : shown}</React.Fragment>;
            })()}
            {e.experiment && (e.id !== newest || !experiment) && <p className="text-base text-muted">{kit.line(e.experiment, lang)}</p>}
          </article>
  );
  return (
    <div className="flex min-h-0 flex-col lg:border-l lg:border-line" data-testid="ask-phi" lang={lang}>
      {kit.numbers && <Numbers list={kit.numbers(experiment)} edit={chat.edit ?? null} open={(id) => change((c) => ({ ...c, edit: id }))} run={put} lang={lang} />}
      <div ref={list} className="relative min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4 pt-3 sm:px-6">
        <div className={`flex items-center gap-3 ${last ? "max-lg:sr-only" : ""}`}>
          <PhiAvatar speaking={speaking} className="h-10 w-10 shrink-0" mood={busy ? "thinking" : "idle"} pose={quill.hidden ? undefined : !busy && text.trim() ? "curious" : !busy && speaking ? "explaining" : FACE[poseOf(busy ? null : ((last?.answer ?? { kind: "explain" }) as { kind: "explain" }))]} place="mark" size={44} />
          <h2 className="text-2xl leading-tight">{kit.title[lang]} <span className="font-mono text-lg text-muted">{kit.mark}</span></h2>
        </div>
        {earlier.length > 0 && <details data-testid="ask-earlier"><summary className="flex min-h-[44px] cursor-pointer items-center text-muted hover:text-link">{t(`Your earlier questions: ${earlier.length}`, `তোমার আগের প্রশ্ন: ${earlier.length}টি`)[lang]}</summary><div className="space-y-6 pt-2">{earlier.map(entry)}</div></details>}
        {last && entry(last)}
        {experiment && <Changes list={kit.changes(experiment)} lang={lang} undo={undo} whole={kit.undo[lang]} reset={() => change((c) => ({ ...c, experiment: null, past: [], stage: { kind: "film" } }))} />}
        {inside && row}
        {lang === "bn" && entries.length > 0 && <p className="text-base text-muted">এই বাংলা এখনো কোনো শিক্ষক যাচাই করেননি।</p>}
      </div>
      <div className="space-y-2 border-t border-line px-4 pb-3 pt-2 sm:px-6">
        {!inside && row}
        <DeviceVoice lines={done} tongue={spoken} />
        <form className={`flex gap-2 ${chat.edit ? "max-lg:hidden" : ""}`} onSubmit={(e) => (e.preventDefault(), void ask(text))}>
          <input ref={field} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder={t("Your question", "তোমার প্রশ্ন")[lang]} aria-label={kit.title[lang]} className="min-h-[48px] min-w-0 flex-1 rounded border border-line bg-[#17170f] px-3 text-lg text-ink placeholder:text-muted focus:border-link" data-testid="ask-text" />
          <VoiceButton small lines={done} tongue={spoken} />
          <button type="submit" disabled={busy || !text.trim()} className={`${primaryAction} disabled:opacity-60`} data-testid="ask-send">{t("Ask", "জিজ্ঞেস করো")[lang]}</button>
        </form>
      </div>
    </div>
  );
}
