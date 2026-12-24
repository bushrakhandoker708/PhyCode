import React, { useCallback, useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import * as F from "@/investigate/film";
import Fold from "./Fold";
import { OPTION, QUIET } from "./frame";

const SAY = "text-lg leading-relaxed";
interface Props {
  files: F.FilmFiles;
  state: F.FilmState;
  change: (edit: (s: F.FilmState) => F.FilmState) => void;
  /** The learner wants to drive. The film waits at the same place. */
  onTest: () => void;
  onChallenge: (more: string) => void;
  close: () => void;
}
const Choice: React.FC<{ on: boolean; pick: () => void; id: string; children: React.ReactNode }> = ({ on, pick, id, children }) => (
  <button type="button" className={`${OPTION} ${on ? "!border-link text-link" : ""}`} aria-pressed={on} onClick={pick} data-testid={id}>{children}</button>
);

/** One stop of the film. Nobody has to answer: the way on is always open. */
const Stop: React.FC<Omit<Props, "files" | "close"> & { id: F.StopId; go: () => void; on: string }> = ({ id, state, change, onTest, onChallenge, go, on }) => {
  const last = state.tests[state.tests.length - 1];
  const why = F.WHYS.find((w) => w.id === state.why);
  const area = F.AREAS.find((a) => a.v === state.area);
  const answered = id === "guess" ? state.guess === "works" || Boolean(why) || Boolean(last) : id === "graph" ? Boolean(area) : false;
  const further = id !== "challenge" && <button type="button" className={answered ? primaryAction : QUIET} onClick={go} data-testid="film-on">{answered ? on : "Go on without answering"}</button>;
  if (id === "guess")
    return (
      <div className="space-y-4" data-testid="film-guess">
        <h2 className="text-3xl leading-tight" tabIndex={-1}>Makes sense, right?</h2>
        <p className={SAY}>60 m of road, 25 m for the brakes, 35 m left. 35 ÷ 20 = 1.75 s.</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Your answer">
          {F.GUESSES.map((g) => <Choice key={g.id} on={state.guess === g.id} id={`film-guess-${g.id}`} pick={() => (change((s) => ({ ...s, guess: g.id })), g.id === "test" && onTest())}>{g.text}</Choice>)}
        </div>
        <div role="status" className="space-y-3">
          {state.guess === "works" && <p className={SAY}>Every step of the calculation is right, and still this car hit the wall at 54 km/h. So look for something that the calculation never mentions.</p>}
          {state.guess === "missing" && (
            <>
              <p className={SAY}>What do you think is missing?</p>
              <div className="flex flex-wrap gap-2">{F.WHYS.map((w) => <Choice key={w.id} on={state.why === w.id} id={`film-why-${w.id}`} pick={() => change((s) => ({ ...s, why: w.id }))}>{w.text}</Choice>)}</div>
              {why && <p className={SAY} data-testid="film-why-says">{why.says}</p>}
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
        <div className="flex flex-wrap gap-2" role="group" aria-label="Your answer">{F.AREAS.map((a) => <Choice key={a.v} on={state.area === a.v} id={`film-area-${a.v}`} pick={() => change((s) => ({ ...s, area: a.v }))}>{a.v} m/s</Choice>)}</div>
        {area && (
          <>
            <p className={SAY} role="status" data-testid="film-area-says">{area.right ? <strong className="text-link">Yes, 25 m. </strong> : null}{area.says} {area.right ? "Fold it and check." : "Fold the triangle and look at its new height."}</p>
            <Fold v={20} takes={2.5} ticks={[0, 1, 2]} area="25 m" say="Same area. 2.5 s at an average of 10 m/s:" label="Fold the triangle"><span className="sr-only">Speed over time while the car brakes</span></Fold>
          </>
        )}
        {further}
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

/** The film fills the page. At a stop it moves aside, and the question stands next to it, never on it. */
const Film: React.FC<Props> = ({ files, state, change, onTest, onChallenge, close }) => {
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
      const id = v.paused ? null : F.reached(was, t, marks, now.current.done);
      if (!id) return;
      v.pause();
      v.currentTime = before.current = marks[id];
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      change((s) => ({ ...s, at: marks[id], stop: id }));
    });
    return () => {
      cancelAnimationFrame(frame);
      opened.current = false;
    };
  }, [read, marks, change]);
  useEffect(() => {
    if (stop && !read) box.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    box.current?.scrollTo(0, 0);
  }, [stop, read]);
  const leave = useCallback((then: () => void) => () => {
    if (video.current) change((s) => ({ ...s, at: s.stop ? marks[s.stop] : before.current }));
    then();
  }, [change, marks]);
  const past = (id: F.StopId) => change((s) => ({ ...s, stop: null, done: s.done.includes(id) ? s.done : [...s.done, id] }));
  const go = (id: F.StopId) => () => {
    past(id);
    before.current = marks[id];
    void video.current?.play().catch(() => {});
  };
  const shared = { state, change, onTest: leave(onTest), onChallenge };
  const text = F.stretchesOf(files.cues, marks);
  const upTo = F.STOPS.findIndex((id) => !state.done.includes(id));
  return (
    <section className="relative z-10 flex min-h-0 flex-1 flex-col bg-[#04060a]" aria-label="The missing 14 metres, the film" data-testid="film-mode" data-stop={stop ?? ""}>
      <div className="flex flex-wrap items-center gap-x-3 px-3 sm:px-8">
        <button type="button" className={QUIET} onClick={leave(close)} data-testid="film-close">← Back to the car</button>
        {!failed && <button type="button" className={QUIET} aria-pressed={reading} onClick={() => setReading(!reading)} data-testid="film-read">{reading ? "Watch the film" : "Read it instead"}</button>}
      </div>
      {read ? (
        <div className="mx-auto w-full max-w-2xl space-y-8 px-4 pb-24 pt-4" data-testid="film-text">
          {failed && <p className="text-lg text-muted" role="status">The film did not load. Here are its words and its questions.</p>}
          {text.map((t, i) => {
            const id = F.STOPS[i];
            if (upTo >= 0 && i > upTo) return null;
            return <React.Fragment key={i}>{t && <p className={SAY}>{t}</p>}{id && <div className="border-l-4 border-link pl-4"><Stop {...shared} id={id} on="Read on" go={() => past(id)} /></div>}</React.Fragment>;
          })}
        </div>
      ) : (
        <div className={`grid min-h-0 flex-1 ${stop ? "lg:grid-cols-[minmax(0,1fr)_minmax(24rem,32rem)]" : ""} max-lg:grid-rows-[auto_1fr]`}>
          {/* Phi stands in the lower right corner, so the film leaves it free. */}
          <div className={`relative flex min-h-0 justify-center lg:items-center ${stop ? "" : "lg:px-24"}`}>
            <video ref={video} src={src} controls playsInline preload="auto" onLoadedMetadata={ready} onError={() => setFailed(true)} className={`w-full object-contain ${stop ? "max-lg:max-h-[34svh]" : "max-h-[calc(100svh-270px)]"} lg:max-h-[calc(100svh-190px)]`} aria-label="The missing 14 metres" data-testid="film-video">
              <track kind="captions" srcLang="en" label="English" src={files.captions} />
            </video>
          </div>
          {stop && <div ref={box} className="overflow-y-auto px-4 pb-24 pt-4 sm:px-8 lg:border-l lg:border-line" data-testid="film-stop"><Stop {...shared} id={stop} on="Carry on with the film" go={go(stop)} /></div>}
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
