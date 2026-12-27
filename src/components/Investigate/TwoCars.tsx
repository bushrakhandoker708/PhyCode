import dynamic from "next/dynamic";
import { LINES } from "@/phi/lines";
import { PhiSays, useVoice } from "@/components/Phi/Voice";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { usePhi, usePhiContext, useQuill } from "@/components/Phi/PhiProvider";
import { level } from "@/phi/voice";
import * as E from "@/investigate/energy";
import { Clock } from "@/labs/clock";
import { canDraw } from "@/labs/draw";
import { pushRun, ROLL, type PushRun } from "@/labs/push";
import type { Look } from "@/labs/three/world";
import { useDiscoveries } from "@/learn/discoveries";
import Frame, { OPTION, QUIET, Side, useKept } from "./frame";
import PushFlat from "./PushFlat";
import { Alone, Beyond, Half, Repair } from "./EnergyParts";

const View3D = dynamic(() => import("@/components/Labs/View3D"), { ssr: false });
const TITLE = "Can a lighter car hit harder than a heavy one?";
const HREF = `/investigate/${E.ID}`;
const PARTS = [
  { id: "two", name: "Two cars" },
  { id: "alone", name: "Speed alone" },
  { id: "half", name: "Where is the half?" },
  { id: "code", name: "Repair the code" },
  { id: "beyond", name: "Backwards, and into space" },
];
const TELL = { change: () => {}, guess: () => {}, guess2: () => {}, goal: () => {} };
const GUESSES = [
  { id: "heavy", text: "The heavy car", said: "the heavy car pushes further" },
  { id: "fast", text: "The fast car", said: "the fast car pushes further" },
  { id: "same", text: "Both the same", said: "both cars push equally far" },
];
interface Kept {
  guess: string | null;
  seen: boolean;
  tied: number | null;
  part: string;
  done: string[];
  code: string;
}
const FRESH: Kept = { guess: null, seen: false, tied: null, part: "two", done: [], code: E.STARTER };
const read = (saved: unknown): Kept => {
  const s = saved as Partial<Kept> | null;
  if (!s) return FRESH;
  const known = (id: unknown) => PARTS.some((p) => p.id === id);
  return { guess: GUESSES.some((g) => g.id === s.guess) ? s.guess! : null, seen: Boolean(s.seen), tied: typeof s.tied === "number" ? s.tied : null, part: known(s.part) ? s.part! : "two", done: Array.isArray(s.done) ? s.done.filter(known) : [], code: typeof s.code === "string" ? s.code : E.STARTER };
};
export interface Scene {
  /** `run`: another world than the real one, from the debugger. */
  cars: { car: E.Car; name: string; run?: PushRun }[];
  /** What somebody expects of the first car, in joules, and whose number it is. */
  guess?: number;
  whose?: string;
  before?: E.Car[];
}
export type Push = (scene: Scene, then?: () => void) => void;
const name = ({ m, v }: E.Car, kmh = true) => `${m.toLocaleString("en")} kg, ${kmh ? `${Math.round(v * 3.6)} km/h` : `${v} m/s`}`;
const BOTH = (light = 60): Scene => ({ cars: [{ car: E.HEAVY, name: name(E.HEAVY) }, { car: { m: 1000, v: E.ms(light) }, name: `1,000 kg, ${light} km/h` }] });

