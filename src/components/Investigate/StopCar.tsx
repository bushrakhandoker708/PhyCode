import dynamic from "next/dynamic";
import { brakeLine } from "@/phi/lines";
import { level } from "@/phi/voice";
import { PhiSays, useVoice } from "@/components/Phi/Voice";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import BrakeFlat from "@/components/Labs/BrakeFlat";
import { useSound } from "@/components/Labs/useSound";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { usePhi, usePhiContext, useQuill } from "@/components/Phi/PhiProvider";
import { FILM, REACTION as REACT, restoreFilm, type FilmFiles, type FilmState } from "@/investigate/film";
import { brakeGesture, comparedGesture, panelGesture } from "@/investigate/quillState";
import * as S from "@/investigate/stop";
import { brakeRun, REACTION } from "@/labs/brake";
import { Clock } from "@/labs/clock";
import { canDraw } from "@/labs/draw";
import type { Look } from "@/labs/three/world";
import { useDiscoveries } from "@/learn/discoveries";
import { compare, type Experiment } from "@/investigate/propose";
import { CHAT, FILM_NAME } from "@/investigate/chat";
import Film, { TestDock, type Cell } from "./Film";
import Frame, { OPTION, QUIET, Side, useKept } from "./frame";
import RoadGraph from "./RoadGraph";
import { Broken, Program, Rule, Wet } from "./StopParts";
import { useGesture } from "./useGesture";
import WhatIfRoad from "./WhatIfRoad";

const View3D = dynamic(() => import("@/components/Labs/View3D"), { ssr: false });
const TITLE = "Can you stop before the barrier?";
const HREF = `/investigate/${S.ID}`;
const PARTS = [
  { id: "brake", name: "The missing 14 m" },
  { id: "rule", name: "Why 25 m?" },
  { id: "code", name: "Repair the code" },
  { id: "break", name: "Break it" },
  { id: "wet", name: "New roads" },
];
const TELL = { change: () => {}, guess: () => {}, guess2: () => {}, goal: () => {} };
const GUESSES = [
  { id: "short", text: "It stops short", said: "the car would stop before the wall" },
  { id: "exact", text: "It stops exactly there", said: "the car would stop exactly at the wall" },
  { id: "hits", text: "It hits the wall", said: "the car would hit the wall" },
];
/** Longer than any road: the driver has not decided yet. */
const NEVER = 99;
interface Kept {
  tries: S.Try[];
  /** What the learner expected of the first drive, and what they think has to happen after 1.75 s. */
  guess: string | null;
  seen: boolean;
  said: string | null;
  /** They followed the car through the whole reaction. */
  slid: boolean;
  part: string;
  done: string[];
  code: string;
  film: FilmState;
}
const FRESH: Kept = { film: FILM, tries: [], guess: null, seen: false, said: null, slid: false, part: "brake", done: [], code: S.STARTER };
const read = (saved: unknown): Kept => {
  const s = saved as Partial<Kept> | null;
  if (!s) return FRESH;
  const known = (id: unknown) => PARTS.some((p) => p.id === id);
  return { film: restoreFilm(s.film), tries: S.restore(s.tries), guess: typeof s.guess === "string" ? s.guess : null, seen: Boolean(s.seen), said: typeof s.said === "string" ? s.said : null, slid: Boolean(s.slid), part: known(s.part) ? s.part! : "brake", done: Array.isArray(s.done) ? s.done.filter(known) : [], code: typeof s.code === "string" ? s.code : S.STARTER };
};
/** One drive in the picture. */
interface Scene {
  road: S.Road;
  wait: number;
  /** A second car in the next lane. "What if?" also gives it another speed, other brakes or a quicker driver. */
  ghost?: { wait: number; name: string; road?: S.Road; reaction?: number; /** The clock runs until both cars stand. */ both?: boolean };
  live?: boolean;
  /** Another driver than the usual one, in seconds until the brakes work. */
  reaction?: number;
}
/** Puts a run into the picture without playing it, unless it is there already. */
export type Hold = (road: S.Road, wait: number, ghost?: Scene["ghost"]) => void;
export type Drive = (road: S.Road, wait: number, then?: () => void, ghost?: Scene["ghost"], reaction?: number) => void;

