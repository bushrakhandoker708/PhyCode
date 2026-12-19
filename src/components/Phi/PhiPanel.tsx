import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Maths from "@/components/Learn/Maths";
import QuestionCard from "@/components/Learn/QuestionCard";
import { claimById } from "@/learn/claims";
import { conceptById } from "@/learn/concepts";
import { equationById } from "@/learn/equations";
import { show } from "@/learn/expr";
import { questionById } from "@/learn/questions";
import { useLearn } from "@/learn/store";
import { actionById } from "@/phi/actions";
import type { Context, Mood, Option, Source } from "@/phi/brain";
import { t, type Lang, type T } from "@/phi/words";
import PhiAvatar from "./PhiAvatar";
import { usePhiContext, usePhiState, type Entry } from "./PhiProvider";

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

const SOURCES: Record<Source, T> = {
  guide: t("Written guidance, not live AI", "আগে থেকে লেখা সহায়তা, AI নয়"),
  engine: t("Local scientific engine", "নিজস্ব গণনা ইঞ্জিন"),
  reference: t("Verified reference calculation", "যাচাই করা হিসাব"),
  ai: t("AI-generated explanation. It can be wrong.", "AI এর লেখা ব্যাখ্যা। ভুল থাকতে পারে।"),
  offline: t("Offline guidance", "অফলাইন সহায়তা"),
};
const MARKS = { yes: ["✓", t("Clear", "পরিষ্কার"), "text-success"], part: ["◐", t("Partial", "আংশিক"), "text-amber"], no: ["○", t("Missing", "বাদ গেছে"), "text-muted"], unclear: ["?", t("Unclear", "অস্পষ্ট"), "text-danger"] } as const;
const LANGUAGES: { id: Lang; name: string }[] = [{ id: "en", name: "English" }, { id: "bn", name: "বাংলা" }, { id: "both", name: "বাংলা + English" }];

const CHIP = "min-h-[40px] rounded border border-[#8D824F] bg-surface px-3 py-1.5 text-left font-medium hover:border-link hover:text-link";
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
    case "selection": return seen.selection ? `Marked: “${seen.selection.length > 40 ? `${seen.selection.slice(0, 40)}…` : seen.selection}”` : null;
    default: return null;
  }
};

const Quiz: React.FC<{ entry: number; id: string }> = ({ entry, id }) => {
  const { answerQuiz } = usePhiState();
  const learn = useLearn();
  const question = questionById(id);
  const [answered, setAnswered] = useState(false);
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
        }}
        next={{ text: "Done", go: () => answerQuiz(entry) }}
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

