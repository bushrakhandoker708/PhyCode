import React, { useMemo } from "react";
import type { Timed } from "@/films/types";
import { emitPhi, eventOfFilm } from "@/phi/events";
import { clock, FILM_NAME, tight, type Chat } from "@/investigate/chat";
import { changesOf, check, compare, ends, numbersOf, predictionOf, staysOf, withOriginal, type Action, type Experiment, type Quantity } from "@/investigate/propose";
import { askFilm, type FilmTalk } from "@/phi/film";
import { t, type T } from "@/phi/words";
import AskPanel, { type Kit } from "./AskPanel";
import { n, TwoWays, type Tongue } from "./AskPictures";
import { Speeds } from "./Numbers";

const FIRST: T[] = [t("What if I doubled the speed? Show me.", "বেগ দ্বিগুণ করলে কী হবে? দেখাও।"), t("Why did that happen?", "এটা কেন হলো?"), t("Show me mathematically.", "গণিত দিয়ে দেখাও।"), t("Explain it more simply.", "আরও সহজ করে বলো।")];
const NEXT: T[] = [t("Why did that happen?", "এটা কেন হলো?"), t("Show me mathematically.", "গণিত দিয়ে দেখাও।"), t("What if the road were twice as long?", "রাস্তা দ্বিগুণ লম্বা হলে কী হবে?"), t("Give me a coding challenge based on this.", "এটা নিয়ে একটা কোডিং চ্যালেঞ্জ দাও।")];

/** A tapped number in words. Phi only takes the topic from it: the change itself goes through check() with the exact value. */
const WORDS: Record<Quantity, (x: number) => string> = {
  speed: (x) => `What if the speed were ${x} m/s?`,
  deceleration: (x) => `What if the braking were ${x} m/s²?`,
  reaction: (x) => `What if the reaction time were ${x} s?`,
  distance: (x) => `What if the road were ${x} m?`,
  decision: (x) => `What if the decision came at ${x} s?`,
};

/** What the engine says about the two drives. */
const Result: React.FC<{ experiment: Experiment; time: number; lang: Tongue }> = ({ experiment, time, lang }) => {
  const r = compare(experiment);
  const names: [string, string] = [r.title[lang], FILM_NAME[lang]];
  const row = (name: T, a: number, b: number) => {
    const [x, y] = [Number(a.toFixed(1)), Number(b.toFixed(1))];
    return (x > 0 || y > 0) && <tr key={name.en} className="border-t border-line"><th scope="row" className="py-1 font-normal">{name[lang]}</th><td className="py-1 text-right font-mono">{x} m</td><td className="py-1 text-right font-mono">{y} m</td><td className={`py-1 text-right font-mono ${x === y ? "text-muted" : "text-link"}`}>{x === y ? t("same", "সমান")[lang] : y > 0 ? `× ${n(a / b, 2)}` : `+${n(a - b)} m`}</td></tr>;
  };
  return (
    <div className="space-y-4" data-testid="ask-result" data-changed={experiment.changed.join(" ")}>
      <p className="text-lg leading-snug" role="status" data-testid="ask-ends"><strong className="text-link">{names[0]}:</strong> {tight(t(`the car ${ends(r.other).en}.`, `গাড়ি ${ends(r.other).bn}।`)[lang])} <span className="text-muted">{names[1]}: {tight(t(`it ${ends(r.film).en}.`, `গাড়ি ${ends(r.film).bn}।`)[lang])}</span></p>
      <div className="lg:hidden"><TwoWays film={r.film} other={r.other} time={time} names={names} lang={lang} /><div className="pt-3"><Speeds film={r.film} other={r.other} time={time} names={names} lang={lang} /></div></div>
      <table className="w-full text-left text-lg" data-testid="ask-table">
        <thead><tr className="text-base text-muted"><th scope="col" className="font-normal">{t("Road for", "রাস্তা লাগে")[lang]}</th><th scope="col" className="text-right font-normal">{t("Yours", "তোমারটা")[lang]}</th><th scope="col" className="text-right font-normal">{t("Film", "ভিডিও")[lang]}</th><th scope="col" className="text-right font-normal"><span className="sr-only">{t("Compared", "তুলনা")[lang]}</span></th></tr></thead>
        <tbody>{[row(t("waiting", "অপেক্ষা"), r.other.wait, r.film.wait), row(t("reacting", "প্রতিক্রিয়া"), r.other.react, r.film.react), row(t("braking", "ব্রেক"), r.other.brake, r.film.brake), row(t("together", "মোট"), r.other.total, r.film.total)]}</tbody>
      </table>
      <p className="text-base text-muted">{r.film.setup.wait === 0 ? t("Both drivers decide at the start, so that the speeds can be compared. ", "দুই চালকই শুরুতে সিদ্ধান্ত নেয়, যাতে বেগ দুটোর তুলনা করা যায়। ")[lang] : ""}{t("Calculated by the same model as in the film.", "ভিডিওর একই মডেল দিয়ে হিসাব করা।")[lang]}</p>
    </div>
  );
};