export default function StopCar({ film: files = null }: { film?: FilmFiles | null }) {
  const [kept, change] = useKept<Kept>(S.ID, FRESH, read);
  const { tries, said, part, done, seen, slid } = kept;
  const { save, get } = useDiscoveries();
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [scene, setScene] = useState<Scene>({ road: S.ROAD, wait: 0 });
  const [over, setOver] = useState(false);
  const [wait, setWait] = useState(S.NAIVE);
  const [codeRun, setCodeRun] = useState<{ args: [number, number, number]; result: number | null; right: boolean } | null>(null);
  const [asking, setAsking] = useState(false);
  const [delay, setDelay] = useState(0);
  const [flat, setFlat] = useState(false);
  const [calm, setCalm] = useState(false);
  const [wide, setWide] = useState(true);
  const [room, setRoom] = useState(260);
  /** The film is open, or the learner left it for a test of their own. */
  const [mode, setMode] = useState<"film" | "test" | null>(null);
  const [trial, setTrial] = useState({ wait: S.NAIVE, reaction: REACT, busy: false });
  const [more, setMore] = useState<string | null>(null);
  const [chat, setChat] = useState(CHAT);
  const [cell, setCell] = useState<Cell>({ left: 0, right: 0, top: 0, bottom: 0 });
  const turn = useRef(null);
  const dock = useRef<HTMLDivElement>(null);
  const hud = useRef<HTMLParagraphElement>(null);
  /** What comes after the drive, and from which moment it is shown. Null: a picture that stands. */
  const next = useRef<{ from: number; then?: () => void } | null>(null);

  useEffect(() => {
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!canDraw() || ["1", "yes"].includes(localStorage.getItem("phycode-scene-2d") ?? "")) setFlat(true);
    const query = window.matchMedia("(min-width: 1024px)");
    const tell = () => setWide(query.matches);
    tell();
    query.addEventListener("change", tell);
    return () => query.removeEventListener("change", tell);
  }, []);
  useEffect(() => {
    const watch = new ResizeObserver(() => setRoom(dock.current?.offsetHeight ?? 0));
    if (dock.current) watch.observe(dock.current);
    return () => watch.disconnect();
  }, [part, mode]);
  const [run, other] = useMemo(() => {
    const { road, wait: w, ghost: g, reaction } = scene;
    const second = (until = 0) => g && brakeRun({ ...(g.road ?? road), wait: g.wait, reaction: g.reaction }, until);
    // With "What if?" the clock runs until both cars stand.
    const mine = brakeRun({ ...road, wait: w, reaction }, g && (g.road || g.both) ? second()!.length : 0);
    return [mine, second(mine.length) ?? null];
  }, [scene]);
  const { on: loud, toggle, wake } = useSound("latest-brake", clock, run);
  useEffect(() => {
    const off = [
      clock.listen((c) => (setTime(c.time), setPlaying(c.playing))),
      clock.onEnd(() => {
        setOver(true);
        const then = next.current?.then;
        if (next.current) next.current.then = undefined;
        then?.();
      }),
    ];
    return () => (off.forEach((f) => f()), clock.stop());
  }, [clock]);
  useEffect(() => {
    const plan = next.current;
    clock.set(run.length, run.short ?? null);
    if (!plan) return;
    if (calm) clock.finish();
    else clock.play(plan.from);
  }, [clock, run, calm]);

  const drive = useCallback<Drive>((road, w, then, ghost, reaction) => {
    wake();
    setOver(false);
    next.current = { from: 0, then };
    setScene({ road, wait: Math.max(0, w), ghost, reaction });
  }, [wake]);
  const shown = useRef(scene);
  shown.current = scene;
  const hold = useCallback<Hold>((road, w, ghost) => {
    const s = shown.current;
    if (s.road === road && s.wait === w && s.reaction === undefined && s.ghost?.wait === ghost?.wait && !s.ghost?.road && Boolean(s.ghost?.both) === Boolean(ghost?.both)) return;
    next.current = null;
    // At once, so that the clock already has the length of this run when it is moved.
    flushSync(() => (setOver(false), setScene({ road, wait: w, ghost })));
  }, []);
  const stand = useCallback((road: S.Road) => {
    next.current = null;
    setOver(false);
    setScene({ road, wait: 0 });
  }, []);

  const last = tries[tries.length - 1];
  const good = S.best(tries);
  const won = S.found(last);
  const live = Boolean(scene.live && scene.wait === NEVER && playing);
  const record = useCallback((w: number, pressed: boolean) => {
    const t: S.Try = { ...S.drive(S.ROAD, w), live: pressed };
    change((k) => ({ ...k, tries: [...k.tries, t].slice(-12) }));
    setWait(Math.min(3, w));
  }, [change]);
  const guess = (id: string | null) => {
    if (id) save(S.ID, { title: TITLE, href: HREF, prediction: { said: GUESSES.find((g) => g.id === id)!.said, right: id === "hits" }, principle: "The driver decides 0.7 s before the brakes work, and the car drives on in that time. At 20 m/s that is 14 m. The brakes then need v² / (2a)." });
    change((k) => ({ ...k, guess: id }));
    drive(S.ROAD, S.NAIVE, () => change((k) => ({ ...k, seen: true })));
  };
  const ghost = good ? { wait: good.wait, name: "Your latest stop" } : undefined;
  const go = () => {
    wake();
    setOver(false);
    // Nobody pressed: the driver decides when it is all over.
    next.current = { from: 0, then: () => record(3, true) };
    setScene({ road: S.ROAD, wait: NEVER, live: true });
  };
  const press = useCallback(() => {
    const t = clock.time;
    if (!live || t >= 3) return;
    next.current = { from: t, then: () => record(t, true) };
    setScene({ road: S.ROAD, wait: t, live: true });
  }, [clock, live, record]);
  useEffect(() => {
    if (!live) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [live, press]);
  const exact = () => (setAsking(false), drive(S.ROAD, wait, () => record(wait, false), ghost && Math.abs(ghost.wait - wait) > 0.02 ? ghost : undefined));

  // A saved page opens with its last drive, at its end.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !seen || part !== "brake") return;
    opened.current = true;
    if (scene.wait === 0 && !scene.live) {
      const w = last?.wait ?? S.NAIVE;
      setScene({ road: S.ROAD, wait: w });
      setWait(w);
      setTimeout(() => (clock.seek(clock.length), setOver(true)), 0);
    }
  }, [last, seen, part, scene, clock]);

  const finish = useCallback((id: string) => change((k) => (k.done.includes(id) ? k : { ...k, done: [...k.done, id] })), [change]);
  useEffect(() => {
    if (!won) return;
    finish("brake");
    save(S.ID, { title: TITLE, href: HREF, observed: `deciding after ${last.wait.toFixed(2)} s stopped the car ${(-last.over).toFixed(1)} m before the wall. The last moment is ${S.lastWait(S.ROAD).toFixed(2)} s` });
  }, [won, last, finish, save]);
  const rewind = (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Rewind the run" data-testid="rewind">
      <span className="text-base text-muted">Rewind to</span>
      {([["Start", 0], ["Decision", run.wait], ["Brakes work", run.bite], ["Contact", run.touch?.t ?? run.length]] as const).map(([name, t]) => <button key={name} type="button" className={`${OPTION} !min-h-[44px] !py-1 ${Math.abs(time - t) < 0.011 ? "!border-link text-link" : ""}`} onClick={() => clock.seek(t)} data-testid={`rewind-${name.split(" ")[0].toLowerCase()}`}>{name}</button>)}
    </div>
  );
  const editFilm = useCallback((edit: (f: FilmState) => FilmState) => change((k) => ({ ...k, film: edit(k.film) })), [change]);
  const watch = () => (stand(S.ROAD), setMore(null), setMode("film"));
  const test = () => {
    setTrial((t) => ({ ...t, busy: true }));
    const { wait: w, reaction } = trial;
    drive(S.ROAD, w, () => {
      setTrial((t) => ({ ...t, busy: false }));
      editFilm((f) => ({ ...f, tests: [...f.tests, { wait: w, reaction }].slice(-6) }));
    }, undefined, reaction);
  };
  const turnTo = (id: string) => {
    if (mode) setMode(null);
    if (id === part) return void (mode && stand(S.ROAD));
    change((k) => ({ ...k, part: id }));
    stand(id === "rule" ? S.NEXT : id === "wet" ? S.WET : S.ROAD);
  };
  useEffect(() => {
    const again = () => clock.play(0);
    const lines = () => document.querySelector("[data-testid=seek-code]")?.scrollIntoView({ block: "center" });
    window.addEventListener("phi:show-last", again);
    window.addEventListener("phi:show-code", lines);
    return () => (window.removeEventListener("phi:show-last", again), window.removeEventListener("phi:show-code", lines));
  }, [clock]);

  // What Phi may know: the facts of the page, and no conclusions.
  usePhiContext(useMemo(() => ({
    at: S.ID,
    stop: { id: "stop-the-car" as const, ...S.ROAD, reaction: REACTION, tries: tries.map(({ wait, hit, over }) => ({ wait, hit, over })), ...(tries[0] ? { guess: tries[0].wait } : {}), ...(part === "code" ? { code: "whole" as const } : part === "break" ? { code: "broken" as const } : {}), ...(part === "code" && codeRun ? { run: codeRun } : {}) },
  }), [tries, part, codeRun]));

  /** Two drives that Phi compares: "yours" in front, the film's own in the next lane. */
  const both = useCallback((e: Experiment) => drive(e.other.road, e.other.wait, undefined, { wait: e.film.wait, name: "", road: e.film.road, reaction: e.film.reaction, both: true }, e.other.reaction), [drive]);
  const told = mode === "film" && chat.open && chat.stage.kind === "cars" && chat.experiment ? chat.experiment : null;
  const toldNames = useMemo<[string, string] | null>(() => told && [compare(told).title[chat.lang], FILM_NAME[chat.lang]], [told, chat.lang]);
  // One picture in 3D has one wall. Two different roads are drawn as two lanes.
  const lanes = flat || Boolean(told && told.film.road.D !== told.other.road.D);
  const panel = part !== "brake" && !mode;
  const quill = useQuill();
  /** How many drives were there when the page opened, and what was solved since then without a given answer. */
  const came = useRef<number | null>(null);
  if (came.current === null || tries.length < came.current) came.current = tries.length;
  const [solved, setSolved] = useState<Record<string, number>>({});
  const helped = useRef(false);
  const cheer = (id: string) => setSolved((s) => ({ ...s, [id]: 1 }));
  const step = !seen ? "open" : !said ? "clock" : !slid ? "delay" : "flag";
  const surprised = kept.guess ? kept.guess !== "hits" : null;
  const phi = part === "brake" && !mode ? brakeLine({ step, playing, over, surprised }) : null;
  const gesture = told ? comparedGesture(playing, JSON.stringify(told)) : part === "brake"
    ? brakeGesture({ step, playing, over, surprised, last: last ? { hit: last.hit !== null, best: won, now: tries.length > came.current, n: tries.length } : null })
    : panelGesture(part, playing, solved[part] ?? 0);
  const pose = useGesture(gesture);
  /** The bird is in the 3D picture. Until then, and without it, the flat one stands on the page. */
  const [inside, setInside] = useState(false);
  const line = typeof navigator === "undefined" ? undefined : (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  // Never on a slow line, never for people who want no motion, and never behind the film.
  const alive = !quill.hidden && !calm && !lanes && (mode !== "film" || Boolean(told)) && !line?.saveData && !/2g/.test(line?.effectiveType ?? "");
  const draws = Boolean(gesture.draws);
  const { open: talk } = usePhi();
  const { speaking } = useVoice();
  const companion = useMemo(() => (alive ? { pose, draws, still: quill.quiet, here: setInside, tap: talk, speaks: speaking ? level : null } : null), [alive, pose, draws, quill.quiet, talk, speaking]);
  const camera = told ? "pair" : scene.live && time < run.bite + 0.25 && !over ? "drive" : scene.ghost?.road && run.touch ? "twin" : "auto";
  const look = useMemo<Look>(() => ({ values: run.values, run, guess: null, pair: [null, null], goal: null, within: 0, before: [], open: over, arrows: false, camera, other, ghost: toldNames ? toldNames[1] : scene.ghost?.road && over ? `${scene.ghost.name}: ${other?.touch ? `hit at ${S.kmh(other.touch.v).toFixed(1)} km/h` : "stopped"}` : scene.ghost?.name, names: { goal: "", guess: toldNames ? toldNames[0] : scene.ghost?.road ? "Your run" : scene.ghost?.name === "The old code" ? "Your repaired code" : panel ? "Your code" : "Now" }, quill: companion }), [run, over, camera, other, scene, panel, toldNames, companion]);
  const insets = useMemo(() => (told ? cell : panel ? (wide ? { left: 600, right: 16, top: 56, bottom: 60 } : { left: 0, right: 0, top: 48, bottom: 490 }) : { left: 0, right: 0, top: wide || !over || !alive ? 90 : 150, bottom: Math.max(0, room - 30) }), [panel, wide, room, told, cell, over, alive]);
  const f = run.at(time);
  const view = lanes ? (
    <div className={`absolute inset-0 p-4 ${panel ? "lg:pl-[620px] max-lg:pb-[490px]" : ""}`} style={told ? { paddingLeft: cell.left + 16, paddingRight: cell.right + 16, paddingTop: cell.top + 8, paddingBottom: cell.bottom + 8 } : panel ? undefined : { paddingBottom: room, paddingTop: 60 }}><BrakeFlat run={run} other={other} time={time} names={toldNames ? toldNames : scene.ghost?.both ? [scene.ghost.name === "The old code" ? "Your repaired code" : "Your code", scene.ghost.name] : undefined} /></div>
  ) : (
    <View3D id="latest-brake" look={look} clock={clock} tell={TELL} insets={insets} onFail={() => setFlat(true)} turn={turn} clear={hud} />
  );
  const film = (
    <div className="flex items-center gap-2 max-sm:pr-14" data-testid="film">
      <button type="button" className={`${QUIET} shrink-0`} onClick={() => (playing ? clock.pause() : clock.play(time >= run.length ? 0 : time))} data-testid="film-play">{playing ? "Pause" : "Replay"}</button>
      <input type="range" min={0} max={run.length} step={0.01} value={time} onChange={(e) => clock.seek(Number(e.target.value))} className="mc-range min-w-0 flex-1" style={{ ["--fill" as string]: `${(time / Math.max(0.01, run.length)) * 100}%` }} aria-label="Rewind the drive" aria-valuetext={`${time.toFixed(2)} seconds, ${(f.vx * 3.6).toFixed(0)} kilometres per hour`} data-testid="film-time" />
      <span className="w-[4.5rem] shrink-0 text-right font-mono text-sm text-muted">{time.toFixed(2)} s</span>
    </div>
  );
  const driving = !over && playing;
  const metres = Math.round(wait * S.ROAD.v);
  /** Follow the car after the decision, as slowly as the learner likes. */
  const follow = (d: number) => {
    setDelay(d);
    clock.seek(S.NAIVE + d);
    if (d >= REACTION - 1e-9) change((k) => ({ ...k, slid: true }));
  };
  const contact = run.touch && time >= run.touch.t ? run.touch.v : null;

  return (
    <Frame title={TITLE} parts={PARTS} at={part} done={done} go={turnTo} still={mode === "film" && chat.open} scene={<div className="absolute inset-0" data-testid="seek-flight">{view}</div>}>
      <p ref={hud} hidden={mode === "film"} className="pointer-events-none absolute right-4 top-12 z-10 rounded bg-[#04060a]/70 px-3 py-1 text-right font-mono text-xl font-semibold sm:right-8 sm:top-14 sm:text-3xl" aria-hidden="true" data-testid="stop-speed">{contact !== null ? <span className="text-2xl text-[#ff9b80] sm:text-5xl">{(contact * 3.6).toFixed(0)} km/h</span> : `${(f.vx * 3.6).toFixed(0)} km/h`}<span className="block text-base font-normal text-muted">{contact !== null ? "at impact" : `${f.vx.toFixed(1)} m/s`}</span></p>
      {/* The flat bird: in the 2D picture, without motion, on a slow line, or until the 3D one is there. */}
      {!quill.hidden && !mode && part === "brake" && !(alive && inside) && <button type="button" tabIndex={-1} onClick={talk} aria-label="Talk to Phi" className={`absolute z-10 rounded-full ${over ? "left-3 top-28 sm:left-6 sm:top-40" : "right-4 top-40 sm:right-10"}`} data-testid="quill-talk"><PhiAvatar speaking={speaking} pose={pose} place="figure" size={wide ? (over ? 130 : 168) : over ? 64 : 104} reducedMotion={calm || quill.quiet} /></button>}
      {mode === "film" && files ? (
        <Film files={files} state={kept.film} change={editFilm} onTest={() => (stand(S.ROAD), setTrial({ wait: S.NAIVE, reaction: REACT, busy: false }), setMode("test"))} onChallenge={(m) => (setMore(m), turnTo("wet"))} close={() => setMode(null)} ask={{ chat, change: setChat, time, drive: both, bar: film, place: setCell }} />
      ) : mode === "test" ? (
        <>
          <header className="pointer-events-none relative px-4 sm:px-8"><h1 className="max-w-[60%] text-2xl leading-none [text-shadow:0_2px_20px_rgb(4_6_10)] sm:text-4xl">Does 1.75 seconds work?</h1></header>
          <div className="min-h-[10rem] flex-1" />
          <div ref={dock} className="relative bg-gradient-to-t from-[#04060a] via-[#04060a]/90 via-80% to-transparent px-4 pb-4 pt-10 sm:px-8 lg:pr-28">
            <TestDock {...trial} setWait={(w) => setTrial({ ...trial, wait: w })} setReaction={(x) => setTrial({ ...trial, reaction: x })} last={over ? kept.film.tests[kept.film.tests.length - 1] ?? null : null} run={test} back={() => setMode("film")} />
          </div>
        </>
      ) : part === "brake" ? (
        <>
          <header className="pointer-events-none relative px-4 sm:px-8">
            <h1 className={`leading-none [text-shadow:0_2px_20px_rgb(4_6_10)] ${step === "open" && !playing && !flat ? "max-w-2xl text-4xl max-sm:max-w-[70%] sm:text-6xl" : "max-w-[60%] text-2xl sm:text-4xl"}`}>{step === "open" ? TITLE : "Where did the 14 metres go?"}</h1>
          </header>
          <div className="min-h-[10rem] flex-1" />
          <div ref={dock} className="relative bg-gradient-to-t from-[#04060a] via-[#04060a]/90 via-80% to-transparent px-4 pb-2 pt-10 sm:px-8 lg:pr-28" data-testid="seek-dock" data-step={step}>
            {step === "open" ? (
              playing ? <div className="flex flex-wrap items-center gap-4"><p className="text-lg sm:text-xl">The code says: decide after 1.75 s. Watch the speed.</p><button type="button" className={secondaryAction} onClick={() => clock.finish()} data-testid="stop-skip">Skip to the end</button></div> : (
                <fieldset data-testid="stop-guess">
                  {phi && <PhiSays line={phi} className="mb-1" />}
                  <legend className="mb-3 max-w-2xl max-sm:pr-16 text-lg leading-snug sm:text-xl">72 km/h, and a wall after 60 m. My code says this car will stop <strong className="text-link">exactly at the wall</strong>. What will happen?</legend>
                  <div className="flex flex-wrap gap-2">
                    {GUESSES.map((g) => <button key={g.id} type="button" className={OPTION} onClick={() => guess(g.id)} data-testid={`guess-${g.id}`}>{g.text}</button>)}
                    <button type="button" className={QUIET} onClick={() => guess(null)} data-testid="guess-none">Just play the run</button>
                    {files && <button type="button" className={QUIET} onClick={watch} data-testid="film-open">Watch the short film. It stops and asks you.</button>}
                  </div>
                </fieldset>
              )
            ) : step === "clock" ? (
              <div className="grid items-end gap-x-10 gap-y-2 lg:grid-cols-2">
                <fieldset data-testid="stop-clock">
                  {phi && <PhiSays line={phi} className="mb-1" />}
                  <legend className="mb-2 max-w-2xl text-lg leading-snug sm:text-xl"><strong className="text-[#ff9b80]">54 km/h at the wall.</strong> The code kept 25 m for the brakes. 35 m were left, and 35 ÷ 20 = 1.75 s. <span className="font-semibold text-link">What has to happen at 1.75 s?</span></legend>
                  <div className="flex flex-wrap gap-2">{([["decide", "The driver decides to brake"], ["work", "The brakes already work"]] as const).map(([id, text]) => <button key={id} type="button" className={OPTION} onClick={() => (change((k) => ({ ...k, said: id })), follow(0))} data-testid={`clock-${id}`}>{text}</button>)}</div>
                </fieldset>
                {rewind}
              </div>
            ) : step === "delay" ? (
              <div className="max-w-3xl space-y-1" data-testid="stop-delay">
                <p className="text-lg leading-snug sm:text-xl" role="status">{said === "decide" ? "Let’s follow the car after the decision." : "Keep your eye on the gap between deciding and slowing down."} The driver needs 0.7 s until the brakes work.</p>
                <label className="block text-lg">After the decision: <output className="font-mono text-link">{delay.toFixed(2)} s</output>, still 20 m/s, <output className="font-mono text-[#f2c84b]">{(delay * 20).toFixed(1)} m</output> further
                  <input type="range" min={0} max={REACTION} step={0.01} value={delay} onChange={(e) => follow(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${(delay / REACTION) * 100}%` }} aria-valuetext={`${delay.toFixed(2)} seconds, ${(delay * 20).toFixed(1)} metres`} data-testid="delay-range" />
                </label>
                <p className="text-base text-muted">Pull it all the way to 0.7 s.</p>
              </div>
            ) : (
              <div className="grid items-end gap-x-10 gap-y-2 lg:grid-cols-[minmax(0,1fr)_minmax(24rem,34rem)]">
                <div className="min-w-0 space-y-2">
                  <div role="status" className="text-lg leading-snug sm:text-xl" data-testid="stop-says">
                    {driving ? <p>{live ? "Now you drive. Press when you decide to brake." : time >= run.bite ? "The brakes work." : time >= run.wait ? "Decided. The driver still reacts…" : "The driver waits…"}</p>
                      : last ? <Result t={last} />
                      : <p><strong className="text-[#f2c84b]">14 m, before the brakes did anything.</strong> You need 25 m, and only 11 m are left. How far back would you move the decision?</p>}
                  </div>
                  {live ? (
                    <button type="button" className={`${primaryAction} min-h-[64px] min-w-[13rem] !bg-[#d9684a] text-2xl !text-white`} onPointerDown={press} onClick={press} data-testid="stop-brake">Brake!</button>
                  ) : driving ? (
                    <button type="button" className={secondaryAction} onClick={() => clock.finish()} data-testid="stop-skip">Skip to the end</button>
                  ) : won ? (
                    <div className="flex flex-wrap gap-3 max-sm:pr-14"><button type="button" className={primaryAction} onClick={() => turnTo("rule")} data-testid="stop-next">Why do the brakes need 25 m?</button><button type="button" className={secondaryAction} onClick={() => turnTo("code")}>Repair the code</button></div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:pr-14">
                      <label className="flex items-center gap-2 text-lg">Decide at <input type="number" inputMode="numeric" min={0} max={60} step={1} value={metres} onChange={(e) => setWait(Math.min(60, Math.max(0, Number(e.target.value))) / S.ROAD.v)} className="min-h-[48px] w-20 rounded border-2 border-[#8D824F] bg-paper px-2 text-right font-mono text-ink" data-testid="stop-metres" /> m <span className="font-mono text-muted">= {wait.toFixed(2)} s</span></label>
                      <button type="button" className={primaryAction} onClick={exact} data-testid="stop-exact">Drive</button>
                      {!calm && <button type="button" className={QUIET} onClick={go} data-testid="stop-drive">Or brake live yourself</button>}
                      {last?.hit != null && last.wait < 2.999 && <button type="button" className={QUIET} aria-expanded={asking} onClick={() => setAsking(!asking)} data-testid="stop-whatif">What if …?</button>}
                    </div>
                  )}
                  {asking && !live && last?.hit != null && <WhatIfRoad key={last.wait} road={S.ROAD} wait={last.wait} drive={drive} />}
                </div>
                <div className="min-w-0">
                  <RoadGraph road={S.ROAD} wait={driving ? Math.min(3, scene.wait) : wait} time={driving || Math.abs(wait - scene.wait) < 0.006 ? time : null} span={6.4} top={20} far={102} high={wide ? 110 : 60} flag={driving || won ? undefined : { at: metres, set: (x) => setWait(x / S.ROAD.v) }} />
                  {!live && last && film}
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 text-sm">
              {!live && <button type="button" className={QUIET} onClick={toggle} aria-pressed={loud}>{loud ? "Sound on" : "Sound off"}</button>}
              {seen && !driving && <button type="button" className={`${QUIET} !text-base font-semibold !text-link`} onClick={() => turnTo("break")} data-testid="stop-own">Choose your own road</button>}
              {seen && !driving && <button type="button" className={QUIET} onClick={() => (change((k) => ({ ...k, tries: [], guess: null, seen: false, said: null, slid: false })), stand(S.ROAD), setWait(S.NAIVE), setDelay(0))} data-testid="stop-again">Start again</button>}
              {files && seen && !driving && <button type="button" className={QUIET} onClick={watch} data-testid="film-open">Watch the film</button>}
              <details className="text-muted">
                <summary className="flex min-h-[44px] cursor-pointer items-center px-2 hover:text-link">Simplified simulation for learning. Real stopping distances vary.</summary>
                <p className="max-w-3xl px-2 pb-2 text-base leading-relaxed">Until the touch, every place and speed is worked out from a steady speed, a reaction of 0.7 s and one steady slowing. Real drivers, tyres and roads differ, so this teaches physics and is no guide for driving. The damage and the sound are only drawn for the eye.
                  <button type="button" className={QUIET} onClick={() => setFlat(!flat)} data-testid="stop-flat">{flat ? "Show in 3D" : "Show in 2D"}</button></p>
              </details>
            </div>
          </div>
        </>
      ) : (
        <>
          <Side at={part}>
            {part === "rule" && <Rule drive={drive} onDone={() => finish("rule")} next={() => turnTo("code")} />}
            {part === "code" && <Program text={kept.code} setText={(code) => change((k) => ({ ...k, code }))} drive={drive} hold={hold} clock={clock} next={() => turnTo("break")} onRun={setCodeRun}
              onHint={(whole) => (helped.current = true, save(S.ID, whole ? { title: TITLE, href: HREF, solution: true } : { title: TITLE, href: HREF, moreHints: 1 }))}
              onWrong={(what, code) => save(S.ID, { title: TITLE, href: HREF, mistake: { what, code } })}
              onRight={(fixed) => (finish("code"), !helped.current && cheer("code"), save(S.ID, { title: TITLE, href: HREF, mistake: get(S.ID)?.mistake ? { ...get(S.ID)!.mistake!, fixed } : undefined }))} />}
            {part === "break" && <Broken drive={drive} onDone={() => (finish("break"), cheer("break"))} next={() => turnTo("wet")} />}
            {part === "wet" && <Wet drive={drive} said={more} first={tries[0] ?? null} onHint={() => save(S.ID, { title: TITLE, href: HREF, moreHints: 1 })} onDone={(alone) => (finish("wet"), alone && cheer("wet"), save(S.ID, { title: TITLE, href: HREF, transfer: { right: true, alone, at: Date.now() }, finished: Date.now() }))} />}
          </Side>
          {(playing || over) && <div className="absolute bottom-2 left-[632px] right-28 hidden bg-[#04060a]/60 px-3 lg:block">{film}</div>}
        </>
      )}
    </Frame>
  );
}

/** What one drive showed, with its numbers. */
const Result: React.FC<{ t: S.Try }> = ({ t }) => {
  if (t.hit !== null) return t.wait >= 2.999 ? <p><strong className="text-[#ff9b80]">Nobody braked.</strong> The car hit the wall at 72 km/h.</p> : (
    <p>Decided after {t.wait.toFixed(2)} s: <strong className="text-[#ff9b80]">{S.kmh(t.hit).toFixed(1)} km/h at the wall.</strong> Your brakes needed {t.over.toFixed(1)} m more road.</p>
  );
  if (S.found(t)) return <p><strong className="text-[#a9c96e]">Stopped {t.over > -0.05 ? "right at the line" : `with ${(-t.over).toFixed(1)} m left`}.</strong> 21 m to wait, 14 to react, 25 to brake. So the last moment is 21 ÷ 20 = <strong className="text-link">1.05 s</strong>.</p>;
  return <p>You stopped with <strong className="text-[#a9c96e]">{(-t.over).toFixed(1)} m left</strong>. Can you use a little more road?</p>;
};