const Answer: React.FC<{ entry: Extract<Entry, { from: "phi" }>; last: boolean }> = ({ entry: { id, reply, ai }, last }) => {
  const { settings: { language }, usage, askAi, thinking, online, context } = usePhiState();
  const canAsk = last && reply.stuck && usage?.ready && usage.left > 0 && online && !(context.question?.exam && !context.question.answered);
  return (
    <div className="border-l-2 border-action pl-4" data-testid="phi-answer">
      <div className="space-y-2">
        {reply.say.map((text, i) => (
          <p key={i}>
            <Say text={text} language={language} />
          </p>
        ))}
        {ai && <p className="whitespace-pre-wrap">{ai.text}</p>}
      </div>
      {ai?.conflict && (
        <p className="mt-2 border border-danger/60 p-3 text-danger" role="alert">
          This answer contains a formula that disagrees with the physics engine. Trust the engine and test it.
        </p>
      )}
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
          <span className="text-2xl">
            <Maths left={left} right={right} />
          </span>
          {note && (
            <figcaption className="text-sm text-muted">
              <Say text={note} language={language === "both" ? "bn" : language} />
            </figcaption>
          )}
        </figure>
      ))}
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
          {reply.marks.map(({ id: mark, name, mark: how, quote }) => (
            <li key={mark} className="flex gap-2">
              <span className={MARKS[how][2]} aria-hidden="true">{MARKS[how][0]}</span>
              <span>
                {word(name, language)}: <span className={MARKS[how][2]}>{word(MARKS[how][1], language)}</span>
                {quote && <span className="block text-sm text-muted">“{quote}”</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {reply.quiz && <Quiz key={reply.quiz} entry={id} id={reply.quiz} />}
      {last && reply.act && <Buttons options={[{ label: t("Show me", "দেখাও"), act: reply.act }]} language={language} />}
      {last && <Buttons options={reply.options} language={language} />}
      {canAsk && (
        <button type="button" onClick={askAi} disabled={thinking} className={`${CHIP} mt-2 !border-accent`}>
          {thinking ? "Asking…" : `Ask the AI model (${usage.left} left today)`}
        </button>
      )}
      <p className="mt-2 text-xs text-muted" data-testid="phi-source">{word(SOURCES[!online && reply.source === "guide" ? "offline" : reply.source], language)}</p>
    </div>
  );
};

const START: { label: T; text: T }[] = [
  { label: t("What can you do?", "তুমি কী পারো?"), text: t("hello", "হ্যালো") },
  { label: t("I have 15 minutes", "আমার হাতে ১৫ মিনিট আছে"), text: t("I have 15 minutes. What should I study?", "আমার হাতে ১৫ মিনিট আছে") },
  { label: t("Let me teach you", "আমি তোমাকে শেখাব"), text: t("Let me teach you", "আমি তোমাকে শেখাব") },
];

const Panel: React.FC<{ mood: Mood }> = ({ mood }) => {
  const phi = usePhiState();
  const { close, settings, change, talk, forget, seen, removed, toggle, ask, leaving, stay, go, usage, online, thinking, context } = phi;
  const { language } = settings;
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const size = talk.length;

  const top = useRef<HTMLElement>(null);
  // On a touch screen the keyboard would jump up, so there only the panel is focused.
  useEffect(() => (window.matchMedia("(pointer: fine)").matches ? field.current : top.current)?.focus({ preventScroll: true }), []);
  useEffect(() => {
    // The newest answer starts at the top of the panel, so its first line is read first.
    const answers = log.current?.querySelectorAll("[data-testid=phi-answer]");
    const newest = answers?.[answers.length - 1] as HTMLElement | undefined;
    if (log.current && newest) log.current.scrollTop = newest.offsetTop - 72;
  }, [size]);

  const send = () => {
    const question = text.trim();
    if (!question) return;
    setText("");
    if (language === "en" && /[\u0980-\u09FF]/.test(question)) change({ language: "both" });
    ask({ text: question });
  };
  const uses = Object.keys(seen).flatMap((part) => {
    const what = describe(part, seen);
    return what ? [{ part: part as Parameters<typeof toggle>[0], what }] : [];
  });

  return (
    <aside ref={top} tabIndex={-1} data-phi="panel" aria-label="Phi, learning companion" className="phi-panel flex flex-col border-line text-ink outline-none" onKeyDown={(event) => event.key === "Escape" && close()}>
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <PhiAvatar mood={mood} className="h-12 w-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl leading-none">Phi</h2>
        </div>
        <label className="text-xs text-muted">
          <span className="sr-only">Language</span>
          <select value={language} onChange={(event) => change({ language: event.target.value as Lang })} className="min-h-[44px] rounded border border-[#8D824F] bg-surface px-2 text-sm text-ink">
            {LANGUAGES.map(({ id, name }) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={close} className="flex h-11 w-11 items-center justify-center rounded border border-transparent text-2xl hover:border-link" aria-label="Close Phi">
          <span aria-hidden="true">×</span>
        </button>
      </header>

      {uses.length > 0 && (
        <details className="border-b border-line px-4 text-sm" data-testid="phi-context">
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

      <div ref={log} role="log" aria-live="polite" aria-label="Conversation" tabIndex={0} className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
        {talk.length === 0 && (
          <div>
            <p className="text-lg">
              <Say text={t("Ask about this page, your code or an equation. Or teach me something.", "এই পাতা, তোমার কোড বা একটা সূত্র নিয়ে জিজ্ঞেস করো। অথবা আমাকে কিছু শেখাও।")} language={language} />
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {context.selection && <button type="button" className={CHIP} onClick={() => ask({ intent: "selection" }, `“${context.selection}”`)}>{word(t("Explain the text I marked", "চিহ্নিত লেখাটা বোঝাও"), language)}</button>}
              {START.map(({ label, text: question }) => (
                <button key={label.en} type="button" className={CHIP} onClick={() => ask({ text: word(question, language) }, word(label, language))}>
                  {word(label, language)}
                </button>
              ))}
            </div>
          </div>
        )}
        {talk.map((entry, i) =>
          entry.from === "student" ? (
            <p key={entry.id} className="ml-8 whitespace-pre-wrap break-words bg-elevated px-4 py-2">
              <span className="sr-only">You: </span>
              {entry.text}
            </p>
          ) : (
            <Answer key={entry.id} entry={entry} last={i === talk.length - 1} />
          )
        )}
        {thinking && <p role="status">Waiting for the AI model…</p>}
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
        className="border-t border-line px-4 pb-3 pt-3"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <div className="flex items-end gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Your question or explanation</span>
            <textarea
              ref={field}
              rows={2}
              maxLength={1000}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                event.preventDefault();
                send();
              }}
              placeholder={word(t("Ask, or explain it to me", "জিজ্ঞেস করো, অথবা আমাকে বোঝাও"), language)}
              className="block w-full resize-none rounded border border-[#8D824F] bg-paper px-3 py-2 placeholder:text-muted"
            />
          </label>
          <button type="submit" className="min-h-[46px] rounded bg-action px-4 font-semibold text-onAction hover:bg-actionHover">{word(t("Send", "পাঠাও"), language)}</button>
        </div>
        <p className="mt-2 text-xs text-muted" data-testid="phi-usage">
          {!online ? "You are offline. Phi's own help still works."
          : usage?.ready ? `AI explanations: ${usage.left} left today. Everything else has no limit.`
          : usage ? "No AI model is connected. Phi answers from written lessons and the physics engine."
          : "Phi answers from written lessons and the physics engine."}
        </p>
        <div className="-mx-2 flex flex-wrap">
          <Link href="/phi" className={`${QUIET} inline-flex items-center`}>Settings and memory</Link>
          {talk.length > 0 && <button type="button" className={QUIET} onClick={forget}>Clear this talk</button>}
          <button type="button" className={QUIET} onClick={() => change({ size: "small" })}>Make Phi small</button>
        </div>
      </form>
    </aside>
  );
};

/** The button on every page, the one sentence beside it, and the panel. */
const PhiDock: React.FC = () => {
  const { ready, isOpen, open, close, settings, change, talk, hello, quietly, ask, thinking, online, context } = usePhiState();
  const router = useRouter();
  const button = useRef<HTMLButtonElement>(null);
  const was = useRef(false);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-phi-open", isOpen);
    if (was.current && !isOpen) button.current?.focus({ preventScroll: true });
    was.current = isOpen;
  }, [isOpen]);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey || event.code !== "KeyP") return;
      event.preventDefault();
      if (isOpen) close();
      else open();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });

  if (!ready) return null;
  const last = talk[talk.length - 1];
  const mood: Mood = thinking ? "thinking" : !online ? "offline" : isOpen ? (last?.from === "phi" ? last.reply.mood : "idle") : hello ? "investigating" : "idle";
  if (isOpen) return <Panel mood={mood} />;
  if (settings.size === "hidden") return null;

  // The editor keeps its own buttons in the right corner.
  const side = router.pathname.startsWith("/problems/") ? "left-3 items-start" : "right-3 items-end sm:right-5";
  if (settings.size === "small")
    return (
      <button ref={button} type="button" onClick={() => (change({ size: "full" }), open())} aria-label="Open Phi, learning companion" aria-keyshortcuts="Alt+Shift+P" className={`fixed bottom-24 z-40 h-11 w-7 border border-line bg-surface font-heading text-xl text-link ${side.startsWith("left") ? "left-0" : "right-0"}`}>
        Φ
      </button>
    );
  const { language } = settings;
  return (
    <div className={`fixed bottom-3 z-40 flex flex-col gap-2 sm:bottom-5 ${side}`} data-phi="dock">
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
      <button ref={button} type="button" onClick={open} aria-label="Open Phi, learning companion" aria-keyshortcuts="Alt+Shift+P" title="Phi (Alt+Shift+P)" className="rounded-full shadow-[0_10px_26px_-10px_rgb(0_0_0/0.9)]">
        <PhiAvatar mood={mood} />
      </button>
    </div>
  );
};

export default PhiDock;