export default function TwoCars() {
  const [kept, change] = useKept<Kept>(E.ID, FRESH, read);
  const { guess, seen, tied, part, done } = kept;
  const { save, get } = useDiscoveries();
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [over, setOver] = useState(false);
  const [scene, setScene] = useState<Scene>(() => BOTH());
  const [light, setLight] = useState(60);
  const [last, setLast] = useState<number | null>(null);
  const [flat, setFlat] = useState(false);
  const [calm, setCalm] = useState(false);
  const [wide, setWide] = useState(true);
  const [room, setRoom] = useState(240);
  const [tries, setTries] = useState<{ m: number; v: number; joules: number }[]>([]);
  const [codeRun, setCodeRun] = useState<{ args: [number, number]; result: number | null; right: boolean } | null>(null);
  const turn = useRef(null);
  const dock = useRef<HTMLDivElement>(null);
  const plan = useRef<{ then?: () => void } | null>(null);
  const lit = useRef(false);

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
  }, [part]);
  const runs = useMemo(() => {
    const until = Math.max(...scene.cars.map(({ car, run }) => (run ?? pushRun(car)).length));
    return scene.cars.map((c) => ({ run: c.run ?? pushRun(c.car, until + 0.02), name: c.name }));
  }, [scene]);
  const run = runs[0].run;
  useEffect(() => {
    const off = [
      clock.listen((c) => (setTime(c.time), setPlaying(c.playing))),
      clock.onEnd(() => {
        setOver(true);
        const then = plan.current?.then;
        if (plan.current) plan.current.then = undefined;
        then?.();
      }),
    ];
    return () => (off.forEach((f) => f()), clock.stop());
  }, [clock]);
  useEffect(() => {
    clock.set(run.length, run.short ?? null);
    if (!plan.current) return;
    if (calm) clock.finish();
    else clock.play(0);
  }, [clock, run, calm]);
  const push = useCallback<Push>((next, then) => {
    setOver(false);
    plan.current = { then: () => {
      setTries((all) => [...all, ...next.cars.filter((c) => !c.run).map(({ car }) => ({ ...car, joules: E.energy(car.m, car.v) }))].slice(-12));
      then?.();
    } };
    setScene(next);
  }, []);
  const shown = useRef(scene);
  shown.current = scene;
  const hold = useCallback((next: Scene) => {
    if (shown.current === next) return;
    plan.current = null;
    // At once, so that the clock already has the length of this run when it is moved.
    flushSync(() => (setOver(false), setScene(next)));
  }, []);
  const stand = useCallback((next: Scene) => {
    plan.current = null;
    setOver(false);
    setScene(next);
  }, []);
  // A saved page opens where the cars came to rest.
  useEffect(() => {
    if (lit.current || !seen || part !== "two" || plan.current) return;
    lit.current = true;
    setTimeout(() => (clock.seek(clock.length), setOver(true)), 0);
  }, [seen, part, clock]);

  const finish = useCallback((id: string) => change((k) => (k.done.includes(id) ? k : { ...k, done: [...k.done, id] })), [change]);
  const first = (id: string | null) => {
    if (id) save(E.ID, { title: TITLE, href: HREF, prediction: { said: GUESSES.find((g) => g.id === id)!.said, right: id === "fast" }, principle: "Energy grows with the mass, and with the square of the speed: ½ m v². Twice the speed is four times the energy." });
    change((k) => ({ ...k, guess: id }));
    push(BOTH(), () => {
      change((k) => ({ ...k, seen: true }));
      save(E.ID, { title: TITLE, href: HREF, observed: `1,000 kg at 60 km/h pushed 2.78 m, and 2,000 kg at 30 km/h only 1.39 m` });
    });
  };
  const tie = () => {
    const kmh = light;
    push(BOTH(kmh), () => {
      setLast(kmh);
      if (!E.ties(kmh)) return;
      change((k) => ({ ...k, tied: kmh }));
      finish("two");
    });
  };
  const turnTo = (id: string) => {
    if (id === part) return;
    change((k) => ({ ...k, part: id }));
    lit.current = false;
    stand(id === "two" ? BOTH() : { cars: [{ car: E.BASE, name: name(E.BASE, false) }] });
  };
  const again = useRef(() => {});
  again.current = () => (setOver(false), clock.play(0));
  useEffect(() => {
    const show = () => again.current();
    const lines = () => document.querySelector("[data-testid=seek-code]")?.scrollIntoView({ block: "center" });
    const graph = () => document.querySelector("[data-testid=energy-graph]")?.scrollIntoView({ block: "center" });
    window.addEventListener("phi:show-last", show);
    window.addEventListener("phi:show-code", lines);
    window.addEventListener("phi:show-graph", graph);
    return () => (window.removeEventListener("phi:show-graph", graph), window.removeEventListener("phi:show-last", show), window.removeEventListener("phi:show-code", lines));
  }, []);

  // What Phi may know: the facts of the page, and no conclusions.
  usePhiContext(useMemo(() => ({
    at: E.ID,
    energy: { id: E.ID, a: E.HEAVY, b: E.FAST, force: E.PUSH, seen, tries, ...(guess ? { guess: guess as "heavy" | "fast" | "same" } : {}), ...(part === "code" ? { code: "whole" as const } : {}), ...(part === "code" && codeRun ? { run: codeRun } : {}) },
  }), [seen, tries, guess, part, codeRun]));

  const panel = part !== "two";
  // Phi watches the push. What it does follows only from the run, and it is content only after a tie that was calculated.
  const quill = useQuill();
  const { open: talk } = usePhi();
  const { speaking } = useVoice();
  const thrifty = typeof navigator !== "undefined" && Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
  const pose = playing ? "focused" as const : speaking ? "explaining" as const : last !== null && E.ties(last) ? "ready" as const : "curious" as const;
  const companion = useMemo(() => (quill.hidden || calm || thrifty ? null : { pose, draws: false, still: quill.quiet, tap: talk, speaks: speaking ? level : null }), [quill.hidden, quill.quiet, calm, thrifty, pose, talk, speaking]);
  const look = useMemo<Look>(() => ({
    quill: companion,
    values: run.values, run, guess: scene.guess ?? null, pair: [null, null], goal: null, within: 0, before: (scene.before ?? []).map((c) => pushRun(c)), open: true, arrows: false, camera: "auto",
    names: { guess: scene.cars[0].name, goal: scene.cars[1]?.name ?? "" }, other: runs[1]?.run ?? null, ghost: scene.whose, named: scene.cars.some((c) => c.run),
  }), [run, runs, scene, companion]);
  const insets = useMemo(() => (panel ? (wide ? { left: 600, right: 16, top: 56, bottom: 60 } : { left: 0, right: 0, top: 48, bottom: 490 }) : { left: 0, right: 0, top: wide ? 100 : 90, bottom: Math.max(0, room - 30) }), [panel, wide, room]);
  const slow = playing && time >= ROLL - 0.02;
  const view = flat ? (
    <div className={`absolute inset-0 p-4 ${panel ? "pt-14 lg:pl-[620px] max-lg:pb-[490px]" : "pt-14 sm:pt-[124px]"}`} style={panel ? undefined : { paddingBottom: room }}><PushFlat runs={runs} time={time} guess={scene.guess ?? null} ghost={scene.whose} narrow={!wide} /></div>
  ) : (
    <View3D id="car-and-truck" look={look} clock={clock} tell={TELL} insets={insets} onFail={() => setFlat(true)} turn={turn} />
  );
  const film = (
    <div className="flex items-center gap-2 max-sm:pr-14" data-testid="film">
      <button type="button" className={`${QUIET} shrink-0`} onClick={() => (playing ? clock.pause() : clock.play(time >= run.length ? 0 : time))} data-testid="film-play">{playing ? "Pause" : "Replay"}</button>
      <input type="range" min={0} max={run.length} step={0.005} value={time} onChange={(e) => clock.seek(Number(e.target.value))} className="mc-range min-w-0 flex-1" style={{ ["--fill" as string]: `${(time / run.length) * 100}%` }} aria-label="Rewind" aria-valuetext={runs.map((r) => `${r.name}: pushed ${Math.max(0, r.run.at(time).x).toFixed(2)} metres`).join(", ")} data-testid="film-time" />
      <span className="w-[4.5rem] shrink-0 text-right font-mono text-base text-muted">{time.toFixed(2)} s</span>
    </div>
  );
  const moving = playing && !over;
  const gap = last !== null ? E.farOf({ m: 1000, v: E.ms(last) }) - E.farOf(E.HEAVY) : 0;

  return (
    <Frame title={TITLE} parts={PARTS} at={part} done={done} go={turnTo} scene={<div className="absolute inset-0" data-testid="seek-flight">{view}</div>}>
      {slow && <p className="pointer-events-none absolute right-4 top-14 z-10 rounded bg-[#04060a]/70 px-3 py-1 font-mono text-lg sm:right-8" aria-hidden="true">8 times slower</p>}
      {!panel ? (
        <>
          <header className="pointer-events-none relative px-4 sm:px-8"><h1 className={`leading-none [text-shadow:0_2px_20px_rgb(4_6_10)] ${!seen && !playing && !flat ? "max-w-3xl text-4xl sm:text-6xl" : "max-w-[70%] text-2xl max-sm:sr-only sm:text-4xl"}`}>{TITLE}</h1></header>
          <div className="min-h-[10rem] flex-1" />
          <div ref={dock} className="relative bg-gradient-to-t from-[#04060a] via-[#04060a]/90 via-80% to-transparent px-4 pb-2 pt-10 sm:px-8 lg:pr-28" data-testid="seek-dock">
            {!seen ? (
              moving ? <p className="text-lg sm:text-xl" role="status">{slow ? "Both plates push back with the same steady force." : "Both touch at the same moment."}</p> : (
                <fieldset data-testid="two-guess">
                  <PhiSays line={LINES.before} className="mb-1" />
                  <legend className="mb-3 max-w-3xl text-lg leading-snug sm:text-xl">One car has 2,000 kg and drives 30 km/h. The other has half of the mass and twice the speed. Each pushes a plate that pushes back with the same steady force. <strong className="text-link">Which one pushes further?</strong></legend>
                  <div className="flex flex-wrap gap-2">
                    {GUESSES.map((g) => <button key={g.id} type="button" className={OPTION} onClick={() => first(g.id)} data-testid={`guess-${g.id}`}>{g.text}</button>)}
                    <button type="button" className={QUIET} onClick={() => first(null)} data-testid="guess-none">Just let them push</button>
                  </div>
                </fieldset>
              )
            ) : (
              <div className="grid items-end gap-x-10 gap-y-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(20rem,1fr)]">
                <div className="space-y-2">
                  <div role="status" className="max-w-3xl text-lg leading-snug sm:text-xl" data-testid="two-says">
                    {moving ? <p>{slow ? "Watch the two golden strips." : `The light car now drives ${light} km/h.`}</p>
                      : last === null ? <p><strong className="text-link">The lighter car pushes twice as far: the short golden bar fits into the long one two times.</strong> {guess === "same" ? "For momentum you would be right: mass times speed is the same here. Energy uses the speed twice." : guess === "heavy" ? "The mass counts, but the speed counts more." : guess === "fast" ? "As you said." : ""} At which speed do they tie?</p>
                      : E.ties(last) ? <p><strong className="text-[#a9c96e]">A tie at {last} km/h.</strong> With half of the mass, the car needs only √2 = 1.41 times the speed, and not twice as much.</p>
                      : <p>At {last} km/h the light car pushes {Math.abs(gap).toFixed(2)} m {gap > 0 ? "further. Slower?" : "less far. Faster?"}</p>}
                  </div>
                  {!moving && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:pr-14">
                      <label className="min-w-[14rem] flex-1 text-lg max-sm:basis-full">Light car: <output className="font-mono text-link">{light} km/h</output>
                        <input type="range" min={25} max={65} step={1} value={light} onChange={(e) => setLight(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${((light - 25) / 40) * 100}%` }} aria-valuetext={`${light} kilometres per hour`} data-testid="two-speed" />
                      </label>
                      <button type="button" className={tied ? secondaryAction : primaryAction} onClick={tie} data-testid="two-push">Push again</button>
                      <button type="button" className={tied ? primaryAction : QUIET} onClick={() => turnTo("alone")} data-testid="two-next">Next: speed alone</button>
                    </div>
                  )}
                </div>
                {film}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 text-sm">
              {seen && !moving && <button type="button" className={QUIET} onClick={() => (change((k) => ({ ...k, seen: false, guess: null, tied: null })), setLast(null), setLight(60), stand(BOTH()))} data-testid="two-again">Start again</button>}
              <details className="text-muted">
                <summary className="flex min-h-[44px] cursor-pointer items-center px-2 hover:text-link">Simplified simulation for learning. Real crashes differ.</summary>
                <p className="max-w-3xl px-2 pb-2 text-base leading-relaxed">The plate pushes back with 50,000 N all the time, so every metre takes 50 kJ. That makes the energy visible. How bad a real crash is also depends on how the car folds, how long it takes and who sits inside, so this energy alone says nothing about damage or injuries. Both cars look alike: only their mass and paint differ.
                  <button type="button" className={QUIET} onClick={() => setFlat(!flat)} data-testid="two-flat">{flat ? "Show in 3D" : "Show in 2D"}</button></p>
              </details>
            </div>
          </div>
        </>
      ) : (
        <>
          <Side at={part}>
            {part === "alone" && <Alone push={push} onDone={() => finish("alone")} next={() => turnTo("half")} />}
            {part === "half" && <Half onDone={() => finish("half")} next={() => turnTo("code")} />}
            {part === "code" && <Repair text={kept.code} setText={(code) => change((k) => ({ ...k, code }))} push={push} hold={hold} clock={clock} onRan={setCodeRun} next={() => turnTo("beyond")}
              onHint={(whole) => save(E.ID, whole ? { title: TITLE, href: HREF, solution: true } : { title: TITLE, href: HREF, moreHints: 1 })}
              onWrong={(what, code) => save(E.ID, { title: TITLE, href: HREF, mistake: { what, code } })}
              onRight={(fixed) => (finish("code"), save(E.ID, { title: TITLE, href: HREF, mistake: get(E.ID)?.mistake ? { ...get(E.ID)!.mistake!, fixed } : undefined }))} />}
            {part === "beyond" && <Beyond push={push} onHint={() => save(E.ID, { title: TITLE, href: HREF, moreHints: 1 })} onDone={(alone) => (finish("beyond"), save(E.ID, { title: TITLE, href: HREF, transfer: { right: true, alone, at: Date.now() }, finished: Date.now() }))} />}
          </Side>
          {(playing || over) && <div className="absolute bottom-2 left-[632px] right-28 hidden bg-[#04060a]/60 px-3 lg:block">{film}</div>}
        </>
      )}
    </Frame>
  );
}
