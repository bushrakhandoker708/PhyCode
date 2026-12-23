import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import type { BrakeRun } from "@/labs/brake";
import { stageCase, type Staged } from "@/labs/cases";
import { Clock } from "@/labs/clock";
import { canDraw } from "@/labs/draw";
import type { Look } from "@/labs/three/world";
import BrakeFlat from "./BrakeFlat";
import Flat from "./Flat";
import { useSound } from "./useSound";

const View3D = dynamic(() => import("./View3D"), { ssr: false });
const FLAT = "phycode-scene-2d";
const NONE = { top: 12, right: 0, bottom: 12, left: 0 };
const TELL = { change: () => {}, guess: () => {}, guess2: () => {}, goal: () => {} };
const SMALL = "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded bg-surface px-3 text-base font-semibold text-ink hover:bg-elevated aria-pressed:text-link disabled:opacity-40";

export interface CaseProps {
  world: string;
  /** The arguments of the test, by the names in the function's signature. */
  inputs: Record<string, number>;
  /** What the student's function returned. */
  answer: unknown;
  expected: number;
}

/** Plays one test of a coding problem that was already checked, with the student's answer beside the right one. It judges nothing. */
const CaseWorld: React.FC<CaseProps> = ({ world, inputs, answer, expected }) => {
  const [open, setOpen] = useState(false);
  // NaN and infinity become null in JSON, so the answer is written out.
  const key = JSON.stringify([world, inputs, String(answer), expected]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const staged = useMemo(() => stageCase(world, inputs, answer, expected), [key]);
  useEffect(() => setOpen(false), [key]);
  if (!staged) return null;
  const none = "cannot" in staged;
  const scene = none ? staged.right : staged;
  return (
    <div className="space-y-3">
      {none && <p data-testid="case-cannot">{staged.cannot}</p>}
      {scene && !open && (
        <button type="button" className={none ? secondaryAction : primaryAction} onClick={() => setOpen(true)} data-testid="case-open">
          {none ? "Watch the right answer" : "Watch what your code does"}
        </button>
      )}
      {scene && open && <Player key={key} staged={scene} />}
    </div>
  );
};

const Player: React.FC<{ staged: Staged }> = ({ staged }) => {
  const { run, other } = staged;
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(staged.from);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [done, setDone] = useState(false);
  const [compare, setCompare] = useState(false);
  const [flat, setFlat] = useState(() => localStorage.getItem(FLAT) === "yes" || !canDraw());
  const box = useRef<HTMLDivElement>(null);
  const turn = useRef<{ straighten: () => void; nudge: (yaw: number, pitch: number, zoom?: number) => void } | null>(null);
  const sound = useSound(staged.id, clock, run);
  const { wake } = sound;
  // The press that opened this counts as leave to make sound.
  useEffect(() => wake(), [wake]);
  const look: Look = useMemo(
    () => ({ values: run.values, run, guess: staged.guess, pair: [null, null], goal: staged.goal, within: 0, before: [], open: done, arrows: false, camera: "auto", names: staged.names, other: compare ? other : null }),
    [staged, run, other, done, compare],
  );
  useEffect(() => {
    clock.set(run.length, run.short);
    clock.seek(staged.from);
    const off = [clock.listen((c) => (setTime(c.time), setPlaying(c.playing), setSlow(c.slow))), clock.onEnd(() => setDone(true))];
    box.current?.scrollIntoView({ block: "nearest" });
    return () => (off.forEach((f) => f()), clock.stop());
  }, [clock, run, staged]);
  // It starts by itself, once, when the world is open.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    const begin = () => ((started.current = true), clock.play(staged.from));
    if (flat) return begin();
    const element = box.current;
    if (!element) return;
    const see = () => {
      if (!element.querySelector('[data-ready="true"]')) return;
      watch.disconnect();
      begin();
    };
    const watch = new MutationObserver(see);
    watch.observe(element, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-ready"] });
    see();
    return () => watch.disconnect();
  }, [flat, clock, staged]);

  const press = () => {
    wake();
    if (playing) return clock.pause();
    clock.play(time >= run.length ? staged.from : time);
  };
  // A step is a thirtieth of a second, and far less where things are too quick to see.
  const step = (way: number) => {
    const quick = run.short && time + way * 1e-6 >= run.short.from;
    clock.seek(Math.max(staged.from, time + way * (quick ? run.short!.rate / 30 : 1 / 30)));
  };
  const replaying = playing && run.short && time >= run.short.from && clock.replay;
  return (
    <div data-testid="case-world" data-done={done} className="space-y-3">
      <p className="text-lg font-semibold" data-testid="case-tell">{staged.tell}</p>
      <div ref={box} className="night relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-paper sm:aspect-video">
        {flat ? staged.id === "latest-brake" ? <BrakeFlat run={run as BrakeRun} other={look.other ?? null} time={time} /> : <Flat look={look} time={time} /> : <View3D id={staged.id} look={look} clock={clock} tell={TELL} insets={NONE} onFail={() => setFlat(true)} turn={turn} />}
        {replaying && <p className="absolute left-3 top-3 rounded bg-paper/80 px-2 py-1 text-sm">Again, slowed down {Math.round(1 / run.short!.rate)} times</p>}
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-1" data-testid="case-numbers">
        <div><dt className="text-sm text-muted">Time</dt><dd className="font-mono">{time.toFixed(2)} s</dd></div>
        {staged.read(run, time).map(([name, value]) => (
          <div key={name}><dt className="text-sm text-muted">{name}</dt><dd className="font-mono">{value}</dd></div>
        ))}
      </dl>
      <input type="range" aria-label="Moment of the run" className="h-11 w-full cursor-pointer accent-link" min={staged.from} max={run.length} step={(run.length - staged.from) / 500 || 1} value={time} onChange={(event) => clock.seek(Number(event.target.value))} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${SMALL} min-w-[8.5rem]`} onClick={press} data-testid="case-play">
          {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
          {playing ? "Pause" : time >= run.length ? "Play again" : "Play"}
        </button>
        <button type="button" className={SMALL} aria-label="One step back" disabled={time <= staged.from} onClick={() => step(-1)}><ChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" className={SMALL} aria-label="One step forward" disabled={time >= run.length} onClick={() => step(1)}><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" className={SMALL} aria-pressed={slow} onClick={() => clock.setSlow(!slow)}>Slow motion</button>
        {other && <button type="button" className={SMALL} aria-pressed={compare} onClick={() => setCompare(!compare)} data-testid="case-compare">Compare with the right answer</button>}
        <button type="button" className={SMALL} onClick={() => setFlat(!flat)}>{flat ? "3D" : "2D"}</button>
        {sound.has && <button type="button" className={SMALL} aria-pressed={!sound.on} onClick={sound.toggle}>{sound.on ? "Mute" : "Sound on"}</button>}
      </div>
      <details className="text-base">
        <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">The sums behind it</summary>
        {staged.sums.map((line) => <p key={line} className="font-mono">{line}</p>)}
        {[...staged.note, staged.drawn].map((line) => <p key={line} className="mt-2 text-muted">{line}</p>)}
      </details>
      {staged.note.length > 0 && <p className="text-base text-muted">{staged.note[0]}</p>}
    </div>
  );
};

export default CaseWorld;
