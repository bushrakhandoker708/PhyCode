import React, { useMemo, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import type { Chat, Stage } from "@/investigate/chat";
import { changesOfSky, checkSky, compareSky, endsSky, flightOf, type Flight, type Launch, type SkyAction, type SkyExperiment } from "@/investigate/proposeSky";
import { climbOf, TILT } from "@/mission/hunt";
import { askSky, type SkyTalk } from "@/phi/sky";
import { t, type T } from "@/phi/words";
import AskPanel, { type Kit } from "./AskPanel";
import { n, Shows, useSteps, type Tongue } from "./AskPictures";
import { QUIET } from "./frame";
import { Sky, useSkies, type SkySide } from "./TwinSky";

export type SkyChat = Chat<SkyExperiment>;

const PICTURE: Partial<Record<Launch["world"], string>> = { earth: "/labs/earth.webp", mars: "/labs/mars.webp" };
const COLOUR: Record<Launch["world"], string> = { earth: "#5E8FA8", mars: "#c98a5c", moon: "#B8B2A2", jupiter: "#C9A27A" };
const RADIUS: Record<Launch["world"], number> = { earth: 6371, mars: 3389.5, moon: 1737.4, jupiter: 69911 };
const sideOf = ({ launch, climb }: Flight): SkySide => ({ planet: { radius: RADIUS[launch.world], colour: COLOUR[launch.world] }, picture: PICTURE[launch.world], climb });
const MINE = t("Your launch", "তোমার উৎক্ষেপণ");
const FIRST: T[] = [t("Why did it fall back?", "এটা ফিরে এলো কেন?"), t("What if gravity were half as strong?", "মহাকর্ষ অর্ধেক হলে কী হবে?"), t("What if I launched from Mars?", "মঙ্গল থেকে ছাড়লে কী হবে?"), t("Explain it more simply.", "আরও সহজ করে বলো।")];
const NEXT: T[] = [t("Why did that happen?", "এটা কেন হলো?"), t("Show me mathematically.", "গণিত দিয়ে দেখাও।"), t("What if I launched almost straight up?", "প্রায় সোজা উপরে ছাড়লে কী হবে?"), t("Give me a coding challenge based on this.", "এটা নিয়ে একটা কোডিং চ্যালেঞ্জ দাও।")];

const Skies: React.FC<{ mine: Flight; other: Flight | null; names: [string, string]; lang: Tongue; calm: boolean }> = ({ mine, other, names, lang, calm }) => {
  const [round, setRound] = useState(0);
  const [a, b] = [sideOf(mine), sideOf(other ?? mine)];
  const { time, scale } = useSkies(a, b, JSON.stringify([mine.launch, other?.launch, round]), calm);
  const words = { back: (x: string) => t(`Back after ${x}`, `${x.replace(/minutes?/, "মিনিট").replace(/hours?/, "ঘণ্টা").replace(/days?/, "দিন").replace(/years?/, "বছর").replace(/seconds?/, "সেকেন্ড").replace(/months?/, "মাস")} পরে ফিরে এলো`)[lang], up: t("km up", "km উপরে")[lang] };
  return (
    <>
      <div className="flex min-h-0 flex-1 gap-1" data-testid="ask-skies">
        <Sky side={a} name={names[0]} time={time} scale={scale} id="ask-mine" {...words} />
        {other && <Sky side={b} name={names[1]} time={time} scale={scale} gold id="ask-other" {...words} />}
      </div>
      <button type="button" className={`${QUIET} mx-3 self-start`} onClick={() => setRound(round + 1)} data-testid="ask-again">{other ? t("Replay both", "দুটোই আবার দেখাও")[lang] : t("Replay", "আবার দেখাও")[lang]}</button>
    </>
  );
};

/**
 * The energy of the push as an equation, for both launches. Before the search is over it says nothing about the energy of the whole climb:
 * from that number the slowest speed that escapes can be calculated.
 */
const SkyMaths: React.FC<{ mine: Flight; other: Flight | null; names: [string, string]; over: boolean; lang: Tongue }> = ({ mine, other, names, over, lang }) => {
  const all = other ? [mine, other] : [mine];
  const top = Math.max(...all.flatMap((f) => (over ? [f.gives, f.costs] : [f.gives])));
  const step = useSteps(over ? 3 : 2, 900, 0);
  const bar = (name: T, value: number, colour: string, on: boolean, id: string) => (
    <div className={on ? "" : "invisible"} data-testid={id}>
      <p className="flex justify-between gap-3 text-base"><span>{name[lang]}</span><span className="font-mono">{n(value)} MJ/kg</span></p>
      <div className="h-5"><div className="h-full motion-safe:transition-[width] motion-safe:duration-700" style={{ width: on ? `${(value / top) * 100}%` : 0, background: colour }} /></div>
    </div>
  );
  return (
    <section className="mx-auto w-full max-w-3xl space-y-6 px-4 py-4 sm:px-8 lg:py-8" data-testid="ask-maths" data-over={over}>
      {all.map((f, i) => (
        <div key={i} className="space-y-2">
          <h3 className={`text-2xl ${i ? "text-link" : ""}`}>{names[i]}</h3>
          <p className={`font-mono text-xl sm:text-2xl ${step >= 1 ? "" : "invisible"}`}>v² ÷ 2 = {n(f.launch.v, 2)}² ÷ 2 = {n(f.gives)}</p>
          {bar(t("The push gives", "ধাক্কা দেয়"), f.gives, "#e2b943", step >= 2, "ask-gives")}
          {over && bar(t("The whole climb costs", "পুরো পথে উঠতে লাগে"), f.costs, "#9cc9e4", step >= 3, "ask-costs")}
        </div>
      ))}
      <p className={`text-lg leading-snug ${step >= (over ? 3 : 2) ? "" : "invisible"}`} role="status">{over ? t("It escapes when the push gives at least what the whole climb costs.", "ধাক্কা যদি পুরো পথে ওঠার শক্তির সমান বা বেশি দেয়, রকেট মুক্ত হয়।")[lang] : t("How much the whole climb costs is what your launches find out.", "পুরো পথে উঠতে কত লাগে, সেটাই তোমার উৎক্ষেপণ খুঁজে বের করছে।")[lang]}</p>
    </section>
  );
};

const Result: React.FC<{ experiment: SkyExperiment; lang: Tongue }> = ({ experiment, lang }) => {
  const r = compareSky(experiment);
  return (
    <div className="space-y-2" data-testid="ask-result" data-changed={experiment.changed.join(" ")}>
      <p className="text-lg leading-snug" role="status" data-testid="ask-ends"><strong className="text-link">{r.title[lang]}:</strong> {t(`the rocket ${endsSky(r.other).en}.`, `রকেট ${endsSky(r.other).bn}।`)[lang]} <span className="text-muted">{MINE[lang]}: {t(`it ${endsSky(r.mine).en}.`, `রকেট ${endsSky(r.mine).bn}।`)[lang]}</span></p>
      <p className="text-base text-muted">{t("Calculated from the law of gravity, as your launches are. It costs no launch.", "তোমার উৎক্ষেপণের মতোই মহাকর্ষের সূত্র দিয়ে হিসাব করা। এতে কোনো উৎক্ষেপণ খরচ হয় না।")[lang]}</p>
    </div>
  );
};

/** The learner asks about their latest launch. The search waits underneath and keeps every launch. */
const AskSky: React.FC<{ v: number | null; over: boolean; chat: SkyChat; change: (edit: (c: SkyChat) => SkyChat) => void; calm: boolean; room: number; close: () => void }> = ({ v, over, chat, change, calm, room, close }) => {
  const { lang, experiment } = chat;
  // An experiment belongs to the launch from which it was made.
  const current = experiment && v !== null && Math.abs(experiment.mine.v - v) < 1e-9 ? experiment : null;
  const kit = useMemo<Kit<SkyExperiment, SkyAction>>(() => ({
    title: t("Ask about your launch", "তোমার উৎক্ষেপণ নিয়ে জিজ্ঞেস করো"), mark: v === null ? "" : `${v.toFixed(2)} km/s`, first: v !== null && climbOf(v).bound ? FIRST : FIRST.slice(1), next: NEXT,
    undo: t("Undo my changes: back to my launch", "আমার বদল মুছে আমার উৎক্ষেপণে ফিরে যাও"),
    ask: (words, c) => askSky(words, { v, over, lang: c.lang, talk: c.talk as SkyTalk | null, experiment: current }),
    check: (propose) => checkSky(propose, { v, over, now: current }),
    apply: (action) => {
      if (action.do === "compare") return { experiment: { mine: action.mine, other: action.other, changed: action.changed }, stage: { kind: "cars" }, fresh: true };
      if (action.do === "show_maths") return { experiment: current, stage: { kind: "maths" } };
      return { experiment: action.do === "reset" ? null : current, stage: { kind: "film" }, then: action.do === "try_it" ? close : undefined };
    },
    changes: changesOfSky,
    names: (e, l) => [MINE[l], compareSky(e).title[l]],
    result: (e, l) => <Result experiment={e} lang={l} />,
    quests: (e) => compareSky(e).quests,
    line: (e, l) => { const r = compareSky(e); return `${r.title[l]}: ${endsSky(r.other)[l]}`; },
  }), [v, over, current, close]);
  const mine = useMemo(() => (v === null ? null : flightOf({ v, lean: TILT, world: "earth", pull: 1 })), [v]);
  const two = useMemo(() => (current ? compareSky(current) : null), [current]);
  const kind = chat.stage.kind === "cars" && !two ? "film" : chat.stage.kind;
  const names: [string, string] = [MINE[lang], two?.title[lang] ?? ""];
  const stages: [Stage, T][] = [[{ kind: "film" }, MINE], ...(two ? [[{ kind: "cars" }, t("Both launches", "দুটো উৎক্ষেপণ")] as [Stage, T]] : []), [{ kind: "maths" }, t("Equation", "সমীকরণ")]];
  return (
    <section className="absolute inset-0 z-20 flex flex-col bg-[#04060a]" style={{ paddingTop: `var(--ask-room, ${room}px)` }} aria-label={kit.title[lang]} data-testid="ask-sky" data-stage={kind}>
      <div className="flex items-center justify-between gap-3 px-3 py-1 sm:px-8 lg:justify-end"><button type="button" className={`${secondaryAction} max-lg:!px-3`} onClick={close} data-testid="ask-resume">{t("Back to my launches", "আমার উৎক্ষেপণে ফিরে যাও")[lang]}</button><Shows stages={stages.map(([s, name]) => [s, name[lang]])} at={{ ...chat.stage, kind } as Stage} show={(s) => change((c) => ({ ...c, stage: s }))} lang={lang} /></div>
      <div className="min-h-0 flex-1 overflow-hidden max-lg:flex max-lg:flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_30rem] lg:grid-rows-[minmax(0,1fr)]">
        <div className="flex min-h-0 min-w-0 flex-col max-lg:h-[44%] max-lg:shrink-0" lang={lang} data-ask-picture>
          {mine && (kind === "maths" ? <div className="min-h-0 flex-1 overflow-y-auto"><SkyMaths key={JSON.stringify(current)} mine={mine} other={two?.other ?? null} names={names} over={over} lang={lang} /></div> : <Skies mine={mine} other={kind === "cars" && two ? two.other : null} names={names} lang={lang} calm={calm} />)}
          <div className="flex gap-1 px-3 py-1 max-lg:hidden" role="group" aria-label={t("What to show", "কী দেখাব")[lang]}>{stages.map(([s, name]) => <button key={s.kind} type="button" className={`${QUIET} shrink-0 ${kind === s.kind ? "!text-link underline" : ""}`} aria-pressed={kind === s.kind} onClick={() => change((c) => ({ ...c, stage: s }))} data-testid={`ask-stage-${s.kind}`}>{name[lang]}</button>)}</div>
        </div>
        <div className="flex min-h-0 flex-col bg-[#0f110b] max-lg:flex-1 [&>*]:flex-1"><AskPanel kit={kit} chat={{ ...chat, experiment: current }} change={change} /></div>
      </div>
    </section>
  );
};
export default AskSky;
