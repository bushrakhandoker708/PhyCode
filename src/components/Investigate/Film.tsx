import dynamic from "next/dynamic";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import * as F from "@/investigate/film";
import Fold from "./Fold";
import { compare, filmSetup, sideOf, type Experiment } from "@/investigate/propose";
import { t } from "@/phi/words";
import { clock, FILM_NAME, type Chat, type Stage } from "@/investigate/chat";
import { Maths, Slices, TwoWays } from "./AskPictures";
import Answers from "./Answers";
import { OPTION, QUIET } from "./frame";

/** Phi and what it knows about the film load only when somebody asks. */
const AskPhi = dynamic(() => import("./AskPhi"), { ssr: false, loading: () => <p className="p-6 text-lg text-muted" role="status">Phi is coming…</p> });
const SAY = "text-lg leading-relaxed";
interface Props {
  files: F.FilmFiles;
  state: F.FilmState;
  change: (edit: (s: F.FilmState) => F.FilmState) => void;
  /** The learner wants to drive. The film waits at the same place. */
  onTest: () => void;
  onChallenge: (more: string) => void;
  close: () => void;
  ask: {
    chat: Chat;
    change: (edit: (c: Chat) => Chat) => void;
    /** Seconds of the drive on the screen. */
    time: number;
    drive: (e: Experiment) => void;
    /** Play, pause and rewind for the two cars. */
    bar: React.ReactNode;
    /** Where the cars may be drawn: the free edges around the cell, in pixels. */
    place: (cell: Cell) => void;
  };
}
export interface Cell {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const Choice: React.FC<{ on: boolean; pick: () => void; id: string; children: React.ReactNode }> = ({ on, pick, id, children }) => (
  <button type="button" className={`${OPTION} ${on ? "!border-link text-link" : ""}`} aria-pressed={on} onClick={pick} data-testid={id}>{children}</button>
);

/** One stop of the film. Nobody has to answer: the way on is always open. */
const Stop: React.FC<Omit<Props, "files" | "close" | "ask"> & { id: F.StopId; go: () => void; on: string; onAsk: (question: string) => void }> = ({ id, state, change, onTest, onChallenge, go, on, onAsk }) => {
  const last = state.tests[state.tests.length - 1];
  const area = F.AREAS.find((a) => a.v === state.area);
  const answered = id === "guess" ? state.guess === "works" || Boolean(state.why) || Boolean(last) : id === "graph" ? Boolean(area) : false;
  const further = id !== "challenge" && <button type="button" className={answered ? primaryAction : QUIET} onClick={go} data-testid="film-on">{answered ? on : "Go on without answering"}</button>;
  if (id === "guess")
    return (
      <div className="space-y-4" data-testid="film-guess">
        <h2 className="text-3xl leading-tight" tabIndex={-1}>Makes sense, right?</h2>
        <p className={SAY}>60 m of road, 25 m for the brakes, 35 m left. 35 ÷ 20 = 1.75 s.</p>
        <Answers list={F.GUESSES.map((g) => ({ ...g }))} picked={state.guess} pick={(g) => (change((s) => ({ ...s, guess: g as F.FilmState["guess"] })), g === "test" && onTest())} label="Your answer" testId={(g) => `film-guess-${g}`} saysId="film-guess-says" />
        <div role="status" className="space-y-3">
          {state.guess === "missing" && (
            <>
              <p className={SAY}>What do you think is missing?</p>
              <Answers list={F.WHYS.map((w) => ({ ...w }))} picked={state.why} pick={(w) => change((s) => ({ ...s, why: w as F.FilmState["why"] }))} label="What is missing" testId={(w) => `film-why-${w}`} saysId="film-why-says" />
            </>
          )}
          {last && <p className={SAY} data-testid="film-test-says"><strong className="text-link">Your test.</strong> {F.testSays(last).facts} {F.testSays(last).why}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">{further}{state.guess && <button type="button" className={QUIET} onClick={onTest} data-testid="film-test-more">{last ? "Test another drive" : "Test it with the car"}</button>}</div>
      </div>
    );
  if (id === "graph")
    return (
      <div className="space-y-4" data-testid="film-graph">
        <h2 className="text-3xl leading-tight" tabIndex={-1}>Which rectangle is as large as this triangle?</h2>
        <p className={SAY}>The car is slowing for 2.5 s. The area under its speed is the road that it needs. Which steady speed gives the same road?</p>
        <Answers row list={F.AREAS.map((a) => ({ id: String(a.v), text: `${a.v} m/s`, right: a.right, says: `${a.says} ${a.right ? "That makes 25 m. Fold it and check." : "Fold the triangle and look at its new height."}` }))} picked={state.area === undefined ? null : String(state.area)} pick={(v) => change((s) => ({ ...s, area: Number(v) }))} label="Your answer" testId={(v) => `film-area-${v}`} saysId="film-area-says" />
        {area && (
          <>
            <Fold v={20} takes={2.5} ticks={[0, 1, 2]} area="25 m" say="Same area. 2.5 s at an average of 10 m/s:" label="Fold the triangle"><span className="sr-only">Speed over time while the car brakes</span></Fold>
          </>
        )}
        {further}
      </div>
    );
  if (id === "change")
    return (
      <div className="space-y-4" data-testid="film-change">
        <h2 className="text-3xl leading-tight" tabIndex={-1}>Change one number. What happens to the road?</h2>
        <p className={SAY}>Your car drives beside the car of the film.</p>
        <div className="flex flex-col items-start gap-2">{F.CHANGES.map((c) => <Choice key={c} on={false} id={`film-change-${F.CHANGES.indexOf(c)}`} pick={() => onAsk(c)}>{c}</Choice>)}</div>
        <button type="button" className={QUIET} onClick={go} data-testid="film-on">Go on without trying</button>
      </div>
    );
  const results = F.resultsOf(state);
  return (
    <div className="space-y-4" data-testid="film-challenge">
      <h2 className="text-3xl leading-tight" tabIndex={-1}>More time to decide, or less?</h2>
      <p className={SAY}>40 m more road, and a car that is one and a half times as fast. Same brakes, same driver. Choose, and the car drives it.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Your prediction">{[["more", "More"], ["less", "Less"], ["same", "Exactly the same"]].map(([k, name]) => <Choice key={k} on={false} id={`film-more-${k}`} pick={() => onChallenge(k)}>{name}</Choice>)}</div>
      {results.length > 0 && <section aria-label="Your results"><h3 className="text-xl text-link">Your results so far</h3><ul className={`${SAY} list-disc pl-5`} data-testid="film-results">{results.map((r) => <li key={r}>{r}</li>)}</ul></section>}
      <button type="button" className={QUIET} onClick={go}>Go on without answering</button>
    </div>
  );
};

/** On a phone one small list replaces the row of tabs. */
export const Shows: React.FC<{ stages: [Stage, string][]; at: Stage; show: (s: Stage) => void; lang: "en" | "bn" }> = ({ stages, at, show, lang }) => (
  <label className="lg:hidden"><span className="sr-only">{t("What to show", "কী দেখাব")[lang]}</span>
    <select value={at.kind} onChange={(e) => show(stages.find(([s]) => s.kind === e.target.value)![0])} className="min-h-[44px] rounded border border-line bg-[#17170f] px-2 text-lg text-ink" data-testid="ask-show">{stages.map(([s, name]) => <option key={s.kind} value={s.kind}>{name}</option>)}</select>
  </label>
);

/** The film fills the page. At a stop it moves aside, and the question stands next to it, never on it. */
const Film: React.FC<Props> = ({ files, state, change, onTest, onChallenge, close, ask }) => {
  const { chat, change: talk, drive, place } = ask;
  const { lang, experiment } = chat;
  const [phone] = useState(() => Boolean(files.phone) && window.matchMedia("(max-width: 640px) and (orientation: portrait)").matches);
  const { src, marks } = phone ? files.phone! : files.wide;
  const [reading, setReading] = useState(false);
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const before = useRef(state.at);
  const now = useRef(state);
  now.current = state;
  const opened = useRef(false);
  const stop = state.stop;
  const read = reading || failed;
  const asking = chat.open && !read;
  const stage: Stage = asking ? chat.stage : { kind: "film" };
  const cell = useRef<HTMLDivElement>(null);
  /** A scene that Phi plays again ends here, and then the film returns to the moment of the question. */
  const replay = useRef<{ to: number; back: number } | null>(null);
  const cars = stage.kind === "cars";
  useEffect(() => {
    const box = cell.current;
    const scene = document.querySelector("[data-testid=seek-flight]");
    if (!cars || !box || !scene) return;
    const tell = () => {
      if (box.clientHeight < 40) return; // Hidden while the keyboard is open.
      const [c, s] = [box.getBoundingClientRect(), scene.getBoundingClientRect()];
      place({ left: c.left - s.left, right: s.right - c.right, top: c.top - s.top, bottom: s.bottom - c.bottom });
    };
    tell();
    const watch = new ResizeObserver(tell);
    watch.observe(box);
    return () => watch.disconnect();
  }, [cars, place]);
  // The film starts where it was left. While a question is open, it waits.
  const ready = () => {
    const v = video.current;
    if (!v || opened.current) return;
    opened.current = true;
    v.currentTime = before.current;
    if (!now.current.stop) void v.play().catch(() => {});
  };
  useEffect(() => {
    if (read) return;
    if (video.current && video.current.readyState >= 1) ready();
    let frame = requestAnimationFrame(function look() {
      frame = requestAnimationFrame(look);
      const v = video.current;
      if (!v || !opened.current || v.seeking) return;
      const [was, t] = [before.current, v.currentTime];
      before.current = t;
      const again = replay.current;
      if (again) {
        if (t < again.to && !v.ended) return;
        replay.current = null;
        v.pause();
        v.currentTime = before.current = again.back;
        return;
      }
      const id = v.paused || now.current.watch ? null : F.reached(was, t, marks, now.current.done);
      if (!id) return;
      v.pause();
      v.currentTime = before.current = marks[id]!;
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      change((s) => ({ ...s, at: marks[id]!, stop: id }));
      talk((c) => (c.open ? { ...c, open: false } : c));
    });
    return () => {
      cancelAnimationFrame(frame);
      opened.current = false;
    };
  }, [read, marks, change, talk]);
  useEffect(() => {
    if (stop && !read) box.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    box.current?.scrollTo(0, 0);
  }, [stop, read]);
  const leave = useCallback((then: () => void) => () => {
    if (video.current) change((s) => ({ ...s, at: s.stop ? marks[s.stop]! : before.current }));
    then();
  }, [change, marks]);
  const past = (id: F.StopId) => change((s) => ({ ...s, stop: null, done: s.done.includes(id) ? s.done : [...s.done, id] }));
  const go = (id: F.StopId) => () => {
    past(id);
    before.current = marks[id]!;
    void video.current?.play().catch(() => {});
  };
  const openAsk = (wish: string | null = null) => {
    const at = stop ? marks[stop]! : video.current?.currentTime ?? before.current;
    replay.current = null;
    video.current?.pause();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    change((s) => ({ ...s, at }));
    talk((c) => ({ ...c, open: true, at, wish, stage: { kind: "film" } }));
  };
  const resume = () => {
    const v = video.current;
    replay.current = null;
    talk((c) => ({ ...c, open: false, stage: { kind: "film" } }));
    if (!v) return;
    v.currentTime = before.current = chat.at;
    if (!stop) void v.play().catch(() => {});
  };
  const again = (from: number, to: number) => {
    const v = video.current;
    if (!v) return;
    replay.current = { to, back: chat.at };
    v.currentTime = before.current = from;
    void v.play().catch(() => {});
  };
  /** The learner moved the film while the talk is open: the next question is about the new moment. */
  const moved = () => {
    const v = video.current;
    if (!v || !asking || replay.current || stage.kind !== "film" || Math.abs(v.currentTime - chat.at) < 0.3) return;
    talk((c) => ({ ...c, at: v.currentTime }));
    change((s) => ({ ...s, at: v.currentTime }));
  };
  const plain = sideOf(filmSetup(chat.at, []));
  const [filmSide, otherSide] = experiment ? [sideOf(experiment.film), sideOf(experiment.other)] : [plain, plain];
  const show = (s: Stage) => {
    if (s.kind !== "film") replay.current = null, video.current?.pause();
    talk((c) => ({ ...c, stage: s }));
    if (s.kind === "cars" && experiment) drive(experiment);
  };
  const stages: [Stage, string][] = [
    [{ kind: "film" }, t("Film", "ভিডিও")[lang]],
    ...(experiment ? [[{ kind: "cars" }, t("Two cars", "দুই গাড়ি")[lang]] as [Stage, string]] : []),
    [{ kind: "slices", parts: 5 }, t("Triangle", "ত্রিভুজ")[lang]],
    [{ kind: "maths" }, t("Equation", "সমীকরণ")[lang]],
  ];
  const back = (stop ? t("Back to the question of the film", "ভিডিওর প্রশ্নে ফিরে যাও") : t(`Go on with the film at ${clock(chat.at)}`, `${clock(chat.at)} থেকে ভিডিও চালাও`))[lang];
  const shared = { state, change, onTest: leave(onTest), onChallenge, onAsk: (q: string) => openAsk(q) };
  const stops = F.STOPS.filter((id) => marks[id] !== undefined);
  const text = F.stretchesOf(files.cues, marks);
  const upTo = stops.findIndex((id) => !state.done.includes(id) && id !== "change");
  return (
    <section className={`relative z-10 flex min-h-0 flex-1 flex-col ${cars ? "" : "bg-[#04060a]"}`} aria-label="The missing 14 metres, the film" data-testid="film-mode" data-stop={stop ?? ""} data-stage={stage.kind}>
      <div className={`flex items-center gap-x-3 bg-[#04060a]/85 px-3 sm:px-8 ${asking ? "max-lg:justify-between max-lg:py-1" : "flex-wrap"}`}>
        <button type="button" className={`${QUIET} ${asking ? "max-lg:hidden" : ""}`} onClick={leave(close)} data-testid="film-close">← Back to the car</button>
        {!failed && !asking && <button type="button" className={QUIET} aria-pressed={reading} onClick={() => setReading(!reading)} data-testid="film-read">{reading ? "Watch the film" : "Read it instead"}</button>}
        {asking && <button type="button" className={`${secondaryAction} max-lg:!px-3 lg:ml-auto`} onClick={resume} aria-label={back} data-testid="ask-resume"><span className="max-lg:hidden">{back}</span><span className="lg:hidden" aria-hidden="true">{stop ? t("← Question", "← প্রশ্ন")[lang] : `▶ ${t("Film", "ভিডিও")[lang]} ${clock(chat.at)}`}</span></button>}
        {asking && <Shows stages={stages} at={stage} show={show} lang={lang} />}
        {!read && !asking && <button type="button" className={QUIET} aria-pressed={!state.watch} onClick={() => change((s) => ({ ...s, watch: !s.watch }))} data-testid="film-watch">{state.watch ? "Questions are off" : "Questions are on"}</button>}
        {!read && !asking && files.scenes && <button type="button" className={`${secondaryAction} ml-auto`} onClick={() => openAsk()} data-testid="film-ask">Ask Phi about this moment</button>}
      </div>
      {read ? (
        <div className="mx-auto w-full max-w-2xl space-y-8 px-4 pb-24 pt-4" data-testid="film-text">
          {failed && <p className="text-lg text-muted" role="status">The film did not load. Here are its words and its questions.</p>}
          {text.map((t, i) => {
            const id = stops[i];
            if (upTo >= 0 && i > upTo) return null;
            return <React.Fragment key={i}>{t && <p className={SAY}>{t}</p>}{id && id !== "change" && <div className="border-l-4 border-link pl-4"><Stop {...shared} id={id} on="Read on" go={() => past(id)} /></div>}</React.Fragment>;
          })}
        </div>
      ) : (
        <div className={`grid min-h-0 flex-1 ${asking ? "overflow-hidden lg:grid-cols-[minmax(0,1fr)_30rem] lg:grid-rows-[minmax(0,1fr)] max-lg:!flex max-lg:flex-col" : stop ? "lg:grid-cols-[minmax(0,1fr)_minmax(24rem,32rem)]" : ""} max-lg:grid-rows-[auto_1fr]`}>
          {/* Phi stands in the lower right corner, so the film leaves it free. */}
          <div className={`relative flex min-h-0 min-w-0 ${asking ? "flex-col max-lg:h-[44%] max-lg:shrink-0" : "justify-center lg:items-center"} ${stop || asking ? "" : "lg:px-24"}`} data-ask-picture={asking || undefined}>
            <video ref={video} src={src} controls playsInline preload="auto" onLoadedMetadata={ready} onError={() => setFailed(true)} onPause={moved} onSeeked={moved} hidden={stage.kind !== "film"} className={`w-full object-contain ${asking ? "min-h-0 flex-1" : stop ? "max-lg:max-h-[34svh]" : "max-h-[calc(100svh-270px)]"} lg:max-h-[calc(100svh-190px)]`} aria-label="The missing 14 metres" data-testid="film-video">
              <track kind="captions" srcLang="en" label="English" src={files.captions} />
            </video>
            {cars && <div ref={cell} className="pointer-events-none min-h-0 flex-1" />}
            {cars && experiment && (
              <div className="bg-[#04060a]/90 px-4 pb-1 pt-3" lang={lang}>
                <div className="max-lg:hidden"><TwoWays film={filmSide} other={otherSide} time={ask.time} names={[compare(experiment).title[lang], FILM_NAME[lang]]} lang={lang} /></div>
                {ask.bar}
              </div>
            )}
            {(stage.kind === "slices" || stage.kind === "maths") && (
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-8 lg:py-8" lang={lang}><div className="mx-auto max-w-4xl">{stage.kind === "slices" ? <Slices v={otherSide.setup.road.v} a={otherSide.setup.road.a} parts={stage.parts} lang={lang} /> : <Maths key={JSON.stringify(experiment)} film={filmSide} other={otherSide} lang={lang} />}</div></div>
            )}
            {asking && <div className="flex gap-1 bg-[#04060a] px-3 py-1 max-lg:hidden" role="group" aria-label={t("What to show", "কী দেখাব")[lang]}>{stages.map(([s, name]) => <button key={s.kind} type="button" className={`${QUIET} shrink-0 ${stage.kind === s.kind ? "!text-link underline" : ""}`} aria-pressed={stage.kind === s.kind} onClick={() => show(s)} data-testid={`ask-stage-${s.kind}`}>{name}</button>)}</div>}
          </div>
          {asking && files.scenes && <div className="flex min-h-0 flex-col bg-[#0f110b] max-lg:flex-1 [&>*]:flex-1"><AskPhi film="missing-14-metres" scenes={files.scenes.scenes} length={files.scenes.length} chat={chat} change={talk} time={ask.time} onDrive={drive} onReplay={again} onTry={shared.onTest} /></div>}
          {stop && !asking && <div ref={box} className="overflow-y-auto px-4 pb-24 pt-4 sm:px-8 lg:border-l lg:border-line" data-testid="film-stop"><p className="mb-1 text-base text-link">{F.KINDS[stop]}</p><Stop {...shared} id={stop} on="Carry on with the film" go={go(stop)} /></div>}
        </div>
      )}
    </section>
  );
};
export default Film;

/** The learner's own test, below the car: when the driver decides, and how long the driver needs. */
export const TestDock: React.FC<{ wait: number; setWait: (w: number) => void; reaction: number; setReaction: (r: number) => void; busy: boolean; last: F.Test | null; run: () => void; back: () => void }> = ({ wait, setWait, reaction, setReaction, busy, last, run, back }) => {
  const knob = (name: string, value: number, max: number, step: number, set: (x: number) => void, says: string, id: string) => (
    <label className="block text-lg">{name}: <output className="font-mono text-link">{says}</output>
      <input type="range" min={0} max={max} step={step} value={value} disabled={busy} onChange={(e) => set(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${(value / max) * 100}%` }} aria-valuetext={says} data-testid={id} />
    </label>
  );
  return (
    <div className="max-w-3xl space-y-2" data-testid="film-test">
      <p className="text-lg leading-snug max-sm:pr-16 sm:text-xl" role="status" data-testid="film-test-result">{busy ? "Watch the car." : last ? <><strong className="text-link">{F.testSays(last).facts}</strong> {F.testSays(last).why}</> : "Test the calculation. When does the driver decide, and how long does the driver need until the brakes work?"}</p>
      <div className="grid gap-x-8 sm:grid-cols-2">
        {knob("The driver decides after", wait, 3, 0.05, setWait, `${wait.toFixed(2)} s`, "film-wait")}
        {knob("Time to react", reaction, 1.5, 0.1, setReaction, `${reaction.toFixed(1)} s`, "film-reaction")}
      </div>
      <div className="flex flex-wrap gap-3 max-sm:pr-14">
        <button type="button" className={last ? secondaryAction : primaryAction} disabled={busy} onClick={run} data-testid="film-test-run">{busy ? "Driving…" : "Drive"}</button>
        <button type="button" className={last ? primaryAction : QUIET} onClick={back} data-testid="film-back">Back to the film</button>
      </div>
    </div>
  );
};