/** The braking film waits, and the learner asks about this moment. */
const AskPhi: React.FC<{ film: string; scenes: Timed[]; length: number; chat: Chat; change: (edit: (c: Chat) => Chat) => void; time: number; onDrive: (e: Experiment) => void; onReplay: (from: number, to: number) => void; onTry: () => void }> = ({ film, scenes, length, chat, change, time, onDrive, onReplay, onTry }) => {
  const now = chat.stage.kind === "cars" ? time : 0;
  const kit = useMemo<Kit<Experiment, Action>>(() => ({
    title: t("Ask about this moment", "এই মুহূর্তটা নিয়ে জিজ্ঞেস করো"), mark: clock(chat.at), first: FIRST, next: NEXT,
    undo: t("Undo my changes: back to the drive of the film", "আমার বদল মুছে ভিডিওর গাড়িতে ফিরে যাও"),
    ask: (words, { at, lang, talk, experiment }) => {
      const answer = askFilm(words, { film, at, scenes, lang, talk: talk as FilmTalk | null, experiment });
      if (process.env.NEXT_PUBLIC_PHI_MEMORY === "1") emitPhi(eventOfFilm(answer));
      return answer;
    },
    check: (propose, { at, experiment }) => check(propose, { at, length, now: experiment }),
    apply: (action, { experiment }) => {
      if (action.do === "compare") {
        const next = { film: action.film, other: action.other, changed: action.changed };
        return { experiment: next, stage: { kind: "cars" }, fresh: true, then: () => onDrive(next) };
      }
      if (action.do === "divide_triangle") return { experiment, stage: { kind: "slices", parts: action.parts } };
      if (action.do === "show_maths") return { experiment, stage: { kind: "maths" } };
      return { experiment: action.do === "reset" ? null : experiment, stage: { kind: "film" }, then: action.do === "replay_scene" ? () => onReplay(action.from, action.to) : action.do === "try_it" ? onTry : undefined };
    },
    changes: changesOf,
    names: (e, lang) => [FILM_NAME[lang], compare(e).title[lang]],
    numbers: (e) => numbersOf(e, chat.at),
    set: (id, value) => ({ do: "compare", set: { [id]: { value } } }),
    hear: (id, value, { at, talk, experiment }) => askFilm(WORDS[id as Quantity](value), { film, at, scenes, lang: "en", talk: talk as FilmTalk | null, experiment, act: true }).talk,
    stays: (e, id) => staysOf(e, id as Quantity),
    prediction: predictionOf,
    over: (e) => now >= compare(e).other.run.length - 0.03,
    original: withOriginal,
    run: onDrive,
    result: (e, lang) => <Result experiment={e} time={now} lang={lang} />,
    quests: (e) => compare(e).quests,
    line: (e, lang) => { const r = compare(e); return `${r.title[lang]}: ${ends(r.other)[lang]}`; },
  }), [film, scenes, length, chat.at, now, onDrive, onReplay, onTry]);
  return <AskPanel kit={kit} chat={chat} change={change} />;
};
export default AskPhi;
