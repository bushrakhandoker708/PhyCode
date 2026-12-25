import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { check, compare, ends, type Action, type Experiment, type Quest } from "@/investigate/propose";
import { clock, FILM_NAME, type Chat, type Stage } from "@/investigate/chat";
import { askFilm } from "@/phi/film";
import type { Timed } from "@/films/types";
import { t, type T } from "@/phi/words";
import { n, TwoWays, type Tongue } from "./AskPictures";
import { OPTION, QUIET } from "./frame";

const FIRST: T[] = [t("What if I doubled the speed? Show me.", "বেগ দ্বিগুণ করলে কী হবে? দেখাও।"), t("Why did that happen?", "এটা কেন হলো?"), t("Show me mathematically.", "গণিত দিয়ে দেখাও।"), t("Explain it more simply.", "আরও সহজ করে বলো।")];
const NEXT: T[] = [t("Why did that happen?", "এটা কেন হলো?"), t("Show me mathematically.", "গণিত দিয়ে দেখাও।"), t("What if the road were twice as long?", "রাস্তা দ্বিগুণ লম্বা হলে কী হবে?"), t("Give me a coding challenge based on this.", "এটা নিয়ে একটা কোডিং চ্যালেঞ্জ দাও।")];

/** Phi asks back. The right choice was calculated from the two drives. */
const Back: React.FC<{ quests: Quest[]; lang: Tongue }> = ({ quests, lang }) => {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const q = quests[at];
  const choice = q?.choices.find((c) => c.id === picked);
  if (!q) return null;
  return (
    <div className="space-y-3 border-l-4 border-link pl-4" data-testid="ask-back">
      <p className="text-lg font-semibold leading-snug">{q.ask[lang]}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("Your answer", "তোমার উত্তর")[lang]}>{q.choices.map((c) => <button key={c.id} type="button" className={`${OPTION} !min-h-[44px] !py-1.5 text-left ${picked === c.id ? "!border-link text-link" : ""}`} aria-pressed={picked === c.id} onClick={() => setPicked(c.id)} data-testid={`ask-choice-${c.id}`}>{c.text[lang]}</button>)}</div>
      {choice && <p className="text-lg leading-snug" role="status" data-testid="ask-choice-says">{choice.says[lang]}</p>}
      {choice?.right && at + 1 < quests.length && <button type="button" className={QUIET} onClick={() => (setAt(at + 1), setPicked(null))} data-testid="ask-back-next">{t("One more question", "আরেকটা প্রশ্ন")[lang]}</button>}
    </div>
  );
};

/** What the engine says about the two drives. */
const Result: React.FC<{ experiment: Experiment; time: number; lang: Tongue; reset: () => void }> = ({ experiment, time, lang, reset }) => {
  const r = compare(experiment);
  const names: [string, string] = [r.title[lang], FILM_NAME[lang]];
  const row = (name: T, a: number, b: number) => {
    const [x, y] = [Number(a.toFixed(1)), Number(b.toFixed(1))];
    return (x > 0 || y > 0) && <tr key={name.en} className="border-t border-line"><th scope="row" className="py-1 font-normal">{name[lang]}</th><td className="py-1 text-right font-mono">{x} m</td><td className="py-1 text-right font-mono">{y} m</td><td className={`py-1 text-right font-mono ${x === y ? "text-muted" : "text-link"}`}>{x === y ? t("same", "সমান")[lang] : y > 0 ? `× ${n(a / b, 2)}` : `+${n(a - b)} m`}</td></tr>;
  };
  return (
    <div className="space-y-4" data-testid="ask-result" data-changed={experiment.changed.join(" ")}>
      <p className="text-lg leading-snug" role="status" data-testid="ask-ends"><strong className="text-link">{names[0]}:</strong> {t(`the car ${ends(r.other).en}.`, `গাড়ি ${ends(r.other).bn}।`)[lang]} <span className="text-muted">{names[1]}: {t(`it ${ends(r.film).en}.`, `গাড়ি ${ends(r.film).bn}।`)[lang]}</span></p>
      <div className="lg:hidden"><TwoWays film={r.film} other={r.other} time={time} names={names} lang={lang} /></div>
      <table className="w-full text-left text-lg" data-testid="ask-table">
        <thead><tr className="text-base text-muted"><th scope="col" className="font-normal">{t("Road for", "রাস্তা লাগে")[lang]}</th><th scope="col" className="text-right font-normal">{t("Yours", "তোমারটা")[lang]}</th><th scope="col" className="text-right font-normal">{t("Film", "ভিডিও")[lang]}</th><th scope="col" className="text-right font-normal"><span className="sr-only">{t("Compared", "তুলনা")[lang]}</span></th></tr></thead>
        <tbody>{[row(t("waiting", "অপেক্ষা"), r.other.wait, r.film.wait), row(t("reacting", "প্রতিক্রিয়া"), r.other.react, r.film.react), row(t("braking", "ব্রেক"), r.other.brake, r.film.brake), row(t("together", "মোট"), r.other.total, r.film.total)]}</tbody>
      </table>
      <p className="text-base text-muted">{r.film.setup.wait === 0 ? t("Both drivers decide at the start, so that the speeds can be compared. ", "দুই চালকই শুরুতে সিদ্ধান্ত নেয়, যাতে বেগ দুটোর তুলনা করা যায়। ")[lang] : ""}{t("Calculated by the same model as in the film.", "ভিডিওর একই মডেল দিয়ে হিসাব করা।")[lang]}</p>
      <Back quests={r.quests} lang={lang} />
      <button type="button" className={QUIET} onClick={reset} data-testid="ask-reset">{t("Undo my changes: back to the drive of the film", "আমার বদল মুছে ভিডিওর গাড়িতে ফিরে যাও")[lang]}</button>
    </div>
  );
};

/** The film waits, and the learner asks about this moment. Phi's words are written; what happens is checked and calculated. */
const AskPhi: React.FC<{ film: string; scenes: Timed[]; length: number; chat: Chat; change: (edit: (c: Chat) => Chat) => void; time: number; onDrive: (e: Experiment) => void; onReplay: (from: number, to: number) => void; onTry: () => void; }> = ({ film, scenes, length, chat, change, time, onDrive, onReplay, onTry }) => {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const live = useRef(true);
  const { entries, lang, experiment } = chat;
  useEffect(() => {
    live.current = true;
    if (window.matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true });
    return () => void (live.current = false);
  }, []);
  const last = entries[entries.length - 1];
  useEffect(() => {
    const entry = list.current?.querySelector<HTMLElement>("[data-last]");
    if (entry && list.current) list.current.scrollTop = entry.offsetTop - 8;
  }, [last?.id, last?.answer]);

  const ask = async (words: string) => {
    const asked = words.trim().slice(0, 300);
    if (!asked || busy) return;
    const id = Date.now();
    setText("");
    setBusy(true);
    change((c) => ({ ...c, entries: [...c.entries, { id, asked }].slice(-30) }));
    const answer = await Promise.resolve().then(() => askFilm(asked, { film, at: chat.at, scenes, lang, talk: chat.talk, experiment })).catch(() => null);
    if (!live.current) return;
    setBusy(false);
    const checked = answer?.propose ? check(answer.propose, { at: chat.at, length, now: experiment }) : null;
    const action: Action | null = checked?.ok ? checked.action : null;
    const tongue = answer?.lang ?? lang;
    const next: Experiment | null = action?.do === "compare" ? { film: action.film, other: action.other, changed: action.changed } : action?.do === "reset" ? null : experiment;
    const stage: Stage = !action ? chat.stage : action.do === "compare" ? { kind: "cars" } : action.do === "divide_triangle" ? { kind: "slices", parts: action.parts } : action.do === "show_maths" ? { kind: "maths" } : { kind: "film" };
    change((c) => ({
      ...c, lang: tongue, talk: answer ? answer.talk : c.talk, experiment: next, stage,
      entries: c.entries.map((e) => (e.id === id ? { ...e, answer: answer ?? undefined, failed: !answer, refused: checked && !checked.ok ? checked.why : undefined, experiment: action?.do === "compare" ? next! : undefined } : e)),
    }));
    if (action?.do === "compare") onDrive(next!);
    if (action?.do === "replay_scene") onReplay(action.from, action.to);
    if (action?.do === "try_it") onTry();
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
  const chips = last?.answer?.choose?.map((c) => ({ label: c.label[lang], text: c.text })) ?? (experiment ? NEXT : FIRST).filter((c) => !entries.some((e) => e.asked === c.en || e.asked === c.bn)).map((c) => ({ label: c[lang], text: c[lang] }));
  return (
    <div className="flex min-h-0 flex-col lg:border-l lg:border-line" data-testid="ask-phi" lang={lang}>
      <div ref={list} className="relative min-h-0 flex-1 space-y-6 overflow-y-auto px-4 pb-4 pt-3 sm:px-6">
        <div className="flex items-center gap-3">
          <PhiAvatar className="h-10 w-10 shrink-0" mood={busy ? "thinking" : "idle"} />
          <h2 className="text-2xl leading-tight">{t("Ask about this moment", "এই মুহূর্তটা নিয়ে জিজ্ঞেস করো")[lang]} <span className="font-mono text-lg text-muted">{clock(chat.at)}</span></h2>
        </div>
        {entries.map((e, i) => (
          <article key={e.id} data-last={i === entries.length - 1 ? "" : undefined} className="space-y-3" data-testid="ask-entry">
            <p className="ml-auto w-fit max-w-[85%] rounded border border-line px-3 py-2 text-lg">{e.asked}</p>
            {e.failed && <p className="text-lg" role="status">{t("That did not work. Ask me once more.", "কাজ হলো না। আরেকবার জিজ্ঞেস করো।")[lang]}</p>}
            {e.answer && (
              <div className="space-y-3" role="status" data-testid="ask-says">
                {!e.refused && e.answer.says.map((s, k) => <p key={k} className="text-lg leading-relaxed">{s[e.answer!.lang] || s.en}</p>)}
                {e.refused && <p className="text-lg leading-relaxed" data-testid="ask-refused">{e.refused[lang]}</p>}
                {e.answer.maths?.map((m, k) => <p key={k} className="text-lg"><span className="font-mono text-link">{m.left} = {m.right}</span>{m.note && <span className="text-muted">, {m.note[e.answer!.lang]}</span>}</p>)}
                {e.answer.challenge && <Link href={e.answer.challenge.href} className={`${primaryAction} w-fit`} data-testid="ask-challenge">{e.answer.challenge.title}</Link>}
                {!e.refused && <p className="text-base text-muted">{t("Written answer", "লেখা উত্তর")[lang]}{e.answer.source ? ` · ${e.answer.source.title}, ${clock(e.answer.source.start)}` : ""}</p>}
              </div>
            )}
            {e.experiment && e.id === newest && experiment && <Result key={JSON.stringify(experiment)} experiment={experiment} time={chat.stage.kind === "cars" ? time : 0} lang={lang} reset={() => change((c) => ({ ...c, experiment: null, stage: { kind: "film" } }))} />}
            {e.experiment && (e.id !== newest || !experiment) && <p className="text-base text-muted">{compare(e.experiment).title[lang]}: {ends(compare(e.experiment).other)[lang]}</p>}
          </article>
        ))}
        {lang === "bn" && entries.length > 0 && <p className="text-base text-muted">এই বাংলা এখনো কোনো শিক্ষক যাচাই করেননি।</p>}
      </div>
      <div className="space-y-2 border-t border-line px-4 pb-3 pt-3 sm:px-6">
        <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap" role="group" aria-label={t("Questions you can ask", "যা জিজ্ঞেস করতে পারো")[lang]}>{chips.map((c) => <button key={c.label} type="button" disabled={busy} className={`${OPTION} !min-h-[44px] shrink-0 !px-3 !py-1 !text-base`} onClick={() => void ask(c.text)} data-testid="ask-chip">{c.label}</button>)}</div>
        <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), void ask(text))}>
          <input ref={field} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder={t("Your question", "তোমার প্রশ্ন")[lang]} aria-label={t("Your question about this moment", "এই মুহূর্ত নিয়ে তোমার প্রশ্ন")[lang]} className="min-h-[48px] min-w-0 flex-1 rounded border border-line bg-[#17170f] px-3 text-lg text-paper placeholder:text-muted focus:border-link" data-testid="ask-text" />
          <button type="submit" disabled={busy || !text.trim()} className={`${primaryAction} disabled:opacity-60`} data-testid="ask-send">{t("Ask", "জিজ্ঞেস করো")[lang]}</button>
        </form>
      </div>
    </div>
  );
};
export default AskPhi;
